import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { notificationsApi } from '@/api/notifications';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/contexts/AuthContext';
import { useSocket } from '@/contexts/SocketContext';

const NotificationContext = createContext(null);

export function getNotificationLabel(notification) {
  const name = notification.fromUser?.displayName || notification.fromUser?.username || 'Quelqu\'un';
  switch (notification.type) {
    case 'like':
      return `${name} vous a liké`;
    case 'view':
      return `${name} a visité votre profil`;
    case 'match':
      return `Nouveau match avec ${name} !`;
    case 'message':
      return `Nouveau message de ${name}`;
    case 'unlike':
      return `${name} a retiré son like`;
    default:
      return 'Nouvelle activité';
  }
}

export function formatNotificationTime(dateStr) {
  if (!dateStr) return '';
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return 'À l\'instant';
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours}h`;
  return `Il y a ${Math.floor(hours / 24)}j`;
}

export function getNotificationRoute(notification) {
  const userId = notification.fromUser?.id;
  if (!userId) return ROUTES.DASHBOARD;
  if (notification.type === 'message') return `${ROUTES.MESSAGES}?with=${userId}`;
  if (notification.type === 'like' || notification.type === 'match' || notification.type === 'unlike') {
    return ROUTES.LIKES;
  }
  return ROUTES.USER_PROFILE.replace(':id', userId);
}

export function NotificationProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { socket } = useSocket();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const [{ notifications: list }, { count }] = await Promise.all([
        notificationsApi.list(),
        notificationsApi.getUnreadCount(),
      ]);
      setNotifications(list);
      setUnreadCount(count);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    refresh();
  }, [isAuthenticated, refresh]);

  useEffect(() => {
    if (!socket || !isAuthenticated) return undefined;

    const onNew = ({ notification, unreadCount: count }) => {
      setNotifications((prev) => {
        if (prev.some((n) => n.id === notification.id)) return prev;
        if (
          notification.type === 'view'
          && notification.fromUser?.id
          && prev.some((n) =>
            n.type === 'view'
            && n.fromUser?.id === notification.fromUser.id
            && Date.now() - new Date(n.createdAt).getTime() < 60_000
          )
        ) {
          return prev;
        }
        return [notification, ...prev];
      });
      if (typeof count === 'number') {
        setUnreadCount(count);
      } else {
        setUnreadCount((prev) => prev + 1);
      }
    };

    socket.on('notification:new', onNew);
    return () => socket.off('notification:new', onNew);
  }, [socket, isAuthenticated]);

  const markRead = useCallback(async (notificationId) => {
    const { count } = await notificationsApi.markRead(notificationId);
    setNotifications((prev) =>
      prev.map((n) => (n.id === notificationId ? { ...n, isRead: true } : n))
    );
    setUnreadCount(count);
  }, []);

  const markAllRead = useCallback(async () => {
    await notificationsApi.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  }, []);

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,
      loading,
      refresh,
      markRead,
      markAllRead,
    }),
    [notifications, unreadCount, loading, refresh, markRead, markAllRead]
  );

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications doit être utilisé dans un NotificationProvider');
  }
  return context;
}
