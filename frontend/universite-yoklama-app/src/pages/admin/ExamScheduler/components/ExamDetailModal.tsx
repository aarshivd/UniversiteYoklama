'use client';

import { useTranslation } from '@/hooks/useTranslation';

import {
  BookOpen,
  Clock,
  MapPin,
  User,
  Calendar,
  Building2,
  FileText,
  Timer,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';

import { EXAM_TYPE_CONFIG } from '../types';
import type { ExamSession } from '@/types/exam.types';

// =========================================================================
// TYPES
// =========================================================================

interface ExamDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  exam: ExamSession;
  onEdit: () => void;
  onDelete: () => void;
}

// =========================================================================
// COMPONENT
// =========================================================================

export default function ExamDetailModal({
  isOpen,
  onClose,
  exam,
  onEdit,
  onDelete,
}: ExamDetailModalProps) {
  const { t } = useTranslation();
  const typeConfig = EXAM_TYPE_CONFIG[exam.examType];

  // -----------------------------------------------------------------------
  // Format helpers
  // -----------------------------------------------------------------------

  const formatDate = (): string => {
  
    if (exam.date) {
      try {
        return new Date(exam.date).toLocaleDateString('tr-TR', {
          weekday: 'long',
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        });
      } catch {
        return exam.date;
      }
    }
    try {
      return new Date(exam.startDateTime).toLocaleDateString('tr-TR', {
        weekday: 'long',
        day: '2-digit',
        month: 'long',
        year: 'numeric',
      });
    } catch {
      return '';
    }
  };

  const formatTimeRange = (): string => {
  
    const start = exam.startTime?.slice(0, 5) || '';
    const end = exam.endTime?.slice(0, 5) || '';
    if (start && end) return `${start} - ${end}`;
    return '';
  };

  // -----------------------------------------------------------------------
  // Render
  // -----------------------------------------------------------------------

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Sinav Detaylari" size="xl">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <div
            className={`w-14 h-14 rounded-xl flex items-center justify-center ${typeConfig.bgClass} ${typeConfig.borderClass} border`}
          >
            <BookOpen className="w-7 h-7 text-mtu-navy-600 dark:text-mtu-navy-300" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-mtu-navy-800 dark:text-white">
              {exam.courseName}
            </h2>
            <p className="text-mtu-gray-500 dark:text-mtu-gray-400">{exam.courseCode}</p>
            <div className="flex items-center gap-2 mt-1">
              <Badge
                variant={
                  exam.examType === 'Midterm'
                    ? 'primary'
                    : exam.examType === 'Final'
                    ? 'navy'
                    : 'gold'
                }
                size="sm"
              >
                {typeConfig.label}
              </Badge>
              {!exam.isActive && (
                <Badge variant="danger" size="sm">
                  Pasif
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Details */}
        <GlassCard
          variant="light"
          padding="md"
          className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20"
        >
          <div className="space-y-4">
            {/* Tarih */}
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 shrink-0" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Tarih</p>
                <p className="text-mtu-navy-800 dark:text-white font-medium">{formatDate()}</p>
              </div>
            </div>

            {/* Saat */}
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 shrink-0" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Saat</p>
                <p className="text-mtu-navy-800 dark:text-white font-medium">
                  {formatTimeRange()}
                </p>
              </div>
            </div>

            {/* Sure */}
            {exam.durationMinutes > 0 && (
              <div className="flex items-center gap-3">
                <Timer className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 shrink-0" />
                <div>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Sure</p>
                  <p className="text-mtu-navy-800 dark:text-white font-medium">
                    {exam.durationMinutes} dakika
                  </p>
                </div>
              </div>
            )}

            {/* Derslik */}
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-mtu-navy-500 dark:text-mtu-navy-300 shrink-0" />
              <div>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('exam.classroom')}</p>
                <p className="text-mtu-navy-800 dark:text-white font-medium">
                  {exam.classroomName}
                </p>
                {exam.buildingName && (
                  <p className="text-sm text-mtu-gray-500 flex items-center gap-1">
                    <Building2 className="w-3 h-3" />
                    {exam.buildingName}
                  </p>
                )}
              </div>
            </div>

            {/* Gozetmen */}
            {exam.teacherName && (
              <div className="flex items-center gap-3">
                <User className="w-5 h-5 text-mtu-gold-500 dark:text-mtu-gold-400 shrink-0" />
                <div>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Gozetmen</p>
                  <p className="text-mtu-navy-800 dark:text-white font-medium">
                    {exam.teacherName}
                  </p>
                </div>
              </div>
            )}

            {/* Notlar */}
            {exam.notes && (
              <div className="flex items-start gap-3">
                <FileText className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Notlar</p>
                  <p className="text-mtu-navy-800 dark:text-white font-medium whitespace-pre-wrap">
                    {exam.notes}
                  </p>
                </div>
              </div>
            )}
          </div>
        </GlassCard>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          <Button variant="danger" onClick={onDelete}>
            Sil
          </Button>
          <Button variant="primary" onClick={onEdit}>
            Duzenle
          </Button>
        </div>
      </div>
    </Modal>
  );
}
