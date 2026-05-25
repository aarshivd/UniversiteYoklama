'use client';

import { useTranslation } from '@/hooks/useTranslation';
import { useState } from 'react';
import {
  BookOpen,
  Clock,
  MapPin,
  User,
  Calendar,
  Edit2,
  Building2,
  Info,
  History,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import OverrideHistoryDrawer from './OverrideHistoryDrawer';
import type { CalendarSession } from '../types';
import { DAYS_OF_WEEK, SESSION_TYPE_LABELS, SESSION_TYPE_COLORS } from '../types';

interface SessionDetailModalProps {
  session: CalendarSession;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onCancel?: () => void;
  onUndoCancel?: () => void;
}

export default function SessionDetailModal({
  session,
  onClose,
  onEdit,
  onDelete,
  onCancel,
  onUndoCancel,
}: SessionDetailModalProps) {
  const { t } = useTranslation();
  const [showHistory, setShowHistory] = useState(false);
  const dayName = DAYS_OF_WEEK.find((d) => d.value === session.dayOfWeek)?.label || '';
  const colors = (session.isExam ? SESSION_TYPE_COLORS.Exam : SESSION_TYPE_COLORS[session.sessionType])!;
  const isExam = !!session.isExam;

  return (
    <>
      <Modal
        isOpen={true}
        onClose={onClose}
        title={t('sessionOverride.title')}
        size="xl"
      >
        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${colors.bg}`}>
              <BookOpen className={`w-7 h-7 ${colors.text}`} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-mtu-navy-800 dark:text-white">{session.courseName}</h2>
              <p className="text-mtu-gray-500 dark:text-mtu-gray-400">{session.courseCode}</p>
              <div className="flex items-center gap-2 mt-1">
                {isExam ? (
                  <Badge variant="error" size="sm">
                    {session.examTypeName} {t('exam.exam')}
                  </Badge>
                ) : (
                  <Badge
                    variant={session.sessionType === 'Theoretical' ? 'info' : 'warning'}
                    size="sm"
                  >
                    {SESSION_TYPE_LABELS[session.sessionType]}
                  </Badge>
                )}
                {session.isOneTime && !isExam && (
                  <Badge variant="warning" size="sm">
                    {t('sessionOverride.badges.oneTime')}
                  </Badge>
                )}
                {session.isCancelled && (
                  <Badge variant="danger" size="sm">
                    {t('sessionOverride.badges.cancelled')}
                  </Badge>
                )}
                {session.hasOverride && !session.isCancelled && (
                  <Badge variant="info" size="sm">
                    {t('sessionOverride.badges.modified')}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                <div>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('sessionOverride.labels.day')}</p>
                  <p className="text-mtu-navy-800 dark:text-white font-medium">{dayName}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                <div>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('sessionOverride.labels.time')}</p>
                  <p className="text-mtu-navy-800 dark:text-white font-medium">
                    {session.startTime.slice(0, 5)} - {session.endTime.slice(0, 5)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <MapPin className="w-5 h-5 text-mtu-navy-500 dark:text-mtu-navy-300" />
                <div>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('exam.classroom')}</p>
                  <p className="text-mtu-navy-800 dark:text-white font-medium">{session.classroomName}</p>
                  {session.buildingName && (
                    <p className="text-sm text-mtu-gray-500 flex items-center gap-1">
                      <Building2 className="w-3 h-3" />
                      {session.buildingName}
                    </p>
                  )}
                </div>
              </div>

              {session.teacherName && (
                <div className="flex items-center gap-3">
                  <User className="w-5 h-5 text-mtu-gold-500 dark:text-mtu-gold-400" />
                  <div>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.teacher')}</p>
                    <p className="text-mtu-navy-800 dark:text-white font-medium">{session.teacherName}</p>
                  </div>
                </div>
              )}

              {session.isOneTime && session.date && (
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                  <div>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('sessionOverride.labels.date')}</p>
                    <p className="text-mtu-navy-800 dark:text-white font-medium">{session.date}</p>
                  </div>
                </div>
              )}

              {session.notes && (
                <div className="flex items-center gap-3">
                  <Edit2 className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                  <div>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('sessionOverride.labels.notes')}</p>
                    <p className="text-mtu-navy-800 dark:text-white font-medium">{session.notes}</p>
                  </div>
                </div>
              )}
            </div>
          </GlassCard>

          {isExam ? (
            <div className="flex items-center gap-2 px-4 py-3 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20">
              <Info className="w-4 h-4 text-red-500 dark:text-red-400 shrink-0" />
              <p className="text-sm text-red-600 dark:text-red-400">
                {t('sessionOverride.examEditRedirect')}
              </p>
            </div>
          ) : (
            <div className="flex justify-between gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10 flex-wrap">
              <Button
                variant="ghost"
                onClick={() => setShowHistory(true)}
                className="flex items-center gap-1.5"
              >
                <History className="w-4 h-4" />
                {t('sessionOverride.history.drawerTitle')}
              </Button>
              <div className="flex items-center gap-3 flex-wrap">
              <Button
                variant="danger"
                onClick={onDelete}
              >
                {t('sessionOverride.actions.delete')}
              </Button>

              {!session.isOneTime && !session.isCancelled && onCancel && (
                <Button
                  variant="action"
                  onClick={onCancel}
                >
                  {t('sessionOverride.actions.cancel')}
                </Button>
              )}
              {!session.isOneTime && session.isCancelled && onUndoCancel && (
                <Button
                  variant="success"
                  onClick={onUndoCancel}
                >
                  {t('sessionOverride.actions.undoCancel')}
                </Button>
              )}

              {!session.isCancelled && (
                <Button variant="primary" onClick={onEdit}>
                  {session.isOneTime ? t('sessionOverride.actions.edit') : t('sessionOverride.actions.editThisWeek')}
                </Button>
              )}
              </div>
            </div>
          )}
        </div>
      </Modal>
      {showHistory && session.templateId && (
        <OverrideHistoryDrawer
          templateId={session.templateId}
          onClose={() => setShowHistory(false)}
        />
      )}
    </>
  );
}
