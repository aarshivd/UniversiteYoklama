'use client';

import { motion } from 'framer-motion';
import { Calendar, Sun, Moon, CloudSun } from 'lucide-react';
import { format } from 'date-fns';
import { tr, enUS, ar, fr } from 'date-fns/locale';
import { cn } from '@/utils/cn';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { useTranslation } from '@/hooks/useTranslation';

interface WelcomeBannerProps {
  readonly userName: string;
  readonly rightSlot?: React.ReactNode;
  readonly className?: string;
}

export default function WelcomeBanner({ userName, rightSlot, className }: Readonly<WelcomeBannerProps>) {
  const { t, language } = useTranslation();
  const dateFnsLocaleMap = { tr, en: enUS, ar, fr } as const;
  const dateFnsLocale = dateFnsLocaleMap[language as keyof typeof dateFnsLocaleMap] ?? tr;

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 6) return { text: t('dashboard.goodNight'), icon: Moon };
    if (hour < 12) return { text: t('dashboard.greeting'), icon: Sun };
    if (hour < 18) return { text: t('dashboard.goodDay'), icon: CloudSun };
    return { text: t('dashboard.goodEvening'), icon: Moon };
  };

  const greeting = getGreeting();
  const GreetingIcon = greeting.icon;
  const today = new Date();
  const reducedMotion = usePrefersReducedMotion();

  return (
    <motion.div
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reducedMotion ? { duration: 0 } : { duration: 0.5 }}
      className={cn(
        'relative overflow-hidden rounded-2xl p-6 md:p-8',
        'bg-gradient-to-r from-mtu-navy-800 via-mtu-navy-600 to-mtu-turquoise-700',
        className
      )}
      role="banner"
      aria-label={`${greeting.text}, ${userName}`}
    >
      {/* Background decorations */}
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-mtu-turquoise-400/20 blur-3xl" />
        <div className="absolute -bottom-16 -left-16 w-56 h-56 rounded-full bg-mtu-turquoise-500/15 blur-2xl" />
        <div className="absolute top-1/2 left-1/3 w-40 h-40 rounded-full bg-mtu-gold-400/15 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-32 h-32 rounded-full bg-mtu-orange-400/10 blur-2xl" />
        <div
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.4) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
      </div>

      <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        {/* Left: Greeting */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <motion.div
              initial={reducedMotion ? {} : { scale: 0 }}
              animate={{ scale: 1 }}
              transition={reducedMotion ? { duration: 0 } : { type: 'spring', delay: 0.2 }}
              className="p-2 rounded-xl bg-white/15 backdrop-blur-sm border border-white/10"
              aria-hidden="true"
            >
              <GreetingIcon className="w-6 h-6 text-mtu-turquoise-300" />
            </motion.div>
            <motion.h1
              initial={reducedMotion ? {} : { opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: 0.1 }}
              className="text-2xl md:text-3xl font-bold text-white"
            >
              {greeting.text},{' '}
              <span className="text-mtu-turquoise-300 font-extrabold">{userName}</span>!
            </motion.h1>
          </div>
          <motion.p
            initial={reducedMotion ? {} : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={reducedMotion ? { duration: 0 } : { delay: 0.3 }}
            className="text-mtu-navy-100/90 text-sm md:text-base"
          >
            {t('dashboard.studentGreetingDesc')}
          </motion.p>
        </div>

        {/* Right: Date Card + Semester Slot */}
        <motion.div
          initial={reducedMotion ? {} : { opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={reducedMotion ? { duration: 0 } : { delay: 0.2 }}
          className="flex flex-row items-center gap-3 flex-wrap"
        >
          {/* Date Card */}
          <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/15 backdrop-blur-sm border border-white/15 shadow-inner">
            <Calendar className="w-5 h-5 text-mtu-gold-300 shrink-0" aria-hidden="true" />
            <div>
              <p className="text-sm text-mtu-navy-200/90">
                {format(today, 'EEEE', { locale: dateFnsLocale })}
              </p>
              <time
                dateTime={today.toISOString()}
                className="text-lg font-semibold text-white block"
              >
                {format(today, 'd MMMM yyyy', { locale: dateFnsLocale })}
              </time>
            </div>
          </div>

          {/* Semester Slot — rendered inside the banner, aligned with date */}
          {rightSlot && (
            <div className="self-stretch md:self-auto">
              {rightSlot}
            </div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
}
