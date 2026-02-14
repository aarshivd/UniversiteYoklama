'use client';

import {
  BookOpen,
  Clock,
  MapPin,
  User,
  Calendar,
  Edit2,
  Trash2,
  Building2,
  Ban,
  RotateCcw,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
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
  const dayName = DAYS_OF_WEEK.find((d) => d.value === session.dayOfWeek)?.label || '';
  const colors = SESSION_TYPE_COLORS[session.sessionType];

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Oturum Detayları"
      size="md"
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <div className={`w-14 h-14 rounded-xl flex items-center justify-center ${colors.bg}`}>
            <BookOpen className={`w-7 h-7 ${colors.text}`} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">{session.courseName}</h2>
            <p className="text-mtu-gray-400">{session.courseCode}</p>
            <div className="flex items-center gap-2 mt-1">
              <Badge
                variant={session.sessionType === 'Theoretical' ? 'info' : 'warning'}
                size="sm"
              >
                {SESSION_TYPE_LABELS[session.sessionType]}
              </Badge>
              {session.isOneTime && (
                <Badge variant="warning" size="sm">
                  Tek Seferlik
                </Badge>
              )}
              {session.isCancelled && (
                <Badge variant="danger" size="sm">
                  Bu Hafta İptal
                </Badge>
              )}
              {session.hasOverride && !session.isCancelled && (
                <Badge variant="info" size="sm">
                  Düzenlenmiş
                </Badge>
              )}
            </div>
          </div>
        </div>

        {/* Details */}
        <GlassCard variant="light" padding="md">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Gün</p>
                <p className="text-white font-medium">{dayName}</p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Saat</p>
                <p className="text-white font-medium">
                  {session.startTime.slice(0, 5)} - {session.endTime.slice(0, 5)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Derslik</p>
                <p className="text-white font-medium">{session.classroomName}</p>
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
                <User className="w-5 h-5 text-mtu-gray-500" />
                <div>
                  <p className="text-sm text-mtu-gray-400">Öğretmen</p>
                  <p className="text-white font-medium">{session.teacherName}</p>
                </div>
              </div>
            )}

            {session.isOneTime && session.date && (
              <div className="flex items-center gap-3">
                <Calendar className="w-5 h-5 text-mtu-gray-500" />
                <div>
                  <p className="text-sm text-mtu-gray-400">Tarih</p>
                  <p className="text-white font-medium">{session.date}</p>
                </div>
              </div>
            )}

            {session.notes && (
              <div className="flex items-center gap-3">
                <Edit2 className="w-5 h-5 text-mtu-gray-500" />
                <div>
                  <p className="text-sm text-mtu-gray-400">Not</p>
                  <p className="text-white font-medium">{session.notes}</p>
                </div>
              </div>
            )}
          </div>
        </GlassCard>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-white/10 flex-wrap">
          <Button
            variant="outline"
            onClick={onDelete}
            className="border-red-500/50 text-red-400 hover:bg-red-500/10"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Sil
          </Button>

          {/* Cancel/Undo Cancel - only for template (weekly) sessions */}
          {!session.isOneTime && !session.isCancelled && onCancel && (
            <Button
              variant="outline"
              onClick={onCancel}
              className="border-amber-500/50 text-amber-400 hover:bg-amber-500/10"
            >
              <Ban className="w-4 h-4 mr-2" />
              Bu Hafta İptal Et
            </Button>
          )}
          {!session.isOneTime && session.isCancelled && onUndoCancel && (
            <Button
              variant="outline"
              onClick={onUndoCancel}
              className="border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10"
            >
              <RotateCcw className="w-4 h-4 mr-2" />
              İptali Geri Al
            </Button>
          )}

          <Button variant="outline" onClick={onClose} className="border-white/20">
            Kapat
          </Button>
          {!session.isCancelled && (
            <Button variant="primary" onClick={onEdit}>
              <Edit2 className="w-4 h-4 mr-2" />
              {session.isOneTime ? 'Düzenle' : 'Bu Hafta Düzenle'}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
