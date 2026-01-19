'use client';

import {
  FileText,
  User,
  BookOpen,
  Clock,
  MapPin,
  Calendar,
  CheckCircle,
  XCircle,
  FileImage,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import type { Excuse } from '../types';
import { STATUS_LABELS } from '../types';

interface ExcuseDetailModalProps {
  excuse: Excuse;
  onClose: () => void;
  onApprove: () => void;
  onReject: () => void;
}

export default function ExcuseDetailModal({
  excuse,
  onClose,
  onApprove,
  onReject,
}: ExcuseDetailModalProps) {
  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  const formatTime = (timeString?: string) => {
    if (!timeString) return '-';
    return timeString.slice(0, 5);
  };

  const handleFileView = () => {
    if (!excuse.filePath) return;

    const fileExtension = excuse.filePath.split('.').pop()?.toLowerCase() || '';
    const previewableTypes = ['pdf', 'jpg', 'jpeg', 'png'];

    if (previewableTypes.includes(fileExtension)) {
      window.open(excuse.filePath, '_blank');
    } else {
      // Download için link oluştur
      const link = document.createElement('a');
      link.href = excuse.filePath;
      link.download = `mazeret_${excuse.id}.${fileExtension}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const getFileButtonText = () => {
    if (!excuse.filePath) return 'Görüntüle';
    const fileExtension = excuse.filePath.split('.').pop()?.toLowerCase() || '';
    const previewableTypes = ['pdf', 'jpg', 'jpeg', 'png'];
    return previewableTypes.includes(fileExtension) ? 'Görüntüle' : 'İndir';
  };

  const isPending = excuse.status === 'Pending';

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Mazeret Detayları"
      size="lg"
    >
      <div className="space-y-6">
        {/* Status */}
        <div className="flex items-center justify-between">
          <Badge
            variant={
              excuse.status === 'Approved'
                ? 'success'
                : excuse.status === 'Rejected'
                ? 'error'
                : 'warning'
            }
            size="lg"
          >
            {STATUS_LABELS[excuse.status || 'Pending']}
          </Badge>
          <span className="text-sm text-mtu-gray-400">
            Mazeret #{excuse.id}
          </span>
        </div>

        {/* Student Info */}
        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">Öğrenci Bilgileri</h4>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-mtu-turquoise-500/20 flex items-center justify-center text-mtu-turquoise-400 text-xl font-bold">
              {excuse.studentName?.charAt(0) || 'Ö'}
            </div>
            <div>
              <p className="text-white font-medium text-lg">{excuse.studentName}</p>
              <p className="text-mtu-gray-400">{excuse.studentNumber}</p>
            </div>
          </div>
        </GlassCard>

        {/* Session Info */}
        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">Oturum Bilgileri</h4>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <BookOpen className="w-4 h-4 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Ders</p>
                <p className="text-white">
                  {excuse.courseName} ({excuse.courseCode})
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="w-4 h-4 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Tarih</p>
                <p className="text-white">{formatDate(excuse.sessionDate)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Clock className="w-4 h-4 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Saat</p>
                <p className="text-white">
                  {formatTime(excuse.sessionStartTime)} - {formatTime(excuse.sessionEndTime)}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="w-4 h-4 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Derslik</p>
                <p className="text-white">
                  {excuse.classroomName} - {excuse.buildingName}
                </p>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Excuse Reason */}
        <GlassCard variant="light" padding="md">
          <div className="flex items-center gap-2 mb-3">
            <FileText className="w-4 h-4 text-mtu-turquoise-400" />
            <h4 className="text-white font-medium">Mazeret Gerekçesi</h4>
          </div>
          <p className="text-mtu-gray-300">{excuse.reason || 'Gerekçe belirtilmemiş'}</p>

          {excuse.filePath && (
            <div className="mt-4 p-3 rounded-lg bg-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileImage className="w-4 h-4 text-mtu-turquoise-400" />
                <span className="text-sm text-mtu-gray-300">Ek dosya mevcut</span>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleFileView}
              >
                {getFileButtonText()}
              </Button>
            </div>
          )}
        </GlassCard>

        {/* Review Info */}
        {excuse.reviewedAt && (
          <GlassCard variant="light" padding="md">
            <h4 className="text-white font-medium mb-4">Değerlendirme Bilgileri</h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <User className="w-4 h-4 text-mtu-gray-500" />
                <div>
                  <p className="text-sm text-mtu-gray-400">Değerlendiren</p>
                  <p className="text-white">{excuse.reviewerName || '-'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-mtu-gray-500" />
                <div>
                  <p className="text-sm text-mtu-gray-400">Tarih</p>
                  <p className="text-white">{formatDate(excuse.reviewedAt)}</p>
                </div>
              </div>
              {excuse.adminResponse && (
                <div className="mt-2 p-3 rounded-lg bg-white/5">
                  <p className="text-sm text-mtu-gray-400 mb-1">Yanıt</p>
                  <p className="text-mtu-gray-300">{excuse.adminResponse}</p>
                </div>
              )}
            </div>
          </GlassCard>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <Button variant="outline" onClick={onClose} className="border-white/20">
            Kapat
          </Button>
          {isPending && (
            <>
              <Button
                variant="outline"
                onClick={onReject}
                className="border-red-500/50 text-red-400 hover:bg-red-500/10"
              >
                <XCircle className="w-4 h-4 mr-2" />
                Reddet
              </Button>
              <Button variant="primary" onClick={onApprove}>
                <CheckCircle className="w-4 h-4 mr-2" />
                Onayla
              </Button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
