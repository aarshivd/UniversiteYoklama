'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  User,
  Clock,
  MapPin,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { GlassCard } from '@/components/molecules/GlassCard';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import type { StudentCourse } from '../types';
import { STATUS_CONFIG } from '../types';

interface CourseDetailModalProps {
  course: StudentCourse | null;
  onClose: () => void;
}

export default function CourseDetailModal({ course, onClose }: Readonly<CourseDetailModalProps>) {
  // ESC key handler - must be before early return
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (course) {
      window.addEventListener('keydown', handleEsc);
      return () => window.removeEventListener('keydown', handleEsc);
    }
  }, [course, onClose]);

  if (!course) return null;

  const config = STATUS_CONFIG[course.status];
  const theoreticalRemaining = course.theoreticalAbsenceLimit
    ? course.theoreticalAbsenceLimit - course.theoreticalAbsences
    : null;
  const practicalRemaining = course.practicalAbsenceLimit
    ? course.practicalAbsenceLimit - course.practicalAbsences
    : null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-labelledby="course-modal-title"
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg max-h-[90vh] overflow-y-auto"
        >
          <GlassCard variant="strong" padding="none" className="relative">
            {/* Header */}
            <div className="sticky top-0 z-10 p-6 pb-4 border-b border-white/10 bg-inherit backdrop-blur-xl">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline" size="sm">
                      {course.courseCode}
                    </Badge>
                    <Badge variant={config.variant} size="sm">
                      {config.label}
                    </Badge>
                  </div>
                  <h2 id="course-modal-title" className="text-xl font-bold text-white truncate">
                    {course.courseName}
                  </h2>
                  <p className="text-sm text-mtu-gray-400 flex items-center gap-1 mt-1">
                    <User className="w-3.5 h-3.5" />
                    {course.teacherName}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  aria-label="Modalı kapat"
                  className="text-mtu-gray-400 hover:text-white shrink-0"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Content */}
            <div className="p-6 space-y-6">
              {/* Attendance Overview */}
              <div className="flex items-center justify-center">
                <div className="text-center">
                  <ProgressRing
                    value={course.attendanceRate}
                    size={120}
                    strokeWidth={8}
                    color={
                      course.attendanceRate >= 70
                        ? 'turquoise'
                        : course.attendanceRate >= 50
                        ? 'warning'
                        : 'error'
                    }
                  />
                  <p className="text-sm text-mtu-gray-400 mt-2">Katılım Oranı</p>
                </div>
              </div>

              {/* Session Stats */}
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center p-4 rounded-xl bg-white/5">
                  <div className="text-2xl font-bold text-white">{course.totalSessions}</div>
                  <div className="text-xs text-mtu-gray-400">Toplam</div>
                </div>
                <div className="text-center p-4 rounded-xl bg-emerald-500/10">
                  <div className="text-2xl font-bold text-emerald-400">{course.attendedSessions}</div>
                  <div className="text-xs text-mtu-gray-400">Katılınan</div>
                </div>
                <div className="text-center p-4 rounded-xl bg-red-500/10">
                  <div className="text-2xl font-bold text-red-400">{course.missedSessions}</div>
                  <div className="text-xs text-mtu-gray-400">Kaçırılan</div>
                </div>
              </div>

              {/* Absence Limits */}
              {(course.theoreticalAbsenceLimit || course.practicalAbsenceLimit) && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-mtu-orange-500" />
                    Devamsızlık Limitleri
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {course.theoreticalAbsenceLimit && (
                      <div className={`p-3 rounded-xl border ${
                        theoreticalRemaining !== null && theoreticalRemaining <= 1
                          ? 'bg-red-500/10 border-red-500/30'
                          : 'bg-white/5 border-white/10'
                      }`}>
                        <div className="text-xs text-mtu-gray-400 mb-1">Teorik</div>
                        <div className="flex items-center justify-between">
                          <span className="text-lg font-bold text-white">
                            {course.theoreticalAbsences}/{course.theoreticalAbsenceLimit}
                          </span>
                          {theoreticalRemaining !== null && (
                            <Badge
                              variant={theoreticalRemaining <= 1 ? 'error' : 'default'}
                              size="xs"
                            >
                              {theoreticalRemaining} kaldı
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                    {course.practicalAbsenceLimit && (
                      <div className={`p-3 rounded-xl border ${
                        practicalRemaining !== null && practicalRemaining <= 1
                          ? 'bg-red-500/10 border-red-500/30'
                          : 'bg-white/5 border-white/10'
                      }`}>
                        <div className="text-xs text-mtu-gray-400 mb-1">Uygulama</div>
                        <div className="flex items-center justify-between">
                          <span className="text-lg font-bold text-white">
                            {course.practicalAbsences}/{course.practicalAbsenceLimit}
                          </span>
                          {practicalRemaining !== null && (
                            <Badge
                              variant={practicalRemaining <= 1 ? 'error' : 'default'}
                              size="xs"
                            >
                              {practicalRemaining} kaldı
                            </Badge>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Schedule */}
              {course.schedule && course.schedule.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-mtu-turquoise-500" />
                    Haftalık Program
                  </h3>
                  <div className="space-y-2">
                    {course.schedule.map((item, index) => (
                      <div
                        key={index}
                        className="flex items-center justify-between p-3 rounded-xl bg-white/5"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-mtu-turquoise-500/20 flex items-center justify-center">
                            <span className="text-xs font-bold text-mtu-turquoise-400">
                              {item.dayName?.slice(0, 2) || '--'}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-white">{item.dayName}</p>
                            <p className="text-xs text-mtu-gray-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {item.startTime?.slice(0, 5) || '--:--'} - {item.endTime?.slice(0, 5) || '--:--'}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge variant="outline" size="xs">
                            {item.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
                          </Badge>
                          <p className="text-xs text-mtu-gray-400 mt-1 flex items-center gap-1 justify-end">
                            <MapPin className="w-3 h-3" />
                            {item.classroomName}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-6 pt-4 border-t border-white/10">
              <Button
                variant="outline"
                onClick={onClose}
                className="w-full border-white/20 text-white hover:bg-white/10"
              >
                Kapat
              </Button>
            </div>
          </GlassCard>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
