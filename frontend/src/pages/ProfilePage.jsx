import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  Card,
  CardContent,
  Input,
  Label,
  Select,
  SelectItem,
  Separator,
  Textarea,
} from '@/components/ui';
import { IconMapPin, IconStar } from '@/components/icons/Icons';
import { ROUTES } from '@/constants/routes';
import { profileApi } from '@/api/profile';
import { useAuth } from '@/contexts/AuthContext';
import { forwardGeocode, reverseGeocode, stripHouseNumber } from '@/utils/geocoding';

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

function ProfileSkeleton() {
  return (
    <div className="mx-auto max-w-4xl animate-pulse space-y-4 px-4 py-6" aria-busy="true">
      <div className="h-24 rounded-2xl bg-purple-100" />
      <div className="h-40 rounded-2xl bg-pink-50" />
      <div className="h-48 rounded-2xl bg-purple-50" />
      <div className="h-32 rounded-2xl bg-indigo-50" />
    </div>
  );
}

function Section({ title, children }) {
  return (
    <section>
      <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-purple-600">{title}</h2>
      <Card className="rounded-2xl border-purple-100 bg-white/80 shadow-sm backdrop-blur-sm">
        <CardContent className="p-4">{children}</CardContent>
      </Card>
    </section>
  );
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [newTag, setNewTag] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [locating, setLocating] = useState(false);
  const fileInputRef = useRef(null);
  const skipAutoSave = useRef(true);
  const skipLocationSave = useRef(true);
  const ipFallbackTried = useRef(false);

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
      const { profile: data } = await profileApi.getMe();
      setProfile(data);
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
        setMessage(label ? `Position enregistrée  ${label}` : (apiMessage || 'Position GPS enregistrée'));
        setError('');
        setTimeout(() => setMessage(''), 4000);
      }
      return updated;
    } catch (err) {
      setError(err.message);
      return null;
    }
  }, [syncFormFromProfile]);

  const runIpFallback = useCallback(async (silent = true) => {
    if (ipFallbackTried.current) return null;
    ipFallbackTried.current = true;
    try {
      const { profile: updated } = await profileApi.locateByIp();
      skipLocationSave.current = true;
      setProfile(updated);
      syncFormFromProfile(updated);
      setTimeout(() => {
        skipLocationSave.current = false;
      }, 100);
      if (!silent && updated.city) {
        setMessage(`Position approximative détectée  ${[updated.city, updated.neighborhood].filter(Boolean).join(', ')}`);
        setTimeout(() => setMessage(''), 4000);
      }
      return updated;
    } catch {
      return null;
    }
  }, [syncFormFromProfile]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (loading || !profile || ipFallbackTried.current) return;
    const hasAnyLocation = Boolean(
      profile.city || profile.neighborhood || profile.latitude != null,
    );
    if (!hasAnyLocation) {
      runIpFallback(true);
    }
  }, [loading, profile, runIpFallback]);

  useEffect(() => {
    if (skipAutoSave.current || loading) return undefined;

    const timer = setTimeout(() => {
      handleSaveProfile(true);
    }, 800);

    return () => clearTimeout(timer);
  }, [form.firstName, form.lastName, form.email, form.gender, form.sexualPreference, form.biography, form.birthDate, loading, handleSaveProfile]);

  useEffect(() => {
    if (skipLocationSave.current || loading) return undefined;

    const timer = setTimeout(async () => {
      if (!form.city.trim() && !form.neighborhood.trim()) return;
      const query = [form.neighborhood, form.city].filter(Boolean).join(', ');
      const geo = await forwardGeocode(query);
      const payload = {
        city: form.city.trim() || geo.city || '',
        neighborhood: stripHouseNumber(form.neighborhood.trim()) || geo.neighborhood || '',
        locationConsent: false,
      };
      if (geo.latitude != null && geo.longitude != null) {
        payload.latitude = geo.latitude;
        payload.longitude = geo.longitude;
      }
      saveLocation(payload);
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
      async (geoError) => {
        ipFallbackTried.current = false;
        const located = await runIpFallback(true);
        setLocating(false);
        if (located?.city) {
          setError('');
          setMessage(`Position approximative détectée via votre connexion  ${[located.city, located.neighborhood].filter(Boolean).join(', ')}. Vous pouvez l'ajuster manuellement.`);
          setTimeout(() => setMessage(''), 6000);
          return;
        }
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

  const completenessPercent = useMemo(() => {
    if (!profile?.completeness?.checks) return 0;
    const checks = Object.values(profile.completeness.checks);
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [profile?.completeness]);

  if (loading) {
    return (
      <AppLayout>
        <ProfileSkeleton />
      </AppLayout>
    );
  }

  const profilePhoto = profile?.photos?.find((p) => p.isProfile);
  const photoUrl = profilePhoto?.url || profile?.photos?.[0]?.url || null;
  const fameRating = profile?.fameRating ?? 0;
  const displayName = profile?.firstName || profile?.username || 'Utilisateur';
  const displayLocation = profile?.locationLabel
    || (profile?.locationConsent && profile?.latitude != null && profile?.longitude != null
      && !(Number(profile.latitude) === 0 && Number(profile.longitude) === 0)
      ? `GPS (${Number(profile.latitude).toFixed(2)}, ${Number(profile.longitude).toFixed(2)})`
      : null);

  return (
    <AppLayout>
      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 pb-24 md:pb-8">

        <button
          type="button"
          onClick={() => navigate(ROUTES.DASHBOARD)}
          className="w-fit text-sm font-medium text-purple-600 hover:text-purple-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
        >
          <span className="sm:hidden">← Retour</span>
          <span className="hidden sm:inline">← Retour au dashboard</span>
        </button>

        <header className="rounded-2xl border border-purple-100 bg-white/80 px-4 py-4 shadow-sm backdrop-blur-sm">
          <div className="flex min-w-0 items-start justify-between gap-3 pr-16">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar className="h-14 w-14 border-2 border-purple-100">
                {photoUrl && <AvatarImage src={photoUrl} alt="" />}
                <AvatarFallback className="text-lg font-semibold">
                  {displayName[0]?.toUpperCase() || '?'}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-xs text-gray-500">Mon profil</p>
                <h1 className="truncate text-xl font-bold">
                  <span className="bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
                    {profile?.firstName} {profile?.lastName}
                    {profile?.age ? `, ${profile.age}` : ''}
                  </span>
                </h1>
                <p className="truncate text-xs text-gray-500">@{profile?.username}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500">
                  {profile?.isOnline && (
                    <span className="flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />
                      En ligne
                    </span>
                  )}
                  {displayLocation && (
                    <span className="flex items-center gap-1 truncate">
                      <IconMapPin className="h-3 w-3 shrink-0 text-purple-500" aria-hidden />
                      {displayLocation}
                    </span>
                  )}
                  <span className="flex items-center gap-1">
                    <IconStar className="h-3 w-3 shrink-0 text-amber-500" aria-hidden />
                    {fameRating.toFixed(1)}
                  </span>
                </div>
              </div>
            </div>
            {(saving || message) && (
              <div className="shrink-0 text-right">
                {saving ? (
                  <span className="text-xs text-purple-600">Sauvegarde...</span>
                ) : (
                  <span className="text-xs font-medium text-emerald-600">{message}</span>
                )}
              </div>
            )}
          </div>
        </header>

        {error && (
          <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">{error}</p>
        )}

        {profile?.completeness && !profile.completeness.isDiscoverReady && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-amber-900">
                Profil incomplet — {completenessPercent}%
              </p>
            </div>
            <div
              className="mb-2 h-1.5 overflow-hidden rounded-full bg-amber-200"
              role="progressbar"
              aria-valuenow={completenessPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="h-full rounded-full bg-amber-500" style={{ width: `${completenessPercent}%` }} />
            </div>
            <ul className="space-y-0.5 text-xs text-amber-800">
              {profile.completeness.missing.map((item) => (
                <li key={item}>• {item}</li>
              ))}
            </ul>
          </div>
        )}

        {profile?.completeness?.isDiscoverReady && (
          <p className="rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-2.5 text-sm text-emerald-700">
            Profil complet — visible dans Discover
          </p>
        )}

        <Section title={`Photos (${profile?.photos?.length ?? 0}/5)`}>
          {!profilePhoto && (
            <p className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              Ajoutez au moins une photo pour apparaître dans Discover.
            </p>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handlePhotoUpload}
            className="hidden"
          />
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {(profile?.photos || []).map((photo) => (
              <div key={photo.id} className="group relative aspect-square">
                <img
                  src={photo.url}
                  alt=""
                  className="h-full w-full rounded-xl border border-purple-100 object-cover"
                />
                {photo.isProfile && (
                  <span className="absolute left-1.5 top-1.5 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-medium text-white">
                    Profil
                  </span>
                )}
                <div className="absolute inset-0 flex items-center justify-center gap-1 rounded-xl bg-black/50 opacity-0 transition group-hover:opacity-100 group-focus-within:opacity-100">
                  {!photo.isProfile && (
                    <Button size="sm" className="h-7 px-2 text-xs" onClick={() => handleSetProfilePhoto(photo.id)}>
                      Profil
                    </Button>
                  )}
                  <Button size="sm" variant="destructive" className="h-7 px-2 text-xs" onClick={() => handleRemovePhoto(photo.id)}>
                    Suppr.
                  </Button>
                </div>
              </div>
            ))}
            {(profile?.photos?.length ?? 0) < 5 && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex aspect-square items-center justify-center rounded-xl border-2 border-dashed border-purple-200 bg-purple-50/50 text-purple-600 transition hover:border-purple-300 hover:bg-purple-50"
              >
                <span className="text-2xl leading-none">+</span>
              </button>
            )}
          </div>
        </Section>

        <Section title="Informations personnelles">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="firstName">Prénom</Label>
                <Input
                  id="firstName"
                  value={form.firstName}
                  onChange={(e) => handleFormChange('firstName', e.target.value)}
                  className="mt-1.5 border-purple-100 focus:border-purple-300"
                />
              </div>
              <div>
                <Label htmlFor="lastName">Nom</Label>
                <Input
                  id="lastName"
                  value={form.lastName}
                  onChange={(e) => handleFormChange('lastName', e.target.value)}
                  className="mt-1.5 border-purple-100 focus:border-purple-300"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={form.email}
                  onChange={(e) => handleFormChange('email', e.target.value)}
                  className="mt-1.5 border-purple-100 focus:border-purple-300"
                />
              </div>
              <div>
                <Label htmlFor="birthDate">Date de naissance</Label>
                <Input
                  id="birthDate"
                  type="date"
                  value={form.birthDate}
                  onChange={(e) => handleFormChange('birthDate', e.target.value)}
                  className="mt-1.5 border-purple-100 focus:border-purple-300"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Genre</Label>
                <Select
                  value={form.gender}
                  onValueChange={(v) => handleFormChange('gender', v)}
                  className="mt-1.5 w-full"
                >
                  <SelectItem value="">Non renseigné</SelectItem>
                  <SelectItem value="female">Femme</SelectItem>
                  <SelectItem value="male">Homme</SelectItem>
                  <SelectItem value="non-binary">Non-binaire</SelectItem>
                  <SelectItem value="other">Autre</SelectItem>
                </Select>
              </div>
              <div>
                <Label>Préférence</Label>
                <Select
                  value={form.sexualPreference}
                  onValueChange={(v) => handleFormChange('sexualPreference', v)}
                  className="mt-1.5 w-full"
                >
                  <SelectItem value="men">Hommes</SelectItem>
                  <SelectItem value="women">Femmes</SelectItem>
                  <SelectItem value="both">Les deux</SelectItem>
                  <SelectItem value="all">Tous</SelectItem>
                </Select>
              </div>
            </div>
          </div>
        </Section>

        <Section title="Localisation">
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="city">Ville</Label>
                <Input
                  id="city"
                  value={form.city}
                  onChange={(e) => handleFormChange('city', e.target.value)}
                  className="mt-1.5 border-purple-100 focus:border-purple-300"
                />
              </div>
              <div>
                <Label htmlFor="neighborhood">Quartier ou rue</Label>
                <Input
                  id="neighborhood"
                  value={form.neighborhood}
                  onChange={(e) => handleFormChange('neighborhood', e.target.value)}
                  placeholder="ex. Rue de la République (sans numéro)"
                  className="mt-1.5 border-purple-100 focus:border-purple-300"
                />
              </div>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleGpsLocation} disabled={locating}>
              {locating ? 'Localisation en cours...' : 'Utiliser ma position GPS'}
            </Button>
            <p className="text-xs text-gray-500">
              En activant le GPS, vous acceptez le partage de votre position pour le matching.
            </p>
            {profile?.locationConsent && profile?.latitude != null && (
              <p className="text-sm text-emerald-600">
                GPS activé{displayLocation ? ` — ${displayLocation}` : ''}
              </p>
            )}
            {profile?.locationConsent && profile?.latitude == null && (
              <p className="text-sm text-amber-600">
                GPS demandé mais position non enregistrée — recliquez sur le bouton GPS.
              </p>
            )}
            {!profile?.locationConsent && !displayLocation && (
              <p className="text-sm text-gray-500">Saisissez une ville ou activez le GPS.</p>
            )}
          </div>
        </Section>

        <Section title="Biographie">
          <Textarea
            value={form.biography}
            maxLength={500}
            onChange={(e) => handleFormChange('biography', e.target.value)}
            className="min-h-[120px] border-purple-100 focus:border-purple-300"
            placeholder="Parlez de vous..."
          />
          <p className="mt-2 text-xs text-gray-500">{form.biography.length}/500</p>
        </Section>

        <Section title="Centres d'intérêt">
          <div className="space-y-4">
            <ul className="flex flex-wrap gap-1.5">
              {(profile?.tags || []).map((tag) => (
                <li key={tag}>
                  <span className="inline-flex items-center rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-700">
                    #{tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(tag)}
                      className="ml-1.5 text-purple-400 hover:text-red-500"
                      aria-label={`Retirer ${tag}`}
                    >
                      ×
                    </button>
                  </span>
                </li>
              ))}
            </ul>
            <Separator className="bg-purple-50" />
            <div className="flex gap-2">
              <Input
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                placeholder="#tag"
                className="border-purple-100"
                onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
              />
              <Button type="button" size="sm" onClick={() => handleAddTag()}>Ajouter</Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_TAGS.filter((t) => !profile?.tags?.includes(t)).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => handleAddTag(tag)}
                  className="rounded-full border border-purple-200 bg-white px-2.5 py-0.5 text-xs text-purple-700 hover:bg-purple-50"
                >
                  #{tag}
                </button>
              ))}
            </div>
          </div>
        </Section>

      </main>
    </AppLayout>
  );
}
