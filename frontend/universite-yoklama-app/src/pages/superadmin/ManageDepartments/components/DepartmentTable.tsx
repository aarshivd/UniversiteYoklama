'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// DEPARTMENT TABLE COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import {
  Building2,
  Users,
  BookOpen,
  UserCheck,
  Eye,
  Edit,
  Trash2,
  MoreVertical,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import type { DepartmentDetail } from '@/types/faculty.types';

interface DepartmentTableProps {
  departments: DepartmentDetail[];
  isLoading: boolean;
  onView: (department: DepartmentDetail) => void;
  onEdit: (department: DepartmentDetail) => void;
  onDelete: (department: DepartmentDetail) => void;
}

export default function DepartmentTable({
  departments,
  isLoading,
  onView,
  onEdit,
  onDelete,
}: DepartmentTableProps) {
  if (isLoading) {
    return (
      <GlassCard variant="strong" padding="none">
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      </GlassCard>
    );
  }

  if (departments.length === 0) {
    return (
      <GlassCard variant="strong" padding="lg">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Building2 className="w-12 h-12 text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">Bölüm Bulunamadı</h3>
          <p className="text-mtu-gray-400">
            Arama kriterlerinize uygun bölüm bulunamadı.
          </p>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="strong" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-mtu-navy-500/20">
            <Building2 className="w-5 h-5 text-mtu-navy-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Bölümler</h3>
            <p className="text-sm text-mtu-gray-400">{departments.length} bölüm</p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-white/10 bg-white/5">
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Bölüm
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Kod
              </th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400">
                <div className="flex items-center justify-center gap-1">
                  <Users className="w-3 h-3" />
                  Öğrenci
                </div>
              </th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400">
                <div className="flex items-center justify-center gap-1">
                  <BookOpen className="w-3 h-3" />
                  Ders
                </div>
              </th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400">
                <div className="flex items-center justify-center gap-1">
                  <UserCheck className="w-3 h-3" />
                  Öğretmen
                </div>
              </th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-400">
                Durum
              </th>
              <th className="text-right py-3 px-4 text-sm font-medium text-mtu-gray-400">
                İşlemler
              </th>
            </tr>
          </thead>
          <tbody>
            {departments.map((dept, index) => (
              <motion.tr
                key={dept.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
                className="border-b border-white/5 hover:bg-white/5 transition-colors"
              >
                {/* Department Name */}
                <td className="py-4 px-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-mtu-navy-500/20">
                      <Building2 className="w-4 h-4 text-mtu-navy-400" />
                    </div>
                    <div>
                      <p className="text-white font-medium">{dept.name}</p>
                      <p className="text-xs text-mtu-gray-500">
                        ID: {dept.id}
                      </p>
                    </div>
                  </div>
                </td>

                {/* Code */}
                <td className="py-4 px-4">
                  {dept.code ? (
                    <Badge variant="outline" size="sm">
                      {dept.code}
                    </Badge>
                  ) : (
                    <span className="text-mtu-gray-500 text-sm">-</span>
                  )}
                </td>

                {/* Student Count */}
                <td className="py-4 px-4 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <Users className="w-4 h-4 text-mtu-turquoise-400" />
                    <span className="text-white font-medium">
                      {dept.studentCount ?? '-'}
                    </span>
                  </div>
                </td>

                {/* Course Count */}
                <td className="py-4 px-4 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-blue-400" />
                    <span className="text-white font-medium">
                      {dept.courseCount ?? '-'}
                    </span>
                  </div>
                </td>

                {/* Teacher Count */}
                <td className="py-4 px-4 text-center">
                  <div className="flex items-center justify-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-green-400" />
                    <span className="text-white font-medium">
                      {dept.teacherCount ?? '-'}
                    </span>
                  </div>
                </td>

                {/* Status */}
                <td className="py-4 px-4 text-center">
                  <Badge
                    variant={dept.isActive ? 'success' : 'error'}
                    size="sm"
                  >
                    {dept.isActive ? 'Aktif' : 'Pasif'}
                  </Badge>
                </td>

                {/* Actions */}
                <td className="py-4 px-4">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onView(dept)}
                      title="Detayları Gör"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onEdit(dept)}
                      title="Düzenle"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDelete(dept)}
                      className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                      title="Sil"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      title="Daha Fazla"
                    >
                      <MoreVertical className="w-4 h-4" />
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
