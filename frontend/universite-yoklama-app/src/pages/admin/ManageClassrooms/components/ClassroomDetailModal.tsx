'use client';

import { motion } from 'framer-motion';
import {
  Building2,
  MapPin,
  Navigation,
  Calendar,
  User,
  CheckCircle,
  XCircle,
  ExternalLink,
  Edit2,
  Trash2,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import type { Classroom } from '../types';

interface ClassroomDetailModalProps {
  classroom: Classroom;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export default function ClassroomDetailModal({
  classroom,
  onClose,
  onEdit,
  onDelete,
}: ClassroomDetailModalProps) {
  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const openInMaps = () => {
    const url = `https://www.google.com/maps?q=${classroom.latitude},${classroom.longitude}`;
    window.open(url, '_blank');
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Derslik Detayları"
      size="lg"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-mtu-turquoise-500/20 flex items-center justify-center">
            <Building2 className="w-8 h-8 text-mtu-turquoise-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">{classroom.name}</h2>
            <p className="text-mtu-gray-400">{classroom.buildingName}</p>
            <Badge
              variant={classroom.isActive ? 'success' : 'error'}
              size="sm"
              className="mt-1"
            >
              {classroom.isActive ? (
                <>
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Aktif
                </>
              ) : (
                <>
                  <XCircle className="w-3 h-3 mr-1" />
                  Pasif
                </>
              )}
            </Badge>
          </div>
        </div>

        {/* Location Info */}
        <GlassCard variant="light" padding="md">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-white font-medium flex items-center gap-2">
              <MapPin className="w-4 h-4 text-mtu-turquoise-400" />
              Konum Bilgileri
            </h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={openInMaps}
              className="text-mtu-turquoise-400"
            >
              <ExternalLink className="w-4 h-4 mr-1" />
              Haritada Aç
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 rounded-lg bg-white/5">
              <p className="text-xs text-mtu-gray-400 mb-1">Enlem</p>
              <p className="text-white font-mono">{classroom.latitude.toFixed(6)}</p>
            </div>
            <div className="p-3 rounded-lg bg-white/5">
              <p className="text-xs text-mtu-gray-400 mb-1">Boylam</p>
              <p className="text-white font-mono">{classroom.longitude.toFixed(6)}</p>
            </div>
          </div>

          <div className="mt-4 p-3 rounded-lg bg-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Navigation className="w-4 h-4 text-mtu-gray-500" />
              <span className="text-mtu-gray-400">Konum Toleransı</span>
            </div>
            <Badge variant="info" size="md">
              {classroom.tolerance} metre
            </Badge>
          </div>
        </GlassCard>

        {/* Meta Info */}
        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">Sistem Bilgileri</h4>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Calendar className="w-4 h-4 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Oluşturulma Tarihi</p>
                <p className="text-white">{formatDate(classroom.createdDate)}</p>
              </div>
            </div>
            {classroom.createdBy && (
              <div className="flex items-center gap-3">
                <User className="w-4 h-4 text-mtu-gray-500" />
                <div>
                  <p className="text-sm text-mtu-gray-400">Oluşturan</p>
                  <p className="text-white">{classroom.createdBy}</p>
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
      </motion.div>
    </Modal>
  );
}
