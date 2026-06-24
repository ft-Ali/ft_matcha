import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Button,
} from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import {
  getNotificationLabel,
  useNotifications,
} from '@/contexts/NotificationContext';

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

function notificationIcon(type) {
  switch (type) {
    case 'like':
      return '❤️';
    case 'view':
      return '👀';
    case 'match':
      return '🎉';
    case 'message':
      return '💬';
    case 'unlike':
      return '💔';
    default:
      return '🔔';
  }
}

function getNotificationRoute(notification) {
  const userId = notification.fromUser?.id;
  if (!userId) return ROUTES.DASHBOARD;

  if (notification.type === 'message') {
    return `${ROUTES.MESSAGES}?with=${userId}`;
  }
  if (notification.type === 'like' || notification.type === 'match') {
    return ROUTES.LIKES;
  }
  return `/users/${userId}`;
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const panelRef = useRef(null);
  const {
    notifications,
    unreadCount,
    loading,
    markRead,
    markAllRead,
  } = useNotifications();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (panelRef.current && !panelRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      await markRead(notification.id).catch(() => {});
    }
    setOpen(false);
    navigate(getNotificationRoute(notification));
  };

  return (
    <div className="fixed right-6 top-6 z-50" ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative flex h-11 w-11 items-center justify-center rounded-full border border-purple-200 bg-white/90 shadow-lg transition hover:bg-purple-50"
        aria-label="Notifications"
      >
        <span className="text-xl">🔔</span>
        {unreadCount > 0 && (
          <Badge className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center bg-red-500 px-1 text-xs text-white">
            {unreadCount > 99 ? '99+' : unreadCount}
          </Badge>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-purple-100 bg-white shadow-xl sm:w-96">
          <div className="flex items-center justify-between border-b border-purple-50 px-4 py-3">
            <h3 className="font-semibold text-gray-800">Notifications</h3>
            {unreadCount > 0 && (
              <Button variant="ghost" size="sm" onClick={markAllRead} className="text-purple-600">
                Tout marquer lu
              </Button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {loading && (
              <p className="p-4 text-center text-sm text-gray-500">Chargement...</p>
            )}
            {!loading && notifications.length === 0 && (
              <p className="p-6 text-center text-sm text-gray-500">Aucune notification</p>
            )}
            {notifications.map((notification) => (
              <button
                key={notification.id}
                type="button"
                onClick={() => handleNotificationClick(notification)}
                className={`flex w-full items-start gap-3 border-b border-purple-50 px-4 py-3 text-left transition hover:bg-purple-50 ${
                  !notification.isRead ? 'bg-pink-50/50' : ''
                }`}
              >
                <div className="relative mt-0.5">
                  <Avatar className="h-10 w-10 border border-purple-100">
                    <AvatarImage src={notification.fromUser?.photoUrl} alt="" />
                    <AvatarFallback>
                      {notification.fromUser?.displayName?.[0] || notificationIcon(notification.type)}
                    </AvatarFallback>
                  </Avatar>
                  <span className="absolute -bottom-1 -right-1 text-xs">
                    {notificationIcon(notification.type)}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-gray-800">{getNotificationLabel(notification)}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    {formatRelativeTime(notification.createdAt)}
                  </p>
                </div>
                {!notification.isRead && (
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-pink-500" />
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
