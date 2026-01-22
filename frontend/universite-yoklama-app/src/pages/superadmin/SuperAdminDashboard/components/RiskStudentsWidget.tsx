'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// RISK STUDENTS WIDGET COMPONENT
// Shows students at risk of exceeding absence limits
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { AlertTriangle, User, BookOpen, AlertCircle } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import type { StudentAtRiskDetail } from '@/types/report.types';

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
  const criticalCount = students.filter((s) => s.riskLevel === 'Critical').length;
  const warningCount = students.filter((s) => s.riskLevel === 'High').length;

  // Get top 5 most at risk students
  const topRiskStudents = [...students]
    .sort((a, b) => {
      // Sort by risk level first, then by remaining absences
      const riskOrder = { Critical: 0, Warning: 1, High: 2, Medium: 3, Low: 4 };
      const aOrder = riskOrder[a.riskLevel as keyof typeof riskOrder] ?? 5;
      const bOrder = riskOrder[b.riskLevel as keyof typeof riskOrder] ?? 5;
      if (aOrder !== bOrder) return aOrder - bOrder;
      return a.remainingAbsences - b.remainingAbsences;
    })
    .slice(0, 5);

  return (
    <GlassCard variant="strong" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/20">
              <AlertTriangle className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold">Risk Altındaki Öğrenciler</h3>
              <p className="text-sm text-mtu-gray-400">
                {students.length} öğrenci risk altında
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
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
          <h4 className="text-white font-medium mb-1">Risk Altında Öğrenci Yok</h4>
          <p className="text-sm text-mtu-gray-400">
            Tüm öğrenciler devamsızlık limitlerinin altında.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/5 max-h-[300px] overflow-y-auto">
          {topRiskStudents.map((student, index) => (
            <motion.div
              key={`${student.courseId}-${index}`}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="p-4 hover:bg-white/5 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-white/10">
                    <User className="w-4 h-4 text-mtu-gray-400" />
                  </div>
                  <div>
                    <p className="text-white font-medium">{student.studentName}</p>
                    <p className="text-xs text-mtu-gray-500">{student.studentNumber}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <BookOpen className="w-3 h-3 text-mtu-gray-500" />
                      <span className="text-xs text-mtu-gray-400">
                        {student.courseCode} - {student.courseName}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <Badge
                    variant={student.riskLevel === 'Critical' ? 'error' : 'warning'}
                    size="sm"
                  >
                    {student.riskLevel === 'Critical' ? 'Kritik' : 'Uyarı'}
                  </Badge>
                  <p className="text-xs text-mtu-gray-400 mt-1">
                    {student.remainingAbsences} devamsızlık hakkı
                  </p>
                  <p className="text-xs text-mtu-gray-500">
                    {student.totalSessions - student.attendedSessions}/{student.absenceLimit}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Footer */}
      {students.length > 5 && (
        <div className="p-3 border-t border-white/10 text-center">
          <span className="text-sm text-mtu-gray-400">
            +{students.length - 5} öğrenci daha
          </span>
        </div>
      )}
    </GlassCard>
  );
}

function RiskStudentsWidgetSkeleton() {
  return (
    <GlassCard variant="strong" padding="none">
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-white/10 animate-pulse" />
          <div className="space-y-1">
            <div className="w-40 h-4 bg-white/10 rounded animate-pulse" />
            <div className="w-24 h-3 bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      </div>
      <div className="divide-y divide-white/5">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-white/10 animate-pulse" />
                <div className="space-y-2">
                  <div className="w-32 h-4 bg-white/10 rounded animate-pulse" />
                  <div className="w-48 h-3 bg-white/10 rounded animate-pulse" />
                </div>
              </div>
              <div className="w-16 h-5 bg-white/10 rounded animate-pulse" />
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
