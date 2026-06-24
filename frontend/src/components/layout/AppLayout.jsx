import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import NotificationBell from '@/components/layout/NotificationBell';

export default function AppLayout({ children }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.HOME);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-indigo-50">
      <NotificationBell />
      {children}
      <div className="fixed bottom-6 right-6 z-50">
        <Button variant="outline" size="sm" onClick={handleLogout} className="border-purple-300 bg-white/90 shadow-lg">
          🚪 Déconnexion
        </Button>
      </div>
    </div>
  );
}
