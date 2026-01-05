'use client';

import { motion } from 'framer-motion';
import { cn } from '@/utils/cn';
import { Breadcrumb, type BreadcrumbItem } from '../Breadcrumb';

// ============================================================================
// TYPES
// ============================================================================
interface PageHeaderProps {
  readonly title: string;
  readonly description?: string;
  readonly icon?: React.ComponentType<{ className?: string }>;
  readonly breadcrumbItems?: BreadcrumbItem[];
  readonly actions?: React.ReactNode;
  readonly className?: string;
  readonly showBreadcrumb?: boolean;
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================
export function PageHeader({
  title,
  description,
  icon: Icon,
  breadcrumbItems,
  actions,
  className,
  showBreadcrumb = true,
}: PageHeaderProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn('space-y-4', className)}
    >
      {/* Breadcrumb */}
      {showBreadcrumb && <Breadcrumb items={breadcrumbItems} />}

      {/* Title and Actions Row */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        {/* Title Section */}
        <div className="flex-1 min-w-0">
          {/* Title with Icon */}
          <div className="flex items-center gap-3 mb-2">
            {Icon && (
              <div className="flex-shrink-0 p-2 bg-mtu-turquoise-100 dark:bg-mtu-turquoise-900/30 rounded-xl">
                <Icon className="h-6 w-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
            )}
            <h1 className="text-2xl md:text-3xl font-bold text-mtu-navy-900 dark:text-white truncate">
              {title}
            </h1>
          </div>

          {/* Description */}
          {description && (
            <p className="text-sm md:text-base text-mtu-gray-600 dark:text-mtu-gray-400 max-w-3xl">
              {description}
            </p>
          )}
        </div>

        {/* Actions Section */}
        {actions && (
          <div className="flex-shrink-0 flex items-center gap-2 flex-wrap">
            {actions}
          </div>
        )}
      </div>
    </motion.div>
  );
}
