import { Routes, Route } from 'react-router-dom';
import { ROUTES } from '@/constants/routes';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import HomePage from '@/pages/HomePage';
import DashboardPage from '@/pages/DashboardPage';
import DiscoverPage from '@/pages/DiscoverPage';
import LikesPage from '@/pages/LikesPage';
import MessagesPage from '@/pages/MessagesPage';
import ProfilePage from '@/pages/ProfilePage';
import SettingsPage from '@/pages/SettingsPage';
import VerifyEmailPage from '@/pages/VerifyEmailPage';
import ForgotPasswordPage from '@/pages/ForgotPasswordPage';
import ResetPasswordPage from '@/pages/ResetPasswordPage';
import UserProfilePage from '@/pages/UserProfilePage';
import ActivityPage from '@/pages/ActivityPage';

function Protected({ children }) {
  return <ProtectedRoute>{children}</ProtectedRoute>;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path={ROUTES.HOME} element={<HomePage />} />
      <Route path={ROUTES.VERIFY_EMAIL} element={<VerifyEmailPage />} />
      <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
      <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />
      <Route path={ROUTES.DASHBOARD} element={<Protected><DashboardPage /></Protected>} />
      <Route path={ROUTES.DISCOVER} element={<Protected><DiscoverPage /></Protected>} />
      <Route path={ROUTES.LIKES} element={<Protected><LikesPage /></Protected>} />
      <Route path={ROUTES.MESSAGES} element={<Protected><MessagesPage /></Protected>} />
      <Route path={ROUTES.PROFILE} element={<Protected><ProfilePage /></Protected>} />
      <Route path={ROUTES.USER_PROFILE} element={<Protected><UserProfilePage /></Protected>} />
      <Route path={ROUTES.SETTINGS} element={<Protected><SettingsPage /></Protected>} />
      <Route path={ROUTES.ACTIVITY} element={<Protected><ActivityPage /></Protected>} />
    </Routes>
  );
}
