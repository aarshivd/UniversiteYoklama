'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// RECENT ACTIVITIES COMPONENT
// Shows timeline of recent activities in the faculty
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import {
  Activity,
  Clock,
  Plus,
  Edit,
  Trash2,
  LogIn,
  LogOut,
  CheckCircle,
  XCircle,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import type { FacultyCourseAttendance } from '../types';
import { activityTypeColors, activityTypeIcons } from '../types';

// Icon mapping
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  Plus,
  Edit,
  Trash2,
  LogIn,
  LogOut,
  CheckCircle,
  XCircle,
  ArrowUp,
  ArrowDown,
};

interface RecentActivitiesProps {
  courses: FacultyCourseAttendance[] | undefined;
  isLoading?: boolean;
}

export default function RecentActivities({
  courses,
  isLoading,
}: RecentActivitiesProps) {
  if (isLoading || !courses) {
    return <RecentActivitiesSkeleton />;
  }

  // Since we don't have actual activity logs, we'll show recent course activities
  // based on lastSessionDate
  const recentCourses = [...courses]
    .filter((c) => c.lastSessionDate)
    .sort((a, b) => {
      const dateA = new Date(a.lastSessionDate || 0).getTime();
      const dateB = new Date(b.lastSessionDate || 0).getTime();
      return dateB - dateA;
    })
    .slice(0, 6);

  const formatRelativeTime = (dateStr: string | undefined) => {
    if (!dateStr) return 'Bilinmiyor';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Az önce';
    if (diffMins < 60) return `${diffMins} dakika önce`;
    if (diffHours < 24) return `${diffHours} saat önce`;
    if (diffDays < 7) return `${diffDays} gün önce`;
    return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
  };

  return (
    <GlassCard variant="solid" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
            <Activity className="w-5 h-5 text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Son Oturumlar</h3>
            <p className="text-sm text-mtu-gray-400">En son gerçekleşen ders oturumları</p>
          </div>
        </div>
      </div>

      {/* Activity List */}
      {recentCourses.length === 0 ? (
        <div className="p-8 text-center">
          <Activity className="w-12 h-12 text-mtu-gray-500 mx-auto mb-3" />
          <h4 className="text-white font-medium mb-1">Aktivite Yok</h4>
          <p className="text-sm text-mtu-gray-400">
            Henüz kayıtlı oturum bulunmuyor.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/5 max-h-[350px] overflow-y-auto">
          {recentCourses.map((course, index) => (
            <motion.div
              key={course.courseId}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="p-4 hover:bg-white/5 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div
                  className={`p-2 rounded-lg ${
                    course.attendanceRate >= 70
                      ? 'bg-emerald-500/20'
                      : course.attendanceRate >= 50
                      ? 'bg-amber-500/20'
                      : 'bg-red-500/20'
                  }`}
                >
                  <CheckCircle
                    className={`w-4 h-4 ${
                      course.attendanceRate >= 70
                        ? 'text-emerald-400'
                        : course.attendanceRate >= 50
                        ? 'text-amber-400'
                        : 'text-red-400'
                    }`}
                  />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-white font-medium truncate">
                        {course.courseCode} - {course.courseName}
                      </p>
                      <p className="text-sm text-mtu-gray-400 truncate">
                        {course.teacherName} • {course.departmentName}
                      </p>
                    </div>
                    <span
                      className={`text-sm font-medium ${
                        course.attendanceRate >= 70
                          ? 'text-emerald-400'
                          : course.attendanceRate >= 50
                          ? 'text-amber-400'
                          : 'text-red-400'
                      }`}
                    >
                      %{course.attendanceRate.toFixed(0)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-2 text-xs text-mtu-gray-500">
                    <Clock className="w-3 h-3" />
                    <span>{formatRelativeTime(course.lastSessionDate)}</span>
                    <span>•</span>
                    <span>{course.studentCount} öğrenci</span>
                    <span>•</span>
                    <span>{course.totalSessions} oturum</span>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </GlassCard>
  );
}

function RecentActivitiesSkeleton() {
  return (
    <GlassCard variant="solid" padding="none">
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-white/10 animate-pulse" />
          <div className="space-y-1">
            <div className="w-32 h-4 bg-white/10 rounded animate-pulse" />
            <div className="w-48 h-3 bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      </div>
      <div className="divide-y divide-white/5">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/10 animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="w-3/4 h-4 bg-white/10 rounded animate-pulse" />
                <div className="w-1/2 h-3 bg-white/10 rounded animate-pulse" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
