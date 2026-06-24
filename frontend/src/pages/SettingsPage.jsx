import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import PageHeader from '@/components/layout/PageHeader';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Separator,
} from '@/components/ui';
import { authApi } from '@/api/auth';
import { profileApi } from '@/api/profile';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/contexts/AuthContext';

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

  const handleSaveEmail = async () => {
    setError('');
    setMessage('');
    setLoading(true);
    try {
      await profileApi.updateMe({ email: accountData.email });
      await refreshUser();
      setIsEditing((prev) => ({ ...prev, email: false }));
      setMessage('Email mis à jour avec succès');
    } catch (err) {
      setError(err.message || 'Impossible de mettre à jour l\'email');
    } finally {
      setLoading(false);
    }
  };

  const handleSavePassword = async () => {
    setError('');
    setMessage('');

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
      setMessage('Mot de passe modifié avec succès');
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

  return (
    <AppLayout>
      <PageHeader
        title="Paramètres du compte"
        subtitle="Gérez vos informations de connexion et sécurité"
        maxWidth="max-w-4xl"
      >
        <Badge className={`border ${user?.isVerified ? 'border-green-200 bg-green-100 text-green-700' : 'border-orange-200 bg-orange-100 text-orange-700'}`}>
          {user?.isVerified ? 'Compte vérifié ✓' : 'Email non vérifié'}
        </Badge>
      </PageHeader>

      <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
        {message && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            {message}
          </div>
        )}
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-gray-800">
              <span className="text-xl">🛡️</span>
              <span>Sécurité du compte</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Nom d&apos;utilisateur</span>
              <span className="font-medium">@{user?.username}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Compte créé</span>
              <span className="font-medium">
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString('fr-FR') : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Email vérifié</span>
              <Badge className={user?.isVerified ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                {user?.isVerified ? '✓ Vérifié' : '✗ Non vérifié'}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-gray-800">
              <span className="text-xl">📧</span>
              <span>Adresse email</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isEditing.email ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-800">{accountData.email}</p>
                  <p className="text-sm text-gray-600">Utilisée pour la connexion et les notifications</p>
                </div>
                <Button
                  onClick={() => setIsEditing((prev) => ({ ...prev, email: true }))}
                  variant="outline"
                  className="border-purple-300 text-purple-600 hover:bg-purple-50"
                >
                  ✏️ Modifier
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="email" className="font-medium text-gray-700">
                    Nouvelle adresse email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={accountData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="mt-2 border-purple-200 focus:border-purple-500"
                  />
                </div>
                <div className="flex space-x-3">
                  <Button
                    onClick={handleSaveEmail}
                    disabled={loading}
                    className="bg-gradient-to-r from-pink-500 to-purple-600 text-white"
                  >
                    💾 Sauvegarder
                  </Button>
                  <Button onClick={() => cancelEdit('email')} variant="outline">
                    Annuler
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-purple-100 bg-white/60 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-gray-800">
              <span className="text-xl">🔐</span>
              <span>Mot de passe</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isEditing.password ? (
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-800">••••••••••••</p>
                  <p className="text-sm text-gray-600">Modifiez votre mot de passe de connexion</p>
                </div>
                <Button
                  onClick={() => setIsEditing((prev) => ({ ...prev, password: true }))}
                  variant="outline"
                  className="border-purple-300 text-purple-600 hover:bg-purple-50"
                >
                  🔑 Changer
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
                    className="mt-2 border-purple-200"
                  />
                </div>
                <div>
                  <Label htmlFor="newPassword">Nouveau mot de passe</Label>
                  <Input
                    id="newPassword"
                    type="password"
                    value={accountData.newPassword}
                    onChange={(e) => handleInputChange('newPassword', e.target.value)}
                    className="mt-2 border-purple-200"
                  />
                </div>
                <div>
                  <Label htmlFor="confirmPassword">Confirmer</Label>
                  <Input
                    id="confirmPassword"
                    type="password"
                    value={accountData.confirmPassword}
                    onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                    className="mt-2 border-purple-200"
                  />
                </div>
                <div className="flex space-x-3">
                  <Button onClick={handleSavePassword} disabled={loading} className="bg-gradient-to-r from-pink-500 to-purple-600 text-white">
                    🔐 Enregistrer
                  </Button>
                  <Button onClick={() => cancelEdit('password')} variant="outline">
                    Annuler
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Separator className="my-8" />

        <Card className="border-red-200 bg-white/60 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2 text-red-700">
              <span className="text-xl">⚠️</span>
              <span>Actions de compte</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between rounded-lg border border-orange-200 bg-orange-50 p-4">
              <div>
                <h3 className="font-medium text-orange-800">Se déconnecter</h3>
                <p className="text-sm text-orange-600">Déconnectez-vous sur cet appareil</p>
              </div>
              <Button variant="outline" onClick={() => setShowLogoutDialog(true)} className="border-orange-300 text-orange-600">
                🚪 Déconnexion
              </Button>
            </div>

            <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 p-4">
              <div>
                <h3 className="font-medium text-red-800">Supprimer le compte</h3>
                <p className="text-sm text-red-600">Action irréversible</p>
              </div>
              <Button variant="outline" onClick={() => setShowDeleteDialog(true)} className="border-red-300 text-red-600">
                🗑️ Supprimer
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {showLogoutDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <h2 className="mb-2 text-lg font-bold text-orange-800">Confirmer la déconnexion</h2>
            <p className="mb-6 text-gray-600">Vous devrez vous reconnecter pour accéder à votre compte.</p>
            <div className="flex justify-end space-x-3">
              <Button variant="outline" onClick={() => setShowLogoutDialog(false)}>Annuler</Button>
              <Button onClick={handleLogout} className="bg-orange-500 text-white">Déconnexion</Button>
            </div>
          </div>
        </div>
      )}

      {showDeleteDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <h2 className="mb-2 text-lg font-bold text-red-800">Supprimer le compte</h2>
            <p className="mb-4 text-sm text-gray-600">
              Tapez <strong>SUPPRIMER</strong> et votre mot de passe pour confirmer.
            </p>
            <Input
              value={deleteConfirmation}
              onChange={(e) => setDeleteConfirmation(e.target.value)}
              placeholder="SUPPRIMER"
              className="mb-3 border-red-200"
            />
            <Input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Mot de passe"
              className="mb-6 border-red-200"
            />
            <div className="flex justify-end space-x-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowDeleteDialog(false);
                  setDeleteConfirmation('');
                  setDeletePassword('');
                }}
              >
                Annuler
              </Button>
              <Button
                onClick={handleDeleteAccount}
                disabled={loading || deleteConfirmation !== 'SUPPRIMER'}
                className="bg-red-500 text-white disabled:opacity-50"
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
