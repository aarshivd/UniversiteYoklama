'use client';

import {
  User,
  Mail,
  Building2,
  Calendar,
  CheckCircle,
  XCircle,
  Shield,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import type { UserListItem } from '@/types/user.types';
import { STATUS_CONFIG } from '../types';

interface AdminDetailModalProps {
  admin: UserListItem | null;
  onClose: () => void;
}

export default function AdminDetailModal({
  admin,
  onClose,
}: AdminDetailModalProps) {
  if (!admin) return null;

  const statusConfig = admin.isActive
    ? STATUS_CONFIG.active
    : STATUS_CONFIG.inactive;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <Modal isOpen={true} onClose={onClose} title="Admin Detayları" size="md">
      <div className="space-y-6">
        {/* Header - Admin Info */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-mtu-navy-500 flex items-center justify-center">
            <span className="text-white text-xl font-bold">
              {admin.firstName[0]}
              {admin.lastName[0]}
            </span>
          </div>
          <div>
            <h3 className="text-xl font-bold text-white">
              {admin.firstName} {admin.lastName}
            </h3>
            <div className="flex items-center gap-2 mt-1">
              <Shield className="w-4 h-4 text-mtu-turquoise-400" />
              <Badge variant="info" size="sm">
                Bölüm Danışmanı
              </Badge>
              <Badge variant={statusConfig.variant} size="sm">
                {statusConfig.label}
              </Badge>
            </div>
          </div>
        </div>

        {/* Contact Info */}
        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">İletişim Bilgileri</h4>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Mail className="w-4 h-4 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">E-posta</p>
                <p className="text-white">{admin.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {admin.isEmailVerified ? (
                <CheckCircle className="w-4 h-4 text-green-500" />
              ) : (
                <XCircle className="w-4 h-4 text-red-500" />
              )}
              <div>
                <p className="text-sm text-mtu-gray-400">E-posta Durumu</p>
                <p className="text-white">
                  {admin.isEmailVerified ? 'Doğrulanmış' : 'Doğrulanmamış'}
                </p>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Department Info */}
        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">Bölüm Bilgileri</h4>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Building2 className="w-4 h-4 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Bölüm</p>
                <p className="text-white">
                  {admin.departmentName || (
                    <span className="italic text-mtu-gray-500">Atanmamış</span>
                  )}
                </p>
              </div>
            </div>
            {admin.facultyName && (
              <div className="flex items-center gap-3">
                <Building2 className="w-4 h-4 text-mtu-gray-500" />
                <div>
                  <p className="text-sm text-mtu-gray-400">Fakülte</p>
                  <p className="text-white">{admin.facultyName}</p>
                </div>
              </div>
            )}
          </div>
        </GlassCard>

        {/* Account Info */}
        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">Hesap Bilgileri</h4>
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <User className="w-4 h-4 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Kullanıcı ID</p>
                <p className="text-white font-mono">{admin.id}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Calendar className="w-4 h-4 text-mtu-gray-500" />
              <div>
                <p className="text-sm text-mtu-gray-400">Kayıt Tarihi</p>
                <p className="text-white">{formatDate(admin.createdDate)}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {admin.isActive ? (
                <CheckCircle className="w-4 h-4 text-green-500" />
              ) : (
                <XCircle className="w-4 h-4 text-red-500" />
              )}
              <div>
                <p className="text-sm text-mtu-gray-400">Hesap Durumu</p>
                <p className="text-white">
                  {admin.isActive ? 'Aktif' : 'Pasif'}
                </p>
              </div>
            </div>
          </div>
        </GlassCard>
      </div>
    </Modal>
  );
}
