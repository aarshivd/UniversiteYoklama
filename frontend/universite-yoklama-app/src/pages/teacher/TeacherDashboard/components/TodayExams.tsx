'use client';


import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, MapPin, GraduationCap } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { examApi } from '@/services/api';
import { getLocalDateString } from '@/utils/date';
import { useAuth } from '@/contexts/AuthContext';
import { useCurrentSemester } from '@/hooks/useSemesters';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Skeleton } from '@/components/atoms/Skeleton';
import { useTranslation } from '@/hooks/useTranslation';

interface TodayExamsProps {
  readonly reducedMotion?: boolean;
}

export default function TodayExams({ reducedMotion = false }: Readonly<TodayExamsProps>) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { currentSemester } = useCurrentSemester();
  const navigate = useNavigate();

  const { data: allExams = [], isLoading } = useQuery({
    queryKey: ['teacher-dashboard-exams', currentSemester?.id],
    queryFn: () => examApi.getExams(currentSemester!.id),
    enabled: !!currentSemester?.id,
    staleTime: 30000,
  });

  // Filter to today's exams for this teacher
  const todayExams = useMemo(() => {
  
    if (!allExams.length || !user?.id) return [];
    const todayStr = getLocalDateString();
    return allExams
      .filter(exam => exam.teacherId === user.id || exam.courseTeacherId === user.id)
      .filter(exam => {
  
        const examDate = (exam.date || exam.startDateTime?.split('T')[0]) ?? '';
        return examDate === todayStr;
      })
      .sort((a, b) => a.startDateTime.localeCompare(b.startDateTime));
  }, [allExams, user?.id]);

  // Don't render if no exams today and not loading
  if (!isLoading && todayExams.length === 0) return null;

  if (isLoading) {
    return (
      <GlassCard variant="light" padding="lg" shadow="sm" className="h-full border-l-3 border-l-red-500">
        <div aria-busy="true">
          <Skeleton variant="card" height="24px" width="192px" className="mb-4 rounded" />
          <Skeleton variant="card" height="80px" className="rounded-xl" />
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="light" padding="lg" shadow="sm" className="h-full border-l-3 border-l-red-500">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-red-100 to-red-50 dark:from-red-500/20 dark:to-red-400/10 border border-red-200/50 dark:border-red-500/20">
            <GraduationCap className="w-5 h-5 text-red-600 dark:text-red-400" />
          </div>
          <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
            {t('exam.todayExams')}
          </h2>
        </div>
        <Badge variant="error" size="sm">
          {todayExams.length} {t('exam.examCount')}
        </Badge>
      </div>

      <div className="space-y-3 max-h-64 lg:max-h-80 overflow-y-auto pr-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-mtu-gray-300 dark:[&::-webkit-scrollbar-thumb]:bg-white/10 [&::-webkit-scrollbar-thumb]:rounded-full">
        <AnimatePresence>
          {todayExams.map((exam, index) => {
  
            const now = new Date();
            const startTime = new Date(exam.startDateTime);
            const endTime = new Date(exam.endDateTime);
            const minutesUntil = (startTime.getTime() - now.getTime()) / 60000;
            const isPast = now > endTime;
            const canStart = minutesUntil <= 30 && !isPast;

            return (
              <motion.div
                key={exam.id}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -20 }}
                animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 20 }}
                transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
                className="p-4 rounded-xl glass-inner bg-red-50/30 dark:bg-red-500/5 hover:bg-red-50/50 dark:hover:bg-red-500/8 transition-all"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <Badge variant="outline" size="xs">
                        {exam.courseCode}
                      </Badge>
                      <Badge variant="error" size="xs">
                        {exam.examTypeName}
                      </Badge>
                      {isPast && (
                        <Badge variant="default" size="xs">{t('exam.completed')}</Badge>
                      )}
                      {canStart && !isPast && (
                        <Badge variant="warning" size="xs" dot dotPulse>{t('exam.canStart')}</Badge>
                      )}
                    </div>
                    <h3 className="font-semibold text-mtu-navy-900 dark:text-white truncate mb-2">
                      {exam.courseName}
                    </h3>
                    <div className="flex flex-wrap items-center gap-3 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {exam.startTime?.slice(0, 5)} - {exam.endTime?.slice(0, 5)}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {exam.classroomName}
                      </span>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {canStart && !isPast && (
                      <Button
                        variant="turquoise"
                        size="sm"
                        onClick={() => navigate('/teacher/start-session')}
                      >
                        {t('attendance.startSession')}
                      </Button>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </GlassCard>
  );
}
