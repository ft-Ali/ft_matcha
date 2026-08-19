import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import {
  Button,
  Label,
  Textarea,
} from '@/components/ui';
import {
  IconChevronRight,
  IconHeart,
  IconMapPin,
  IconMessage,
  IconSparkles,
  IconStar,
} from '@/components/icons/Icons';
import { usersApi } from '@/api/users';
import { discoverApi } from '@/api/discover';
import { ROUTES } from '@/constants/routes';
import { persistDiscoverContext, readDiscoverContext } from '@/utils/discoverQueue';

function formatLastSeen(isOnline, lastSeen) {
  if (isOnline) return 'En ligne';
  if (!lastSeen) return 'Hors ligne';
  const diffMs = Date.now() - new Date(lastSeen).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 60) return `Vu il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Vu il y a ${hours}h`;
  return `Vu il y a ${Math.floor(hours / 24)}j`;
}

function ProfileSkeleton() {
  return (
    <div className="mx-auto max-w-md animate-pulse px-4 py-6" aria-busy="true">
      <div className="aspect-[3/4] rounded-2xl bg-purple-100" />
    </div>
  );
}

export default function UserProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [queue, setQueue] = useState([]);
  const [queueMeta, setQueueMeta] = useState({ total: 0, discoverParams: null, nextPage: 2 });
  const [profile, setProfile] = useState(null);
  const [relationship, setRelationship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [activePhotoId, setActivePhotoId] = useState(null);

  useEffect(() => {
    setActivePhotoId(null);
  }, [id]);

  useEffect(() => {
    const state = location.state;
    if (state?.queue?.length) {
      const meta = {
        total: state.total ?? state.queue.length,
        discoverParams: state.discoverParams ?? null,
        nextPage: state.nextPage ?? 2,
        viewedCount: state.viewedCount,
      };
      setQueue(state.queue);
      setQueueMeta(meta);
      persistDiscoverContext(state.queue, meta);
      return;
    }
    const { queue: storedQueue, meta } = readDiscoverContext();
    setQueue(storedQueue);
    if (meta) setQueueMeta(meta);
  }, [location.state]);

  const currentId = Number(id);
  const currentIndex = useMemo(
    () => queue.findIndex((qid) => Number(qid) === currentId),
    [queue, currentId],
  );
  const displayTotal = queueMeta.total || queue.length;
  const displayPosition = queueMeta.viewedCount ?? (currentIndex >= 0 ? currentIndex + 1 : 1);
  const hasPrev = currentIndex > 0;
  const hasNextInQueue = currentIndex >= 0 && currentIndex < queue.length - 1;
  const hasMoreToFetch = queueMeta.total > queue.length && queueMeta.discoverParams;
  const hasNext = hasNextInQueue || hasMoreToFetch;
  const hasCarousel = currentIndex >= 0 && displayTotal > 1;

  const goToProfile = useCallback((
    targetId,
    nextQueue = queue,
    nextMeta = queueMeta,
    options = {},
  ) => {
    const meta = options.keepViewedCount
      ? nextMeta
      : { ...nextMeta, viewedCount: undefined };
    navigate(ROUTES.USER_PROFILE.replace(':id', targetId), {
      state: {
        queue: nextQueue,
        total: meta.total,
        discoverParams: meta.discoverParams,
        nextPage: meta.nextPage,
        viewedCount: meta.viewedCount,
      },
    });
  }, [navigate, queue, queueMeta]);

  const appendQueue = useCallback(async (baseQueue = queue, baseMeta = queueMeta) => {
    if (!baseMeta.discoverParams || baseQueue.length >= baseMeta.total) return null;
    setLoadingMore(true);
    try {
      const result = await discoverApi.search({
        ...baseMeta.discoverParams,
        page: baseMeta.nextPage,
      });
      const existing = new Set(baseQueue.map(Number));
      const newIds = result.profiles.map((p) => p.id).filter((pid) => !existing.has(pid));
      if (newIds.length === 0) return null;
      const newQueue = [...baseQueue, ...newIds];
      const newMeta = {
        total: result.total,
        discoverParams: baseMeta.discoverParams,
        nextPage: baseMeta.nextPage + 1,
        viewedCount: baseMeta.viewedCount,
      };
      setQueue(newQueue);
      setQueueMeta(newMeta);
      persistDiscoverContext(newQueue, newMeta);
      return { newQueue, newMeta };
    } catch {
      return null;
    } finally {
      setLoadingMore(false);
    }
  }, [queue, queueMeta]);

  const advanceAfterRemovingCurrent = useCallback(async () => {
    const current = Number(id);
    const newQueue = queue.filter((qid) => Number(qid) !== current);
    const newMeta = {
      ...queueMeta,
      total: Math.max(0, queueMeta.total - 1),
      viewedCount: (queueMeta.viewedCount ?? currentIndex + 1) + 1,
    };

    if (currentIndex < 0) {
      navigate(ROUTES.DISCOVER);
      return;
    }

    if (newQueue.length > currentIndex) {
      goToProfile(newQueue[currentIndex], newQueue, newMeta, { keepViewedCount: true });
      return;
    }

    if (newMeta.total > newQueue.length && newMeta.discoverParams) {
      const appended = await appendQueue(newQueue, newMeta);
      if (appended && appended.newQueue.length > currentIndex) {
        goToProfile(
          appended.newQueue[currentIndex],
          appended.newQueue,
          { ...appended.newMeta, viewedCount: newMeta.viewedCount },
          { keepViewedCount: true },
        );
        return;
      }
    }

    navigate(ROUTES.DISCOVER);
  }, [
    id,
    queue,
    queueMeta,
    currentIndex,
    goToProfile,
    navigate,
    appendQueue,
  ]);

  const goToPrev = useCallback(() => {
    if (hasPrev) goToProfile(queue[currentIndex - 1]);
  }, [hasPrev, goToProfile, queue, currentIndex]);

  const goToNext = useCallback(async () => {
    if (hasNextInQueue) {
      goToProfile(queue[currentIndex + 1]);
      return;
    }
    if (hasMoreToFetch) {
      const appended = await appendQueue();
      if (appended) {
        goToProfile(appended.newQueue[currentIndex + 1], appended.newQueue, appended.newMeta);
      }
    }
  }, [hasNextInQueue, hasMoreToFetch, goToProfile, queue, currentIndex, appendQueue]);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    setShowReport(false);
    try {
      const data = await usersApi.getProfile(id);
      setProfile(data.profile);
      setRelationship(data.relationship);
    } catch (err) {
      setError(err.message || 'Profil introuvable');
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (!hasCarousel) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'ArrowLeft') goToPrev();
      if (event.key === 'ArrowRight') goToNext();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hasCarousel, goToPrev, goToNext]);

  const handleLike = async () => {
    setActionLoading(true);
    setMessage('');
    setError('');
    try {
      const result = await usersApi.like(id);
      setMessage(result.isMatch ? 'C\'est un match !' : 'Profil liké');
      setRelationship((prev) => ({
        ...prev,
        hasLiked: true,
        isMatch: result.isMatch,
      }));
      setTimeout(() => setMessage(''), 4000);
      if (!result.isMatch) {
        setTimeout(() => { advanceAfterRemovingCurrent(); }, 600);
      } else {
        const newQueue = queue.filter((qid) => Number(qid) !== Number(id));
        const newMeta = {
          ...queueMeta,
          total: Math.max(0, queueMeta.total - 1),
        };
        setQueue(newQueue);
        setQueueMeta(newMeta);
        persistDiscoverContext(newQueue, newMeta);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnlike = async () => {
    setActionLoading(true);
    setMessage('');
    setError('');
    try {
      await usersApi.unlike(id);
      setMessage('Like retiré');
      setRelationship((prev) => ({
        ...prev,
        hasLiked: false,
        isMatch: false,
      }));
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleBlock = async () => {
    if (!window.confirm('Bloquer cet utilisateur ?')) return;
    setActionLoading(true);
    setError('');
    try {
      await usersApi.block(id);
      await advanceAfterRemovingCurrent();
    } catch (err) {
      setError(err.message);
      setActionLoading(false);
    }
  };

  const handleReport = async () => {
    setActionLoading(true);
    setError('');
    try {
      await usersApi.report(id, reportReason);
      setMessage('Signalement envoyé');
      setShowReport(false);
      setReportReason('');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <ProfileSkeleton />
      </AppLayout>
    );
  }

  if (!profile) {
    return (
      <AppLayout>
        <main className="mx-auto max-w-md px-4 py-20 text-center">
          <p className="mb-4 text-sm text-red-600">{error || 'Profil introuvable'}</p>
          <Button size="sm" onClick={() => navigate(ROUTES.DISCOVER)}>
            Retour à Découvrir
          </Button>
        </main>
      </AppLayout>
    );
  }

  const photos = profile.photos || [];
  const defaultPhoto = photos.find((p) => p.isProfile) || photos[0];
  const displayPhoto = photos.find((p) => p.id === activePhotoId) || defaultPhoto;
  const fame = profile.fameRating != null ? profile.fameRating.toFixed(1) : '0.0';

  const navBtnClass =
    'absolute top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-purple-700 shadow-md transition hover:bg-white disabled:pointer-events-none disabled:opacity-30';

  return (
    <AppLayout>
      <main className="mx-auto max-w-md px-4 py-4 pb-8">
        <div className="mb-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate(ROUTES.DISCOVER)}
            className="text-sm font-medium text-purple-600 hover:text-purple-700"
          >
            ← Découvrir
          </button>
          {hasCarousel && (
            <span className="text-xs font-medium text-gray-500">
              {displayPosition} / {displayTotal}
            </span>
          )}
        </div>

        {(message || error) && (
          <div className={`mb-4 rounded-xl px-3 py-2 text-sm ${
            error
              ? 'border border-red-200 bg-red-50 text-red-600'
              : 'border border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
          >
            {error || message}
            {error && (
              <button type="button" onClick={() => setError('')} className="ml-2 underline">
                Fermer
              </button>
            )}
          </div>
        )}

        <article className="overflow-hidden rounded-2xl border border-purple-100 bg-white shadow-sm">
          <div className="relative aspect-[3/4] overflow-hidden bg-purple-50">
            <img
              src={displayPhoto?.url || '/placeholder.svg'}
              alt={profile.displayName}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

            {hasCarousel && (
              <>
                <button
                  type="button"
                  onClick={goToPrev}
                  disabled={!hasPrev}
                  className={`left-2 ${navBtnClass}`}
                  aria-label="Profil précédent"
                >
                  <IconChevronRight className="h-5 w-5 rotate-180" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={goToNext}
                  disabled={!hasNext || loadingMore}
                  className={`right-2 ${navBtnClass}`}
                  aria-label="Profil suivant"
                >
                  <IconChevronRight className="h-5 w-5" aria-hidden />
                </button>
              </>
            )}

            <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
              <span className="flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-gray-800 shadow-sm">
                <IconStar className="h-3 w-3 text-amber-500" aria-hidden />
                {fame}
              </span>
              {profile.isOnline && (
                <span className="rounded-full bg-emerald-500 px-2.5 py-1 text-xs font-medium text-white">
                  En ligne
                </span>
              )}
            </div>

            {profile.distance != null && (
              <span className="absolute right-3 top-3 rounded-full bg-black/50 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
                {profile.distance} km
              </span>
            )}

            <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
              <h1 className="text-xl font-bold leading-tight">
                {profile.displayName}
                {profile.age != null && (
                  <span className="font-normal opacity-90">, {profile.age}</span>
                )}
              </h1>
              <p className="mt-0.5 text-sm text-white/80">
                @{profile.username} · {formatLastSeen(profile.isOnline, profile.lastSeen)}
              </p>
              {profile.locationLabel && (
                <p className="mt-1 flex items-center gap-1 truncate text-sm text-white/85">
                  <IconMapPin className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  {profile.locationLabel}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-4 p-4">
            {relationship?.isMatch && (
              <p className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-50 to-purple-50 py-2 text-sm font-medium text-purple-800">
                <IconSparkles className="h-4 w-4 text-pink-500" aria-hidden />
                Match — vous pouvez discuter
              </p>
            )}

            {relationship?.likedMe && !relationship?.hasLiked && (
              <p className="rounded-xl bg-rose-50 py-2 text-center text-sm text-rose-700">
                Cette personne vous a liké
              </p>
            )}

            {profile.biography && (
              <p className="text-sm leading-relaxed text-gray-700">{profile.biography}</p>
            )}

            {profile.tags?.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {profile.tags.map((tag) => (
                  <li key={tag}>
                    <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-700">
                      #{tag}
                    </span>
                  </li>
                ))}
              </ul>
            )}

            {photos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {photos.map((photo) => (
                  <button
                    key={photo.id}
                    type="button"
                    onClick={() => setActivePhotoId(photo.id)}
                    className={`shrink-0 rounded-lg border-2 transition ${
                      displayPhoto?.id === photo.id
                        ? 'border-purple-500 ring-2 ring-purple-200'
                        : 'border-purple-100 opacity-80 hover:opacity-100'
                    }`}
                    aria-label="Voir cette photo"
                    aria-current={displayPhoto?.id === photo.id}
                  >
                    <img
                      src={photo.url}
                      alt=""
                      className="h-16 w-16 rounded-md object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {showReport && (
              <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50/80 p-3">
                <Label htmlFor="reportReason" className="text-sm">Raison du signalement</Label>
                <Textarea
                  id="reportReason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Décrivez le problème..."
                  rows={2}
                  className="border-amber-200 bg-white text-sm"
                />
                <Button size="sm" onClick={handleReport} disabled={actionLoading}>
                  Envoyer
                </Button>
              </div>
            )}

            <div className="space-y-3 border-t border-purple-50 pt-4">
              <div className="flex gap-2">
                {relationship?.hasLiked ? (
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 rounded-xl border-rose-200 text-rose-600"
                    onClick={handleUnlike}
                    disabled={actionLoading}
                  >
                    Retirer le like
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    className="flex-1 rounded-xl"
                    onClick={handleLike}
                    disabled={actionLoading}
                  >
                    <IconHeart className="h-4 w-4" aria-hidden />
                    {actionLoading ? 'Envoi...' : 'J\'aime'}
                  </Button>
                )}
                {relationship?.isMatch && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0 rounded-xl border-purple-200 px-4"
                    onClick={() => navigate(`${ROUTES.MESSAGES}?with=${profile.id}`)}
                  >
                    <IconMessage className="h-4 w-4" aria-hidden />
                  </Button>
                )}
              </div>
              <div className="flex justify-center gap-4 text-xs">
                <button
                  type="button"
                  onClick={handleBlock}
                  disabled={actionLoading}
                  className="text-gray-500 hover:text-gray-700"
                >
                  Bloquer
                </button>
                <button
                  type="button"
                  onClick={() => setShowReport((prev) => !prev)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  Signaler
                </button>
              </div>
            </div>
          </div>
        </article>
      </main>
    </AppLayout>
  );
}
