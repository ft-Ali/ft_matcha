import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import PageHeader from '@/components/layout/PageHeader';
import {
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Label,
  Select,
  Slider,
  Switch,
  Tag,
} from '@/components/ui';
import { discoverApi } from '@/api/discover';
import { profileApi } from '@/api/profile';
import { forwardGeocode, reverseGeocode } from '@/utils/geocoding';
import { usersApi } from '@/api/users';
import { ROUTES } from '@/constants/routes';
import { persistDiscoverContext } from '@/utils/discoverQueue';

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Pertinence' },
  { value: 'distance', label: 'Distance' },
  { value: 'age', label: 'Âge' },
  { value: 'fame', label: 'Popularité' },
  { value: 'tags', label: 'Tags communs' },
];

const PAGE_SIZE = 24;

const DEFAULT_FILTERS = {
  ageRange: [18, 60],
  fameRatingRange: [0, 5],
  maxDistance: 50,
  selectedInterests: [],
  showOnlyOnline: false,
  sortBy: 'relevance',
};

function FilterSection({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-purple-50 last:border-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between py-3 text-left text-sm font-semibold text-gray-800"
      >
        {title}
        <span className="text-gray-400">{open ? '−' : '+'}</span>
      </button>
      {open && <div className="pb-4">{children}</div>}
    </div>
  );
}

function ProfileCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-purple-100 bg-white animate-pulse">
      <div className="aspect-[3/4] bg-purple-100" />
      <div className="space-y-2 p-4">
        <div className="h-4 w-2/3 rounded bg-purple-100" />
        <div className="h-3 w-1/2 rounded bg-purple-50" />
      </div>
    </div>
  );
}

function ProfileCard({ profile, onLike, onPass, onOpen, highlightTags = [], showGeo = true }) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-purple-100/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
      <div className="relative aspect-[3/4] overflow-hidden">
        <button
          type="button"
          onClick={() => onOpen(profile.id)}
          className="block h-full w-full"
        >
          <img
            src={profile.photoUrl || '/placeholder.svg'}
            alt={profile.displayName}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
          />
        </button>

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-gray-800 shadow-sm">
            ⭐ {profile.fameRating.toFixed(1)}
          </span>
          {profile.isOnline && (
            <span className="flex items-center gap-1 rounded-full bg-emerald-500 px-2.5 py-1 text-xs font-medium text-white shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
              En ligne
            </span>
          )}
        </div>

        {showGeo && profile.distance != null && (
          <span className="absolute right-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
            {profile.distance} km
          </span>
        )}

        <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
          <h3 className="text-lg font-bold leading-tight">
            {profile.displayName}
            {profile.age != null && <span className="font-normal opacity-90">, {profile.age}</span>}
          </h3>
          {showGeo && profile.locationLabel && (
            <p className="mt-0.5 truncate text-sm text-white/85">{profile.locationLabel}</p>
          )}
          {profile.commonTags > 0 && (
            <p className="mt-1 text-xs font-medium text-pink-200">
              {profile.commonTags} intérêt{profile.commonTags > 1 ? 's' : ''} en commun
            </p>
          )}
        </div>

        <div className="absolute bottom-4 right-4 flex gap-2 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
          <button
            type="button"
            onClick={() => onPass(profile.id)}
            aria-label="Passer"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 bg-white/90 text-lg shadow-lg backdrop-blur transition hover:scale-105 hover:bg-white"
          >
            ✕
          </button>
          <button
            type="button"
            onClick={() => onLike(profile.id)}
            aria-label="J'aime"
            className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-r from-pink-500 to-purple-600 text-lg text-white shadow-lg transition hover:scale-105"
          >
            ♥
          </button>
        </div>
      </div>

      <div className="p-3">
        {profile.tags.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1">
            {profile.tags.slice(0, 3).map((tag) => (
              <Tag
                key={tag}
                className={highlightTags.includes(tag) ? 'bg-purple-100 text-purple-700' : ''}
              >
                #{tag}
              </Tag>
            ))}
            {profile.tags.length > 3 && (
              <span className="text-xs text-gray-400">+{profile.tags.length - 3}</span>
            )}
          </div>
        )}

        <div className="flex gap-2 sm:hidden">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 border-gray-200"
            onClick={() => onPass(profile.id)}
          >
            Passer
          </Button>
          <Button
            size="sm"
            className="flex-1 bg-gradient-to-r from-pink-500 to-purple-600 text-white"
            onClick={() => onLike(profile.id)}
          >
            J&apos;aime
          </Button>
        </div>
      </div>
    </article>
  );
}

