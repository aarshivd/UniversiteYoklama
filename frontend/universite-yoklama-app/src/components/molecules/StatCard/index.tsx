import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, type LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    label?: string;
  };
  variant?: 'default' | 'navy' | 'turquoise' | 'gold' | 'orange' | 'gradient' | 'success' | 'danger';
  className?: string;
}

const variantStyles = {
  default: {
    card: 'bg-white/80 backdrop-blur-xl border border-mtu-navy-200/30 shadow-[0_8px_32px_rgba(38,47,89,0.06),inset_0_1px_0_rgba(255,255,255,0.6)] dark:bg-mtu-navy-800/50 dark:backdrop-blur-xl dark:border-white/10 dark:shadow-[0_8px_32px_rgba(0,0,0,0.2)]',
    icon: 'bg-mtu-turquoise-100/80 text-mtu-turquoise-600 dark:bg-mtu-turquoise-900/50 dark:text-mtu-turquoise-400',
    title: 'text-mtu-gray-500 dark:text-mtu-gray-400',
    value: 'text-mtu-navy-900 dark:text-white',
    subtitle: 'text-mtu-gray-400 dark:text-mtu-gray-500',
  },
  navy: {
    card: 'bg-gradient-to-br from-mtu-navy-600 to-mtu-navy-800 border-0 shadow-lg shadow-mtu-navy-600/20',
    icon: 'bg-white/20 text-white',
    title: 'text-mtu-navy-200',
    value: 'text-white',
    subtitle: 'text-mtu-navy-300',
  },
  turquoise: {
    card: 'bg-gradient-to-br from-mtu-turquoise-500 to-mtu-turquoise-700 border-0 shadow-lg shadow-mtu-turquoise-500/20',
    icon: 'bg-white/20 text-white',
    title: 'text-mtu-turquoise-100',
    value: 'text-white',
    subtitle: 'text-mtu-turquoise-200',
  },
  gold: {
    card: 'bg-gradient-to-br from-mtu-gold-400 to-mtu-gold-600 border-0 shadow-lg shadow-mtu-gold-400/20',
    icon: 'bg-white/20 text-mtu-navy-900',
    title: 'text-mtu-navy-700',
    value: 'text-mtu-navy-900',
    subtitle: 'text-mtu-navy-600',
  },
  orange: {
    card: 'bg-gradient-to-br from-mtu-orange-500 to-mtu-orange-700 border-0 shadow-lg shadow-mtu-orange-500/20',
    icon: 'bg-white/20 text-white',
    title: 'text-mtu-orange-100',
    value: 'text-white',
    subtitle: 'text-mtu-orange-200',
  },
  success: {
    card: 'bg-gradient-to-br from-mtu-turquoise-500 to-mtu-turquoise-700 border-0 shadow-lg shadow-mtu-turquoise-500/20',
    icon: 'bg-white/20 text-white',
    title: 'text-mtu-turquoise-100',
    value: 'text-white',
    subtitle: 'text-mtu-turquoise-200',
  },
  danger: {
    card: 'bg-gradient-to-br from-mtu-orange-500 to-mtu-orange-700 border-0 shadow-lg shadow-mtu-orange-500/20',
    icon: 'bg-white/20 text-white',
    title: 'text-mtu-orange-100',
    value: 'text-white',
    subtitle: 'text-mtu-orange-200',
  },
  gradient: {
    card: 'bg-gradient-to-br from-mtu-navy-600 via-mtu-turquoise-600 to-mtu-navy-800 border-0 shadow-lg shadow-mtu-turquoise-500/15',
    icon: 'bg-white/20 text-white',
    title: 'text-white/70',
    value: 'text-white',
    subtitle: 'text-white/60',
  },
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = 'default',
  className,
}: Readonly<StatCardProps>) {
  const reducedMotion = usePrefersReducedMotion();
  const styles = variantStyles[variant];
  const isPositive = trend && trend.value >= 0;

  return (
    <motion.div
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={reducedMotion ? undefined : { y: -4, scale: 1.01 }}
      transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 20 }}
      className={cn(
        'p-4 sm:p-5 lg:p-6 rounded-2xl shadow-lg h-full',
        styles.card,
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0 space-y-3">
          <p className={cn('text-xs sm:text-sm font-medium uppercase tracking-wide truncate', styles.title)}>
            {title}
          </p>

          <div className="space-y-1 min-w-0">
            <p className={cn('text-2xl sm:text-3xl font-bold tracking-tight truncate', styles.value)}>
              {value}
            </p>

            {subtitle && (
              <p className={cn('text-xs sm:text-sm truncate', styles.subtitle)}>
                {subtitle}
              </p>
            )}
          </div>

          {trend && (
            <div className="flex items-center gap-1.5 pt-1">
              {isPositive ? (
                <TrendingUp className="h-4 w-4 text-mtu-turquoise-600 flex-shrink-0" />
              ) : (
                <TrendingDown className="h-4 w-4 text-mtu-orange-600 flex-shrink-0" />
              )}
              <span
                className={cn(
                  'text-sm font-semibold',
                  isPositive ? 'text-mtu-turquoise-600' : 'text-mtu-orange-600'
                )}
              >
                {isPositive ? '+' : ''}{trend.value}%
              </span>
              {trend.label && (
                <span className={cn('text-sm truncate', styles.subtitle)}>
                  {trend.label}
                </span>
              )}
            </div>
          )}
        </div>

        <div className={cn('p-2 sm:p-3 rounded-xl flex-shrink-0', styles.icon)}>
          <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
        </div>
      </div>
    </motion.div>
  );
}

