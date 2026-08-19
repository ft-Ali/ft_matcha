import AppTopBar from '@/components/layout/AppTopBar';

export default function AppLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-pink-50 via-purple-50 to-indigo-50">
      <AppTopBar />
      <div className="flex-1">{children}</div>
      <footer className="mt-auto border-t border-purple-100/80 bg-white/70 px-4 py-6 text-center text-sm text-gray-500 backdrop-blur-sm">
        <p className="font-medium text-purple-700">PetMatch</p>
        <p className="mt-1">© {new Date().getFullYear()} — Trouvez des profils compatibles près de chez vous.</p>
      </footer>
    </div>
  );
}
