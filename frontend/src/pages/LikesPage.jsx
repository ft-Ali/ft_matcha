import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  Card,
  CardContent,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/UI';
import { IconEye, IconHeart, IconMapPin, IconMessage, IconSparkles } from '@/components/icons/Icons';
import { formatNotificationTime } from '@/contexts/NotificationContext';
import { profileApi } from '@/api/profile';
import { usersApi } from '@/api/users';
import { ROUTES } from '@/constants/routes';

function calculateAge(birthDate) {
  if (!birthDate) return null;
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age;
}

function mapPerson(row) {
  const likedAt = row.likedAt || row.matchedAt || row.viewedAt;
  return {
    id: row.id,
    name: row.displayName || `${row.firstName} ${row.lastName}`.trim(),
    age: row.age ?? calculateAge(row.birthDate),
    location: row.locationLabel || [row.neighborhood, row.city].filter(Boolean).join(', ') || null,
    photo: row.photoUrl,
    bio: row.biography || '',
    isOnline: row.isOnline,
    likedAt,
    likedAtLabel: likedAt ? formatNotificationTime(likedAt) : '',
    isMatch: row.isMatch,
  };
}

function LikesSkeleton() {
  return (
    <div className="mx-auto max-w-4xl animate-pulse space-y-4 px-4 py-6" aria-busy="true">
      <div className="h-6 w-40 rounded bg-purple-100" />
      <div className="h-20 rounded-2xl bg-purple-100" />
      <div className="h-10 rounded-2xl bg-pink-50" />
      <div className="h-48 rounded-2xl bg-purple-50" />
    </div>
  );
}

function TabBadge({ count }) {
  if (!count) return null;
  return (
    <span className="rounded-full bg-pink-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
      {count > 99 ? '99+' : count}
    </span>
  );
}

