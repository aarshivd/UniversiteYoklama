'use client';

import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { RefreshCw, Play, Calendar } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { cn } from '@/utils/cn';

// Components
import WelcomeBanner from './components/WelcomeBanner';
import StatsGrid from './components/StatsGrid';
import TodaySchedule from './components/TodaySchedule';
import ActiveSessions from './components/ActiveSessions';
import RiskStudents from './components/RiskStudents';
import CoursePerformance from './components/CoursePerformance';
import PerformanceTrend from './components/PerformanceTrend';
import RecentSessions from './components/RecentSessions';
import UpcomingCourses from './components/UpcomingCourses';

// Hooks
import { useTeacherDashboard } from './hooks/useTeacherDashboard';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();

  // Animation variants
  const containerVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : {
        hidden: { opacity: 0 },
        visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
      };

  const itemVariants = reducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

  const {
    data,
    statistics,
    todaySchedule,
    activeSessions,
    riskStudents,
    coursePerformance,
    recentSessions,
    performance,
    upcomingCourses,
    hasActiveSessions,
    isLoading,
    error,
    refetch,
    selectedSemesterId,
    setSelectedSemesterId,
    hasSemesters,
  } = useTeacherDashboard(user?.id);

  const userName = user?.firstName || 'Öğretmen';
  const departmentName = user?.department;

  // Loading state
  if (isLoading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" aria-live="polite">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" aria-hidden="true" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            Dashboard yükleniyor...
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]" role="alert">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-100/80 dark:bg-mtu-orange-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-mtu-orange-600 dark:text-mtu-orange-400" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Bir Hata Oluştu
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" aria-hidden="true" />
            Tekrar Dene
          </Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Welcome Banner — tam genişlik */}
      <motion.div variants={itemVariants}>
        <WelcomeBanner
          userName={userName}
          departmentName={departmentName}
          reducedMotion={reducedMotion}
        />
      </motion.div>

      {/* Semester Selector — sağ hizalı */}
      <motion.div variants={itemVariants} className="flex justify-end">
        <SemesterSelector
          value={selectedSemesterId}
          onChange={setSelectedSemesterId}
          showCurrentBadge
        />
      </motion.div>

      {/* No Semester Warning */}
      {!isLoading && !hasSemesters && (
        <motion.div
          variants={itemVariants}
          className="bg-mtu-gold-50/80 dark:bg-mtu-gold-900/20 border border-mtu-gold-200 dark:border-mtu-gold-700/50 rounded-xl p-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-mtu-gold-100 dark:bg-mtu-gold-800/30 flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400" />
            </div>
            <div>
              <h3 className="font-semibold text-mtu-gold-800 dark:text-mtu-gold-200">
                Dönem Tanımlanmamış
              </h3>
              <p className="text-sm text-mtu-gold-700 dark:text-mtu-gold-300 mt-1">
                Sistemde henüz aktif dönem bulunmuyor. Lütfen yöneticinize başvurun.
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Active Session Alert */}
      {(() => {
        const firstActiveSession = activeSessions[0];
        if (!hasActiveSessions || !firstActiveSession) return null;

        return (
          <motion.div variants={itemVariants}>
            <GlassCard variant="gradient" padding="lg" className="border-2 border-mtu-turquoise-500/50">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-mtu-turquoise-500/20 flex items-center justify-center">
                    <Play
                      className={cn('w-6 h-6 text-mtu-turquoise-400', !reducedMotion && 'animate-pulse')}
                      aria-hidden="true"
                    />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      Aktif Yoklama Oturumu
                    </h3>
                    <p className="text-mtu-gray-300">
                      {firstActiveSession.courseName} - {firstActiveSession.totalStudents} öğrenci
                    </p>
                  </div>
                </div>
                <Button
                  variant="turquoise"
                  onClick={() => navigate(`/teacher/active-session/${firstActiveSession.sessionId}`)}
                  disabled={!firstActiveSession.sessionId}
                >
                  Oturuma Git
                </Button>
              </div>
            </GlassCard>
          </motion.div>
        );
      })()}

      {/* Stats Grid */}
      <motion.div variants={itemVariants}>
        <StatsGrid
          statistics={statistics}
          performance={performance}
          isLoading={isLoading}
          reducedMotion={reducedMotion}
        />
      </motion.div>

      {/* Main Content: Today's Schedule & Active Sessions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={itemVariants}>
          <TodaySchedule
            schedule={todaySchedule}
            onStartSession={(courseId) => navigate(`/teacher/start-session?courseId=${courseId}`)}
            isLoading={isLoading}
            reducedMotion={reducedMotion}
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <ActiveSessions
            sessions={activeSessions}
            isLoading={isLoading}
            reducedMotion={reducedMotion}
          />
        </motion.div>
      </div>

      {/* Upcoming Courses & Performance Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={itemVariants}>
          <UpcomingCourses
            courses={upcomingCourses}
            isLoading={isLoading}
            reducedMotion={reducedMotion}
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <PerformanceTrend
            performance={performance}
            isLoading={isLoading}
            reducedMotion={reducedMotion}
          />
        </motion.div>
      </div>

      {/* Recent Sessions & Course Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={itemVariants}>
          <RecentSessions
            sessions={recentSessions}
            isLoading={isLoading}
            reducedMotion={reducedMotion}
          />
        </motion.div>
        <motion.div variants={itemVariants}>
          <CoursePerformance
            courses={coursePerformance}
            isLoading={isLoading}
            reducedMotion={reducedMotion}
          />
        </motion.div>
      </div>

      {/* Risk Students - only show if there are risk students */}
      {riskStudents.length > 0 && (
        <motion.div variants={itemVariants}>
          <RiskStudents
            students={riskStudents}
            isLoading={isLoading}
            reducedMotion={reducedMotion}
          />
        </motion.div>
      )}

      {/* Refresh indicator */}
      {isLoading && data && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed bottom-4 right-4 px-4 py-2 rounded-full bg-mtu-turquoise-500 text-white text-sm flex items-center gap-2 shadow-lg"
          role="status"
          aria-live="polite"
        >
          <RefreshCw
            className={cn('w-4 h-4', !reducedMotion && 'animate-spin')}
            aria-hidden="true"
          />
          Güncelleniyor...
        </motion.div>
      )}
    </motion.div>
  );
}
