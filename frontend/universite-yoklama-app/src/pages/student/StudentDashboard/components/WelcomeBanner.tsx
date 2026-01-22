'use client';

import { motion } from 'framer-motion';
import { Calendar, Sun, Moon, CloudSun } from 'lucide-react';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { cn } from '@/utils/cn';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

interface WelcomeBannerProps {
  readonly userName: string;
  readonly className?: string;
}

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 6) return { text: 'İyi Geceler', icon: Moon };
  if (hour < 12) return { text: 'Günaydın', icon: Sun };
  if (hour < 18) return { text: 'İyi Günler', icon: CloudSun };
  return { text: 'İyi Akşamlar', icon: Moon };
};

export default function WelcomeBanner({ userName, className }: Readonly<WelcomeBannerProps>) {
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
        'bg-gradient-to-r from-mtu-navy-600 via-mtu-navy-700 to-mtu-turquoise-600',
        className
      )}
      role="banner"
      aria-label={`${greeting.text}, ${userName}`}
    >
      {/* Background decoration - decorative only */}
      <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-white/5 blur-3xl" />
        <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-mtu-turquoise-500/10 blur-2xl" />
      </div>

      <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <motion.div
              initial={reducedMotion ? {} : { scale: 0 }}
              animate={{ scale: 1 }}
              transition={reducedMotion ? { duration: 0 } : { type: 'spring', delay: 0.2 }}
              className="p-2 rounded-xl bg-white/10 backdrop-blur-sm"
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
              {greeting.text}, <span className="text-mtu-turquoise-300">{userName}</span>!
            </motion.h1>
          </div>
          <motion.p
            initial={reducedMotion ? {} : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={reducedMotion ? { duration: 0 } : { delay: 0.3 }}
            className="text-mtu-navy-200"
          >
            Bugünkü derslerini ve yoklama durumunu takip et
          </motion.p>
        </div>

        <motion.div
          initial={reducedMotion ? {} : { opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={reducedMotion ? { duration: 0 } : { delay: 0.2 }}
          className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10"
        >
          <Calendar className="w-5 h-5 text-mtu-turquoise-300" aria-hidden="true" />
          <div>
            <p className="text-sm text-mtu-navy-200">
              {format(today, 'EEEE', { locale: tr })}
            </p>
            <time
              dateTime={today.toISOString()}
              className="text-lg font-semibold text-white block"
            >
              {format(today, 'd MMMM yyyy', { locale: tr })}
            </time>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
