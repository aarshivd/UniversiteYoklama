'use client';

import { motion } from 'framer-motion';
import {
  User,
  Mail,
  Building2,
  MoreVertical,
  Eye,
  Edit2,
  Trash2,
  BookOpen,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import {
  ActionMenu,
  ActionMenuContent,
  ActionMenuItem,
  ActionMenuTrigger,
} from '@/components/atoms/ActionMenu';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { Teacher } from '../types';

interface TeacherTableProps {
  teachers: Teacher[];
  isLoading: boolean;
  onEdit: (teacher: Teacher) => void;
  onDelete: (teacher: Teacher) => void;
  onAssignCourses: (teacher: Teacher) => void;
  onViewDetails: (teacher: Teacher) => void;
}

export default function TeacherTable({
  teachers,
  isLoading,
  onEdit,
  onDelete,
  onAssignCourses,
  onViewDetails,
}: TeacherTableProps) {
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (teachers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <User className="w-12 h-12 text-mtu-gray-500 mb-4" />
        <h3 className="text-lg font-medium text-white mb-2">Öğretmen Bulunamadı</h3>
        <p className="text-mtu-gray-400">
          Arama kriterlerinize uygun öğretmen bulunamadı.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-white/10">
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-400">
              Öğretmen
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-400">
              Bölüm
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-400">
              Dersler
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-400">
              Durum
            </th>
            <th className="text-right py-4 px-6 text-sm font-medium text-mtu-gray-400">
              İşlemler
            </th>
          </tr>
        </thead>
        <tbody>
          {teachers.map((teacher, index) => (
            <motion.tr
              key={teacher.id}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              transition={{ delay: reducedMotion ? 0 : index * 0.02 }}
              className="border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer"
              onClick={() => onViewDetails(teacher)}
            >
              {/* Teacher Info */}
              <td className="py-4 px-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-mtu-primary-500/20 flex items-center justify-center text-mtu-primary-400 font-medium">
                    {teacher.firstName?.[0] || ''}{teacher.lastName?.[0] || ''}
                  </div>
                  <div>
                    <p className="text-white font-medium">
                      {teacher.firstName} {teacher.lastName}
                    </p>
                    <p className="text-sm text-mtu-gray-400 flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      {teacher.email}
                    </p>
                  </div>
                </div>
              </td>

              {/* Department */}
              <td className="py-4 px-6">
                {teacher.departmentName ? (
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-mtu-gray-500" />
                    <span className="text-mtu-gray-300">{teacher.departmentName}</span>
                  </div>
                ) : (
                  <span className="text-mtu-gray-500">-</span>
                )}
              </td>

              {/* Courses */}
              <td className="py-4 px-6">
                <Badge variant="info" size="sm">
                  <BookOpen className="w-3 h-3 mr-1" />
                  {teacher.courseCount ?? 0} ders
                </Badge>
              </td>

              {/* Status */}
              <td className="py-4 px-6">
                <Badge
                  variant={teacher.isActive ? 'success' : 'error'}
                  size="sm"
                >
                  {teacher.isActive ? (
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
              </td>

              {/* Actions */}
              <td className="py-4 px-6 text-right">
                <ActionMenu>
                  <ActionMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={(e) => e.stopPropagation()}
                      aria-label={`${teacher.firstName} ${teacher.lastName} için işlemler menüsü`}
                    >
                      <MoreVertical className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </ActionMenuTrigger>
                  <ActionMenuContent align="end">
                    <ActionMenuItem onClick={() => onViewDetails(teacher)}>
                      <Eye className="w-4 h-4 mr-2" />
                      Detay Görüntüle
                    </ActionMenuItem>
                    <ActionMenuItem onClick={() => onAssignCourses(teacher)}>
                      <BookOpen className="w-4 h-4 mr-2" />
                      Ders Atamaları
                    </ActionMenuItem>
                    <ActionMenuItem onClick={() => onEdit(teacher)}>
                      <Edit2 className="w-4 h-4 mr-2" />
                      Düzenle
                    </ActionMenuItem>
                    <ActionMenuItem
                      onClick={() => onDelete(teacher)}
                      className="text-red-400 focus:text-red-400"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Sil
                    </ActionMenuItem>
                  </ActionMenuContent>
                </ActionMenu>
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
