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
import { NotificationTypeIcon } from '@/components/icons/Icons';
import { ROUTES } from '@/constants/routes';
import {
  formatNotificationTime,
  getNotificationLabel,
  getNotificationRoute,
  useNotifications,
} from '@/contexts/NotificationContext';

function notificationIconStyle(type) {
  if (type === 'like' || type === 'match') return 'bg-rose-100 text-rose-600';
  return 'bg-purple-100 text-purple-600';
}

export default function ActivityPage() {
  const navigate = useNavigate();
  const { notifications, loading, unreadCount, markRead, markAllRead } = useNotifications();

  const handleClick = async (notification) => {
    if (!notification.isRead) {
      await markRead(notification.id).catch(() => {});
    }
    navigate(getNotificationRoute(notification));
  };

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

        <header className="flex items-center justify-between gap-3 rounded-2xl border border-purple-100 bg-white/80 px-4 py-4 shadow-sm backdrop-blur-sm">
          <div>
            <p className="text-xs text-gray-500">Historique</p>
            <h1 className="text-xl font-bold">
              <span className="bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
                Activité récente
              </span>
            </h1>
          </div>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" onClick={markAllRead} className="text-purple-600">
              Tout marquer lu
            </Button>
          )}
        </header>

        <Card className="overflow-hidden rounded-2xl border-purple-100 bg-white/80 shadow-sm backdrop-blur-sm">
          <CardContent className="p-0">
            {loading && (
              <p className="px-4 py-8 text-center text-sm text-gray-500">Chargement...</p>
            )}
            {!loading && notifications.length === 0 && (
              <p className="px-4 py-8 text-center text-sm text-gray-500">Aucune activité pour le moment.</p>
            )}
            {!loading && notifications.length > 0 && (
              <ul>
                {notifications.map((activity) => {
                  const label = getNotificationLabel(activity);
                  return (
                    <li key={activity.id} className="border-b border-purple-50 last:border-0">
                      <button
                        type="button"
                        onClick={() => handleClick(activity)}
                        className={`flex w-full items-center gap-3 px-4 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-inset ${
                          !activity.isRead ? 'bg-pink-50/50' : ''
                        }`}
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
                        {!activity.isRead && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-pink-500" aria-hidden />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </main>
    </AppLayout>
  );
}
