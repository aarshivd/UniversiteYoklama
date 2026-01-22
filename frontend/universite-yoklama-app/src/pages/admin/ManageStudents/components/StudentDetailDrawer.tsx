'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  X,
  User,
  Mail,
  Hash,
  Building2,
  Calendar,
  BookOpen,
  CheckCircle,
  XCircle,
  Edit2,
  Trash2,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { coursesApi } from '@/services/api';
import type { Student, EnrolledCourse } from '../types';

interface StudentDetailDrawerProps {
  student: Student;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onEnrollCourses: () => void;
}

export default function StudentDetailDrawer({
  student,
  onClose,
  onEdit,
  onDelete,
  onEnrollCourses,
}: StudentDetailDrawerProps) {
  // Fetch enrolled courses
  const { data: enrolledCourses = [], isLoading: loadingCourses } = useQuery({
    queryKey: ['student-courses', student.id],
    queryFn: async () => {
      // This would be a student-specific API call
      // For now, we'll return empty array as placeholder
      return [];
    },
  });

  const formatDate = (dateString?: string) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex justify-end"
      >
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Drawer */}
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="relative w-full max-w-lg bg-mtu-navy-600/95 backdrop-blur-xl border-l border-white/10 overflow-y-auto"
        >
          {/* Header */}
          <div className="sticky top-0 z-10 bg-mtu-navy-600/95 backdrop-blur-xl border-b border-white/10 p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-mtu-turquoise-500/20 flex items-center justify-center text-mtu-turquoise-400 text-xl font-bold">
                  {student.firstName?.[0] ?? ''}
                  {student.lastName?.[0] ?? ''}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">
                    {student.firstName ?? '-'} {student.lastName ?? '-'}
                  </h2>
                  <p className="text-mtu-gray-400">{student.studentNumber}</p>
                  <Badge
                    variant={student.isActive ? 'success' : 'error'}
                    size="sm"
                    className="mt-1"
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
                </div>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Contact Info */}
            <GlassCard variant="light" padding="md">
              <h4 className="text-white font-medium mb-4">İletişim Bilgileri</h4>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-mtu-gray-500" />
                  <div>
                    <p className="text-sm text-mtu-gray-400">E-posta</p>
                    <p className="text-white">{student.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Hash className="w-4 h-4 text-mtu-gray-500" />
                  <div>
                    <p className="text-sm text-mtu-gray-400">Öğrenci Numarası</p>
                    <p className="text-white">{student.studentNumber}</p>
                  </div>
                </div>
              </div>
            </GlassCard>

            {/* Academic Info */}
            <GlassCard variant="light" padding="md">
              <h4 className="text-white font-medium mb-4">Akademik Bilgiler</h4>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Building2 className="w-4 h-4 text-mtu-gray-500" />
                  <div>
                    <p className="text-sm text-mtu-gray-400">Fakülte</p>
                    <p className="text-white">{student.facultyName || '-'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Building2 className="w-4 h-4 text-mtu-gray-500" />
                  <div>
                    <p className="text-sm text-mtu-gray-400">Bölüm</p>
                    <p className="text-white">{student.departmentName || '-'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-mtu-gray-500" />
                  <div>
                    <p className="text-sm text-mtu-gray-400">Kayıt Tarihi</p>
                    <p className="text-white">{formatDate(student.createdDate)}</p>
                  </div>
                </div>
              </div>
            </GlassCard>

            {/* Enrolled Courses */}
            <GlassCard variant="light" padding="md">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-white font-medium">Kayıtlı Dersler</h4>
                <Badge variant="info" size="sm">
                  <BookOpen className="w-3 h-3 mr-1" />
                  {student.enrolledCourseCount ?? 0} ders
                </Badge>
              </div>

              {loadingCourses ? (
                <div className="flex justify-center py-4">
                  <Spinner />
                </div>
              ) : enrolledCourses.length === 0 ? (
                <div className="text-center py-4">
                  <BookOpen className="w-8 h-8 text-mtu-gray-500 mx-auto mb-2" />
                  <p className="text-sm text-mtu-gray-400">Kayıtlı ders yok</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {enrolledCourses.map((course: EnrolledCourse) => (
                    <div
                      key={course.id}
                      className="p-3 rounded-lg bg-white/5 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-white font-medium">{course.courseName}</p>
                        <p className="text-sm text-mtu-gray-400">{course.courseCode}</p>
                      </div>
                      <Badge variant="outline" size="xs">
                        {course.teacherName}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>

            {/* Actions */}
            <div className="space-y-3 pt-4 border-t border-white/10">
              <Button
                variant="primary"
                className="w-full"
                onClick={onEnrollCourses}
              >
                <BookOpen className="w-4 h-4 mr-2" />
                Ders Kayıtlarını Yönet
              </Button>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" onClick={onEdit} className="border-white/20">
                  <Edit2 className="w-4 h-4 mr-2" />
                  Düzenle
                </Button>
                <Button
                  variant="outline"
                  onClick={onDelete}
                  className="border-red-500/50 text-red-400 hover:bg-red-500/10"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Sil
                </Button>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
