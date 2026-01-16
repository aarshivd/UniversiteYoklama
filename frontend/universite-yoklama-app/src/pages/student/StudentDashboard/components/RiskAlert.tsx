'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, BookOpen, TrendingDown, X } from 'lucide-react';
import { useState } from 'react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { cn } from '@/utils/cn';
import type { RiskCourse } from '../types';

interface RiskAlertProps {
  riskCourses: RiskCourse[];
}

export default function RiskAlert({ riskCourses }: RiskAlertProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  if (riskCourses.length === 0) {
    return null;
  }

  const criticalCount = riskCourses.filter((c) => c.riskLevel === 'Critical').length;
  const warningCount = riskCourses.filter((c) => c.riskLevel === 'Warning').length;

  return (
    <AnimatePresence>
      {isExpanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
        >
          <GlassCard
            variant="colored"
            padding="lg"
            className={cn(
              criticalCount > 0
                ? 'bg-gradient-to-r from-red-500/10 to-red-600/5 border-red-500/30'
                : 'bg-gradient-to-r from-amber-500/10 to-amber-600/5 border-amber-500/30'
            )}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <div
                  className={cn(
                    'p-3 rounded-xl shrink-0',
                    criticalCount > 0 ? 'bg-red-500/20' : 'bg-amber-500/20'
                  )}
                >
                  <AlertTriangle
                    className={cn(
                      'w-6 h-6',
                      criticalCount > 0 ? 'text-red-500' : 'text-amber-500'
                    )}
                  />
                </div>

                <div>
                  <h3
                    className={cn(
                      'text-lg font-bold mb-1',
                      criticalCount > 0
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-amber-600 dark:text-amber-400'
                    )}
                  >
                    {criticalCount > 0 ? 'Kritik Devamsızlık Uyarısı!' : 'Devamsızlık Uyarısı'}
                  </h3>
                  <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300 mb-4">
                    {criticalCount > 0 && (
                      <span className="text-red-500 font-semibold">{criticalCount} kritik</span>
                    )}
                    {criticalCount > 0 && warningCount > 0 && ' ve '}
                    {warningCount > 0 && (
                      <span className="text-amber-500 font-semibold">{warningCount} uyarı</span>
                    )}{' '}
                    durumunda dersin var. Devamsızlık limitine dikkat et!
                  </p>

                  <div className="space-y-2">
                    {riskCourses.map((course) => (
                      <div
                        key={course.courseId}
                        className={cn(
                          'flex items-center justify-between p-3 rounded-lg',
                          course.riskLevel === 'Critical'
                            ? 'bg-red-500/10 border border-red-500/20'
                            : 'bg-amber-500/10 border border-amber-500/20'
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <BookOpen
                            className={cn(
                              'w-4 h-4',
                              course.riskLevel === 'Critical'
                                ? 'text-red-500'
                                : 'text-amber-500'
                            )}
                          />
                          <div>
                            <p className="font-medium text-mtu-navy-900 dark:text-white text-sm">
                              {course.courseName}
                            </p>
                            <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                              {course.courseCode} - {course.riskType === 'Theoretical' ? 'Teorik' : 'Uygulama'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <div className="flex items-center gap-1">
                              <TrendingDown
                                className={cn(
                                  'w-3 h-3',
                                  course.riskLevel === 'Critical'
                                    ? 'text-red-500'
                                    : 'text-amber-500'
                                )}
                              />
                              <span
                                className={cn(
                                  'text-sm font-bold',
                                  course.riskLevel === 'Critical'
                                    ? 'text-red-500'
                                    : 'text-amber-500'
                                )}
                              >
                                {course.currentAbsences}/{course.absenceLimit}
                              </span>
                            </div>
                            <p className="text-xs text-mtu-gray-500">
                              {course.remainingAbsences} hak kaldı
                            </p>
                          </div>

                          <Badge
                            variant={course.riskLevel === 'Critical' ? 'error' : 'warning'}
                            size="xs"
                          >
                            {course.riskLevel === 'Critical' ? 'Kritik' : 'Uyarı'}
                          </Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setIsExpanded(false)}
                className="shrink-0 text-mtu-gray-400 hover:text-mtu-gray-600"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </GlassCard>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
