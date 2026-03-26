'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// RISK STUDENTS WIDGET COMPONENT
// Shows students at risk with session type badges and prominent absence counts
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { AlertTriangle, User, BookOpen, AlertCircle, XCircle } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import type { StudentAtRiskDetail } from '@/types/report.types';
import { COURSE_TYPE_COLORS } from '../types';

// Risk-based gradient icon container classes — 3-tier
const getRiskIconContainerClass = (riskLevel: string): string => {
  
  if (riskLevel === 'Exceeded') {
    return 'bg-linear-to-br from-red-100 to-red-50 dark:from-red-500/20 dark:to-red-400/10 border border-red-200/50 dark:border-red-500/20';
  }
  if (riskLevel === 'Critical') {
    return 'bg-linear-to-br from-mtu-orange-100 to-mtu-orange-50 dark:from-mtu-orange-500/20 dark:to-mtu-orange-400/10 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20';
  }
  return 'bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20';
};

// Risk-based icon color — 3-tier
const getRiskIconColor = (riskLevel: string): string => {
  
  if (riskLevel === 'Exceeded') return 'text-red-600 dark:text-red-400';
  if (riskLevel === 'Critical') return 'text-mtu-orange-600 dark:text-mtu-orange-400';
  return 'text-mtu-gold-600 dark:text-mtu-gold-400';
};

// Risk-based number badge color — 3-tier
const getRiskNumberClass = (riskLevel: string): string => {
  
  if (riskLevel === 'Exceeded') return 'bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400 border border-red-200/50 dark:border-red-500/20';
  if (riskLevel === 'Critical') return 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20 text-mtu-orange-600 dark:text-mtu-orange-400 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20';
  return 'bg-mtu-gold-100 dark:bg-mtu-gold-500/20 text-mtu-gold-600 dark:text-mtu-gold-400 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20';
};

// Remaining absences box styling
const getRemainingAbsenceClass = (remaining: number): { bg: string; text: string } => {
  
  if (remaining <= 1) return {
    bg: 'bg-red-100/80 dark:bg-red-500/15 border border-red-200/50 dark:border-red-500/20',
    text: 'text-red-600 dark:text-red-400',
  };
  if (remaining <= 3) return {
    bg: 'bg-amber-100/80 dark:bg-amber-500/15 border border-amber-200/50 dark:border-amber-500/20',
    text: 'text-amber-600 dark:text-amber-400',
  };
  return {
    bg: 'bg-mtu-gray-100/80 dark:bg-mtu-gray-500/15 border border-mtu-gray-200/50 dark:border-white/10',
    text: 'text-mtu-gray-600 dark:text-mtu-gray-400',
  };
};

interface RiskStudentsWidgetProps {
  students: StudentAtRiskDetail[] | undefined;
  isLoading?: boolean;
}

