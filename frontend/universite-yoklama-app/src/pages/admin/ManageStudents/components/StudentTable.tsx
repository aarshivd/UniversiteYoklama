'use client';

import { motion } from 'framer-motion';
import {
  User,
  Mail,
  Hash,
  Building2,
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
import type { Student } from '../types';

interface StudentTableProps {
  students: Student[];
  isLoading: boolean;
  onEdit: (student: Student) => void;
  onDelete: (student: Student) => void;
  onEnrollCourses: (student: Student) => void;
  onViewDetails: (student: Student) => void;
}

export default function StudentTable({
  students,
  isLoading,
  onEdit,
  onDelete,
  onEnrollCourses,
  onViewDetails,
}: StudentTableProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 flex items-center justify-center mb-4">
          <User className="w-8 h-8 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
        </div>
        <h3 className="text-lg font-medium text-mtu-navy-800 dark:text-white mb-2">Öğrenci Bulunamadı</h3>
        <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
          Arama kriterlerinize uygun öğrenci bulunamadı.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/10 bg-mtu-turquoise-50/30 dark:bg-mtu-turquoise-900/10">
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              Öğrenci
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              Öğrenci No
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              Bölüm
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              Dersler
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              Durum
            </th>
            <th className="text-right py-4 px-6 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
              İşlemler
            </th>
          </tr>
        </thead>
        <tbody>
          {students.map((student, index) => (
            <motion.tr
              key={student.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.02 }}
              className="border-b border-mtu-navy-100/20 dark:border-white/5 hover:bg-mtu-turquoise-50/40 dark:hover:bg-mtu-turquoise-500/5 transition-all duration-300 cursor-pointer border-l-2 border-l-transparent hover:border-l-mtu-turquoise-400/50"
              onClick={() => onViewDetails(student)}
            >
              {/* Student Info */}
              <td className="py-4 px-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-mtu-turquoise-400 to-mtu-turquoise-600 flex items-center justify-center text-white font-medium shadow-sm">
                    {student.firstName?.[0] ?? ''}
                    {student.lastName?.[0] ?? ''}
                  </div>
                  <div>
                    <p className="text-mtu-navy-800 dark:text-white font-medium">
                      {student.firstName} {student.lastName}
                    </p>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      {student.email}
                    </p>
                  </div>
                </div>
              </td>

              {/* Student Number */}
              <td className="py-4 px-6">
                <div className="flex items-center gap-2 text-mtu-gray-600 dark:text-mtu-gray-300">
                  <Hash className="w-4 h-4 text-mtu-gray-500" />
                  {student.studentNumber}
                </div>
              </td>

              {/* Department */}
              <td className="py-4 px-6">
                {student.departmentName ? (
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-mtu-gray-500" />
                    <span className="text-mtu-gray-600 dark:text-mtu-gray-300">{student.departmentName}</span>
                  </div>
                ) : (
                  <span className="text-mtu-gray-500">-</span>
                )}
              </td>

              {/* Enrolled Courses */}
              <td className="py-4 px-6">
                <Badge variant="warning" size="sm">
                  <BookOpen className="w-3 h-3 mr-1" />
                  {student.enrolledCourseCount ?? 0} ders
                </Badge>
              </td>

              {/* Status */}
              <td className="py-4 px-6">
                <Badge
                  variant={student.isActive ? 'success' : 'error'}
                  size="sm"
                >
                  {student.isActive ? (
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
                <div className="flex items-center justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={(e) => { e.stopPropagation(); onViewDetails(student); }}
                    title="Detay"
                  >
                    <Eye className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={(e) => { e.stopPropagation(); onEnrollCourses(student); }}
                    title="Ders Kayıtları"
                  >
                    <BookOpen className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={(e) => { e.stopPropagation(); onEdit(student); }}
                    title="Düzenle"
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={(e) => { e.stopPropagation(); onDelete(student); }}
                    className="text-mtu-orange-500 hover:text-mtu-orange-400"
                    title="Sil"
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
  );
}
