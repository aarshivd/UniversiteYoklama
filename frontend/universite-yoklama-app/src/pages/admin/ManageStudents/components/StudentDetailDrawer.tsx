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
          className="relative w-full max-w-lg bg-white/95 dark:bg-mtu-navy-600/95 backdrop-blur-xl border-l border-mtu-navy-100/50 dark:border-white/10 overflow-y-auto"
        >
          {/* Header */}
          <div className="sticky top-0 z-10 bg-white/95 dark:bg-mtu-navy-600/95 backdrop-blur-xl border-b border-mtu-navy-100/50 dark:border-white/10 p-6">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-full bg-gradient-to-br from-mtu-turquoise-400 to-mtu-turquoise-600 flex items-center justify-center text-white text-xl font-bold shadow-lg">
                  <User className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-mtu-navy-800 dark:text-white flex items-center gap-2">
                    {student.firstName ?? '-'} {student.lastName ?? '-'}
                  </h2>
                  <p className="text-mtu-gray-500 dark:text-mtu-gray-400">{student.studentNumber}</p>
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
            <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10">
                  <Mail className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                </div>
                <h4 className="text-mtu-navy-800 dark:text-white font-medium">İletişim Bilgileri</h4>
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                  <div>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">E-posta</p>
                    <p className="text-mtu-navy-800 dark:text-white">{student.email}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Hash className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                  <div>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Öğrenci Numarası</p>
                    <p className="text-mtu-navy-800 dark:text-white">{student.studentNumber}</p>
                  </div>
                </div>
              </div>
            </GlassCard>

            {/* Academic Info */}
            <GlassCard variant="light" padding="md" className="border border-mtu-navy-200/30 dark:border-mtu-navy-500/20">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10">
                  <Building2 className="w-4 h-4 text-mtu-navy-600 dark:text-mtu-navy-300" />
                </div>
                <h4 className="text-mtu-navy-800 dark:text-white font-medium">Akademik Bilgiler</h4>
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <Building2 className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
                  <div>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Fakülte</p>
                    <p className="text-mtu-navy-800 dark:text-white">{student.facultyName || '-'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Building2 className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
                  <div>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Bölüm</p>
                    <p className="text-mtu-navy-800 dark:text-white">{student.departmentName || '-'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
                  <div>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Kayıt Tarihi</p>
                    <p className="text-mtu-navy-800 dark:text-white">{formatDate(student.createdDate)}</p>
                  </div>
                </div>
              </div>
            </GlassCard>

            {/* Enrolled Courses */}
            <GlassCard variant="light" padding="md" className="border border-mtu-gold-200/30 dark:border-mtu-gold-500/20">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10">
                    <BookOpen className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" />
                  </div>
                  <h4 className="text-mtu-navy-800 dark:text-white font-medium">Kayıtlı Dersler</h4>
                </div>
                <Badge variant="warning" size="sm">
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
                  <div className="w-12 h-12 rounded-xl bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10 flex items-center justify-center mx-auto mb-2">
                    <BookOpen className="w-6 h-6 text-mtu-gold-500 dark:text-mtu-gold-400" />
                  </div>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Kayıtlı ders yok</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {enrolledCourses.map((course: EnrolledCourse) => (
                    <div
                      key={course.id}
                      className="p-3 rounded-lg glass-inner flex items-center justify-between border-l-2 border-l-mtu-gold-400/50"
                    >
                      <div>
                        <p className="text-mtu-navy-800 dark:text-white font-medium">{course.courseName}</p>
                        <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{course.courseCode}</p>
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
            <div className="space-y-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
              <Button
                variant="primary"
                className="w-full"
                onClick={onEnrollCourses}
              >
                <BookOpen className="w-4 h-4 mr-2" />
                Ders Kayıtlarını Yönet
              </Button>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="ghost" onClick={onEdit}>
                  <Edit2 className="w-4 h-4 mr-2" />
                  Düzenle
                </Button>
                <Button
                  variant="danger"
                  onClick={onDelete}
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
