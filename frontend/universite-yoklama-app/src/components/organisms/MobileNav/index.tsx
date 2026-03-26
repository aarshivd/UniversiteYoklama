'use client';


import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';
import { useAuth } from '@/contexts/AuthContext';
import { useTranslation } from '@/hooks/useTranslation';
import { getNavigationByRole } from '@/utils/navigation';

import type { UserRole } from '@/utils/constants';
import type { NavSection, NavItem } from '@/utils/navigation';

// ============================================================================
// TYPES
// ============================================================================
interface MobileNavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

// ============================================================================
// HELPER: GET MOBILE NAV ITEMS
// ============================================================================
function getMobileNavItems(navigation: NavSection[]): MobileNavItem[] {
  // Flatten all navigation items and take the first 5 most important ones
  const allItems: MobileNavItem[] = [];

  navigation.forEach((section: NavSection) => {
    section.items.forEach((item: NavItem) => {
      if (item.href && !item.children) {
        allItems.push({
          label: item.label,
          href: item.href,
          icon: item.icon,
        });
      }
      // If item has children, add the first child
      else if (item.children && item.children.length > 0) {
        const firstChild = item.children[0];
        if (firstChild) {
          allItems.push({
            label: firstChild.label,
            href: firstChild.href,
            icon: firstChild.icon,
          });
        }
      }
    });
  });

  // Return first 5 items for mobile navigation
  return allItems.slice(0, 5);
}

// ============================================================================
// MOBILE NAV ITEM COMPONENT
// ============================================================================
interface MobileNavItemProps {
  readonly item: MobileNavItem;
  readonly isActive: boolean;
}

function MobileNavItemComponent({ item, isActive }: MobileNavItemProps) {
  const Icon = item.icon;

  return (
    <Link
      to={item.href}
      className={cn(
        'relative flex flex-col items-center justify-center gap-1 py-2 px-3',
        'transition-colors duration-200',
        'min-w-0 flex-1'
      )}
    >
      {/* Active Indicator Background */}
      {isActive && (
        <motion.div
          layoutId="mobileActiveTab"
          className="absolute inset-0 bg-mtu-turquoise-500/15 dark:bg-mtu-turquoise-500/20 rounded-xl"
          transition={{
            type: 'spring',
            stiffness: 500,
            damping: 30,
          }}
        />
      )}

      {/* Icon */}
      <div className="relative z-10">
        <Icon
          className={cn(
            'h-5 w-5 transition-colors',
            isActive
              ? 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400'
              : 'text-mtu-navy-400 dark:text-mtu-gray-400'
          )}
        />
      </div>

      {/* Label */}
      <span
        className={cn(
          'relative z-10 text-xs font-medium transition-colors truncate max-w-full',
          isActive
            ? 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400'
            : 'text-mtu-navy-400 dark:text-mtu-gray-400'
        )}
      >
        {item.label}
      </span>
    </Link>
  );
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================
export function MobileNav() {
  const { user, activeInterface } = useAuth();
  const { t } = useTranslation();
  const location = useLocation();

  if (!user) return null;

  const navigation = getNavigationByRole(user.userType as UserRole, t, activeInterface);
  const mobileNavItems = getMobileNavItems(navigation);

  return (
    <nav
      className={cn(
        'fixed bottom-0 left-0 right-0 z-40',
        'bg-white/85 dark:bg-mtu-navy-900/85',
        'backdrop-blur-2xl saturate-150 border-t border-mtu-navy-100/30 dark:border-white/10',
        'shadow-[0_-4px_24px_rgba(38,47,89,0.06)] dark:shadow-[0_-4px_24px_rgba(0,0,0,0.2)]',
        'lg:hidden' // Hide on desktop
      )}
    >
      <div className="flex items-center justify-around px-2 pb-safe">
        {mobileNavItems.map((item) => (
          <MobileNavItemComponent
            key={item.href}
            item={item}
            isActive={location.pathname === item.href}
          />
        ))}
      </div>
    </nav>
  );
}
