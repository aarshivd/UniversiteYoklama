'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  X,
  User,
  Mail,
  Building2,
  Calendar,
  BookOpen,
  CheckCircle,
  XCircle,
  Edit2,
  Trash2,
  Users,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { coursesApi } from '@/services/api';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { Teacher } from '../types';
import type { Course } from '@/types/course.types';

interface TeacherDetailDrawerProps {
  teacher: Teacher;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onAssignCourses: () => void;
}

export default function TeacherDetailDrawer({
  teacher,
  onClose,
  onEdit,
  onDelete,
  onAssignCourses,
}: TeacherDetailDrawerProps) {
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();

  // Fetch assigned courses
  const { data: courses = [], isLoading: loadingCourses } = useQuery({
    queryKey: ['teacher-courses', teacher.id],
    queryFn: async () => {
      // Fetch courses where this teacher is assigned
      const allCourses = await coursesApi.getAll();
      return allCourses.filter((c: Course) => c.teacherId === teacher.id);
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
        transition={{ duration: reducedMotion ? 0 : 0.2 }}
        className="fixed inset-0 z-50 flex justify-end"
      >
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2 }}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Drawer */}
        <motion.div
          initial={reducedMotion ? { opacity: 0 } : { x: '100%' }}
          animate={reducedMotion ? { opacity: 1 } : { x: 0 }}
          exit={reducedMotion ? { opacity: 0 } : { x: '100%' }}
          transition={reducedMotion ? { duration: 0 } : { type: 'spring', damping: 25, stiffness: 200 }}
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
                  <h2 className="text-xl font-bold text-mtu-navy-800 dark:text-white">
                    {teacher.firstName} {teacher.lastName}
                  </h2>
                  <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Öğretmen</p>
                  <Badge
                    variant={teacher.isActive ? 'success' : 'error'}
                    size="sm"
                    className="mt-1"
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
                </div>
              </div>
              <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Detay drawer'ını kapat">
                <X className="w-5 h-5" aria-hidden="true" />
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
                    <p className="text-mtu-navy-800 dark:text-white">{teacher.email}</p>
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
                    <p className="text-mtu-navy-800 dark:text-white">{teacher.facultyName || '-'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Building2 className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
                  <div>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Bölüm</p>
                    <p className="text-mtu-navy-800 dark:text-white">{teacher.departmentName || '-'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Calendar className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
                  <div>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Kayıt Tarihi</p>
                    <p className="text-mtu-navy-800 dark:text-white">{formatDate(teacher.createdDate)}</p>
                  </div>
                </div>
              </div>
            </GlassCard>

            {/* Assigned Courses */}
            <GlassCard variant="light" padding="md" className="border border-mtu-gold-200/30 dark:border-mtu-gold-500/20">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10">
                    <BookOpen className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" />
                  </div>
                  <h4 className="text-mtu-navy-800 dark:text-white font-medium">Atanmış Dersler</h4>
                </div>
                <Badge variant="warning" size="sm">
                  <BookOpen className="w-3 h-3 mr-1" />
                  {teacher.courseCount ?? 0} ders
                </Badge>
              </div>

              {loadingCourses ? (
                <div className="flex justify-center py-4">
                  <Spinner />
                </div>
              ) : courses.length === 0 ? (
                <div className="text-center py-4">
                  <div className="w-12 h-12 rounded-xl bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10 flex items-center justify-center mx-auto mb-2">
                    <BookOpen className="w-6 h-6 text-mtu-gold-500 dark:text-mtu-gold-400" />
                  </div>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Atanmış ders yok</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {courses.map((course) => (
                    <div
                      key={course.id}
                      className="p-3 rounded-lg bg-mtu-navy-50/40 dark:bg-white/5 flex items-center justify-between border-l-2 border-l-mtu-gold-400/50"
                    >
                      <div>
                        <p className="text-mtu-navy-800 dark:text-white font-medium">{course.courseName}</p>
                        <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{course.courseCode}</p>
                      </div>
                      <Badge variant="outline" size="xs">
                        <Users className="w-3 h-3 mr-1" aria-hidden="true" />
                        {course.studentCount || 0}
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
                onClick={onAssignCourses}
              >
                <BookOpen className="w-4 h-4 mr-2" />
                Ders Atamalarını Yönet
              </Button>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="ghost" onClick={onEdit}>
                  <Edit2 className="w-4 h-4 mr-2" />
                  Düzenle
                </Button>
                <Button variant="danger" onClick={onDelete}>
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
