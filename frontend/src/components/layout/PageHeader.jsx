import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui';
import { ROUTES } from '@/constants/routes';

export default function PageHeader({
  title,
  subtitle,
  backTo = ROUTES.DASHBOARD,
  backLabel = '← Retour au dashboard',
  maxWidth = 'max-w-6xl',
  children,
}) {
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-purple-100 bg-white/80 backdrop-blur-lg">
      <div className={`${maxWidth} mx-auto px-4 py-4`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(backTo)}
              className="text-purple-600 hover:text-purple-700"
            >
              {backLabel}
            </Button>
            <div>
              <h1 className="bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-2xl font-bold text-transparent">
                {title}
              </h1>
              {subtitle && <p className="text-sm text-gray-600">{subtitle}</p>}
            </div>
          </div>
          {children}
        </div>
      </div>
    </header>
  );
}
