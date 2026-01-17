'use client';

import { motion } from 'framer-motion';
import {
  User,
  Building2,
  Mail,
  Eye,
  UserMinus,
  Calendar,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import type { UserListItem } from '@/types/user.types';
import { STATUS_CONFIG } from '../types';

interface AdminTableProps {
  admins: UserListItem[];
  isLoading: boolean;
  onView: (admin: UserListItem) => void;
  onRemoveAdvisor: (admin: UserListItem) => void;
}

export default function AdminTable({
  admins,
  isLoading,
  onView,
  onRemoveAdvisor,
}: AdminTableProps) {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <GlassCard variant="solid" padding="none">
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      </GlassCard>
    );
  }

  if (admins.length === 0) {
    return (
      <GlassCard variant="solid" padding="lg">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <User className="w-12 h-12 text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">Admin Bulunamadı</h3>
          <p className="text-mtu-gray-400">
            Arama kriterlerinize uygun admin bulunamadı.
          </p>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="solid" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
            <User className="w-5 h-5 text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Bölüm Danışmanları</h3>
            <p className="text-sm text-mtu-gray-400">{admins.length} admin</p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10 bg-white/5">
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Admin
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Bölüm
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Kayıt Tarihi
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Durum
              </th>
              <th className="text-right py-3 px-4 text-sm font-medium text-mtu-gray-400">
                İşlemler
              </th>
            </tr>
          </thead>
          <tbody>
            {admins.map((admin, index) => {
              const statusConfig = admin.isActive
                ? STATUS_CONFIG.active
                : STATUS_CONFIG.inactive;

              return (
                <motion.tr
                  key={admin.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.02 }}
                  className="border-b border-white/5 hover:bg-white/5 transition-colors"
                >
                  {/* Admin Info */}
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-mtu-navy-500 flex items-center justify-center">
                        <span className="text-white font-medium">
                          {admin.firstName[0]}
                          {admin.lastName[0]}
                        </span>
                      </div>
                      <div>
                        <p className="text-white font-medium">
                          {admin.firstName} {admin.lastName}
                        </p>
                        <div className="flex items-center gap-1 text-mtu-gray-400 text-sm">
                          <Mail className="w-3 h-3" />
                          <span>{admin.email}</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Department */}
                  <td className="py-4 px-4">
                    {admin.departmentName ? (
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-mtu-turquoise-400" />
                        <span className="text-white">{admin.departmentName}</span>
                      </div>
                    ) : (
                      <span className="text-mtu-gray-500 italic">Atanmamış</span>
                    )}
                  </td>

                  {/* Created Date */}
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2 text-mtu-gray-300">
                      <Calendar className="w-4 h-4 text-mtu-gray-500" />
                      <span>{formatDate(admin.createdDate)}</span>
                    </div>
                  </td>

                  {/* Status */}
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-2">
                      {admin.isActive ? (
                        <CheckCircle className="w-4 h-4 text-green-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-500" />
                      )}
                      <Badge variant={statusConfig.variant} size="sm">
                        {statusConfig.label}
                      </Badge>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onView(admin)}
                        title="Detay"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      {admin.departmentId && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onRemoveAdvisor(admin)}
                          className="text-red-400 hover:text-red-300 hover:bg-red-500/20"
                          title="Danışmanlığı Kaldır"
                        >
                          <UserMinus className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </GlassCard>
  );
}
