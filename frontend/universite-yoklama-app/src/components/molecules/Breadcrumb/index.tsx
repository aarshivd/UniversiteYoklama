'use client';


import { Link, useLocation } from 'react-router-dom';
import { Home, ChevronRight } from 'lucide-react';
import { cn } from '@/utils/cn';

// ============================================================================
// TYPES
// ============================================================================
export interface BreadcrumbItem {
  label: string;
  href?: string;
  icon?: React.ComponentType<{ className?: string }>;
}

interface BreadcrumbProps {
  readonly items?: BreadcrumbItem[];
  readonly className?: string;
}

// ============================================================================
// HELPER: AUTO-GENERATE BREADCRUMBS FROM PATHNAME
// ============================================================================
const pathNameMap: Record<string, string> = {
  dashboard: 'Panel',
  attendance: 'Yoklama',
  students: 'Öğrenciler',
  teachers: 'Öğretmenler',
  courses: 'Dersler',
  reports: 'Raporlar',
  excuses: 'Mazeretler',
  settings: 'Ayarlar',
  profile: 'Profil',
  notifications: 'Bildirimler',
  help: 'Yardım',
  faculties: 'Fakülteler',
  departments: 'Bölümler',
  classes: 'Sınıflar',
  schedule: 'Ders Programı',
  statistics: 'İstatistikler',
  'qr-codes': 'QR Kodları',
  users: 'Kullanıcılar',
  roles: 'Roller',
  permissions: 'İzinler',
  logs: 'Loglar',
  backup: 'Yedekleme',
  system: 'Sistem',
};

function generateBreadcrumbsFromPath(pathname: string): BreadcrumbItem[] {
  // Remove leading slash and split by /
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) {
    return [];
  }

  const breadcrumbs: BreadcrumbItem[] = [];
  let currentPath = '';

  segments.forEach((segment, index) => {
  
    currentPath += `/${segment}`;

    // Get label from map or capitalize segment
    const label =
      pathNameMap[segment] ||
      segment.charAt(0).toUpperCase() + segment.slice(1).replace(/-/g, ' ');

    // Last item should not have href (current page)
    breadcrumbs.push({
      label,
      href: index === segments.length - 1 ? undefined : currentPath,
    });
  });

  return breadcrumbs;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================
export function Breadcrumb({ items, className }: BreadcrumbProps) {
  const location = useLocation();

  // Use provided items or auto-generate from pathname
  const breadcrumbItems = items || generateBreadcrumbsFromPath(location.pathname);

  // Don't render if no breadcrumbs or on home page
  if (breadcrumbItems.length === 0 || location.pathname === '/') {
    return null;
  }

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn('flex items-center gap-2 text-sm', className)}
    >
      {/* Home Link */}
      <Link
        to="/"
        className={cn(
          'flex items-center gap-1.5 px-2 py-1 rounded-lg',
          'text-mtu-gray-500 dark:text-mtu-gray-400',
          'hover:text-mtu-turquoise-600 dark:hover:text-mtu-turquoise-400',
          'hover:bg-mtu-gray-100 dark:hover:bg-white/10',
          'transition-colors'
        )}
        aria-label="Ana Sayfa"
      >
        <Home className="h-4 w-4" />
        <span className="hidden sm:inline">Ana Sayfa</span>
      </Link>

      {/* Breadcrumb Items */}
      {breadcrumbItems.map((item, index) => {
  
        const isLast = index === breadcrumbItems.length - 1;
        const Icon = item.icon;

        return (
          <div key={item.href || item.label} className="flex items-center gap-2">
            {/* Separator */}
            <ChevronRight className="h-4 w-4 text-mtu-gray-400 dark:text-mtu-gray-600 flex-shrink-0" />

            {/* Breadcrumb Item */}
            {isLast ? (
              // Current page (not clickable)
              <span
                className={cn(
                  'flex items-center gap-1.5 px-2 py-1',
                  'text-mtu-navy-900 dark:text-white font-medium',
                  'truncate max-w-[200px] sm:max-w-none'
                )}
                aria-current="page"
              >
                {Icon && <Icon className="h-4 w-4 flex-shrink-0" />}
                {item.label}
              </span>
            ) : (
              // Clickable link
              <Link
                to={item.href!}
                className={cn(
                  'flex items-center gap-1.5 px-2 py-1 rounded-lg',
                  'text-mtu-gray-600 dark:text-mtu-gray-400',
                  'hover:text-mtu-turquoise-600 dark:hover:text-mtu-turquoise-400',
                  'hover:bg-mtu-gray-100 dark:hover:bg-white/10',
                  'transition-colors',
                  'truncate max-w-[200px] sm:max-w-none'
                )}
              >
                {Icon && <Icon className="h-4 w-4 flex-shrink-0" />}
                {item.label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