export default function RiskStudentsWidget({
  students,
  isLoading,
}: RiskStudentsWidgetProps) {
  if (isLoading || !students) {
    return <RiskStudentsWidgetSkeleton />;
  }

  // Group by risk level
  const exceededCount = students.filter((s) => s.riskLevel === 'Exceeded').length;
  const criticalCount = students.filter((s) => s.riskLevel === 'Critical').length;
  const warningCount = students.filter((s) => s.riskLevel === 'Warning').length;

  // Get top 5 most at risk students
  const topRiskStudents = [...students]
    .sort((a, b) => {
  
      const riskOrder = { Exceeded: 0, Critical: 1, Warning: 2 };
      const aOrder = riskOrder[a.riskLevel as keyof typeof riskOrder] ?? 5;
      const bOrder = riskOrder[b.riskLevel as keyof typeof riskOrder] ?? 5;
      if (aOrder !== bOrder) return aOrder - bOrder;
      return a.remainingAbsences - b.remainingAbsences;
    })
    .slice(0, 5);

  return (
    <GlassCard variant="light" padding="none" className="overflow-hidden border-l-4 border-l-mtu-orange-500">
      {/* Header */}
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-linear-to-br from-mtu-orange-100 to-mtu-orange-50 dark:from-mtu-orange-500/20 dark:to-mtu-orange-400/10 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20">
              <AlertTriangle className="w-5 h-5 text-mtu-orange-600 dark:text-mtu-orange-400" />
            </div>
            <div>
              <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Risk Altındaki Öğrenciler</h3>
              <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
                {exceededCount > 0 && <span className="text-red-600 dark:text-red-400 font-semibold">{exceededCount} dersten kaldı</span>}
                {exceededCount > 0 && (criticalCount > 0 || warningCount > 0) && ', '}
                {criticalCount > 0 && <span className="text-mtu-orange-600 dark:text-mtu-orange-400 font-semibold">{criticalCount} kritik</span>}
                {criticalCount > 0 && warningCount > 0 && ', '}
                {warningCount > 0 && <span className="text-mtu-gold-600 dark:text-mtu-gold-400 font-semibold">{warningCount} uyarı</span>}
                {students.length === 0 && '0 öğrenci risk altında'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {exceededCount > 0 && (
              <Badge variant="error" size="sm">
                <XCircle className="w-3 h-3 mr-1" />
                {exceededCount} kaldı
              </Badge>
            )}
            {criticalCount > 0 && (
              <Badge variant="error" size="sm">
                {criticalCount} kritik
              </Badge>
            )}
            {warningCount > 0 && (
              <Badge variant="warning" size="sm">
                {warningCount} uyarı
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* Student List */}
      {students.length === 0 ? (
        <div className="p-8 text-center">
          <AlertCircle className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
          <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-1">Risk Altında Öğrenci Yok</h4>
          <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
            Tüm öğrenciler devamsızlık limitlerinin altında.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-mtu-gray-100 dark:divide-white/5 max-h-[350px] overflow-y-auto">
          {topRiskStudents.map((student, index) => {
  
            const absenceStyle = getRemainingAbsenceClass(student.remainingAbsences);
            const courseTypeConfig = student.sessionType === 'Theoretical'
              ? COURSE_TYPE_COLORS.Theoretical
              : COURSE_TYPE_COLORS.Practical;

            return (
              <motion.div
                key={`${student.courseId}-${student.studentId}-${index}`}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`p-4 transition-colors ${
                  student.riskLevel === 'Exceeded'
                    ? 'hover:bg-red-50/30 dark:hover:bg-red-500/5'
                    : student.riskLevel === 'Critical'
                      ? 'hover:bg-mtu-orange-50/30 dark:hover:bg-mtu-orange-500/5'
                      : 'hover:bg-mtu-gold-50/30 dark:hover:bg-mtu-gold-500/5'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    {/* Row number */}
                    <span className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5 ${getRiskNumberClass(student.riskLevel)}`}>
                      {index + 1}
                    </span>
                    {/* Student icon */}
                    <div className={`p-2 rounded-lg flex-shrink-0 ${getRiskIconContainerClass(student.riskLevel)}`}>
                      <User className={`w-4 h-4 ${getRiskIconColor(student.riskLevel)}`} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-mtu-navy-900 dark:text-white font-medium truncate">{student.studentName}</p>
                      <p className="text-xs text-mtu-gray-500">{student.studentNumber}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        <div className="flex items-center gap-1 min-w-0">
                          <BookOpen className="w-3 h-3 text-mtu-gray-500 flex-shrink-0" />
                          <span className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 truncate">
                            {student.courseCode} - {student.courseName}
                          </span>
                        </div>
                        {/* Session type badge */}
                        <Badge variant={courseTypeConfig.badge} size="xs">
                          {courseTypeConfig.shortLabel}
                        </Badge>
                      </div>
                      {/* Department name */}
                      <p className="text-xs text-mtu-gray-500 mt-0.5">{student.departmentName}</p>
                      {/* Attendance progress bar */}
                      <div className="w-full h-1.5 rounded-full bg-mtu-gray-200/50 dark:bg-white/10 mt-2">
                        <div
                          className={`h-full rounded-full transition-all ${
                            student.riskLevel === 'Exceeded' ? 'bg-red-500' : student.riskLevel === 'Critical' ? 'bg-mtu-orange-500' : 'bg-mtu-gold-500'
                          }`}
                          style={{ width: `${Math.min((student.attendedSessions / Math.max(student.totalSessions, 1)) * 100, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Right side: risk badge + remaining absences */}
                  <div className="text-right flex-shrink-0 space-y-1.5">
                    <Badge
                      variant={student.riskLevel === 'Exceeded' || student.riskLevel === 'Critical' ? 'error' : 'warning'}
                      size="sm"
                    >
                      {student.riskLevel === 'Exceeded' ? 'Kaldı' : student.riskLevel === 'Critical' ? 'Kritik' : 'Uyarı'}
                    </Badge>
                    {/* Prominent remaining absences box */}
                    <div className={`px-2 py-1 rounded-lg text-center ${absenceStyle.bg}`}>
                      <p className={`text-lg font-bold ${absenceStyle.text}`}>
                        {student.riskLevel === 'Exceeded' ? '!' : student.remainingAbsences}
                      </p>
                      <p className="text-[10px] text-mtu-gray-500">
                        {student.riskLevel === 'Exceeded' ? 'aşıldı' : 'hak'}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Footer */}
      {students.length > 5 && (
        <div className="p-3 border-t border-mtu-gray-100 dark:border-white/10 text-center">
          <span className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
            +{students.length - 5} öğrenci daha
          </span>
        </div>
      )}
    </GlassCard>
  );
}

function RiskStudentsWidgetSkeleton() {
  return (
    <GlassCard variant="light" padding="none" className="border-l-4 border-l-mtu-orange-500">
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
          <div className="space-y-1">
            <div className="w-40 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
            <div className="w-24 h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      </div>
      <div className="divide-y divide-mtu-gray-100 dark:divide-white/5">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className="w-6 h-6 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
                <div className="w-8 h-8 rounded-lg bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
                <div className="space-y-2">
                  <div className="w-32 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
                  <div className="w-48 h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
                </div>
              </div>
              <div className="w-16 h-12 bg-mtu-navy-100/50 dark:bg-white/10 rounded-lg animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