function PersonRow({ person, isMatch, showLikeBack, onProfile, onLikeBack, onMessage }) {
  return (
    <li className="border-b border-purple-50 last:border-0">
      <div className="flex items-center gap-3 px-4 py-3">
        <button
          type="button"
          onClick={() => onProfile(person.id)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
        >
          <Avatar className="h-11 w-11 border border-purple-100">
            {person.photo && <AvatarImage src={person.photo} alt="" />}
            <AvatarFallback className="text-sm font-medium text-purple-700">
              {person.name[0]?.toUpperCase() || '?'}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-medium text-gray-800">
                {person.name}{person.age != null ? `, ${person.age}` : ''}
              </p>
              {person.isOnline && (
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" aria-label="En ligne" />
              )}
              {isMatch && (
                <span className="shrink-0 rounded-full bg-pink-100 px-2 py-0.5 text-[10px] font-semibold text-pink-600">
                  Match
                </span>
              )}
            </div>
            {person.location && (
              <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-gray-500">
                <IconMapPin className="h-3 w-3 shrink-0 text-purple-400" aria-hidden />
                {person.location}
              </p>
            )}
            {person.likedAtLabel && (
              <p className="mt-0.5 text-xs text-gray-400">{person.likedAtLabel}</p>
            )}
          </div>
        </button>
        {isMatch && (
          <Button size="sm" className="shrink-0" onClick={() => onMessage(person.id)}>
            <IconMessage className="mr-1 h-4 w-4" aria-hidden />
            Message
          </Button>
        )}
        {showLikeBack && (
          <Button size="sm" className="shrink-0" onClick={() => onLikeBack(person.id)}>
            <IconHeart className="mr-1 h-4 w-4" aria-hidden />
            J&apos;aime
          </Button>
        )}
      </div>
    </li>
  );
}

function EmptyState({ icon: Icon, title, message, actionLabel, onAction }) {
  return (
    <div className="px-4 py-10 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-purple-100">
        <Icon className="h-6 w-6 text-purple-600" aria-hidden />
      </div>
      <p className="text-sm font-medium text-gray-800">{title}</p>
      <p className="mt-1 text-sm text-gray-500">{message}</p>
      {actionLabel && onAction && (
        <Button size="sm" className="mt-4" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </div>
  );
}

function PersonList({ people, empty, isMatch, showLikeBack, onProfile, onLikeBack, onMessage }) {
  if (people.length === 0) return empty;
  return (
    <ul>
      {people.map((person) => (
        <PersonRow
          key={person.id}
          person={person}
          isMatch={isMatch}
          showLikeBack={showLikeBack}
          onProfile={onProfile}
          onLikeBack={onLikeBack}
          onMessage={onMessage}
        />
      ))}
    </ul>
  );
}

export default function LikesPage() {
  const [activeTab, setActiveTab] = useState('received');
  const [receivedLikes, setReceivedLikes] = useState([]);
  const [sentLikes, setSentLikes] = useState([]);
  const [matches, setMatches] = useState([]);
  const [views, setViews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionError, setActionError] = useState('');
  const navigate = useNavigate();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [receivedRes, sentRes, matchesRes, viewsRes] = await Promise.all([
        profileApi.getLikesReceived(),
        usersApi.getSentLikes(),
        usersApi.getMatches(),
        profileApi.getViews(),
      ]);
      setReceivedLikes(
        receivedRes.likes.filter((r) => !r.isMatch).map((r) => mapPerson(r)),
      );
      setSentLikes(sentRes.likes.map((p) => mapPerson(p)));
      setMatches(matchesRes.matches.map((p) => mapPerson(p)));
      setViews((viewsRes.views || []).map((p) => mapPerson(p)));
    } catch {
      setReceivedLikes([]);
      setSentLikes([]);
      setMatches([]);
      setViews([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const goToProfile = (id) => navigate(ROUTES.USER_PROFILE.replace(':id', id));

  const goToMessages = (id) => navigate(`${ROUTES.MESSAGES}?with=${id}`);

  const handleLikeBack = async (id) => {
    setActionError('');
    try {
      const result = await usersApi.like(id);
      if (result.isMatch) {
        await loadData();
        setActiveTab('matches');
      } else {
        setReceivedLikes((prev) => prev.filter((p) => p.id !== id));
      }
    } catch (err) {
      setActionError(err.message || 'Impossible de liker ce profil');
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <LikesSkeleton />
      </AppLayout>
    );
  }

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
          <p className="text-xs text-gray-500">Connexions</p>
          <h1 className="text-xl font-bold">
            <span className="bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
              Likes & vues
            </span>
          </h1>
        </header>

        {actionError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {actionError}
            <button type="button" onClick={() => setActionError('')} className="ml-2 underline">
              Fermer
            </button>
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-2 gap-1 rounded-2xl border border-purple-100 bg-white/80 p-1 shadow-sm backdrop-blur-sm sm:grid-cols-4">
            <TabsTrigger value="received" className="flex items-center justify-center gap-1 whitespace-nowrap rounded-xl py-2 text-xs font-medium sm:text-sm">
              Reçus
              <TabBadge count={receivedLikes.length} />
            </TabsTrigger>
            <TabsTrigger value="sent" className="flex items-center justify-center gap-1 whitespace-nowrap rounded-xl py-2 text-xs font-medium sm:text-sm">
              Envoyés
              <TabBadge count={sentLikes.length} />
            </TabsTrigger>
            <TabsTrigger value="matches" className="flex items-center justify-center gap-1 whitespace-nowrap rounded-xl py-2 text-xs font-medium sm:text-sm">
              Matchs
              <TabBadge count={matches.length} />
            </TabsTrigger>
            <TabsTrigger value="views" className="flex items-center justify-center gap-1 whitespace-nowrap rounded-xl py-2 text-xs font-medium sm:text-sm">
              Vues
              <TabBadge count={views.length} />
            </TabsTrigger>
          </TabsList>

          <TabsContent value="received">
            <Card className="overflow-hidden rounded-2xl border-purple-100 bg-white/80 shadow-sm backdrop-blur-sm">
              <CardContent className="p-0">
                <PersonList
                  people={receivedLikes}
                  isMatch={false}
                  showLikeBack
                  onProfile={goToProfile}
                  onLikeBack={handleLikeBack}
                  onMessage={goToMessages}
                  empty={(
                    <EmptyState
                      icon={IconHeart}
                      title="Aucun like reçu"
                      message="Complétez votre profil pour attirer plus de likes."
                      actionLabel="Découvrir des profils"
                      onAction={() => navigate(ROUTES.DISCOVER)}
                    />
                  )}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sent">
            <Card className="overflow-hidden rounded-2xl border-purple-100 bg-white/80 shadow-sm backdrop-blur-sm">
              <CardContent className="p-0">
                <PersonList
                  people={sentLikes}
                  isMatch={false}
                  showLikeBack={false}
                  onProfile={goToProfile}
                  onLikeBack={handleLikeBack}
                  onMessage={goToMessages}
                  empty={(
                    <EmptyState
                      icon={IconHeart}
                      title="Aucun like envoyé"
                      message="Explorez Discover et likez des profils qui vous plaisent."
                      actionLabel="Découvrir"
                      onAction={() => navigate(ROUTES.DISCOVER)}
                    />
                  )}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="matches">
            <Card className="overflow-hidden rounded-2xl border-purple-100 bg-white/80 shadow-sm backdrop-blur-sm">
              <CardContent className="p-0">
                <PersonList
                  people={matches}
                  isMatch
                  showLikeBack={false}
                  onProfile={goToProfile}
                  onLikeBack={handleLikeBack}
                  onMessage={goToMessages}
                  empty={(
                    <EmptyState
                      icon={IconSparkles}
                      title="Aucun match"
                      message="Likez en retour les profils qui vous ont liké."
                      actionLabel="Voir les likes reçus"
                      onAction={() => setActiveTab('received')}
                    />
                  )}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="views">
            <Card className="overflow-hidden rounded-2xl border-purple-100 bg-white/80 shadow-sm backdrop-blur-sm">
              <CardContent className="p-0">
                <PersonList
                  people={views}
                  isMatch={false}
                  showLikeBack={false}
                  onProfile={goToProfile}
                  onLikeBack={handleLikeBack}
                  onMessage={goToMessages}
                  empty={(
                    <EmptyState
                      icon={IconEye}
                      title="Aucune visite"
                      message="Les personnes qui consultent votre profil apparaîtront ici."
                      actionLabel="Compléter mon profil"
                      onAction={() => navigate(ROUTES.PROFILE)}
                    />
                  )}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </AppLayout>
  );
}
