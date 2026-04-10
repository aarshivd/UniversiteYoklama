'use client';

import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Shield, Calendar, AlertTriangle } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { useTranslation } from '@/hooks/useTranslation';
import { getCurrentDateFnsLocale } from '@/utils/date';

interface WelcomeBannerProps {
  readonly userName: string;
  readonly departmentName?: string;
  readonly reducedMotion?: boolean;
  readonly hasPendingItems?: boolean;
  readonly pendingCount?: number;
  readonly selectedSemesterId: number | null;
  readonly onSemesterChange: (id: number | null) => void;
}

export default function WelcomeBanner({
  userName,
  departmentName,
  reducedMotion = false,
  hasPendingItems = false,
  pendingCount = 0,
  selectedSemesterId,
  onSemesterChange,
}: Readonly<WelcomeBannerProps>) {
  const { t } = useTranslation();
  const today = new Date();
  const formattedDate = format(today, 'd MMMM yyyy, EEEE', { locale: getCurrentDateFnsLocale() });

  const getGreeting = () => {
    const hour = today.getHours();
    if (hour < 12) return t('dashboard.greeting');
    if (hour < 18) return t('dashboard.greeting');
    return t('dashboard.greeting');
  };

  return (
    <GlassCard variant="gradient" padding="lg" shadow="lg" className="relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 opacity-15" aria-hidden="true">
        <div className="absolute top-0 right-0 w-64 h-64 bg-mtu-turquoise-500 rounded-full blur-3xl transform translate-x-1/2 -translate-y-1/2" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-mtu-gold-500 rounded-full blur-3xl transform -translate-x-1/2 translate-y-1/2" />
        <div className="absolute top-1/2 right-1/4 w-32 h-32 bg-mtu-orange-500 rounded-full blur-3xl transform -translate-y-1/2" />
      </div>

      <div className="relative z-10">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Left: Greeting + Info */}
          <div>
            <motion.div
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
              className="flex items-center gap-2 mb-2"
            >
              <Shield className="w-5 h-5 text-mtu-gold-500" aria-hidden="true" />
              <span className="text-sm text-mtu-turquoise-400 font-medium">
                {getGreeting()}
              </span>
            </motion.div>

            <motion.h1
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: 0.1 }}
              className="text-2xl sm:text-3xl font-bold text-white mb-1"
            >
              {t('dashboard.welcome')}, {userName}
            </motion.h1>

            {departmentName && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={reducedMotion ? { duration: 0 } : { delay: 0.2 }}
                className="text-mtu-gray-300"
              >
                {departmentName}
              </motion.p>
            )}
          </div>

          {/* Right: Actions */}
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            transition={reducedMotion ? { duration: 0 } : { delay: 0.2 }}
            className="flex flex-wrap items-center gap-3"
          >
            {/* Date */}
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 border border-white/15">
              <Calendar className="w-4 h-4 text-mtu-turquoise-400" aria-hidden="true" />
              <span className="text-sm text-mtu-gray-200">
                {formattedDate}
              </span>
            </div>

            {/* Pending Badge */}
            {hasPendingItems && (
              <Badge variant="warning" size="md" className="animate-pulse">
                <AlertTriangle className="w-4 h-4 mr-1" />
                {pendingCount} {t('admin.pending')}
              </Badge>
            )}

            {/* Semester Selector */}
            <SemesterSelector
              value={selectedSemesterId}
              onChange={onSemesterChange}
              showCurrentBadge
              compact
            />

          </motion.div>
        </div>
      </div>
    </GlassCard>
  );
}
