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
        <div className="flex items-center justify-between gap-3 pr-36 sm:pr-0">
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(backTo)}
              className="shrink-0 px-1 text-purple-600 hover:text-purple-700 sm:px-3"
            >
              <span className="sm:hidden text-lg leading-none">←</span>
              <span className="hidden sm:inline">{backLabel}</span>
            </Button>
            <div className="min-w-0">
              <h1 className="truncate bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-xl font-bold text-transparent sm:text-2xl">
                {title}
              </h1>
              {subtitle && <p className="hidden text-sm text-gray-600 sm:block">{subtitle}</p>}
            </div>
          </div>
          {children}
        </div>
      </div>
    </header>
  );
}
