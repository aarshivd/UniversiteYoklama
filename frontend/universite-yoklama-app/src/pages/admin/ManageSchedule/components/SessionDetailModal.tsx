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
}

export default function SessionDetailModal({
  session,
  onClose,
  onEdit,
  onDelete,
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
            <Badge
              variant={session.sessionType === 'Theoretical' ? 'info' : 'warning'}
              size="sm"
              className="mt-1"
            >
              {SESSION_TYPE_LABELS[session.sessionType]}
            </Badge>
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
          </div>
        </GlassCard>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <Button
            variant="outline"
            onClick={onDelete}
            className="border-red-500/50 text-red-400 hover:bg-red-500/10"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Sil
          </Button>
          <Button variant="outline" onClick={onClose} className="border-white/20">
            Kapat
          </Button>
          <Button variant="primary" onClick={onEdit}>
            <Edit2 className="w-4 h-4 mr-2" />
            Düzenle
          </Button>
        </div>
      </div>
    </Modal>
  );
}
