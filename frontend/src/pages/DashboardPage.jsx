import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  Card,
  CardContent,
} from '@/components/ui';
import {
  IconBell,
  IconChevronRight,
  IconHeart,
  IconHome,
  IconMapPin,
  IconMessage,
  IconSearch,
  IconSettings,
  IconStar,
  IconUser,
  NotificationTypeIcon,
} from '@/components/icons/Icons';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/contexts/AuthContext';
import { getNotificationLabel, formatNotificationTime, getNotificationRoute, useNotifications } from '@/contexts/NotificationContext';
import { profileApi } from '@/api/profile';
import { messagesApi } from '@/api/messages';
import { discoverApi } from '@/api/discover';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Bonjour';
  if (hour < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

function notificationIconStyle(type) {
  if (type === 'like' || type === 'match') return 'bg-rose-100 text-rose-600';
  return 'bg-purple-100 text-purple-600';
}

function DiscoverHero({ total, onClick }) {
  const subtitle = total > 0
    ? `${total} profil${total > 1 ? 's' : ''} à explorer`
    : 'Trouvez des profils compatibles';

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative w-full overflow-hidden rounded-2xl border border-purple-100 bg-gradient-to-br from-pink-50 via-purple-50 to-indigo-50 p-5 text-left shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
      aria-label={`Découvrir, ${subtitle}`}
    >
      <div className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-pink-200/40 blur-2xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-4 right-8 h-16 w-16 rounded-full bg-purple-300/30 blur-xl" aria-hidden />
      <div className="relative flex items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md">
          <IconSearch className="h-6 w-6" aria-hidden />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-lg font-bold text-gray-900">Découvrir</p>
          <p className="text-sm text-gray-600">{subtitle}</p>
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/80 text-purple-600 shadow-sm">
          <IconChevronRight className="h-5 w-5" aria-hidden />
        </span>
      </div>
    </button>
  );
}

