'use client';

import { motion } from 'framer-motion';
import {
  User,
  Mail,
  Hash,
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/atoms/Dropdown';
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
        <User className="w-12 h-12 text-mtu-gray-500 mb-4" />
        <h3 className="text-lg font-medium text-white mb-2">Öğrenci Bulunamadı</h3>
        <p className="text-mtu-gray-400">
          Arama kriterlerinize uygun öğrenci bulunamadı.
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
              Öğrenci
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-400">
              Öğrenci No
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
          {students.map((student, index) => (
            <motion.tr
              key={student.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.02 }}
              className="border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer"
              onClick={() => onViewDetails(student)}
            >
              {/* Student Info */}
              <td className="py-4 px-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-mtu-turquoise-500/20 flex items-center justify-center text-mtu-turquoise-400 font-medium">
                    {student.firstName[0]}
                    {student.lastName[0]}
                  </div>
                  <div>
                    <p className="text-white font-medium">
                      {student.firstName} {student.lastName}
                    </p>
                    <p className="text-sm text-mtu-gray-400 flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      {student.email}
                    </p>
                  </div>
                </div>
              </td>

              {/* Student Number */}
              <td className="py-4 px-6">
                <div className="flex items-center gap-2 text-mtu-gray-300">
                  <Hash className="w-4 h-4 text-mtu-gray-500" />
                  {student.studentNumber}
                </div>
              </td>

              {/* Department */}
              <td className="py-4 px-6">
                {student.departmentName ? (
                  <div className="flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-mtu-gray-500" />
                    <span className="text-mtu-gray-300">{student.departmentName}</span>
                  </div>
                ) : (
                  <span className="text-mtu-gray-500">-</span>
                )}
              </td>

              {/* Enrolled Courses */}
              <td className="py-4 px-6">
                <Badge variant="info" size="sm">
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
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onClick={() => onViewDetails(student)}>
                      <Eye className="w-4 h-4 mr-2" />
                      Detay Görüntüle
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onEnrollCourses(student)}>
                      <BookOpen className="w-4 h-4 mr-2" />
                      Ders Kayıtları
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onEdit(student)}>
                      <Edit2 className="w-4 h-4 mr-2" />
                      Düzenle
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onDelete(student)}
                      className="text-red-400 focus:text-red-400"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Sil
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
