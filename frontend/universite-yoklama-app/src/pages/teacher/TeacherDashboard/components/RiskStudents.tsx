'use client';

import { motion } from 'framer-motion';
import { AlertTriangle, ChevronRight, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Skeleton } from '@/components/atoms/Skeleton';
import { cn } from '@/utils/cn';
import type { RiskStudent } from '../types';
import { riskLevelConfig } from '../types';

interface RiskStudentsProps {
  readonly students: readonly RiskStudent[];
  readonly isLoading?: boolean;
  readonly reducedMotion?: boolean;
}

export default function RiskStudents({
  students,
  isLoading,
  reducedMotion = false,
}: Readonly<RiskStudentsProps>) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <GlassCard variant="default" padding="md">
        <div aria-busy="true">
          <Skeleton variant="glass" height="20px" width="128px" className="mb-4 rounded" />
          <div className="space-y-2">
            {[...Array(2)].map((_, i) => (
              <Skeleton key={i} variant="glass" height="64px" className="rounded-lg" />
            ))}
          </div>
        </div>
      </GlassCard>
    );
  }

  const criticalCount = students.filter(s => s.riskLevel === 'Critical').length;
  const warningCount = students.filter(s => s.riskLevel === 'Warning').length;

  return (
    <GlassCard variant="default" padding="md">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-400" aria-hidden="true" />
          <h3 className="font-semibold text-white">
            Riskli Öğrenciler
          </h3>
          {students.length > 0 && (
            <Badge variant="error" size="xs">
              {students.length}
            </Badge>
          )}
        </div>
        {students.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/teacher/course-students?filter=risk')}
            className="text-mtu-gray-400 hover:text-white"
          >
            Tümü
            <ChevronRight className="w-4 h-4 ml-1" aria-hidden="true" />
          </Button>
        )}
      </div>

      {students.length === 0 ? (
        <div className="py-6 text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-emerald-500/10 flex items-center justify-center">
            <User className="w-6 h-6 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="text-sm text-mtu-gray-400">
            Riskli öğrenci yok
          </p>
        </div>
      ) : (
        <>
          {/* Risk Summary */}
          {(criticalCount > 0 || warningCount > 0) && (
            <div className="flex gap-2 mb-3">
              {criticalCount > 0 && (
                <div className="flex-1 p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-center">
                  <div className="text-lg font-bold text-red-400">{criticalCount}</div>
                  <div className="text-xs text-red-400/70">Kritik</div>
                </div>
              )}
              {warningCount > 0 && (
                <div className="flex-1 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-center">
                  <div className="text-lg font-bold text-amber-400">{warningCount}</div>
                  <div className="text-xs text-amber-400/70">Uyarı</div>
                </div>
              )}
            </div>
          )}

          {/* Student List */}
          <div className="space-y-2">
            {students.slice(0, 3).map((student, index) => {
              const config = riskLevelConfig[student.riskLevel];

              return (
                <motion.div
                  key={student.studentId}
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
                  animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
                  transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
                  className={cn('p-3 rounded-lg', config.bgColor, 'border', config.borderColor)}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-medium text-white truncate">
                          {student.studentName}
                        </span>
                        <Badge
                          variant={student.riskLevel === 'Critical' ? 'error' : 'warning'}
                          size="xs"
                        >
                          {config.label}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-mtu-gray-400">
                        <span>{student.courseCode}</span>
                        <span aria-hidden="true">•</span>
                        <span className={config.color}>
                          {student.currentAbsences}/{student.absenceLimit} devamsızlık
                        </span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={cn('text-lg font-bold', config.color)}>
                        {student.remainingAbsences}
                      </div>
                      <div className="text-xs text-mtu-gray-500">kalan</div>
                    </div>
                  </div>
                </motion.div>
              );
            })}

            {students.length > 3 && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-mtu-gray-400 hover:text-white"
                onClick={() => navigate('/teacher/course-students?filter=risk')}
              >
                +{students.length - 3} öğrenci daha
              </Button>
            )}
          </div>
        </>
      )}
    </GlassCard>
  );
}
