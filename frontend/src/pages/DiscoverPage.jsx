import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Separator,
  Slider,
  Switch,
} from '@/components/ui';
import { discoverApi } from '@/api/discover';
import { profileApi } from '@/api/profile';
import { reverseGeocode } from '@/utils/geocoding';
import { usersApi } from '@/api/users';

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Pertinence' },
  { value: 'distance', label: 'Distance' },
  { value: 'age', label: 'Âge' },
  { value: 'fame', label: 'Fame rating' },
  { value: 'tags', label: 'Tags en commun' },
];

export default function DiscoverPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({
    ageRange: [18, 60],
    fameRatingRange: [0, 5],
    maxDistance: 50,
    selectedInterests: [],
    showOnlyOnline: false,
    sortBy: 'relevance',
  });
  const [locationLabel, setLocationLabel] = useState('');
  const [locationStatus, setLocationStatus] = useState('loading');
  const [isLoadingLocation, setIsLoadingLocation] = useState(true);
  const [manualLocationInput, setManualLocationInput] = useState('');
  const [showLocationSettings, setShowLocationSettings] = useState(false);
  const [availableInterests, setAvailableInterests] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [likeMessage, setLikeMessage] = useState('');

  const handlePass = (profileId) => {
    setProfiles((prev) => prev.filter((p) => p.id !== profileId));
    setTotal((prev) => Math.max(0, prev - 1));
  };

  const handleLike = async (profileId) => {
    setLikeMessage('');
    try {
      const result = await usersApi.like(profileId);
      setLikeMessage(result.isMatch ? '🎉 Match !' : 'Profil liké');
      setProfiles((prev) => prev.filter((p) => p.id !== profileId));
      setTotal((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setError(err.message || 'Impossible de liker ce profil');
    }
  };

  const goToProfile = (profileId) => {
    navigate(`/users/${profileId}`);
  };

  const fetchProfiles = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await discoverApi.search({
        ageMin: filters.ageRange[0],
        ageMax: filters.ageRange[1],
        fameMin: filters.fameRatingRange[0],
        fameMax: filters.fameRatingRange[1],
        maxDistance: filters.maxDistance,
        tags: filters.selectedInterests,
        sortBy: filters.sortBy,
        onlineOnly: filters.showOnlyOnline,
      });
      setProfiles(result.profiles);
      setTotal(result.total);
      if (result.viewerLocation?.label) {
        setLocationLabel(result.viewerLocation.label);
      }
    } catch (err) {
      setError(err.message || 'Impossible de charger les profils');
      setProfiles([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    profileApi.getTags().then((data) => {
      setAvailableInterests(data.tags.map((t) => t.name));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchProfiles, 300);
    return () => clearTimeout(timer);
  }, [fetchProfiles]);

  useEffect(() => {
    const detectLocation = () => {
      setIsLoadingLocation(true);
      if (!navigator.geolocation) {
        setLocationStatus('unavailable');
        setIsLoadingLocation(false);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          setLocationStatus('granted');
          try {
            const { latitude, longitude } = position.coords;
            const geo = await reverseGeocode(latitude, longitude);
            const { profile } = await profileApi.updateLocation({
              latitude,
              longitude,
              city: geo.city || '',
              neighborhood: geo.neighborhood || '',
              locationConsent: true,
            });
            setLocationLabel(profile.locationLabel || 'Position GPS enregistrée');
            fetchProfiles();
          } catch {
            setLocationLabel('Position GPS détectée');
          }
          setIsLoadingLocation(false);
        },
        () => {
          setLocationStatus('denied');
          setIsLoadingLocation(false);
        },
      );
    };

    detectLocation();
  }, []);

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleInterestToggle = (interest) => {
    setFilters((prev) => ({
      ...prev,
      selectedInterests: prev.selectedInterests.includes(interest)
        ? prev.selectedInterests.filter((i) => i !== interest)
        : [...prev.selectedInterests, interest],
    }));
  };

  const handleManualLocationUpdate = async () => {
    if (!manualLocationInput.trim()) return;
    try {
      const { profile } = await profileApi.updateLocation({
        city: manualLocationInput.trim(),
        locationConsent: false,
      });
      setLocationLabel(profile.locationLabel || manualLocationInput.trim());
      setManualLocationInput('');
      setShowLocationSettings(false);
      fetchProfiles();
    } catch (err) {
      setError(err.message || 'Impossible de mettre à jour la localisation');
    }
  };

  const requestLocationPermission = () => {
    setIsLoadingLocation(true);
    setLocationStatus('detecting');
    if (!navigator.geolocation) {
      setLocationStatus('unavailable');
      setIsLoadingLocation(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        setLocationStatus('granted');
        try {
          const { latitude, longitude } = position.coords;
          const geo = await reverseGeocode(latitude, longitude);
          const { profile } = await profileApi.updateLocation({
            latitude,
            longitude,
            city: geo.city || '',
            neighborhood: geo.neighborhood || '',
            locationConsent: true,
          });
          setLocationLabel(profile.locationLabel || 'Position GPS enregistrée');
          fetchProfiles();
        } catch {
          setLocationLabel('Position GPS détectée');
        }
        setIsLoadingLocation(false);
      },
      () => {
        setLocationStatus('denied');
        setIsLoadingLocation(false);
      },
    );
  };

  const resetFilters = () => {
    setFilters({
      ageRange: [18, 60],
      fameRatingRange: [0, 5],
      maxDistance: 100,
      selectedInterests: [],
      showOnlyOnline: false,
      sortBy: 'relevance',
    });
  };

  return (
    <AppLayout>
      <PageHeader
        title="Découvrir"
        subtitle="Suggestions intelligentes selon vos intérêts, votre localisation et votre profil"
        maxWidth="max-w-7xl"
      >
        <div className="flex items-center space-x-3">
          <Badge variant="secondary" className="bg-purple-100 text-purple-700">
            {loading ? '...' : `${total} profil${total > 1 ? 's' : ''}`}
          </Badge>
          <Button
            variant="outline"
            onClick={() => setShowLocationSettings(!showLocationSettings)}
            className="border-purple-300 text-purple-600 hover:bg-purple-50"
          >
            📍 Localisation
          </Button>
        </div>
      </PageHeader>

      <div className="mx-auto max-w-7xl px-4 py-8">
        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}
        {likeMessage && (
          <div className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{likeMessage}</div>
        )}

        <div className="grid gap-8 lg:grid-cols-4">
          <div className="space-y-6 lg:col-span-1">
            <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-gray-800">
                  <span className="text-xl">📍</span>
                  <span>Localisation</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {isLoadingLocation ? (
                  <div className="py-4 text-center">
                    <div className="mx-auto mb-2 h-6 w-6 animate-spin rounded-full border-2 border-purple-500 border-t-transparent"></div>
                    <p className="text-sm text-gray-600">Détection en cours...</p>
                  </div>
                ) : (
                  <>
                    <div className="text-sm">
                      <div className="mb-2 flex items-center space-x-2">
                        <span
                          className={`h-2 w-2 rounded-full ${
                            locationStatus === 'granted'
                              ? 'bg-green-500'
                              : locationStatus === 'denied'
                                ? 'bg-red-500'
                                : 'bg-yellow-500'
                          }`}
                        />
                        <span className="font-medium">
                          {locationStatus === 'granted'
                            ? 'GPS activé'
                            : locationStatus === 'denied'
                              ? 'GPS désactivé'
                              : 'Localisation manuelle'}
                        </span>
                      </div>
                      <p className="text-gray-600">
                        {locationLabel || 'Définissez votre ville dans votre profil ou activez le GPS'}
                      </p>
                    </div>

                    {locationStatus !== 'granted' && (
                      <Button
                        onClick={requestLocationPermission}
                        variant="outline"
                        size="sm"
                        className="w-full border-green-300 bg-transparent text-green-600 hover:bg-green-50"
                      >
                        🎯 Activer le GPS
                      </Button>
                    )}

                    {showLocationSettings && (
                      <div className="space-y-3 border-t border-purple-100 pt-3">
                        <Label className="text-sm font-medium">Ville ou quartier</Label>
                        <div className="flex space-x-2">
                          <Input
                            value={manualLocationInput}
                            onChange={(e) => setManualLocationInput(e.target.value)}
                            placeholder="Ex: Paris, Belleville..."
                            className="border-purple-200 text-sm"
                          />
                          <Button onClick={handleManualLocationUpdate} size="sm">
                            ✓
                          </Button>
                        </div>
                      </div>
                    )}
                  </>
                )}

                <div>
                  <Label className="font-medium text-gray-700">Distance maximale</Label>
                  <div className="mt-3 px-2">
                    <Slider
                      value={[filters.maxDistance]}
                      onValueChange={(value) => handleFilterChange('maxDistance', value[0])}
                      max={100}
                      min={1}
                      step={1}
                      className="w-full"
                    />
                    <div className="mt-2 flex justify-between text-sm text-gray-600">
                      <span>1 km</span>
                      <span className="font-medium">{filters.maxDistance} km</span>
                      <span>100 km</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-gray-800">
                  <span className="text-xl">🔀</span>
                  <span>Tri</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Select
                  value={filters.sortBy}
                  onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </Select>
              </CardContent>
            </Card>

            <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-gray-800">
                  <span className="text-xl">🎂</span>
                  <span>Âge</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mt-3 px-2">
                  <Slider
                    value={filters.ageRange}
                    onValueChange={(value) => handleFilterChange('ageRange', value)}
                    max={60}
                    min={18}
                    step={1}
                    className="w-full"
                  />
                  <div className="mt-2 flex justify-between text-sm text-gray-600">
                    <span>18 ans</span>
                    <span className="font-medium">
                      {filters.ageRange[0]} - {filters.ageRange[1]} ans
                    </span>
                    <span>60 ans</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-gray-800">
                  <span className="text-xl">⭐</span>
                  <span>Fame Rating</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="mt-3 px-2">
                  <Slider
                    value={filters.fameRatingRange}
                    onValueChange={(value) => handleFilterChange('fameRatingRange', value)}
                    max={5}
                    min={0}
                    step={0.5}
                    className="w-full"
                  />
                  <div className="mt-2 flex justify-between text-sm text-gray-600">
                    <span>0 ⭐</span>
                    <span className="font-medium">
                      {filters.fameRatingRange[0].toFixed(1)} - {filters.fameRatingRange[1].toFixed(1)} ⭐
                    </span>
                    <span>5 ⭐</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-gray-800">
                  <span className="text-xl">🏷️</span>
                  <span>Intérêts</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {filters.selectedInterests.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {filters.selectedInterests.map((interest) => (
                        <Badge
                          key={interest}
                          className="cursor-pointer bg-gradient-to-r from-pink-500 to-purple-600 text-white"
                          onClick={() => handleInterestToggle(interest)}
                        >
                          #{interest} ×
                        </Badge>
                      ))}
                    </div>
                  )}

                  {availableInterests.length > 0 && (
                    <>
                      <Separator />
                      <div className="flex max-h-32 flex-wrap gap-2 overflow-y-auto">
                        {availableInterests
                          .filter((interest) => !filters.selectedInterests.includes(interest))
                          .map((interest) => (
                            <button
                              key={interest}
                              type="button"
                              onClick={() => handleInterestToggle(interest)}
                              className="rounded-full border border-purple-200 px-3 py-1 text-sm transition-colors hover:border-purple-300 hover:bg-purple-50"
                            >
                              #{interest}
                            </button>
                          ))}
                      </div>
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2 text-gray-800">
                  <span className="text-xl">⚙️</span>
                  <span>Options</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <Label className="font-medium text-gray-700">Uniquement en ligne</Label>
                  <Switch
                    checked={filters.showOnlyOnline}
                    onCheckedChange={(checked) => handleFilterChange('showOnlyOnline', checked)}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-3">
            {loading ? (
              <div className="flex justify-center py-20">
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
              </div>
            ) : profiles.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                {profiles.map((profile) => (
                  <Card
                    key={profile.id}
                    className="group overflow-hidden border-purple-100 bg-white/60 backdrop-blur-sm transition-all duration-300 hover:-translate-y-2 hover:shadow-xl"
                  >
                    <CardContent className="p-0">
                      <div
                        className="relative cursor-pointer"
                        onClick={() => goToProfile(profile.id)}
                        onKeyDown={(e) => e.key === 'Enter' && goToProfile(profile.id)}
                        role="button"
                        tabIndex={0}
                      >
                        <img
                          src={profile.photoUrl || '/placeholder.svg'}
                          alt={profile.displayName}
                          className="h-64 w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />

                        {profile.isOnline && (
                          <div className="absolute right-3 top-3 flex items-center space-x-1 rounded-full bg-green-500 px-2 py-1 text-xs text-white">
                            <div className="h-2 w-2 animate-pulse rounded-full bg-white" />
                            <span>En ligne</span>
                          </div>
                        )}

                        <div className="absolute left-3 top-3 flex items-center space-x-1 rounded-full bg-white/90 px-2 py-1 backdrop-blur-sm">
                          <span className="text-yellow-500">⭐</span>
                          <span className="text-sm font-bold text-gray-800">
                            {profile.fameRating.toFixed(1)}
                          </span>
                        </div>

                        {profile.distance != null && (
                          <div className="absolute bottom-3 right-3 rounded-full bg-black/50 px-2 py-1 text-xs text-white">
                            📍 {profile.distance} km
                          </div>
                        )}

                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                        <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                          <h3 className="mb-1 text-xl font-bold">
                            {profile.displayName}{profile.age != null ? `, ${profile.age}` : ''}
                          </h3>
                          {profile.locationLabel && (
                            <p className="mb-2 text-sm opacity-90">📍 {profile.locationLabel}</p>
                          )}
                          <p className="text-xs opacity-75">{profile.lastActive}</p>
                        </div>
                      </div>

                      <div className="p-4">
                        {profile.commonTags > 0 && (
                          <p className="mb-2 text-xs font-medium text-purple-600">
                            {profile.commonTags} tag{profile.commonTags > 1 ? 's' : ''} en commun
                          </p>
                        )}

                        <div className="mb-4 flex flex-wrap gap-1">
                          {profile.tags.slice(0, 4).map((tag) => (
                            <Badge
                              key={tag}
                              className={`text-xs ${
                                filters.selectedInterests.includes(tag)
                                  ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white'
                                  : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              #{tag}
                            </Badge>
                          ))}
                          {profile.tags.length > 4 && (
                            <Badge variant="secondary" className="text-xs">
                              +{profile.tags.length - 4}
                            </Badge>
                          )}
                        </div>

                        <div className="flex space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 border-gray-300 bg-transparent text-gray-600 hover:bg-gray-50"
                            onClick={() => handlePass(profile.id)}
                          >
                            👎 Passer
                          </Button>
                          <Button
                            size="sm"
                            className="flex-1 bg-gradient-to-r from-pink-500 to-purple-600 text-white hover:from-pink-600 hover:to-purple-700"
                            onClick={() => handleLike(profile.id)}
                          >
                            ❤️ J&apos;aime
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
                <CardContent className="py-12 text-center">
                  <div className="mb-4 text-6xl">🔍</div>
                  <h3 className="mb-2 text-xl font-semibold text-gray-800">Aucun profil trouvé</h3>
                  <p className="mb-6 text-gray-600">
                    Les profils affichés doivent être vérifiés, complets (genre, photo, date de naissance)
                    et compatibles avec vos préférences. Les profils déjà likés sont exclus.
                    Lancez le seed backend si la base est vide.
                  </p>
                  <Button
                    onClick={resetFilters}
                    className="bg-gradient-to-r from-pink-500 to-purple-600 text-white"
                  >
                    Réinitialiser les filtres
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
