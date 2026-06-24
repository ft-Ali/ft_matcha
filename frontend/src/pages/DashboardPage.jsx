import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Button,
  Card,
  CardContent,
} from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/contexts/AuthContext';
import { getNotificationLabel, useNotifications } from '@/contexts/NotificationContext';
import { profileApi } from '@/api/profile';
import { messagesApi } from '@/api/messages';
import { discoverApi } from '@/api/discover';

function formatRelativeTime(dateStr) {
  if (!dateStr) return '';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'À l\'instant';
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours}h`;
  return `Il y a ${Math.floor(hours / 24)}j`;
}

export default function DashboardPage() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [stats, setStats] = useState({
    newLikes: 0,
    newMessages: 0,
    newMatches: 0,
    profileViews: 0,
    discoverTotal: 0,
  });
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notifications: recentNotifications } = useNotifications();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    Promise.all([
      profileApi.getMe(),
      messagesApi.getUnreadCount().catch(() => ({ count: 0 })),
      discoverApi.search({ limit: 1 }).catch(() => ({ total: 0 })),
    ]).then(([{ profile }, unread, discover]) => {
      setStats({
        newLikes: profile.stats?.likesReceived ?? 0,
        newMessages: unread.count ?? 0,
        newMatches: profile.stats?.matches ?? 0,
        profileViews: profile.stats?.profileViews ?? 0,
        discoverTotal: discover.total ?? 0,
      });
    }).catch(() => {});
  }, []);

  const userProfile = {
    name: user?.firstName || user?.username || 'Utilisateur',
    photo: '/image/ficello.png',
    lastActive: 'En ligne',
  };

  const mainSections = [
    {
      id: 'discover',
      title: 'Découvrir',
      subtitle: 'Nouveaux profils',
      description: 'Explorez de nouveaux profils compatibles avec vous et vos animaux',
      icon: '🔍',
      gradient: 'from-pink-500 to-rose-500',
      bgGradient: 'from-pink-50 to-rose-50',
      stats: `${stats.discoverTotal} profil${stats.discoverTotal > 1 ? 's' : ''} disponible${stats.discoverTotal > 1 ? 's' : ''}`,
      action: 'Commencer à explorer',
      href: ROUTES.DISCOVER,
    },
    {
      id: 'likes',
      title: 'Likes',
      subtitle: 'Vos interactions',
      description: 'Gérez vos likes reçus, envoyés et découvrez vos nouveaux matchs',
      icon: '💕',
      gradient: 'from-purple-500 to-violet-500',
      bgGradient: 'from-purple-50 to-violet-50',
      stats: `${stats.newLikes} likes reçus`,
      action: 'Voir mes likes',
      href: ROUTES.LIKES,
      badge: stats.newLikes,
    },
    {
      id: 'messages',
      title: 'Messages',
      subtitle: 'Conversations',
      description: 'Discutez avec vos matchs et développez vos connexions',
      icon: '💬',
      gradient: 'from-indigo-500 to-blue-500',
      bgGradient: 'from-indigo-50 to-blue-50',
      stats: `${stats.newMessages} nouveaux messages`,
      action: 'Ouvrir les messages',
      href: ROUTES.MESSAGES,
      badge: stats.newMessages,
    },
    {
      id: 'settings',
      title: 'Paramètres',
      subtitle: 'Configuration',
      description: 'Personnalisez votre expérience et gérez vos préférences',
      icon: '⚙️',
      gradient: 'from-emerald-500 to-teal-500',
      bgGradient: 'from-emerald-50 to-teal-50',
      action: 'Modifier les paramètres',
      href: ROUTES.SETTINGS,
    },
  ];

  const recentActivity = recentNotifications.slice(0, 5);

  const handleSectionClick = (href) => {
    navigate(href);
  };

  return (
    <AppLayout>
      <header className="sticky top-0 z-40 border-b border-purple-100 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto max-w-6xl px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Avatar className="h-16 w-16 border-4 border-purple-200">
                <AvatarImage src={userProfile.photo || '/placeholder.svg'} alt={userProfile.name} />
                <AvatarFallback className="bg-gradient-to-r from-pink-500 to-purple-600 text-xl font-bold text-white">
                  {userProfile.name[0]}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">
                  Bonjour,{' '}
                  <span className="bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
                    {userProfile.name}
                  </span>{' '}
                  !
                </h1>
                <p className="flex items-center space-x-2 text-gray-600">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-green-500"></span>
                  <span>{userProfile.lastActive}</span>
                  <span>•</span>
                  <span>{currentTime.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <Button
                onClick={() => navigate(ROUTES.PROFILE)}
                variant="outline"
                className="border-purple-300 text-purple-600 hover:bg-purple-50"
              >
                👤 Mon profil
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-12 text-center">
          <h2 className="mb-4 text-4xl font-bold">
            <span className="bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
              Prêt pour de nouvelles aventures ?
            </span>
          </h2>
          <p className="mx-auto max-w-2xl text-xl text-gray-600">
            Découvrez de nouveaux profils, gérez vos interactions et trouvez l'amour grâce à vos compagnons à quatre
            pattes
          </p>
        </div>

        <div className="mb-12 grid grid-cols-2 gap-4 md:grid-cols-4">
          <Card className="border-purple-100 bg-white/60 p-4 text-center backdrop-blur-sm">
            <div className="text-2xl font-bold text-pink-600">{stats.profileViews}</div>
            <div className="text-sm text-gray-600">Vues de profil</div>
          </Card>
          <Card className="border-purple-100 bg-white/60 p-4 text-center backdrop-blur-sm">
            <div className="text-2xl font-bold text-purple-600">{stats.newMatches}</div>
            <div className="text-sm text-gray-600">Nouveaux matchs</div>
          </Card>
          <Card className="border-purple-100 bg-white/60 p-4 text-center backdrop-blur-sm">
            <div className="text-2xl font-bold text-indigo-600">{stats.newLikes}</div>
            <div className="text-sm text-gray-600">Likes reçus</div>
          </Card>
          <Card className="border-purple-100 bg-white/60 p-4 text-center backdrop-blur-sm">
            <div className="text-2xl font-bold text-emerald-600">{stats.newMessages}</div>
            <div className="text-sm text-gray-600">Messages</div>
          </Card>
        </div>

        <div className="mb-12 grid gap-8 md:grid-cols-2">
          {mainSections.map((section) => (
            <Card
              key={section.id}
              className={`group relative cursor-pointer overflow-hidden border-0 bg-gradient-to-br ${section.bgGradient} transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl`}
              onClick={() => handleSectionClick(section.href)}
            >
              <CardContent className="p-8">
                {section.badge && section.badge > 0 && (
                  <div className="absolute right-4 top-4">
                    <Badge className="animate-pulse bg-red-500 text-white">{section.badge}</Badge>
                  </div>
                )}

                <div className="mb-6 flex items-center space-x-4">
                  <div
                    className={`flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-r ${section.gradient} text-3xl shadow-lg transition-transform duration-300 group-hover:scale-110`}
                  >
                    {section.icon}
                  </div>
                  <div>
                    <h3 className="mb-1 text-2xl font-bold text-gray-800">{section.title}</h3>
                    <p className="font-medium text-gray-600">{section.subtitle}</p>
                  </div>
                </div>

                <p className="mb-6 leading-relaxed text-gray-700">{section.description}</p>

                <div className="mb-6 flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-600">{section.stats}</span>
                  <div className="flex items-center space-x-1 text-gray-400">
                    <span className="text-xs">→</span>
                  </div>
                </div>

                <Button
                  className={`w-full bg-gradient-to-r ${section.gradient} text-white hover:opacity-90`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSectionClick(section.href);
                  }}
                >
                  {section.action}
                </Button>

                <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-1000 group-hover:translate-x-full"></div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
          <CardContent className="p-8">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="text-2xl font-bold text-gray-800">Activité récente</h3>
              <Button variant="ghost" className="text-purple-600 hover:text-purple-700">
                Voir tout
              </Button>
            </div>

            <div className="space-y-4">
              {recentActivity.length === 0 && (
                <p className="text-center text-sm text-gray-500">Aucune activité récente</p>
              )}
              {recentActivity.map((activity) => (
                <div
                  key={activity.id}
                  className="flex items-center space-x-4 rounded-xl bg-white/50 p-4 transition-colors duration-300 hover:bg-white/80"
                >
                  <Avatar className="h-12 w-12 border-2 border-purple-200">
                    <AvatarImage src={activity.fromUser?.photoUrl || '/image/mbappe.png'} alt="" />
                    <AvatarFallback className="bg-gradient-to-r from-pink-500 to-purple-600 text-white">
                      {activity.fromUser?.displayName?.[0] || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium text-gray-800">{getNotificationLabel(activity)}</p>
                    <p className="text-sm text-gray-600">{formatRelativeTime(activity.createdAt)}</p>
                  </div>
                  <div className="text-2xl">
                    {activity.type === 'like' && '💕'}
                    {activity.type === 'match' && '🔥'}
                    {activity.type === 'message' && '💬'}
                    {activity.type === 'view' && '👀'}
                    {activity.type === 'unlike' && '💔'}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
