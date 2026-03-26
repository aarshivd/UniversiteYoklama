'use client';


import { motion } from 'framer-motion';
import { CheckCircle, XCircle, MapPin, ArrowRight, Home, AlertTriangle, Clock } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { useTranslation } from '@/hooks/useTranslation';
import type { AttendanceResponse } from '../types';

interface AttendanceResultProps {
  result: AttendanceResponse;
  onClose: () => void;
  onGoToDashboard: () => void;
}

type ResultLevel = 'inside' | 'tolerance' | 'outside';

interface ResultConfig {
  level: ResultLevel;
  gradient: string;
  border: string;
  iconBg: string;
  icon: typeof CheckCircle;
  iconColor: string;
  title: string;
  subtitle: string | undefined;
  titleColor: string;
  locationLabel: string;
  locationBadge: 'success' | 'warning' | 'error';
  locationIcon: typeof Home;
  primaryButton: 'turquoise' | 'primary';
}

export default function AttendanceResult({ result, onClose, onGoToDashboard }: Readonly<AttendanceResultProps>) {
  const { t } = useTranslation();

  const getResultConfig = (): ResultConfig => {
    if (result.success && result.isLocationValid !== false) {
      return {
        level: 'inside',
        gradient: 'from-mtu-turquoise-500/20 to-mtu-turquoise-600/10',
        border: 'border-mtu-turquoise-500/30',
        iconBg: 'bg-mtu-turquoise-500/20',
        icon: CheckCircle,
        iconColor: 'text-mtu-turquoise-400 dark:text-mtu-turquoise-300',
        title: t('attendance.attendanceRecorded'),
        subtitle: t('attendance.teacherApprovalPending'),
        titleColor: 'text-mtu-turquoise-300',
        locationLabel: t('attendance.insideClass'),
        locationBadge: 'success',
        locationIcon: Home,
        primaryButton: 'turquoise',
      };
    }
    if (result.success && result.isLocationValid === false) {
      return {
        level: 'tolerance',
        gradient: 'from-mtu-gold-500/20 to-mtu-gold-600/10',
        border: 'border-mtu-gold-500/30',
        iconBg: 'bg-mtu-gold-500/20',
        icon: AlertTriangle,
        iconColor: 'text-mtu-gold-400 dark:text-mtu-gold-300',
        title: t('attendance.attendanceReceived'),
        subtitle: t('attendance.teacherApprovalPending'),
        titleColor: 'text-mtu-gold-300',
        locationLabel: t('attendance.outsideClass'),
        locationBadge: 'warning',
        locationIcon: MapPin,
        primaryButton: 'primary',
      };
    }
    return {
      level: 'outside',
      gradient: 'from-mtu-orange-500/20 to-mtu-orange-600/10',
      border: 'border-mtu-orange-500/30',
      iconBg: 'bg-mtu-orange-500/20',
      icon: XCircle,
      iconColor: 'text-mtu-orange-400 dark:text-mtu-orange-300',
      title: t('attendance.attendanceFailed'),
      subtitle: undefined,
      titleColor: 'text-mtu-orange-300',
      locationLabel: t('attendance.verificationError'),
      locationBadge: 'error',
      locationIcon: XCircle,
      primaryButton: 'turquoise',
    };
  };

  const config = getResultConfig();
  const ResultIcon = config.icon;
  const LocationIcon = config.locationIcon;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-heading"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className={`w-full max-w-sm rounded-3xl p-8 text-center bg-gradient-to-br ${config.gradient} border ${config.border} backdrop-blur-xl`}
      >
        {/* Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.2 }}
          className={`w-24 h-24 mx-auto mb-6 rounded-full ${config.iconBg} flex items-center justify-center`}
        >
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', delay: 0.3, stiffness: 200 }}
          >
            <ResultIcon className={`w-12 h-12 ${config.iconColor}`} />
          </motion.div>
        </motion.div>

        {/* Title */}
        <motion.h2
          id="result-heading"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className={`text-2xl font-bold mb-1 ${config.titleColor}`}
        >
          {config.title}
        </motion.h2>

        {/* Pending subtitle */}
        {config.subtitle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45 }}
            className="flex items-center justify-center gap-1.5 mb-2"
          >
            <Clock className="w-3.5 h-3.5 text-mtu-gold-400" aria-hidden="true" />
            <span className="text-xs text-mtu-gold-400 font-medium">{config.subtitle}</span>
          </motion.div>
        )}

        {/* Message */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="text-mtu-gray-300 mb-6 text-sm leading-relaxed"
        >
          {result.message}
        </motion.p>

        {/* Location / Distance Info */}
        {result.distanceFromClassroom !== null && result.distanceFromClassroom !== undefined ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className={`flex items-center justify-between gap-3 mb-6 p-3 rounded-xl ${config.iconBg} border ${config.border}`}
          >
            <div className="flex items-center gap-2">
              <LocationIcon className={`w-4 h-4 ${config.iconColor}`} />
              <div className="text-left">
                <p className="text-xs text-mtu-gray-400">{t('attendance.distanceFromClass')}</p>
                <p className="text-sm font-bold text-white">
                  {result.distanceFromClassroom.toFixed(0)}{'m'}
                </p>
              </div>
            </div>
            <Badge variant={config.locationBadge} size="sm">
              {config.locationLabel}
            </Badge>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex items-center justify-center gap-2 mb-6"
          >
            <Badge variant={config.locationBadge} size="sm" dot>
              {config.locationLabel}
            </Badge>
          </motion.div>
        )}

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="flex flex-col gap-3"
        >
          {config.level !== 'outside' ? (
            <Button
              variant={config.primaryButton}
              size="lg"
              onClick={onGoToDashboard}
              className="w-full"
            >
              {t('attendance.goToDashboard')}
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <>
              <Button
                variant="turquoise"
                size="lg"
                onClick={onClose}
                className="w-full"
              >
                {t('attendance.tryAgain')}
              </Button>
              <Button
                variant="ghost"
                size="md"
                onClick={onGoToDashboard}
                className="w-full text-mtu-gray-400 hover:text-white"
              >
                {t('attendance.goToDashboard')}
              </Button>
            </>
          )}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
