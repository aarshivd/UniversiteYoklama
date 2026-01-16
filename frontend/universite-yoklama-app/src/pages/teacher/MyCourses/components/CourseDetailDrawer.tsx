'use client';

import { motion, AnimatePresence } from 'framer-motion';
import {
  X, BookOpen, Users, Clock, MapPin, Play, Calendar,
  TrendingUp, AlertTriangle, Beaker, Building
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import type { TeacherCourse } from '../types';
import { courseTypeConfig, dayNames } from '../types';

interface CourseDetailDrawerProps {
  course: TeacherCourse | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function CourseDetailDrawer({ course, isOpen, onClose }: CourseDetailDrawerProps) {
  const navigate = useNavigate();

  if (!course) return null;

  const typeConfig = courseTypeConfig[course.courseType];
  const hasRiskStudents = (course.riskStudentsCount || 0) > 0;

  // Group sessions by day
  const sessionsByDay = course.sessionTemplates?.reduce((acc, session) => {
    const day = session.dayOfWeek;
    if (!acc[day]) {
      acc[day] = [];
    }
    acc[day].push(session);
    return acc;
  }, {} as Record<number, typeof course.sessionTemplates>) || {};

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed right-0 top-0 h-full w-full max-w-md bg-mtu-navy-800 border-l border-white/10 z-50 overflow-y-auto"
          >
            {/* Header */}
            <div className="sticky top-0 bg-mtu-navy-800/95 backdrop-blur-sm border-b border-white/10 p-4 z-10">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <Badge variant="outline" size="xs">
                      {course.courseCode}
                    </Badge>
                    <Badge variant="soft" size="xs" className={typeConfig.bgColor}>
                      <span className={typeConfig.color}>{typeConfig.label}</span>
                    </Badge>
                  </div>
                  <h2 className="text-lg font-bold text-white truncate">
                    {course.courseName}
                  </h2>
                </div>
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <X className="w-5 h-5 text-mtu-gray-400" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="p-4 space-y-6">
              {/* Quick Actions */}
              <div className="flex gap-2">
                <Button
                  variant="turquoise"
                  size="sm"
                  className="flex-1"
                  onClick={() => navigate(`/teacher/start-session?courseId=${course.id}`)}
                >
                  <Play className="w-4 h-4 mr-1" />
                  Yoklama Başlat
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1 border-white/20 text-white hover:bg-white/10"
                  onClick={() => navigate(`/teacher/course-students?courseId=${course.id}`)}
                >
                  <Users className="w-4 h-4 mr-1" />
                  Öğrenciler
                </Button>
              </div>

              {/* Risk Alert */}
              {hasRiskStudents && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-amber-400" />
                    <div>
                      <p className="text-sm font-medium text-amber-400">
                        {course.riskStudentsCount} Riskli Öğrenci
                      </p>
                      <p className="text-xs text-mtu-gray-400">
                        Devamsızlık sınırına yaklaşan öğrenciler var
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Statistics */}
              <div>
                <h3 className="text-sm font-semibold text-mtu-gray-300 mb-3">İstatistikler</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex items-center gap-2 mb-1">
                      <Users className="w-4 h-4 text-mtu-turquoise-400" />
                      <span className="text-xs text-mtu-gray-400">Öğrenci</span>
                    </div>
                    <div className="text-xl font-bold text-white">{course.studentCount}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                    <div className="flex items-center gap-2 mb-1">
                      <BookOpen className="w-4 h-4 text-mtu-turquoise-400" />
                      <span className="text-xs text-mtu-gray-400">Oturum</span>
                    </div>
                    <div className="text-xl font-bold text-white">{course.totalSessionCount}</div>
                  </div>
                  {course.averageAttendance !== undefined && course.averageAttendance > 0 && (
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10 col-span-2">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-mtu-turquoise-400" />
                          <span className="text-xs text-mtu-gray-400">Ortalama Katılım</span>
                        </div>
                        <span className="text-lg font-bold text-mtu-turquoise-400">
                          %{course.averageAttendance.toFixed(0)}
                        </span>
                      </div>
                      <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-mtu-turquoise-500 rounded-full"
                          style={{ width: `${Math.min(course.averageAttendance, 100)}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Absence Limits */}
              {(course.theoreticalAbsenceLimit || course.practicalAbsenceLimit) && (
                <div>
                  <h3 className="text-sm font-semibold text-mtu-gray-300 mb-3">Devamsızlık Limitleri</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {course.theoreticalAbsenceLimit && (
                      <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20">
                        <div className="flex items-center gap-2 mb-1">
                          <BookOpen className="w-4 h-4 text-blue-400" />
                          <span className="text-xs text-blue-400">Teorik</span>
                        </div>
                        <div className="text-xl font-bold text-white">
                          {course.theoreticalAbsenceLimit}
                        </div>
                        <div className="text-xs text-mtu-gray-500">max devamsızlık</div>
                      </div>
                    )}
                    {course.practicalAbsenceLimit && (
                      <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-500/20">
                        <div className="flex items-center gap-2 mb-1">
                          <Beaker className="w-4 h-4 text-purple-400" />
                          <span className="text-xs text-purple-400">Uygulama</span>
                        </div>
                        <div className="text-xl font-bold text-white">
                          {course.practicalAbsenceLimit}
                        </div>
                        <div className="text-xs text-mtu-gray-500">max devamsızlık</div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Schedule */}
              {Object.keys(sessionsByDay).length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-mtu-gray-300 mb-3">Haftalık Program</h3>
                  <div className="space-y-2">
                    {Object.entries(sessionsByDay)
                      .sort(([a], [b]) => Number(a) - Number(b))
                      .map(([day, sessions]) => (
                        <div
                          key={day}
                          className="p-3 rounded-xl bg-white/5 border border-white/10"
                        >
                          <div className="flex items-center gap-2 mb-2">
                            <Calendar className="w-4 h-4 text-mtu-turquoise-400" />
                            <span className="text-sm font-medium text-white">
                              {dayNames[Number(day)]}
                            </span>
                          </div>
                          <div className="space-y-2">
                            {sessions.map((session, idx) => (
                              <div
                                key={idx}
                                className="flex items-center justify-between text-sm"
                              >
                                <div className="flex items-center gap-2">
                                  <Badge
                                    variant="soft"
                                    size="xs"
                                    className={session.sessionType === 'Theoretical'
                                      ? 'bg-blue-500/10 text-blue-400'
                                      : 'bg-purple-500/10 text-purple-400'
                                    }
                                  >
                                    {session.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
                                  </Badge>
                                  <span className="text-mtu-gray-400">
                                    {session.startTime} - {session.endTime}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1 text-mtu-gray-500">
                                  <Building className="w-3 h-3" />
                                  <span className="text-xs">{session.classroomName}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Department Info */}
              {course.departmentName && (
                <div className="text-sm text-mtu-gray-400">
                  <span className="font-medium">Bölüm:</span> {course.departmentName}
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
