import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import PageHeader from '@/components/layout/PageHeader';
import {
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui';
import { profileApi } from '@/api/profile';
import { usersApi } from '@/api/users';
import { ROUTES } from '@/constants/routes';

function formatDate(dateStr) {
  if (!dateStr) return '';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours}h`;
  return `Il y a ${Math.floor(hours / 24)}j`;
}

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
  return {
    id: row.id,
    name: row.displayName || `${row.firstName} ${row.lastName}`,
    age: row.age ?? calculateAge(row.birthDate),
    distance: row.locationLabel || [row.neighborhood, row.city].filter(Boolean).join(', ') || '—',
    photo: row.photoUrl,
    bio: row.biography || '',
    isOnline: row.isOnline,
    likedAt: formatDate(row.likedAt || row.matchedAt),
    isMatch: row.isMatch,
  };
}

export default function LikesPage() {
  const [activeTab, setActiveTab] = useState('received');
  const [searchTerm, setSearchTerm] = useState('');
  const [receivedLikes, setReceivedLikes] = useState([]);
  const [sentLikes, setSentLikes] = useState([]);
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [receivedRes, sentRes, matchesRes] = await Promise.all([
        profileApi.getLikesReceived(),
        usersApi.getSentLikes(),
        usersApi.getMatches(),
      ]);
      setReceivedLikes(
        receivedRes.likes.filter((r) => !r.isMatch).map((r) => mapPerson(r))
      );
      setSentLikes(sentRes.likes.map((p) => mapPerson(p)));
      setMatches(matchesRes.matches.map((p) => mapPerson(p)));
    } catch {
      setReceivedLikes([]);
      setSentLikes([]);
      setMatches([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredData = (data) =>
    data.filter((person) => person.name.toLowerCase().includes(searchTerm.toLowerCase()));

  const goToProfile = (id) => navigate(`/users/${id}`);

  const handleLikeBack = async (id) => {
    try {
      const result = await usersApi.like(id);
      if (result.isMatch) {
        await loadData();
      } else {
        setReceivedLikes((prev) => prev.filter((p) => p.id !== id));
      }
    } catch {
      // ignore
    }
  };

  const PersonCard = ({ person, showActions = true, isMatch = false }) => (
    <Card
      className="group cursor-pointer overflow-hidden border-purple-100 bg-white/60 backdrop-blur-sm transition-all duration-300 hover:shadow-lg"
      onClick={() => goToProfile(person.id)}
    >
      <CardContent className="p-0">
        <div className="relative">
          <img
            src={person.photo || '/placeholder.svg'}
            alt={person.name}
            className="h-64 w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />

          {person.isOnline && (
            <div className="absolute right-3 top-3 flex items-center space-x-1 rounded-full bg-green-500 px-2 py-1 text-xs text-white">
              <div className="h-2 w-2 animate-pulse rounded-full bg-white" />
              <span>En ligne</span>
            </div>
          )}

          {isMatch && (
            <div className="absolute left-3 top-3 rounded-full bg-gradient-to-r from-pink-500 to-purple-600 px-3 py-1 text-xs font-bold text-white">
              💕 MATCH
            </div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

          <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xl font-bold">
                {person.name}{person.age != null ? `, ${person.age}` : ''}
              </h3>
              <span className="text-sm opacity-90">📍 {person.distance}</span>
            </div>
            {person.bio && <p className="mb-2 line-clamp-2 text-sm opacity-90">{person.bio}</p>}
            <p className="text-xs opacity-75">{person.likedAt}</p>
          </div>
        </div>

        {showActions && (
          <div className="p-4" onClick={(e) => e.stopPropagation()}>
            {isMatch ? (
              <Button className="w-full" onClick={() => navigate(ROUTES.MESSAGES)}>
                💬 Envoyer un message
              </Button>
            ) : (
              <Button className="w-full" onClick={() => handleLikeBack(person.id)}>
                ❤️ J&apos;aime en retour
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <AppLayout>
      <PageHeader title="Mes Likes" subtitle="Gérez vos likes et découvrez vos matchs">
        <Input
          placeholder="Rechercher..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-64 border-purple-200 focus:border-purple-500"
        />
      </PageHeader>

      <div className="mx-auto max-w-6xl px-4 py-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
          </div>
        ) : (
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
            <TabsList className="grid w-full grid-cols-3 rounded-2xl border border-purple-100 bg-white/60 p-2 backdrop-blur-sm">
              <TabsTrigger value="received" className="rounded-xl">
                💕 Reçus
                <Badge className="ml-2 bg-red-500 text-xs text-white">{receivedLikes.length}</Badge>
              </TabsTrigger>
              <TabsTrigger value="sent" className="rounded-xl">
                📤 Envoyés
                <Badge className="ml-2 bg-blue-500 text-xs text-white">{sentLikes.length}</Badge>
              </TabsTrigger>
              <TabsTrigger value="matches" className="rounded-xl">
                🔥 Matchs
                <Badge className="ml-2 bg-green-500 text-xs text-white">{matches.length}</Badge>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="received" className="space-y-6">
              <div className="mb-6 text-center">
                <h2 className="mb-2 text-xl font-semibold text-gray-800">Likes reçus</h2>
                <p className="text-gray-600">Likez en retour pour créer un match.</p>
              </div>
              {filteredData(receivedLikes).length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredData(receivedLikes).map((person) => (
                    <PersonCard key={person.id} person={person} />
                  ))}
                </div>
              ) : (
                <EmptyState emoji="💔" title="Aucun like reçu" message="Complétez votre profil pour attirer plus de likes." />
              )}
            </TabsContent>

            <TabsContent value="sent" className="space-y-6">
              <div className="mb-6 text-center">
                <h2 className="mb-2 text-xl font-semibold text-gray-800">Likes envoyés</h2>
                <p className="text-gray-600">Profils que vous avez likés.</p>
              </div>
              {filteredData(sentLikes).length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredData(sentLikes).map((person) => (
                    <PersonCard key={person.id} person={person} showActions={false} />
                  ))}
                </div>
              ) : (
                <EmptyState emoji="👀" title="Aucun like envoyé" message="Explorez Découvrir et likez des profils !" />
              )}
            </TabsContent>

            <TabsContent value="matches" className="space-y-6">
              <div className="mb-6 text-center">
                <h2 className="mb-2 text-xl font-semibold text-gray-800">Vos matchs</h2>
                <p className="text-gray-600">Vous vous êtes likés mutuellement.</p>
              </div>
              {filteredData(matches).length > 0 ? (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredData(matches).map((person) => (
                    <PersonCard key={person.id} person={person} isMatch />
                  ))}
                </div>
              ) : (
                <EmptyState emoji="🔥" title="Aucun match" message="Likez des profils qui vous ont liké !" />
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </AppLayout>
  );
}

function EmptyState({ emoji, title, message }) {
  return (
    <div className="py-12 text-center">
      <div className="mb-4 text-6xl">{emoji}</div>
      <h3 className="mb-2 text-xl font-semibold text-gray-800">{title}</h3>
      <p className="text-gray-600">{message}</p>
    </div>
  );
}
