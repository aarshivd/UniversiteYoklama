'use client';

import { motion } from 'framer-motion';
import { Shield, Building, Mail, Eye, UserMinus, CheckCircle, XCircle } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import type { SuperAdminListItem } from '@/types/admin.types';

interface SuperAdminTableProps {
  superAdmins: SuperAdminListItem[];
  isLoading: boolean;
  onView: (sa: SuperAdminListItem) => void;
  onRemoveDean: (sa: SuperAdminListItem) => void;
}

export default function SuperAdminTable({ superAdmins, isLoading, onView, onRemoveDean }: SuperAdminTableProps) {
  if (isLoading) {
    return (
      <GlassCard variant="strong" padding="none">
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      </GlassCard>
    );
  }

  if (superAdmins.length === 0) {
    return (
      <GlassCard variant="strong" padding="lg">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Shield className="w-12 h-12 text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">Dekan Bulunamadı</h3>
          <p className="text-mtu-gray-400">Arama kriterlerinize uygun dekan bulunamadı.</p>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="strong" padding="none" className="overflow-hidden">
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-yellow-500/20">
            <Shield className="w-5 h-5 text-yellow-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Dekanlar</h3>
            <p className="text-sm text-mtu-gray-400">{superAdmins.length} dekan</p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10 bg-white/5">
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">Dekan</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">Fakülte</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">Atanma Tarihi</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">Durum</th>
              <th className="text-right py-3 px-4 text-sm font-medium text-mtu-gray-400">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {superAdmins.map((sa, index) => (
              <motion.tr key={sa.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.02 }} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                <td className="py-4 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
                      <span className="text-yellow-400 font-medium">
                        {sa.firstName?.[0] || ''}{sa.lastName?.[0] || ''}
                      </span>
                    </div>
                    <div>
                      <p className="text-white font-medium">{sa.firstName} {sa.lastName}</p>
                      <div className="flex items-center gap-1 text-mtu-gray-400 text-sm">
                        <Mail className="w-3 h-3" />
                        <span>{sa.email}</span>
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-4 px-4">
                  {sa.facultyName ? (
                    <div className="flex items-center gap-2">
                      <Building className="w-4 h-4 text-mtu-turquoise-400" />
                      <span className="text-white">{sa.facultyName}</span>
                    </div>
                  ) : (
                    <Badge variant="warning" size="sm">Atanmamış</Badge>
                  )}
                </td>
                <td className="py-4 px-4">
                  <span className="text-mtu-gray-300">
                    {sa.promotedDate ? new Date(sa.promotedDate).toLocaleDateString('tr-TR') : '-'}
                  </span>
                </td>
                <td className="py-4 px-4">
                  <div className="flex items-center gap-2">
                    {sa.isActive ? <CheckCircle className="w-4 h-4 text-green-500" /> : <XCircle className="w-4 h-4 text-red-500" />}
                    <Badge variant={sa.isActive ? 'success' : 'error'} size="sm">{sa.isActive ? 'Aktif' : 'Pasif'}</Badge>
                  </div>
                </td>
                <td className="py-4 px-4">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onView(sa)}
                      title="Detay"
                      aria-label={`${sa.firstName} ${sa.lastName} dekan detaylarını görüntüle`}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onRemoveDean(sa)}
                      className="text-red-400 hover:text-red-300"
                      title="Dekanlığı Kaldır"
                      aria-label={`${sa.firstName} ${sa.lastName} dekanlığını kaldır`}
                    >
                      <UserMinus className="w-4 h-4" />
                    </Button>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </GlassCard>
  );
}
