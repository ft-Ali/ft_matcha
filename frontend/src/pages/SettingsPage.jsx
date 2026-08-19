import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import {
  Button,
  Card,
  CardContent,
  Input,
  Label,
} from '@/components/ui';
import { authApi } from '@/api/auth';
import { profileApi } from '@/api/profile';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/contexts/AuthContext';

function Section({ title, children, danger }) {
  return (
    <section>
      <h2 className={`mb-2 text-xs font-semibold uppercase tracking-wide ${danger ? 'text-red-600' : 'text-purple-600'}`}>
        {title}
      </h2>
      <Card className={`rounded-2xl shadow-sm backdrop-blur-sm ${danger ? 'border-red-200 bg-red-50/30' : 'border-purple-100 bg-white/80'}`}>
        <CardContent className="p-4">{children}</CardContent>
      </Card>
    </section>
  );
}

function InfoRow({ label, value }) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-purple-50 py-2.5 last:border-0">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-800">{value}</span>
    </div>
  );
}

export default function SettingsPage() {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();

  const [accountData, setAccountData] = useState({
    email: user?.email || '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [isEditing, setIsEditing] = useState({ email: false, password: false });
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user?.email) {
      setAccountData((prev) => ({ ...prev, email: user.email }));
    }
  }, [user?.email]);

  const handleInputChange = (field, value) => {
    setAccountData((prev) => ({ ...prev, [field]: value }));
  };

  const clearFeedback = () => {
    setError('');
    setMessage('');
  };

  const handleSaveEmail = async () => {
    clearFeedback();
    setLoading(true);
    try {
      await profileApi.updateMe({ email: accountData.email });
      await refreshUser();
      setIsEditing((prev) => ({ ...prev, email: false }));
      setMessage('Email mis à jour');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err.message || 'Impossible de mettre à jour l\'email');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePassword = async () => {
    clearFeedback();

    if (!accountData.currentPassword) {
      setError('Veuillez entrer votre mot de passe actuel');
      return;
    }
    if (accountData.newPassword !== accountData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    setLoading(true);
    try {
      await authApi.changePassword({
        currentPassword: accountData.currentPassword,
        newPassword: accountData.newPassword,
        confirmPassword: accountData.confirmPassword,
      });
      setIsEditing((prev) => ({ ...prev, password: false }));
      setAccountData((prev) => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      }));
      setMessage('Mot de passe modifié');
      setTimeout(() => setMessage(''), 3000);
    } catch (err) {
      setError(err.message || 'Impossible de changer le mot de passe');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setShowLogoutDialog(false);
    navigate(ROUTES.HOME);
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmation !== 'SUPPRIMER') {
      setError('Tapez SUPPRIMER pour confirmer');
      return;
    }
    if (!deletePassword) {
      setError('Mot de passe requis pour supprimer le compte');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await authApi.deleteAccount(deletePassword);
      await logout();
      navigate(ROUTES.HOME);
    } catch (err) {
      setError(err.message || 'Impossible de supprimer le compte');
    } finally {
      setLoading(false);
    }
  };

  const cancelEdit = (field) => {
    setIsEditing((prev) => ({ ...prev, [field]: false }));
    setError('');
    if (field === 'email') {
      setAccountData((prev) => ({ ...prev, email: user?.email || '' }));
    }
    if (field === 'password') {
      setAccountData((prev) => ({
        ...prev,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      }));
    }
  };

  const closeDeleteDialog = () => {
    setShowDeleteDialog(false);
    setDeleteConfirmation('');
    setDeletePassword('');
    setError('');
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

        <header className="flex items-start justify-between gap-3 rounded-2xl border border-purple-100 bg-white/80 px-4 py-4 shadow-sm backdrop-blur-sm">
          <div>
            <p className="text-xs text-gray-500">Compte</p>
            <h1 className="text-xl font-bold">
              <span className="bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent">
                Paramètres
              </span>
            </h1>
            <p className="mt-1 text-sm text-gray-500">Connexion et sécurité</p>
          </div>
          <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
            user?.isVerified
              ? 'bg-emerald-100 text-emerald-700'
              : 'bg-amber-100 text-amber-700'
          }`}
          >
            {user?.isVerified ? 'Vérifié' : 'Non vérifié'}
          </span>
        </header>

        {(message || error) && (
          <div className={`rounded-2xl border px-4 py-3 text-sm ${
            error
              ? 'border-red-200 bg-red-50 text-red-600'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
          >
            {error || message}
          </div>
        )}

        <Section title="Informations du compte">
          <InfoRow label="Nom d'utilisateur" value={`@${user?.username}`} />
          <InfoRow
            label="Compte créé"
            value={user?.createdAt ? new Date(user.createdAt).toLocaleDateString('fr-FR') : '—'}
          />
          <InfoRow
            label="Email vérifié"
            value={user?.isVerified ? 'Oui' : 'Non'}
          />
        </Section>

        <Section title="Adresse email">
          {!isEditing.email ? (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-gray-800">{accountData.email}</p>
                <p className="text-xs text-gray-500">Utilisée pour la connexion</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  clearFeedback();
                  setIsEditing((prev) => ({ ...prev, email: true }));
                }}
              >
                Modifier
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <Label htmlFor="email">Nouvelle adresse email</Label>
                <Input
                  id="email"
                  type="email"
                  value={accountData.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                  className="mt-1.5 border-purple-100 focus:border-purple-300"
                />
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={handleSaveEmail} disabled={loading}>
                  {loading ? 'Enregistrement...' : 'Enregistrer'}
                </Button>
                <Button size="sm" variant="outline" onClick={() => cancelEdit('email')}>
                  Annuler
                </Button>
              </div>
            </div>
          )}
        </Section>

        <Section title="Mot de passe">
          {!isEditing.password ? (
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium text-gray-800">••••••••</p>
                <p className="text-xs text-gray-500">Modifiez votre mot de passe de connexion</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  clearFeedback();
                  setIsEditing((prev) => ({ ...prev, password: true }));
                }}
              >
                Changer
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <Label htmlFor="currentPassword">Mot de passe actuel</Label>
                <Input
                  id="currentPassword"
                  type="password"
                  value={accountData.currentPassword}
                  onChange={(e) => handleInputChange('currentPassword', e.target.value)}
                  className="mt-1.5 border-purple-100"
                />
              </div>
              <div>
                <Label htmlFor="newPassword">Nouveau mot de passe</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={accountData.newPassword}
                  onChange={(e) => handleInputChange('newPassword', e.target.value)}
                  className="mt-1.5 border-purple-100"
                />
              </div>
              <div>
                <Label htmlFor="confirmPassword">Confirmer</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={accountData.confirmPassword}
                  onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                  className="mt-1.5 border-purple-100"
                />
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={handleSavePassword} disabled={loading}>
                  {loading ? 'Enregistrement...' : 'Enregistrer'}
                </Button>
                <Button size="sm" variant="outline" onClick={() => cancelEdit('password')}>
                  Annuler
                </Button>
              </div>
            </div>
          )}
        </Section>

        <Section title="Zone sensible" danger>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-purple-100 bg-white/60 px-3 py-3">
              <div>
                <p className="text-sm font-medium text-gray-800">Déconnexion</p>
                <p className="text-xs text-gray-500">Quitter la session sur cet appareil</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => setShowLogoutDialog(true)}>
                Déconnexion
              </Button>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/50 px-3 py-3">
              <div>
                <p className="text-sm font-medium text-red-800">Supprimer le compte</p>
                <p className="text-xs text-red-600">Action irréversible</p>
              </div>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => {
                  clearFeedback();
                  setShowDeleteDialog(true);
                }}
              >
                Supprimer
              </Button>
            </div>
          </div>
        </Section>
      </main>

      {showLogoutDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-purple-100 bg-white p-5 shadow-xl">
            <h2 className="text-lg font-bold text-gray-900">Confirmer la déconnexion</h2>
            <p className="mt-2 text-sm text-gray-600">
              Vous devrez vous reconnecter pour accéder à votre compte.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setShowLogoutDialog(false)}>
                Annuler
              </Button>
              <Button size="sm" onClick={handleLogout}>
                Déconnexion
              </Button>
            </div>
          </div>
        </div>
      )}

      {showDeleteDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-5 shadow-xl">
            <h2 className="text-lg font-bold text-red-800">Supprimer le compte</h2>
            <p className="mt-2 text-sm text-gray-600">
              Tapez <strong>SUPPRIMER</strong> et votre mot de passe pour confirmer.
            </p>
            <Input
              value={deleteConfirmation}
              onChange={(e) => setDeleteConfirmation(e.target.value)}
              placeholder="SUPPRIMER"
              className="mt-4 border-red-200"
            />
            <Input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Mot de passe"
              className="mt-2 border-red-200"
            />
            {error && showDeleteDialog && (
              <p className="mt-2 text-sm text-red-600">{error}</p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={closeDeleteDialog}>
                Annuler
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={handleDeleteAccount}
                disabled={loading || deleteConfirmation !== 'SUPPRIMER'}
              >
                Supprimer définitivement
              </Button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
