'use client';

import { motion } from 'framer-motion';
import { RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';

// Components
import WelcomeBanner from './components/WelcomeBanner';
import StatsGrid from './components/StatsGrid';
import TodaySchedule from './components/TodaySchedule';
import ActiveSessions from './components/ActiveSessions';
import RecentActivity from './components/RecentActivity';
import RiskAlert from './components/RiskAlert';

// Hooks
import { useStudentDashboard } from './hooks/useStudentDashboard';

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data, activeSessions, isLoading, error, refetch } = useStudentDashboard(user?.id);

  const userName = user?.firstName || 'Öğrenci';

  // Loading state
  if (isLoading && !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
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
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Bir Hata Oluştu
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Tekrar Dene
          </Button>
        </div>
      </div>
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
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Welcome Banner */}
      <motion.div variants={itemVariants}>
        <WelcomeBanner userName={userName} />
      </motion.div>

      {/* Risk Alert - Only show if there are risky courses */}
      {riskCourses.length > 0 && (
        <motion.div variants={itemVariants}>
          <RiskAlert riskCourses={riskCourses} />
        </motion.div>
      )}

      {/* Stats Grid */}
      {data?.statistics && (
        <motion.div variants={itemVariants}>
          <StatsGrid
            statistics={data.statistics}
            riskCoursesCount={riskCourses.length}
          />
        </motion.div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Schedule */}
        <motion.div variants={itemVariants}>
          <TodaySchedule
            schedule={data?.todaySchedule || []}
            isLoading={isLoading}
          />
        </motion.div>

        {/* Active Sessions */}
        <motion.div variants={itemVariants}>
          <ActiveSessions
            sessions={activeSessions}
            isLoading={isLoading}
            onRefetch={refetch}
          />
        </motion.div>
      </div>

      {/* Recent Activity */}
      <motion.div variants={itemVariants}>
        <RecentActivity
          activities={data?.recentAttendance || []}
          isLoading={isLoading}
        />
      </motion.div>

      {/* Refresh indicator */}
      {isLoading && data && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed bottom-4 right-4 px-4 py-2 rounded-full bg-mtu-turquoise-500 text-white text-sm flex items-center gap-2 shadow-lg"
        >
          <RefreshCw className="w-4 h-4 animate-spin" />
          Güncelleniyor...
        </motion.div>
      )}
    </motion.div>
  );
}