export default function DiscoverPage() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [profileLocation, setProfileLocation] = useState({
    label: '',
    latitude: null,
    longitude: null,
    status: 'idle',
  });
  const [searchCenter, setSearchCenter] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const [manualLocationInput, setManualLocationInput] = useState('');
  const [availableInterests, setAvailableInterests] = useState([]);
  const [profiles, setProfiles] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [likeMessage, setLikeMessage] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [searchByPosition, setSearchByPosition] = useState(true);

  const buildDiscoverParams = useCallback((pageToLoad, limit = PAGE_SIZE) => {
    const params = {
      ageMin: filters.ageRange[0],
      ageMax: filters.ageRange[1],
      fameMin: filters.fameRatingRange[0],
      fameMax: filters.fameRatingRange[1],
      maxDistance: filters.maxDistance,
      tags: filters.selectedInterests,
      sortBy: filters.sortBy,
      onlineOnly: filters.showOnlyOnline,
      useGps: searchByPosition,
      page: pageToLoad,
      limit,
    };
    if (searchByPosition && searchCenter) {
      params.refLatitude = searchCenter.latitude;
      params.refLongitude = searchCenter.longitude;
    }
    return params;
  }, [filters, searchByPosition, searchCenter]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.maxDistance !== DEFAULT_FILTERS.maxDistance) count += 1;
    if (filters.ageRange[0] !== 18 || filters.ageRange[1] !== 60) count += 1;
    if (filters.fameRatingRange[0] !== 0 || filters.fameRatingRange[1] !== 5) count += 1;
    if (filters.showOnlyOnline) count += 1;
    if (filters.selectedInterests.length > 0) count += 1;
    if (filters.sortBy !== 'relevance') count += 1;
    if (!searchByPosition) count += 1;
    if (searchCenter) count += 1;
    return count;
  }, [filters, searchByPosition, searchCenter]);

  const displayLocationLabel = searchCenter?.label
    || (searchByPosition ? profileLocation.label : '');

  const handlePass = (profileId) => {
    setProfiles((prev) => prev.filter((p) => p.id !== profileId));
    setTotal((prev) => Math.max(0, prev - 1));
  };

  const handleLike = async (profileId) => {
    setLikeMessage('');
    try {
      const result = await usersApi.like(profileId);
      setLikeMessage(result.isMatch ? '🎉 C\'est un match !' : 'Profil liké');
      setProfiles((prev) => prev.filter((p) => p.id !== profileId));
      setTotal((prev) => Math.max(0, prev - 1));
    } catch (err) {
      setError(err.message || 'Impossible de liker ce profil');
    }
  };

  const fetchProfiles = useCallback(async (pageToLoad = 1, append = false) => {
    if (append) setLoadingMore(true);
    else setLoading(true);
    setError('');
    try {
      const result = await discoverApi.search(buildDiscoverParams(pageToLoad));
      if (append) {
        setProfiles((prev) => {
          const ids = new Set(prev.map((p) => p.id));
          return [...prev, ...result.profiles.filter((p) => !ids.has(p.id))];
        });
      } else {
        setProfiles(result.profiles);
      }
      setTotal(result.total);
      setPage(pageToLoad);
    } catch (err) {
      setError(err.message || 'Impossible de charger les profils');
      if (!append) {
        setProfiles([]);
        setTotal(0);
        setPage(1);
      }
    } finally {
      if (append) setLoadingMore(false);
      else setLoading(false);
    }
  }, [buildDiscoverParams]);

  const hasMore = profiles.length < total;

  const loadMore = () => {
    if (!loadingMore && !loading && hasMore) {
      fetchProfiles(page + 1, true);
    }
  };

  useEffect(() => {
    profileApi.getTags().then((data) => {
      setAvailableInterests(data.tags.map((t) => t.name));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => fetchProfiles(1, false), 300);
    return () => clearTimeout(timer);
  }, [fetchProfiles]);

  const applyProfileLocation = useCallback((profile) => {
    const label = profile.locationLabel || '';
    let status = 'none';
    if (profile.locationConsent && profile.latitude != null) status = 'granted';
    else if (profile.city || profile.neighborhood) status = 'manual';
    setProfileLocation({
      label,
      latitude: profile.latitude,
      longitude: profile.longitude,
      status,
    });
  }, []);

  useEffect(() => {
    profileApi.getMe()
      .then(({ profile }) => applyProfileLocation(profile))
      .catch(() => setProfileLocation((prev) => ({ ...prev, status: 'none' })))
      .finally(() => setIsLoadingProfile(false));
  }, [applyProfileLocation]);

  const saveGpsLocation = async (latitude, longitude) => {
    const geo = await reverseGeocode(latitude, longitude);
    const { profile } = await profileApi.updateLocation({
      latitude,
      longitude,
      city: geo.city || '',
      neighborhood: geo.neighborhood || '',
      locationConsent: true,
    });
    applyProfileLocation(profile);
    setSearchCenter(null);
    fetchProfiles(1, false);
  };

  const requestLocationPermission = () => {
    setIsLoadingLocation(true);
    setError('');
    if (!navigator.geolocation) {
      setProfileLocation((prev) => ({ ...prev, status: 'unavailable' }));
      setIsLoadingLocation(false);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          await saveGpsLocation(position.coords.latitude, position.coords.longitude);
        } catch (err) {
          setError(err.message || 'Impossible d\'enregistrer la position GPS');
        } finally {
          setIsLoadingLocation(false);
        }
      },
      () => {
        setProfileLocation((prev) => ({ ...prev, status: 'denied' }));
        setError('Accès GPS refusé. Saisissez une adresse de recherche ou modifiez votre profil.');
        setIsLoadingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };

  const handleManualLocationSearch = async () => {
    if (!manualLocationInput.trim()) return;
    try {
      const geo = await forwardGeocode(manualLocationInput.trim());
      if (geo.latitude == null || geo.longitude == null) {
        setError('Adresse introuvable. Essayez une ville ou un quartier.');
        return;
      }
      const label = [geo.neighborhood, geo.city].filter(Boolean).join(', ')
        || manualLocationInput.trim();
      setSearchCenter({
        label,
        latitude: geo.latitude,
        longitude: geo.longitude,
      });
      setManualLocationInput('');
      setError('');
    } catch (err) {
      setError(err.message || 'Impossible de rechercher à cette adresse');
    }
  };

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

  const resetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setSearchByPosition(true);
    setSearchCenter(null);
  };

  const handleSearchByPositionToggle = (enabled) => {
    setSearchByPosition(enabled);
    if (!enabled && filters.sortBy === 'distance') {
      setFilters((prev) => ({ ...prev, sortBy: 'relevance' }));
    }
  };

  const filtersPanel = (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="shrink-0 flex items-center justify-between border-b border-purple-50 px-4 py-3 lg:px-5">
        <h2 className="font-semibold text-gray-800">Filtres</h2>
        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-purple-600 hover:text-purple-800"
          >
            Réinitialiser
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-4 py-1 lg:px-5">
        <FilterSection title="Localisation">
          {isLoadingProfile ? (
            <p className="text-sm text-gray-500">Chargement…</p>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-purple-100 bg-white px-3 py-2.5">
                <div>
                  <p className="text-sm font-medium text-gray-800">Filtrer par distance</p>
                  <p className="text-xs text-gray-500">
                    {searchByPosition ? 'Tri et rayon selon votre position' : 'Tous les profils (sans distance)'}
                  </p>
                </div>
                <Switch
                  checked={searchByPosition}
                  onCheckedChange={handleSearchByPositionToggle}
                />
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-purple-50/80 p-3 text-sm">
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                    searchByPosition && (searchCenter || profileLocation.latitude != null)
                      ? 'bg-emerald-500'
                      : 'bg-gray-300'
                  }`}
                />
                <div>
                  <p className="font-medium text-gray-800">
                    {searchByPosition
                      ? (displayLocationLabel || 'Aucune localisation définie')
                      : 'Exploration globale'}
                  </p>
                  <p className="text-xs text-gray-500">
                    {searchByPosition && searchCenter
                      ? 'Recherche temporaire — votre profil n\'est pas modifié'
                      : searchByPosition && profileLocation.status === 'granted'
                        ? 'Ma position GPS (profil)'
                        : searchByPosition && profileLocation.status === 'manual'
                          ? 'Ma ville (profil) — distance approximative'
                          : searchByPosition
                            ? 'Activez le GPS ou recherchez une adresse'
                            : 'Ville et distances masquées'}
                  </p>
                </div>
              </div>
              {searchByPosition && searchCenter && (
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => setSearchCenter(null)}
                >
                  Revenir à ma position profil
                </Button>
              )}
              {searchByPosition && profileLocation.status !== 'granted' && !searchCenter && (
                <div className="space-y-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={requestLocationPermission}
                    disabled={isLoadingLocation || profileLocation.status === 'unavailable'}
                  >
                    {isLoadingLocation ? 'Localisation en cours…' : 'Activer le GPS'}
                  </Button>
                  <p className="text-xs text-gray-500">
                    En activant le GPS, vous acceptez le partage de votre position pour le matching.
                  </p>
                </div>
              )}
              {searchByPosition && (
              <div className="space-y-2">
                <Input
                  value={manualLocationInput}
                  onChange={(e) => setManualLocationInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleManualLocationSearch()}
                  placeholder="Rue, quartier ou ville"
                  className="w-full border-purple-200 text-sm"
                />
                <Button
                  size="sm"
                  className="w-full"
                  onClick={handleManualLocationSearch}
                  disabled={!manualLocationInput.trim()}
                >
                  Rechercher ici
                </Button>
              </div>
              )}
            </div>
          )}
        </FilterSection>

        <FilterSection title={`Distance · ${searchByPosition ? `${filters.maxDistance} km` : 'désactivée'}`}>
          <Slider
            value={[filters.maxDistance]}
            onValueChange={(value) => handleFilterChange('maxDistance', value[0])}
            max={100}
            min={1}
            step={1}
            disabled={!searchByPosition}
            className={!searchByPosition ? 'opacity-40' : ''}
          />
          {!searchByPosition && (
            <p className="mt-2 text-xs text-gray-500">
              Activez la recherche par position pour filtrer par rayon.
            </p>
          )}
          <div className="mt-1 flex justify-between text-xs text-gray-400">
            <span>1 km</span>
            <span>100 km</span>
          </div>
        </FilterSection>

        <FilterSection title="Âge">
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={18}
              max={filters.ageRange[1]}
              value={filters.ageRange[0]}
              onChange={(e) => handleFilterChange('ageRange', [
                Math.min(Number(e.target.value) || 18, filters.ageRange[1]),
                filters.ageRange[1],
              ])}
              className="border-purple-200"
            />
            <span className="text-gray-400">—</span>
            <Input
              type="number"
              min={filters.ageRange[0]}
              max={99}
              value={filters.ageRange[1]}
              onChange={(e) => handleFilterChange('ageRange', [
                filters.ageRange[0],
                Math.max(Number(e.target.value) || 60, filters.ageRange[0]),
              ])}
              className="border-purple-200"
            />
          </div>
        </FilterSection>

        <FilterSection title="Popularité" defaultOpen={false}>
          <div className="flex items-center gap-2">
            <Input
              type="number"
              min={0}
              max={5}
              step={0.5}
              value={filters.fameRatingRange[0]}
              onChange={(e) => handleFilterChange('fameRatingRange', [
                Number(e.target.value) || 0,
                filters.fameRatingRange[1],
              ])}
              className="border-purple-200"
            />
            <span className="text-gray-400">—</span>
            <Input
              type="number"
              min={0}
              max={5}
              step={0.5}
              value={filters.fameRatingRange[1]}
              onChange={(e) => handleFilterChange('fameRatingRange', [
                filters.fameRatingRange[0],
                Number(e.target.value) || 5,
              ])}
              className="border-purple-200"
            />
          </div>
        </FilterSection>

        <FilterSection title="Intérêts" defaultOpen={false}>
          <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">
            {availableInterests.map((interest) => {
              const selected = filters.selectedInterests.includes(interest);
              return (
                <button
                  key={interest}
                  type="button"
                  onClick={() => handleInterestToggle(interest)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium transition ${
                    selected
                      ? 'bg-purple-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-purple-50'
                  }`}
                >
                  #{interest}
                </button>
              );
            })}
          </div>
        </FilterSection>

        <FilterSection title="Options" defaultOpen={false}>
          <div className="flex items-center justify-between">
            <Label className="text-sm text-gray-700">En ligne uniquement</Label>
            <Switch
              checked={filters.showOnlyOnline}
              onCheckedChange={(checked) => handleFilterChange('showOnlyOnline', checked)}
            />
          </div>
        </FilterSection>
      </div>

      <div className="border-t border-purple-50 p-4 lg:hidden">
        <Button
          className="w-full bg-gradient-to-r from-pink-500 to-purple-600 text-white"
          onClick={() => setShowFilters(false)}
        >
          Voir {loading ? '…' : total} profil{total > 1 ? 's' : ''}
        </Button>
      </div>
    </div>
  );

  return (
    <AppLayout>
      <PageHeader
        title="Découvrir"
        subtitle="Trouvez des profils compatibles près de chez vous"
        maxWidth="max-w-7xl"
      />

      <div className="sticky top-[73px] z-30 border-b border-purple-100/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span className="truncate rounded-full bg-purple-50 px-3 py-1.5 text-sm text-gray-700">
              {searchByPosition ? `📍 ${displayLocationLabel || 'Localisation…'}` : '🌍 Mode global'}
            </span>
            <Badge className="shrink-0 bg-purple-100 text-purple-700">
              {loading ? '…' : `${profiles.length} / ${total}`}
            </Badge>
          </div>

          <Select
            value={filters.sortBy}
            onChange={(e) => handleFilterChange('sortBy', e.target.value)}
            className="h-9 rounded-full border-purple-200 bg-white text-sm"
          >
            {SORT_OPTIONS.filter((opt) => searchByPosition || opt.value !== 'distance').map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </Select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowFilters(true)}
            className="relative border-purple-200 lg:hidden"
          >
            Filtres
            {activeFilterCount > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-pink-500 text-[10px] text-white">
                {activeFilterCount}
              </span>
            )}
          </Button>
        </div>

        {filters.selectedInterests.length > 0 && (
          <div className="mx-auto flex max-w-7xl flex-wrap gap-1.5 px-4 pb-3">
            {filters.selectedInterests.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => handleInterestToggle(tag)}
                className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-700"
              >
                #{tag} ×
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6">
        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {likeMessage && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {likeMessage}
          </div>
        )}

        <div className="flex gap-6">
          <aside className="hidden w-80 shrink-0 lg:block lg:self-start">
            <Card className="sticky top-32 flex max-h-[calc(100dvh-8.5rem)] flex-col overflow-hidden border-purple-100 bg-white/80 shadow-sm backdrop-blur-sm">
              <CardContent className="flex min-h-0 flex-1 flex-col p-0">{filtersPanel}</CardContent>
            </Card>
          </aside>

          <main className="min-w-0 flex-1">
            {loading ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <ProfileCardSkeleton key={i} />
                ))}
              </div>
            ) : profiles.length > 0 ? (
              <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {profiles.map((profile) => (
                    <ProfileCard
                      key={profile.id}
                      profile={profile}
                      onLike={handleLike}
                      onPass={handlePass}
                      onOpen={(profileId) => {
                        const queue = profiles.map((p) => p.id);
                        const context = {
                          total,
                          discoverParams: buildDiscoverParams(1),
                          nextPage: page + 1,
                        };
                        persistDiscoverContext(queue, context);
                        navigate(ROUTES.USER_PROFILE.replace(':id', profileId), {
                          state: { queue, ...context },
                        });
                      }}
                      highlightTags={filters.selectedInterests}
                      showGeo={searchByPosition}
                    />
                  ))}
                </div>
                {hasMore && (
                  <div className="mt-8 flex justify-center">
                    <Button
                      variant="outline"
                      onClick={loadMore}
                      disabled={loadingMore}
                      className="rounded-xl border-purple-200 px-8 text-purple-700 hover:bg-purple-50"
                    >
                      {loadingMore ? 'Chargement…' : `Voir plus (${profiles.length} / ${total})`}
                    </Button>
                  </div>
                )}
              </>
            ) : (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-purple-200 bg-white/60 px-6 py-16 text-center">
                <span className="mb-4 text-5xl">🔍</span>
                <h3 className="mb-2 text-xl font-semibold text-gray-800">Aucun profil pour ces critères</h3>
                <p className="mb-6 max-w-md text-sm text-gray-500">
                  Élargissez la distance ou les tranches d&apos;âge, ou vérifiez que votre profil est complet.
                </p>
                <Button
                  onClick={resetFilters}
                  className="bg-gradient-to-r from-pink-500 to-purple-600 text-white"
                >
                  Réinitialiser les filtres
                </Button>
              </div>
            )}
          </main>
        </div>
      </div>

      {showFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowFilters(false)}
            aria-label="Fermer les filtres"
          />
          <div className="absolute bottom-0 left-0 right-0 flex max-h-[85vh] flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl">
            {filtersPanel}
          </div>
        </div>
      )}
    </AppLayout>
  );
}
