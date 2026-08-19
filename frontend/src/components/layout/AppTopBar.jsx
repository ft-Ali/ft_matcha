import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Button,
} from '@/components/ui';
import { IconBell, IconLogout, IconSettings, IconUser } from '@/components/icons/Icons';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/contexts/AuthContext';
import {
  formatNotificationTime,
  getNotificationLabel,
  getNotificationRoute,
  useNotifications,
} from '@/contexts/NotificationContext';
import { profileApi } from '@/api/profile';

function notificationEmoji(type) {
  switch (type) {
    case 'like': return '❤️';
    case 'view': return '👀';
    case 'match': return '🎉';
    case 'message': return '💬';
    case 'unlike': return '💔';
    default: return '🔔';
  }
}

const ICON_BTN =
  'relative flex h-10 w-10 items-center justify-center rounded-full border border-purple-200 bg-white/90 text-purple-600 shadow-md transition hover:bg-purple-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500';

export default function AppTopBar() {
  const navigate = useNavigate();
  const barRef = useRef(null);
  const { user, logout } = useAuth();
  const {
    notifications,
    unreadCount,
    loading,
    markRead,
    markAllRead,
  } = useNotifications();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [photoUrl, setPhotoUrl] = useState(null);

  const displayName = user?.firstName || user?.username || 'U';

  useEffect(() => {
    profileApi.getMe()
      .then(({ profile }) => {
        const url = profile?.photos?.find((p) => p.isProfile)?.url
          || profile?.photos?.[0]?.url
          || null;
        setPhotoUrl(url);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (barRef.current && !barRef.current.contains(event.target)) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    if (notifOpen || profileOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen, profileOpen]);

  const closeAll = () => {
    setNotifOpen(false);
    setProfileOpen(false);
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      await markRead(notification.id).catch(() => {});
    }
    closeAll();
    navigate(getNotificationRoute(notification));
  };

  const handleLogout = async () => {
    closeAll();
    await logout();
    navigate(ROUTES.HOME);
  };

  const goTo = (route) => {
    closeAll();
    navigate(route);
  };

  return (
    <div ref={barRef} className="fixed right-4 top-4 z-50 flex items-center gap-2">
      <button
        type="button"
        onClick={handleLogout}
        aria-label="Déconnexion"
        className="flex h-10 items-center justify-center gap-2 rounded-full border border-purple-200 bg-white/90 px-2.5 text-xs font-medium text-red-600 shadow-md transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 sm:px-3 sm:text-sm"
      >
        <IconLogout className="h-5 w-5" />
        <span className="hidden sm:inline">Déconnexion</span>
      </button>

      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setProfileOpen(false);
            setNotifOpen((prev) => !prev);
          }}
          className={ICON_BTN}
          aria-label="Notifications"
          aria-expanded={notifOpen}
        >
          <IconBell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center bg-pink-500 px-1 text-xs text-white">
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </button>

        {notifOpen && (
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
                        {notification.fromUser?.displayName?.[0] || notificationEmoji(notification.type)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="absolute -bottom-1 -right-1 text-xs">
                      {notificationEmoji(notification.type)}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-gray-800">{getNotificationLabel(notification)}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {formatNotificationTime(notification.createdAt)}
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

      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setNotifOpen(false);
            setProfileOpen((prev) => !prev);
          }}
          className={ICON_BTN}
          aria-label="Mon profil"
          aria-expanded={profileOpen}
        >
          {photoUrl ? (
            <Avatar className="h-8 w-8">
              <AvatarImage src={photoUrl} alt="" />
              <AvatarFallback className="text-xs">{displayName[0]?.toUpperCase()}</AvatarFallback>
            </Avatar>
          ) : (
            <IconUser className="h-5 w-5" />
          )}
        </button>

        {profileOpen && (
          <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-xl border border-purple-100 bg-white py-1 shadow-xl">
            <div className="border-b border-purple-50 px-4 py-3">
              <p className="truncate text-sm font-semibold text-gray-800">{displayName}</p>
              <p className="truncate text-xs text-gray-500">@{user?.username}</p>
            </div>
            <button
              type="button"
              onClick={() => goTo(ROUTES.PROFILE)}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-purple-50"
            >
              <IconUser className="h-4 w-4 text-purple-600" />
              Mon profil
            </button>
            <button
              type="button"
              onClick={() => goTo(ROUTES.SETTINGS)}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-purple-50"
            >
              <IconSettings className="h-4 w-4 text-purple-600" />
              Paramètres
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
