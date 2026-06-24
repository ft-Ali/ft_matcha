import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AppLayout from '@/components/layout/AppLayout';
import PageHeader from '@/components/layout/PageHeader';
import {
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Label,
  Textarea,
} from '@/components/ui';
import { usersApi } from '@/api/users';
import { ROUTES } from '@/constants/routes';

function formatLastSeen(isOnline, lastSeen) {
  if (isOnline) return 'En ligne';
  if (!lastSeen) return 'Hors ligne';
  const diffMs = Date.now() - new Date(lastSeen).getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 60) return `Vu il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Vu il y a ${hours}h`;
  return `Vu il y a ${Math.floor(hours / 24)}j`;
}

export default function UserProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [relationship, setRelationship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await usersApi.getProfile(id);
      setProfile(data.profile);
      setRelationship(data.relationship);
    } catch (err) {
      setError(err.message || 'Profil introuvable');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleLike = async () => {
    setActionLoading(true);
    setMessage('');
    try {
      const result = await usersApi.like(id);
      setMessage(result.message);
      setRelationship((prev) => ({
        ...prev,
        hasLiked: true,
        isMatch: result.isMatch,
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnlike = async () => {
    setActionLoading(true);
    setMessage('');
    try {
      await usersApi.unlike(id);
      setMessage('Like retiré');
      setRelationship((prev) => ({
        ...prev,
        hasLiked: false,
        isMatch: false,
      }));
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleBlock = async () => {
    if (!window.confirm('Bloquer cet utilisateur ? Vous ne pourrez plus voir son profil.')) return;
    setActionLoading(true);
    try {
      await usersApi.block(id);
      navigate(ROUTES.DISCOVER);
    } catch (err) {
      setError(err.message);
      setActionLoading(false);
    }
  };

  const handleReport = async () => {
    setActionLoading(true);
    try {
      await usersApi.report(id, reportReason);
      setMessage('Signalement envoyé');
      setShowReport(false);
      setReportReason('');
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <AppLayout>
        <div className="flex justify-center py-20">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
        </div>
      </AppLayout>
    );
  }

  if (error && !profile) {
    return (
      <AppLayout>
        <div className="mx-auto max-w-lg px-4 py-20 text-center">
          <p className="mb-4 text-red-600">{error}</p>
          <Button onClick={() => navigate(ROUTES.DISCOVER)}>Retour à Découvrir</Button>
        </div>
      </AppLayout>
    );
  }

  const mainPhoto = profile.photos?.find((p) => p.isProfile) || profile.photos?.[0];

  return (
    <AppLayout>
      <PageHeader
        title={profile.displayName}
        subtitle={
          profile.age != null
            ? `${profile.age} ans${profile.locationLabel ? ` · ${profile.locationLabel}` : ''}`
            : profile.locationLabel || ''
        }
        backTo={ROUTES.DISCOVER}
        maxWidth="max-w-4xl"
      />

      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
        {message && (
          <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">{message}</div>
        )}
        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}

        {relationship?.isMatch && (
          <div className="rounded-lg bg-pink-50 p-4 text-center text-pink-700">
            🎉 C&apos;est un match ! Vous pouvez vous envoyer un message.
          </div>
        )}

        <Card className="overflow-hidden border-purple-100 bg-white/60 backdrop-blur-sm">
          <div className="relative">
            <img
              src={mainPhoto?.url || '/placeholder.svg'}
              alt={profile.displayName}
              className="h-80 w-full object-cover"
            />
            <div className="absolute left-4 top-4 flex items-center space-x-2">
              <Badge className="bg-white/90 text-gray-800">
                ⭐ {profile.fameRating.toFixed(1)}
              </Badge>
              {profile.isOnline && (
                <Badge className="bg-green-500 text-white">En ligne</Badge>
              )}
            </div>
            {profile.distance != null && (
              <Badge className="absolute bottom-4 right-4 bg-black/60 text-white">
                📍 {profile.distance} km
              </Badge>
            )}
          </div>

          <CardContent className="space-y-4 p-6">
            <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
              <span>@{profile.username}</span>
              <span>·</span>
              <span>{formatLastSeen(profile.isOnline, profile.lastSeen)}</span>
              {relationship?.likedMe && !relationship?.hasLiked && (
                <>
                  <span>·</span>
                  <span className="font-medium text-pink-600">Vous a liké</span>
                </>
              )}
            </div>

            {profile.biography && (
              <p className="text-gray-700">{profile.biography}</p>
            )}

            {profile.tags?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {profile.tags.map((tag) => (
                  <Badge key={tag} variant="secondary">
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}

            {profile.photos?.length > 1 && (
              <div className="grid grid-cols-4 gap-2">
                {profile.photos.map((photo) => (
                  <img
                    key={photo.id}
                    src={photo.url}
                    alt=""
                    className="h-20 w-full rounded-lg object-cover"
                  />
                ))}
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              {relationship?.hasLiked ? (
                <Button
                  variant="outline"
                  onClick={handleUnlike}
                  disabled={actionLoading}
                  className="border-pink-300 text-pink-600"
                >
                  💔 Retirer le like
                </Button>
              ) : (
                <Button
                  onClick={handleLike}
                  disabled={actionLoading}
                  className="bg-gradient-to-r from-pink-500 to-purple-600 text-white"
                >
                  ❤️ J&apos;aime
                </Button>
              )}

              {relationship?.isMatch && (
                <Button
                  variant="outline"
                  onClick={() => navigate(`${ROUTES.MESSAGES}?with=${profile.id}`)}
                >
                  💬 Message
                </Button>
              )}

              <Button
                variant="outline"
                onClick={handleBlock}
                disabled={actionLoading}
                className="border-gray-300 text-gray-600"
              >
                🚫 Bloquer
              </Button>

              <Button
                variant="outline"
                onClick={() => setShowReport(!showReport)}
                className="border-gray-300 text-gray-600"
              >
                ⚠️ Signaler
              </Button>
            </div>

            {showReport && (
              <div className="space-y-3 rounded-lg border border-orange-200 bg-orange-50 p-4">
                <Label>Raison du signalement</Label>
                <Textarea
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Faux profil, comportement inapproprié..."
                  rows={3}
                />
                <Button onClick={handleReport} disabled={actionLoading} size="sm">
                  Envoyer le signalement
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