function QuickActionCard({ title, subtitle, icon: Icon, badge, cardClass, iconClass, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative flex flex-col rounded-2xl border p-4 text-left shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${cardClass}`}
      aria-label={badge > 0 ? `${title}, ${badge} en attente` : title}
    >
      {badge > 0 && (
        <span className="absolute right-3 top-3 rounded-full bg-pink-500 px-2 py-0.5 text-xs font-bold text-white">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl ${iconClass}`}>
        <Icon className="h-5 w-5" aria-hidden />
      </div>
      <p className="text-sm font-semibold text-gray-900">{title}</p>
      <p className="mt-0.5 line-clamp-2 text-xs text-gray-600">{subtitle}</p>
    </button>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-4xl animate-pulse space-y-4 px-4 py-6" aria-busy="true">
      <div className="h-20 rounded-2xl bg-purple-100" />
      <div className="h-24 rounded-2xl bg-gradient-to-r from-pink-50 to-purple-50" />
      <div className="grid grid-cols-3 gap-2">
        {[1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl bg-purple-50" />)}
      </div>
    </div>
  );
}

const MOBILE_NAV = [
  { label: 'Accueil', route: ROUTES.DASHBOARD, icon: IconHome, active: true },
  { label: 'Découvrir', route: ROUTES.DISCOVER, icon: IconSearch },
  { label: 'Likes', route: ROUTES.LIKES, icon: IconHeart },
  { label: 'Messages', route: ROUTES.MESSAGES, icon: IconMessage, badgeKey: 'messages' },
  { label: 'Profil', route: ROUTES.PROFILE, icon: IconUser },
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notifications: recentNotifications } = useNotifications();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({ unreadMessages: 0, discoverTotal: 0 });

  useEffect(() => {
    Promise.all([
      profileApi.getMe(),
      messagesApi.getUnreadCount().catch(() => ({ count: 0 })),
      discoverApi.search({ limit: 1 }).catch(() => ({ total: 0 })),
    ]).then(([{ profile: data }, unread, discover]) => {
      setProfile(data);
      setStats({
        unreadMessages: unread.count ?? 0,
        discoverTotal: discover.total ?? 0,
      });
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const displayName = profile?.firstName || user?.firstName || user?.username || 'Utilisateur';
  const photoUrl = profile?.photos?.find((p) => p.isProfile)?.url
    || profile?.photos?.[0]?.url
    || null;
  const completeness = profile?.completeness;
  const completenessPercent = useMemo(() => {
    if (!completeness?.checks) return 0;
    const checks = Object.values(completeness.checks);
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [completeness]);

  const recentActivity = useMemo(() => {
    const seen = new Set();
    return recentNotifications.filter((n) => {
      if (seen.has(n.id)) return false;
      seen.add(n.id);
      return true;
    }).slice(0, 5);
  }, [recentNotifications]);

  if (loading) {
    return (
      <AppLayout>
        <DashboardSkeleton />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <main className="mx-auto max-w-4xl space-y-5 px-4 pb-24 pt-16 md:pb-8 md:pt-6">

        <header className="rounded-2xl border border-purple-100 bg-white/80 px-4 py-4 shadow-sm backdrop-blur-sm">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar className="h-14 w-14 border-2 border-purple-100">
              {photoUrl && <AvatarImage src={photoUrl} alt="" />}
              <AvatarFallback className="text-lg font-semibold">
                {displayName[0]?.toUpperCase() || '?'}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="text-xs text-gray-500">{getGreeting()}</p>
              <h1 className="truncate text-xl font-bold">
                <span className="bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
                  {displayName}
                </span>
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-gray-500">
                {profile?.isOnline && (
                  <span className="flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden />
                    En ligne
                  </span>
                )}
                {profile?.locationLabel && (
                  <span className="flex items-center gap-1 truncate">
                    <IconMapPin className="h-3 w-3 shrink-0 text-purple-500" aria-hidden />
                    {profile.locationLabel}
                  </span>
                )}
                {profile?.fameRating != null && (
                  <span className="flex items-center gap-1">
                    <IconStar className="h-3 w-3 shrink-0 text-amber-500" aria-hidden />
                    {profile.fameRating.toFixed(1)}
                  </span>
                )}
              </div>
            </div>
          </div>
        </header>

        {completeness && !completeness.isDiscoverReady && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-amber-900">
                Profil incomplet — {completenessPercent}%
              </p>
              <button
                type="button"
                onClick={() => navigate(ROUTES.PROFILE)}
                className="text-xs font-semibold text-purple-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
              >
                Compléter →
              </button>
            </div>
            <div
              className="h-1.5 overflow-hidden rounded-full bg-amber-200"
              role="progressbar"
              aria-valuenow={completenessPercent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="h-full rounded-full bg-amber-500" style={{ width: `${completenessPercent}%` }} />
            </div>
          </div>
        )}

        <section aria-labelledby="nav-title" className="space-y-3">
          <DiscoverHero
            total={stats.discoverTotal}
            onClick={() => navigate(ROUTES.DISCOVER)}
          />
          <div className="grid grid-cols-3 gap-2 md:gap-3">
            <QuickActionCard
              title="Messages"
              subtitle={stats.unreadMessages > 0 ? `${stats.unreadMessages} non lu(s)` : 'Conversations'}
              icon={IconMessage}
              badge={stats.unreadMessages}
              cardClass="border-indigo-100 bg-indigo-50/80"
              iconClass="bg-indigo-100 text-indigo-600"
              onClick={() => navigate(ROUTES.MESSAGES)}
            />
            <QuickActionCard
              title="Likes"
              subtitle={
                (profile?.stats?.matches ?? 0) > 0
                  ? `${profile.stats.matches} match${profile.stats.matches > 1 ? 's' : ''}`
                  : `${profile?.stats?.likesReceived ?? 0} reçu(s)`
              }
              icon={IconHeart}
              badge={profile?.stats?.matches ?? 0}
              cardClass="border-rose-100 bg-rose-50/80"
              iconClass="bg-rose-100 text-rose-600"
              onClick={() => navigate(ROUTES.LIKES)}
            />
            <QuickActionCard
              title="Réglages"
              subtitle="Compte & préférences"
              icon={IconSettings}
              badge={0}
              cardClass="border-purple-100 bg-purple-50/80"
              iconClass="bg-purple-100 text-purple-600"
              onClick={() => navigate(ROUTES.SETTINGS)}
            />
          </div>
        </section>

        {profile?.tags?.length > 0 && (
          <section className="rounded-2xl border border-purple-100 bg-white/80 px-4 py-3 backdrop-blur-sm">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-purple-600">Intérêts</p>
            <ul className="flex flex-wrap gap-1.5">
              {profile.tags.slice(0, 8).map((tag) => (
                <li key={tag}>
                  <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-700">
                    #{tag}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="activity-title">
          <div className="mb-2 flex items-center justify-between">
            <h2 id="activity-title" className="text-xs font-semibold uppercase tracking-wide text-purple-600">
              Activité récente
            </h2>
            {recentActivity.length > 0 && (
              <button
                type="button"
                onClick={() => navigate(ROUTES.ACTIVITY)}
                className="text-xs font-medium text-purple-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
              >
                Tout voir
              </button>
            )}
          </div>

          <Card className="overflow-hidden rounded-2xl border-purple-100 bg-white/80 shadow-sm backdrop-blur-sm">
            <CardContent className="p-0">
              {recentActivity.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-purple-100">
                    <IconBell className="h-5 w-5 text-purple-600" aria-hidden />
                  </div>
                  <p className="text-sm text-gray-600">Aucune activité récente</p>
                  <Button size="sm" className="mt-3" onClick={() => navigate(ROUTES.DISCOVER)}>
                    Explorer
                  </Button>
                </div>
              ) : (
                <ul>
                  {recentActivity.map((activity) => {
                    const label = getNotificationLabel(activity);
                    return (
                      <li key={activity.id} className="border-b border-purple-50 last:border-0">
                        <button
                          type="button"
                          onClick={() => navigate(getNotificationRoute(activity))}
                          className="flex w-full items-center gap-3 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-inset"
                          aria-label={`${label}, ${formatNotificationTime(activity.createdAt)}`}
                        >
                          <Avatar className="h-9 w-9 border border-purple-100">
                            {activity.fromUser?.photoUrl && (
                              <AvatarImage src={activity.fromUser.photoUrl} alt="" />
                            )}
                            <AvatarFallback className="text-xs font-medium">
                              {activity.fromUser?.displayName?.[0] || '?'}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm text-gray-800">{label}</p>
                            <p className="text-xs text-gray-400">
                              <time dateTime={activity.createdAt}>
                                {formatNotificationTime(activity.createdAt)}
                              </time>
                            </p>
                          </div>
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${notificationIconStyle(activity.type)}`}
                            aria-hidden
                          >
                            <NotificationTypeIcon type={activity.type} className="h-3.5 w-3.5" />
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </section>

        <nav
          className="fixed bottom-0 left-0 right-0 z-40 border-t border-purple-100 bg-white/90 backdrop-blur-md md:hidden"
          aria-label="Navigation principale"
        >
          <div className="mx-auto flex max-w-lg justify-around py-1">
            {MOBILE_NAV.map((item) => {
              const NavIcon = item.icon;
              const badge = item.badgeKey === 'messages' ? stats.unreadMessages : 0;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigate(item.route)}
                  aria-current={item.active ? 'page' : undefined}
                  className={`relative flex flex-col items-center gap-0.5 px-2 py-2 text-[10px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 ${
                    item.active ? 'text-purple-600' : 'text-gray-400'
                  }`}
                >
                  {badge > 0 && (
                    <span className="absolute right-1 top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-pink-500 px-0.5 text-[9px] font-bold text-white">
                      {badge > 9 ? '9+' : badge}
                    </span>
                  )}
                  <NavIcon className="h-5 w-5" aria-hidden />
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
      </main>
    </AppLayout>
  );
}
