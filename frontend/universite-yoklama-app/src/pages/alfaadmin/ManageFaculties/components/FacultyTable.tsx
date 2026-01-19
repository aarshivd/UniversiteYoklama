'use client';

import { motion } from 'framer-motion';
import { Building, User, Eye, Edit, Trash2, UserPlus } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import type { FacultyDetail } from '@/types/faculty.types';

interface FacultyTableProps {
  faculties: FacultyDetail[];
  isLoading: boolean;
  onView: (faculty: FacultyDetail) => void;
  onEdit: (faculty: FacultyDetail) => void;
  onDelete: (faculty: FacultyDetail) => void;
  onAssignDean: (faculty: FacultyDetail) => void;
}

export default function FacultyTable({
  faculties,
  isLoading,
  onView,
  onEdit,
  onDelete,
  onAssignDean,
}: FacultyTableProps) {
  if (isLoading) {
    return (
      <GlassCard variant="strong" padding="none">
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      </GlassCard>
    );
  }

  if (faculties.length === 0) {
    return (
      <GlassCard variant="strong" padding="lg">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Building className="w-12 h-12 text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">Fakülte Bulunamadı</h3>
          <p className="text-mtu-gray-400">
            Arama kriterlerinize uygun fakülte bulunamadı.
          </p>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="strong" padding="none" className="overflow-hidden">
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
            <Building className="w-5 h-5 text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Fakülteler</h3>
            <p className="text-sm text-mtu-gray-400">{faculties.length} fakülte</p>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10 bg-white/5">
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">Fakülte</th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">Dekan</th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400">Bölüm</th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400">Öğrenci</th>
              <th className="text-right py-3 px-4 text-sm font-medium text-mtu-gray-400">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {faculties.map((faculty, index) => (
              <motion.tr
                key={faculty.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.02 }}
                className="border-b border-white/5 hover:bg-white/5 transition-colors"
              >
                <td className="py-4 px-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-mtu-turquoise-500/20 flex items-center justify-center">
                      <Building className="w-5 h-5 text-mtu-turquoise-400" />
                    </div>
                    <div>
                      <p className="text-white font-medium">{faculty.name}</p>
                      {faculty.code && (
                        <Badge variant="default" size="sm">{faculty.code}</Badge>
                      )}
                    </div>
                  </div>
                </td>
                <td className="py-4 px-4">
                  {faculty.deanName ? (
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-yellow-500" />
                      <span className="text-white">{faculty.deanName}</span>
                    </div>
                  ) : (
                    <Badge variant="warning" size="sm">Atanmamış</Badge>
                  )}
                </td>
                <td className="py-4 px-4 text-center">
                  <span className="text-white">{faculty.departmentCount || 0}</span>
                </td>
                <td className="py-4 px-4 text-center">
                  <span className="text-white">{faculty.studentCount || 0}</span>
                </td>
                <td className="py-4 px-4">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onView(faculty)}
                      title="Detay"
                      aria-label={`${faculty.name} fakültesi detaylarını görüntüle`}
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onEdit(faculty)}
                      title="Düzenle"
                      aria-label={`${faculty.name} fakültesini düzenle`}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    {!faculty.deanId && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onAssignDean(faculty)}
                        title="Dekan Ata"
                        aria-label={`${faculty.name} fakültesine dekan ata`}
                        className="text-yellow-400 hover:text-yellow-300"
                      >
                        <UserPlus className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDelete(faculty)}
                      title="Sil"
                      aria-label={`${faculty.name} fakültesini sil`}
                      className="text-red-400 hover:text-red-300"
                    >
                      <Trash2 className="w-4 h-4" />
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
