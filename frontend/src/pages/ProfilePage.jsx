import { useCallback, useEffect, useRef, useState } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import PageHeader from '@/components/layout/PageHeader';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectItem,
  Separator,
  Textarea,
} from '@/components/ui';
import { profileApi } from '@/api/profile';
import { useAuth } from '@/contexts/AuthContext';
import { reverseGeocode } from '@/utils/geocoding';

const POPULAR_TAGS = [
  'randonnée', 'photographie', 'voyage', 'cuisine', 'yoga', 'vegan', 'geek',
  'gaming', 'sport', 'musique', 'nature', 'fitness', 'cinéma', 'art', 'tech',
];

const emptyForm = {
  firstName: '',
  lastName: '',
  email: '',
  gender: '',
  sexualPreference: 'both',
  biography: '',
  birthDate: '',
  city: '',
  neighborhood: '',
};

export default function ProfilePage() {
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [views, setViews] = useState([]);
  const [likesReceived, setLikesReceived] = useState([]);
  const [newTag, setNewTag] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [locating, setLocating] = useState(false);
  const fileInputRef = useRef(null);
  const skipAutoSave = useRef(true);
  const skipLocationSave = useRef(true);

  const syncFormFromProfile = useCallback((data) => {
    setForm({
      firstName: data.firstName || '',
      lastName: data.lastName || '',
      email: data.email || '',
      gender: data.gender || '',
      sexualPreference: data.sexualPreference || 'both',
      biography: data.biography || '',
      birthDate: data.birthDate ? data.birthDate.slice(0, 10) : '',
      city: data.city || '',
      neighborhood: data.neighborhood || '',
    });
  }, []);
  const loadProfile = useCallback(async () => {
    skipAutoSave.current = true;
    skipLocationSave.current = true;
    setLoading(true);
    setError('');
    try {
      const [{ profile: data }, viewsRes, likesRes] = await Promise.all([
        profileApi.getMe(),
        profileApi.getViews(),
        profileApi.getLikesReceived(),
      ]);
      setProfile(data);
      setViews(viewsRes.views);
      setLikesReceived(likesRes.likes);
      syncFormFromProfile(data);

      if (data.latitude != null && !data.city) {
        try {
          const geo = await reverseGeocode(data.latitude, data.longitude);
          if (geo.city) {
            const { profile: withCity } = await profileApi.updateLocation({
              latitude: data.latitude,
              longitude: data.longitude,
              city: geo.city,
              neighborhood: geo.neighborhood || '',
              locationConsent: data.locationConsent ?? false,
            });
            setProfile(withCity);
            syncFormFromProfile(withCity);
          }
        } catch {
          // ignore
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setTimeout(() => {
        skipAutoSave.current = false;
        skipLocationSave.current = false;
      }, 0);
    }
  }, [syncFormFromProfile]);

  const handleSaveProfile = useCallback(async (silent = false) => {
    setSaving(true);
    if (!silent) setError('');
    try {
      const { profile: updated } = await profileApi.updateMe({
        firstName: form.firstName,
        lastName: form.lastName,
        email: form.email,
        gender: form.gender || null,
        sexualPreference: form.sexualPreference,
        biography: form.biography,
        birthDate: form.birthDate || null,
      });

      setProfile(updated);
      skipAutoSave.current = true;
      syncFormFromProfile(updated);
      setTimeout(() => {
        skipAutoSave.current = false;
      }, 100);
      if (!silent) {
        setMessage('Profil sauvegardé');
        setTimeout(() => setMessage(''), 3000);
      }
      await refreshUser();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }, [form, refreshUser, syncFormFromProfile]);

  const saveLocation = useCallback(async (payload, silent = true) => {
    try {
      const { profile: updated, message: apiMessage } = await profileApi.updateLocation(payload);
      setProfile(updated);
      skipLocationSave.current = true;
      syncFormFromProfile(updated);
      setTimeout(() => {
        skipLocationSave.current = false;
      }, 100);
      if (!silent) {
        const label = [updated.city, updated.neighborhood].filter(Boolean).join(', ');
        setMessage(label ? `Position enregistrée — ${label}` : (apiMessage || 'Position GPS enregistrée'));
        setError('');
        setTimeout(() => setMessage(''), 4000);
      }
      return updated;
    } catch (err) {
      setError(err.message);
      return null;
    }
  }, [syncFormFromProfile]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (skipAutoSave.current || loading) return undefined;

    const timer = setTimeout(() => {
      handleSaveProfile(true);
    }, 800);

    return () => clearTimeout(timer);
  }, [form.firstName, form.lastName, form.email, form.gender, form.sexualPreference, form.biography, form.birthDate, loading, handleSaveProfile]);

  useEffect(() => {
    if (skipLocationSave.current || loading) return undefined;

    const timer = setTimeout(() => {
      if (!form.city.trim() && !form.neighborhood.trim()) return;
      saveLocation({
        city: form.city,
        neighborhood: form.neighborhood,
      });
    }, 800);

    return () => clearTimeout(timer);
  }, [form.city, form.neighborhood, loading, saveLocation]);

  const handleFormChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleGpsLocation = () => {
    if (!navigator.geolocation) {
      setError('Géolocalisation non supportée par votre navigateur');
      return;
    }

    setLocating(true);
    setError('');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          skipLocationSave.current = true;
          setError('');
          const { latitude, longitude } = position.coords;
          const geo = await reverseGeocode(latitude, longitude);

          const updated = await saveLocation({
            latitude,
            longitude,
            city: geo.city || '',
            neighborhood: geo.neighborhood || '',
            locationConsent: true,
          }, false);

          if (updated && !updated.city) {
            setError('Ville non détectée. Saisissez-la manuellement.');
          }
        } catch {
          setError('Impossible d\'enregistrer la position.');
        } finally {
          setLocating(false);
          skipLocationSave.current = false;
        }
      },
      (geoError) => {
        setLocating(false);
        setError(
          geoError.code === 1
            ? 'Accès GPS refusé. Autorisez la localisation dans votre navigateur ou saisissez votre ville.'
            : 'Impossible d\'obtenir votre position. Saisissez votre ville manuellement.',
        );
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  const handleAddTag = async (tagName) => {
    const name = (tagName || newTag).trim().toLowerCase();
    if (!name) return;
    try {
      const { profile: updated } = await profileApi.addTag(name);
      setProfile(updated);
      setNewTag('');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemoveTag = async (tag) => {
    try {
      const { profile: updated } = await profileApi.removeTag(tag);
      setProfile(updated);
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePhotoUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const { profile: updated } = await profileApi.uploadPhoto(file);
      setProfile(updated);
      setMessage('Photo ajoutée');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      event.target.value = '';
    }
  };

  const handleSetProfilePhoto = async (photoId) => {
    try {
      const { profile: updated } = await profileApi.setProfilePhoto(photoId);
      setProfile(updated);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRemovePhoto = async (photoId) => {
    try {
      const { profile: updated } = await profileApi.deletePhoto(photoId);
      setProfile(updated);
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
        </div>
      </AppLayout>
    );
  }

  const profilePhoto = profile?.photos?.find((p) => p.isProfile);
  const fameRating = profile?.fameRating ?? 0;
  const displayLocation = profile?.locationLabel
    || (profile?.latitude != null && profile?.longitude != null
      ? `GPS (${Number(profile.latitude).toFixed(2)}, ${Number(profile.longitude).toFixed(2)})`
      : null);

  return (
    <AppLayout>
      <PageHeader title="Mon Profil" subtitle="Gérez vos informations personnelles">
        <Button type="button" onClick={() => handleSaveProfile(false)} disabled={saving}>
          {saving ? 'Sauvegarde...' : '💾 Sauvegarder'}
        </Button>
      </PageHeader>

      <div className="mx-auto max-w-6xl px-4 py-8">
        {error && <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">{error}</p>}
        {message && <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</p>}

        {profile?.completeness && !profile.completeness.isDiscoverReady && (
          <Card className="mb-6 border-amber-200 bg-amber-50">
            <CardContent className="p-4">
              <p className="mb-2 font-semibold text-amber-900">
                Profil incomplet — vous n&apos;apparaissez pas encore dans Discover
              </p>
              <ul className="list-inside list-disc space-y-1 text-sm text-amber-800">
                {profile.completeness.missing.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {profile?.completeness?.isDiscoverReady && (
          <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">
            ✅ Profil complet — visible dans Discover
          </p>
        )}

        <div className="grid gap-8 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-1">
            <Card className="overflow-hidden border-purple-100 bg-white/60 backdrop-blur-sm">
              <CardContent className="p-0">
                <div className="relative">
                  <div className="flex h-64 items-center justify-center bg-gradient-to-br from-pink-400 to-purple-500">
                    {profilePhoto ? (
                      <img src={profilePhoto.url} alt="Photo de profil" className="h-full w-full object-cover" />
                    ) : (
                      <div className="text-6xl text-white">📷</div>
                    )}
                  </div>
                  <div className="absolute right-4 top-4 flex items-center space-x-1 rounded-full bg-white/90 px-3 py-1">
                    <span className="text-lg text-yellow-500">⭐</span>
                    <span className="font-bold text-gray-800">{fameRating.toFixed(1)}</span>
                  </div>
                  {profile?.isOnline && (
                    <div className="absolute left-4 top-4 rounded-full bg-green-500 px-3 py-1 text-xs text-white">
                      En ligne
                    </div>
                  )}
                </div>
                <div className="p-6">
                  <h2 className="mb-2 text-2xl font-bold text-gray-800">
                    {profile?.firstName} {profile?.lastName}
                    {profile?.age ? `, ${profile.age}` : ''}
                  </h2>
                  <p className="mb-2 text-gray-600">@{profile?.username}</p>
                  <p className="text-gray-600">
                    📍 {displayLocation || 'Localisation non renseignée'}
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>⭐ Fame Rating</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="text-center text-4xl font-bold text-yellow-500">{fameRating.toFixed(1)}</div>
                <div className="flex justify-between">
                  <span>Likes reçus</span>
                  <span className="font-medium">{profile?.stats?.likesReceived ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Vues du profil</span>
                  <span className="font-medium">{profile?.stats?.profileViews ?? 0}</span>
                </div>
                <div className="flex justify-between">
                  <span>Matchs</span>
                  <span className="font-medium">{profile?.stats?.matches ?? 0}</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>👀 Qui m'a vu</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {views.length === 0 ? (
                  <p className="text-sm text-gray-500">Personne n'a encore visité votre profil.</p>
                ) : (
                  views.map((view) => (
                    <div key={view.id} className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-700">
                        {view.firstName?.[0]}
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{view.firstName} {view.lastName}</p>
                        <p className="text-xs text-gray-500">@{view.username}</p>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>💕 Qui m'a liké</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {likesReceived.length === 0 ? (
                  <p className="text-sm text-gray-500">Aucun like reçu pour le moment.</p>
                ) : (
                  likesReceived.map((like) => (
                    <div key={like.id} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-pink-100 text-sm font-bold text-pink-700">
                          {like.firstName?.[0]}
                        </div>
                        <div>
                          <p className="font-medium text-gray-800">{like.firstName} {like.lastName}</p>
                          <p className="text-xs text-gray-500">@{like.username}</p>
                        </div>
                      </div>
                      {like.isMatch && <Badge className="bg-green-500 text-white">Match</Badge>}
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>

          <div className="space-y-6 lg:col-span-2">
            <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>👤 Informations personnelles</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label htmlFor="firstName">Prénom</Label>
                    <Input id="firstName" value={form.firstName}
                      onChange={(e) => handleFormChange('firstName', e.target.value)} className="mt-2" />
                  </div>
                  <div>
                    <Label htmlFor="lastName">Nom</Label>
                    <Input id="lastName" value={form.lastName}
                      onChange={(e) => handleFormChange('lastName', e.target.value)} className="mt-2" />
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label htmlFor="email">Email</Label>
                    <Input id="email" type="email" value={form.email}
                      onChange={(e) => handleFormChange('email', e.target.value)} className="mt-2" />
                  </div>
                  <div>
                    <Label htmlFor="birthDate">Date de naissance</Label>
                    <Input id="birthDate" type="date" value={form.birthDate}
                      onChange={(e) => handleFormChange('birthDate', e.target.value)} className="mt-2" />
                  </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label>Genre</Label>
                    <Select value={form.gender}
                      onValueChange={(v) => handleFormChange('gender', v)} className="mt-2 w-full">
                      <SelectItem value="">Non renseigné</SelectItem>
                      <SelectItem value="female">Femme</SelectItem>
                      <SelectItem value="male">Homme</SelectItem>
                      <SelectItem value="non-binary">Non-binaire</SelectItem>
                      <SelectItem value="other">Autre</SelectItem>
                    </Select>
                  </div>
                  <div>
                    <Label>Préférence</Label>
                    <Select value={form.sexualPreference}
                      onValueChange={(v) => handleFormChange('sexualPreference', v)} className="mt-2 w-full">
                      <SelectItem value="men">Hommes</SelectItem>
                      <SelectItem value="women">Femmes</SelectItem>
                      <SelectItem value="both">Les deux</SelectItem>
                      <SelectItem value="all">Tous</SelectItem>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>📍 Localisation</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label htmlFor="city">Ville</Label>
                    <Input id="city" value={form.city}
                      onChange={(e) => handleFormChange('city', e.target.value)} className="mt-2" />
                  </div>
                  <div>
                    <Label htmlFor="neighborhood">Quartier</Label>
                    <Input id="neighborhood" value={form.neighborhood}
                      onChange={(e) => handleFormChange('neighborhood', e.target.value)} className="mt-2" />
                  </div>
                </div>
                <Button type="button" variant="outline" onClick={handleGpsLocation} disabled={locating}>
                  {locating ? 'Localisation en cours...' : '🎯 Utiliser ma position GPS'}
                </Button>
                {profile?.locationConsent && profile?.latitude != null && (
                  <p className="text-sm text-green-600">
                    GPS activé
                    {displayLocation ? ` — ${displayLocation}` : ''}
                  </p>
                )}
                {profile?.locationConsent && profile?.latitude == null && (
                  <p className="text-sm text-amber-600">
                    GPS demandé mais position non enregistrée — recliquez sur le bouton GPS.
                  </p>
                )}
                {!profile?.locationConsent && !displayLocation && (
                  <p className="text-sm text-gray-500">
                    Saisissez une ville ou activez le GPS pour apparaître dans Discover.
                  </p>
                )}
              </CardContent>
            </Card>

            <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>📝 Biographie</CardTitle>
              </CardHeader>
              <CardContent>
                <Textarea value={form.biography} maxLength={500}
                  onChange={(e) => handleFormChange('biography', e.target.value)}
                  className="min-h-[120px]" placeholder="Parlez de vous..." />
                <p className="mt-2 text-sm text-gray-500">{form.biography.length}/500</p>
              </CardContent>
            </Card>

            <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <CardTitle>🏷️ Centres d'intérêt</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap gap-2">
                  {(profile?.tags || []).map((tag) => (
                    <Badge key={tag} className="bg-purple-100 text-purple-700">
                      #{tag}
                      <button type="button" onClick={() => handleRemoveTag(tag)} className="ml-2 text-red-500">×</button>
                    </Badge>
                  ))}
                </div>
                <Separator />
                <div className="flex gap-2">
                  <Input value={newTag} onChange={(e) => setNewTag(e.target.value)}
                    placeholder="#tag" onKeyDown={(e) => e.key === 'Enter' && handleAddTag()} />
                  <Button type="button" onClick={() => handleAddTag()}>Ajouter</Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_TAGS.filter((t) => !profile?.tags?.includes(t)).map((tag) => (
                    <button key={tag} type="button" onClick={() => handleAddTag(tag)}
                      className="rounded-full border border-purple-200 px-3 py-1 text-sm hover:bg-purple-50">
                      #{tag}
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>📷 Photos ({profile?.photos?.length ?? 0}/5)</span>
                  {(profile?.photos?.length ?? 0) < 5 && (
                    <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
                      + Ajouter
                    </Button>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!profilePhoto && (
                  <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                    Obligatoire pour apparaître dans Discover — ajoutez au moins une photo.
                  </p>
                )}
                <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handlePhotoUpload} className="hidden" />
                <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                  {(profile?.photos || []).map((photo) => (
                    <div key={photo.id} className="group relative">
                      <img src={photo.url} alt="" className="aspect-square w-full rounded-lg object-cover" />
                      {photo.isProfile && (
                        <span className="absolute left-2 top-2 rounded-full bg-green-500 px-2 py-1 text-xs text-white">
                          Profil
                        </span>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-lg bg-black/50 opacity-0 transition group-hover:opacity-100">
                        {!photo.isProfile && (
                          <Button size="sm" onClick={() => handleSetProfilePhoto(photo.id)}>Profil</Button>
                        )}
                        <Button size="sm" variant="destructive" onClick={() => handleRemovePhoto(photo.id)}>
                          Suppr.
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
