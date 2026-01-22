'use client';

import { motion } from 'framer-motion';
import { RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Components
import WelcomeBanner from './components/WelcomeBanner';
import StatsGrid from './components/StatsGrid';
import TodaySchedule from './components/TodaySchedule';
import ActiveSessions from './components/ActiveSessions';
import RecentActivity from './components/RecentActivity';
import RiskAlert from './components/RiskAlert';

// Hooks
import { useStudentDashboard } from './hooks/useStudentDashboard';

// Animation variants with reduced motion support
const getContainerVariants = (reducedMotion: boolean) => ({
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: reducedMotion ? { duration: 0 } : { staggerChildren: 0.1 },
  },
});

const getItemVariants = (reducedMotion: boolean) => ({
  hidden: reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
});

export default function StudentDashboard() {
  const { user } = useAuth();
  const reducedMotion = usePrefersReducedMotion();
  const { data, activeSessions, isLoading, error, refetch } = useStudentDashboard(user?.id);

  const userName = user?.firstName || 'Öğrenci';
  const containerVariants = getContainerVariants(reducedMotion);
  const itemVariants = getItemVariants(reducedMotion);

  // Loading state
  if (isLoading && !data) {
    return (
      <main
        role="main"
        aria-busy="true"
        aria-label="Öğrenci Dashboard yükleniyor"
        className="flex items-center justify-center min-h-[60vh]"
      >
        <div className="text-center" role="status">
          <Spinner size="lg" className="mx-auto mb-4" aria-hidden="true" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            Dashboard yükleniyor...
          </p>
        </div>
      </main>
    );
  }

  // Error state
  if (error && !data) {
    return (
      <main
        role="main"
        aria-label="Dashboard Hatası"
        className="flex items-center justify-center min-h-[60vh]"
      >
        <div className="text-center" role="alert" aria-live="assertive">
          <div
            className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center"
            aria-hidden="true"
          >
            <RefreshCw className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Bir Hata Oluştu
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button
            variant="turquoise"
            onClick={() => refetch()}
            aria-label="Sayfayı yeniden yükle"
          >
            <RefreshCw className="w-4 h-4 mr-2" aria-hidden="true" />
            Tekrar Dene
          </Button>
        </div>
      </main>
    );
  }

  // Mock risk courses for demo (would come from API in production)
  const riskCourses = data?.statistics && data.statistics.attendanceRate < 70
    ? [
        {
          courseId: 1,
          courseCode: 'BIL101',
          courseName: 'Bilgisayar Mühendisliğine Giriş',
          riskLevel: 'Warning' as const,
          riskType: 'Theoretical' as const,
          currentAbsences: 3,
          absenceLimit: 4,
          remainingAbsences: 1,
        },
      ]
    : [];

  return (
    <main role="main" aria-label="Öğrenci Dashboard">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        {/* Welcome Banner */}
        <motion.header variants={itemVariants}>
          <WelcomeBanner userName={userName} />
        </motion.header>

        {/* Risk Alert - Only show if there are risky courses */}
        {riskCourses.length > 0 && (
          <motion.section
            variants={itemVariants}
            aria-label="Risk Uyarıları"
            aria-live="polite"
          >
            <RiskAlert riskCourses={riskCourses} />
          </motion.section>
        )}

        {/* Stats Grid */}
        {data?.statistics && (
          <motion.section variants={itemVariants} aria-label="İstatistikler">
            <StatsGrid
              statistics={data.statistics}
              riskCoursesCount={riskCourses.length}
            />
          </motion.section>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Today's Schedule */}
          <motion.section variants={itemVariants} aria-label="Bugünün Programı">
            <TodaySchedule
              schedule={data?.todaySchedule || []}
              isLoading={isLoading}
            />
          </motion.section>

          {/* Active Sessions */}
          <motion.section
            variants={itemVariants}
            aria-label="Aktif Yoklama Oturumları"
            aria-live="polite"
          >
            <ActiveSessions
              sessions={activeSessions}
              isLoading={isLoading}
              onRefetch={refetch}
            />
          </motion.section>
        </div>

        {/* Recent Activity */}
        <motion.section variants={itemVariants} aria-label="Son Yoklamalar">
          <RecentActivity
            activities={data?.recentAttendance || []}
            isLoading={isLoading}
          />
        </motion.section>

        {/* Refresh indicator */}
        {isLoading && data && (
          <motion.div
            initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed bottom-4 right-4 px-4 py-2 rounded-full bg-mtu-turquoise-500 text-white text-sm flex items-center gap-2 shadow-lg"
            role="status"
            aria-live="polite"
          >
            <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" />
            <span>Güncelleniyor...</span>
          </motion.div>
        )}
      </motion.div>
    </main>
  );
}
