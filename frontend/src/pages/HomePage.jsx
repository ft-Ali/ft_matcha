import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Card, CardContent, Input, Label } from '@/components/ui';
import { ROUTES } from '@/constants/routes';
import { useAuth } from '@/contexts/AuthContext';

export default function HomePage() {
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [authError, setAuthError] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [verificationLink, setVerificationLink] = useState('');
  const [loading, setLoading] = useState(false);

  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [registerForm, setRegisterForm] = useState({
    firstName: '',
    lastName: '',
    username: '',
    email: '',
    password: '',
  });

  const navigate = useNavigate();
  const { login, register, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      navigate(ROUTES.DASHBOARD);
    }
  }, [isAuthenticated, navigate]);

  const testimonials = [
    {
      name: 'Marie & Lucas',
      pets: 'Golden Retriever & Husky',
      story: 'Nos chiens se sont rencontrés avant nous ! Maintenant nous formons une famille de 4.',
      image: '/image/mbappe.png',
    },
    {
      name: 'Sophie & Thomas',
      pets: '2 Chats Maine Coon',
      story: 'Grâce à PetMatch, j\'ai trouvé quelqu\'un qui comprend ma passion pour les félins.',
      image: '/image/mbappe.png',
    },
    {
      name: 'Alex & Emma',
      pets: 'Lapin & Cochon d\'Inde',
      story: 'Qui aurait cru que nos petits compagnons nous rapprocheraient autant ?',
      image: '/image/mbappe.png',
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % testimonials.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [testimonials.length]);

  const openLoginModal = () => {
    setShowLoginModal(true);
    setShowRegisterModal(false);
  };

  const openRegisterModal = () => {
    setShowRegisterModal(true);
    setShowLoginModal(false);
  };

  const closeModals = () => {
    setShowLoginModal(false);
    setShowRegisterModal(false);
    setAuthError('');
    setAuthMessage('');
    setVerificationLink('');
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    setAuthError('');
    setLoading(true);
    try {
      await login(loginForm);
      closeModals();
      navigate(ROUTES.DASHBOARD);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setAuthError('');
    setAuthMessage('');
    setVerificationLink('');
    setLoading(true);
    try {
      const result = await register(registerForm);
      setAuthMessage(result.message);
      setVerificationLink(result.verificationLink || '');
      setShowRegisterModal(false);
      setShowLoginModal(true);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-indigo-50">
      <img
        className="h-[110px] w-[110px] rounded-full"
        src="image/logo.png"
        alt="Logo PetMatch"
      />

      <nav className="fixed left-1/2 top-6 z-50 -translate-x-1/2 transform rounded-full border border-white/20 bg-white/80 px-8 py-4 shadow-xl backdrop-blur-lg">
        <div className="flex items-center space-x-8">
          <div className="hidden space-x-6 text-sm md:flex">
            <a href="#features" className="text-gray-600 transition-colors hover:text-purple-600">
              Découvrir
            </a>
            <a href="#stories" className="text-gray-600 transition-colors hover:text-purple-600">
              Histoires
            </a>
            <button
              onClick={() => navigate(ROUTES.DASHBOARD)}
              className="text-gray-600 transition-colors hover:text-purple-600"
            >
              App
            </button>
          </div>
          <div className="flex space-x-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={openLoginModal}
              className="text-gray-600 hover:text-purple-600"
            >
              Connexion
            </Button>
            <button
              onClick={openRegisterModal}
              className="rounded-full bg-gradient-to-r from-pink-500 to-purple-600 px-6 text-white hover:from-pink-600 hover:to-purple-700"
            >
              Rejoindre
            </button>
          </div>
        </div>
      </nav>

      <section className="relative flex min-h-screen items-center justify-center overflow-hidden pt-20">
        <div className="absolute inset-0">
          <div className="absolute left-10 top-20 h-20 w-20 animate-bounce rounded-full bg-pink-200 opacity-60"></div>
          <div className="absolute right-20 top-40 h-16 w-16 animate-pulse rounded-full bg-purple-200 opacity-60"></div>
          <div className="absolute bottom-40 left-20 h-24 w-24 animate-bounce rounded-full bg-indigo-200 opacity-60 delay-1000"></div>
          <div className="absolute bottom-20 right-10 h-12 w-12 animate-pulse rounded-full bg-pink-300 opacity-60 delay-500"></div>
        </div>

        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 lg:grid-cols-2">
          <div className="text-center lg:text-left">
            <div className="mb-6 inline-flex items-center rounded-full border border-white/30 bg-white/60 px-4 py-2 backdrop-blur-sm">
              <span className="mr-2 text-2xl">💕</span>
              <span className="text-sm font-medium text-gray-700">Plus de 50,000 couples formés</span>
            </div>

            <h1 className="mb-6 text-5xl font-bold leading-tight lg:text-7xl">
              <span className="bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
                L'amour
              </span>
              <br />
              <span className="text-gray-800">à quatre pattes</span>
            </h1>

            <p className="mb-8 max-w-lg text-xl leading-relaxed text-gray-600">
              Connectez-vous avec des personnes qui partagent votre amour pour les animaux. Parce que les meilleures
              histoires d'amour commencent souvent par une truffe humide et une queue qui remue.
            </p>

            <div className="mb-8 flex flex-col gap-4 sm:flex-row">
              <button
                onClick={openRegisterModal}
                className="transform rounded-full bg-gradient-to-r from-pink-500 to-purple-600 px-8 py-4 text-lg text-white shadow-lg transition-all duration-300 hover:-translate-y-1 hover:from-pink-600 hover:to-purple-700 hover:shadow-xl"
              >
                <span className="mr-2 text-blue-500">🐾</span>
                Commencer l'aventure
              </button>
            </div>

            <div className="flex items-center space-x-6 text-sm text-gray-500">
              <div className="flex items-center">
                <span className="mr-1 text-green-500">✓</span>
                Inscription gratuite
              </div>
              <div className="flex items-center">
                <span className="mr-1 text-green-500">✓</span>
                Profils vérifiés
              </div>
              <div className="flex items-center">
                <span className="mr-1 text-green-500">✓</span>
                100% sécurisé
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="relative py-20">
        <div className="mx-auto max-w-6xl px-4">
          <div className="mb-16 text-center">
            <h2 className="mb-6 text-4xl font-bold lg:text-5xl">
              <span className="bg-gradient-to-r from-pink-500 to-purple-600 bg-clip-text text-transparent">
                Pourquoi PetMatch ?
              </span>
            </h2>
            <p className="mx-auto max-w-3xl text-xl text-gray-600">
              Une expérience de rencontre unique, pensée spécialement pour les amoureux des animaux
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            <Card className="group border-0 bg-gradient-to-br from-pink-50 to-purple-50 transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl">
              <CardContent className="p-8 text-center">
                <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 transition-transform duration-300 group-hover:scale-110">
                  <span className="text-2xl">🧬</span>
                </div>
                <h3 className="mb-4 text-2xl font-bold text-gray-800">Matching Intelligent</h3>
                <p className="leading-relaxed text-gray-600">
                  Notre IA analyse la compatibilité entre vous et vos animaux pour des rencontres parfaites
                </p>
              </CardContent>
            </Card>

            <Card className="group border-0 bg-gradient-to-br from-purple-50 to-indigo-50 transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl">
              <CardContent className="p-8 text-center">
                <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-600 transition-transform duration-300 group-hover:scale-110">
                  <span className="text-2xl">🛡️</span>
                </div>
                <h3 className="mb-4 text-2xl font-bold text-gray-800">Sécurité Maximale</h3>
                <p className="leading-relaxed text-gray-600">
                  Vérification d'identité, modération 24/7 et signalement pour une communauté saine
                </p>
              </CardContent>
            </Card>

            <Card className="group border-0 bg-gradient-to-br from-indigo-50 to-pink-50 transition-all duration-500 hover:-translate-y-2 hover:shadow-2xl">
              <CardContent className="p-8 text-center">
                <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-r from-indigo-500 to-pink-600 transition-transform duration-300 group-hover:scale-110">
                  <span className="text-2xl">🌍</span>
                </div>
                <h3 className="mb-4 text-2xl font-bold text-gray-800">Communauté Globale</h3>
                <p className="leading-relaxed text-gray-600">
                  Rejoignez une communauté mondiale de passionnés d'animaux dans plus de 50 pays
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      <section
        id="stories"
        className="relative overflow-hidden bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-600 py-20 text-white"
      >
        <div className="absolute inset-0 bg-black/20"></div>
        <div className="relative z-10 mx-auto max-w-6xl px-4">
          <div className="mb-16 text-center">
            <h2 className="mb-6 text-4xl font-bold lg:text-5xl">Histoires de Réussite</h2>
            <p className="mx-auto max-w-3xl text-xl opacity-90">
              Découvrez comment PetMatch a changé la vie de milliers de couples et leurs compagnons
            </p>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-3xl">
              <div
                className="flex transition-transform duration-500 ease-in-out"
                style={{ transform: `translateX(-${currentSlide * 100}%)` }}
              >
                {testimonials.map((testimonial, index) => (
                  <div key={index} className="w-full flex-shrink-0">
                    <div className="mx-4 rounded-3xl bg-white/10 p-8 backdrop-blur-lg">
                      <div className="grid items-center gap-8 md:grid-cols-2">
                        <div>
                          <img
                            src={testimonial.image || '/placeholder.svg'}
                            alt={testimonial.name}
                            className="h-80 w-full rounded-2xl object-cover"
                          />
                        </div>
                        <div>
                          <h3 className="mb-2 text-3xl font-bold">{testimonial.name}</h3>
                          <p className="mb-6 text-lg opacity-80">{testimonial.pets}</p>
                          <p className="mb-6 text-xl italic leading-relaxed">"{testimonial.story}"</p>
                          <div className="flex space-x-2">
                            <span className="text-2xl">⭐</span>
                            <span className="text-2xl">⭐</span>
                            <span className="text-2xl">⭐</span>
                            <span className="text-2xl">⭐</span>
                            <span className="text-2xl">⭐</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-8 flex justify-center space-x-2">
              {testimonials.map((_, index) => (
                <button
                  key={index}
                  onClick={() => setCurrentSlide(index)}
                  className={`h-3 w-3 rounded-full transition-all duration-300 ${
                    index === currentSlide ? 'bg-white' : 'bg-white/50'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-gradient-to-br from-gray-900 via-purple-900 to-indigo-900 py-20 text-white">
        <div className="absolute inset-0">
          <div className="absolute left-10 top-10 h-32 w-32 rounded-full bg-pink-500/20 blur-xl"></div>
          <div className="absolute bottom-10 right-10 h-40 w-40 rounded-full bg-purple-500/20 blur-xl"></div>
        </div>

        <div className="relative z-10 mx-auto max-w-4xl px-4 text-center">
          <h2 className="mb-6 text-4xl font-bold leading-tight lg:text-6xl">
            Votre histoire d'amour
            <br />
            <span className="bg-gradient-to-r from-pink-400 to-purple-400 bg-clip-text text-transparent">
              commence ici
            </span>
          </h2>
          <p className="mx-auto mb-8 max-w-2xl text-xl leading-relaxed opacity-90">
            Rejoignez la communauté PetMatch dès aujourd'hui et découvrez l'amour à travers les yeux de vos compagnons à
            quatre pattes.
          </p>

          <div className="mb-8 flex flex-col justify-center gap-4 sm:flex-row">
            <button
              onClick={openRegisterModal}
              className="transform rounded-full bg-gradient-to-r from-pink-500 to-purple-600 px-10 py-4 text-lg text-white shadow-2xl transition-all duration-300 hover:-translate-y-1 hover:from-pink-600 hover:to-purple-700 hover:shadow-pink-500/25"
            >
              <span className="mr-2">💕</span>
              Créer mon profil
            </button>
          </div>

          <p className="text-sm opacity-70">
            Gratuit pour toujours • Plus de 50,000 couples formés • Disponible sur iOS et Android
          </p>
        </div>
      </section>

      <footer className="bg-gray-900 py-12 text-white">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex flex-col items-center justify-between md:flex-row">
            <img
              className="h-[110px] w-[110px] rounded-full"
              src="image/logo.png"
              alt="Logo PetMatch"
            />

            <div className="flex space-x-8 text-sm text-gray-400">
              <a href="#" className="transition-colors hover:text-white">
                Confidentialité
              </a>
              <a href="#" className="transition-colors hover:text-white">
                Conditions
              </a>
              <a href="#" className="transition-colors hover:text-white">
                Support
              </a>
              <a href="#" className="transition-colors hover:text-white">
                Blog
              </a>
            </div>
          </div>

          <div className="mt-8 border-t border-gray-800 pt-8 text-center text-sm text-gray-400">
            <p>&copy; 2025 PetMatch. Fait avec ❤️ pour les amoureux des animaux.</p>
          </div>
        </div>
      </footer>

      {showLoginModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
            <button
              onClick={closeModals}
              className="absolute right-6 top-6 text-2xl text-gray-400 hover:text-gray-600"
            >
              ×
            </button>
            <div className="mb-8 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600">
                <span className="text-2xl text-white">🐾</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-800">Bon retour !</h2>
              <p className="text-gray-600">Connectez-vous à votre compte</p>
            </div>
            <form onSubmit={handleLogin} className="space-y-6">
              {authMessage && (
                <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
                  <p>{authMessage}</p>
                  {verificationLink && (
                    <p className="mt-2 break-all">
                      Lien de vérification :{' '}
                      <a href={verificationLink} className="font-medium text-purple-600 underline">
                        {verificationLink}
                      </a>
                    </p>
                  )}
                </div>
              )}
              {authError && showLoginModal && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{authError}</p>
              )}
              <div>
                <Label htmlFor="login-username" className="font-medium text-gray-700">
                  Nom d'utilisateur
                </Label>
                <Input
                  id="login-username"
                  type="text"
                  value={loginForm.username}
                  onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                  placeholder="votre_username"
                  required
                  className="mt-2 rounded-xl border-gray-200 focus:border-purple-500 focus:ring-purple-500"
                />
              </div>
              <div>
                <Label htmlFor="login-password" className="font-medium text-gray-700">
                  Mot de passe
                </Label>
                <Input
                  id="login-password"
                  type="password"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  placeholder="••••••••"
                  required
                  className="mt-2 rounded-xl border-gray-200 focus:border-purple-500 focus:ring-purple-500"
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full rounded-xl py-3 text-lg">
                {loading ? 'Connexion...' : 'Se connecter'}
              </Button>
              <div className="space-y-2 text-center text-sm text-gray-600">
                <p>
                  Nouveau sur PetMatch ?{' '}
                  <button
                    type="button"
                    onClick={openRegisterModal}
                    className="font-medium text-purple-600 hover:underline"
                  >
                    Créer un compte
                  </button>
                </p>
                <p>
                  <Link to={ROUTES.FORGOT_PASSWORD} onClick={closeModals} className="text-purple-600 hover:underline">
                    Mot de passe oublié ?
                  </Link>
                </p>
              </div>
            </form>
          </div>
        </div>
      )}

      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
            <button
              onClick={closeModals}
              className="absolute right-6 top-6 text-2xl text-gray-400 hover:text-gray-600"
            >
              ×
            </button>
            <div className="mb-8 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600">
                <span className="text-2xl text-white">💕</span>
              </div>
              <h2 className="text-2xl font-bold text-gray-800">Rejoignez PetMatch</h2>
              <p className="text-gray-600">Trouvez l'amour grâce à vos animaux</p>
            </div>
            <form onSubmit={handleRegister} className="space-y-4">
              {authError && showRegisterModal && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">{authError}</p>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="register-firstName" className="font-medium text-gray-700">
                    Prénom
                  </Label>
                  <Input
                    id="register-firstName"
                    type="text"
                    value={registerForm.firstName}
                    onChange={(e) => setRegisterForm({ ...registerForm, firstName: e.target.value })}
                    placeholder="Prénom"
                    required
                    className="mt-2 rounded-xl border-gray-200"
                  />
                </div>
                <div>
                  <Label htmlFor="register-lastName" className="font-medium text-gray-700">
                    Nom
                  </Label>
                  <Input
                    id="register-lastName"
                    type="text"
                    value={registerForm.lastName}
                    onChange={(e) => setRegisterForm({ ...registerForm, lastName: e.target.value })}
                    placeholder="Nom"
                    required
                    className="mt-2 rounded-xl border-gray-200"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="register-username" className="font-medium text-gray-700">
                  Nom d'utilisateur
                </Label>
                <Input
                  id="register-username"
                  type="text"
                  value={registerForm.username}
                  onChange={(e) => setRegisterForm({ ...registerForm, username: e.target.value })}
                  placeholder="username"
                  required
                  className="mt-2 rounded-xl border-gray-200"
                />
              </div>
              <div>
                <Label htmlFor="register-email" className="font-medium text-gray-700">
                  Email
                </Label>
                <Input
                  id="register-email"
                  type="email"
                  value={registerForm.email}
                  onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })}
                  placeholder="votre@email.com"
                  required
                  className="mt-2 rounded-xl border-gray-200"
                />
              </div>
              <div>
                <Label htmlFor="register-password" className="font-medium text-gray-700">
                  Mot de passe
                </Label>
                <Input
                  id="register-password"
                  type="password"
                  value={registerForm.password}
                  onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })}
                  placeholder="8+ caractères, majuscule, chiffre"
                  required
                  className="mt-2 rounded-xl border-gray-200"
                />
              </div>
              <Button type="submit" disabled={loading} className="w-full rounded-xl py-3 text-lg">
                {loading ? 'Création...' : 'Créer mon compte'}
              </Button>
              <div className="text-center text-sm text-gray-600">
                <p>
                  Déjà membre ?{' '}
                  <button
                    type="button"
                    onClick={openLoginModal}
                    className="font-medium text-purple-600 hover:underline"
                  >
                    Se connecter
                  </button>
                </p>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
