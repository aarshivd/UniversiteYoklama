'use client';

import { motion } from 'framer-motion';
import { RefreshCw, Calendar, Award, AlertTriangle, Flame } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Components
import WelcomeBanner from './components/WelcomeBanner';
import StatsGrid from './components/StatsGrid';
import TodaySchedule from './components/TodaySchedule';
import ActiveSessions from './components/ActiveSessions';
import RecentActivity from './components/RecentActivity';
import RiskAlert from './components/RiskAlert';
import TodayExams from './components/TodayExams';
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
  const {
    data,
    activeSessions,
    isLoading,
    error,
    refetch,
    selectedSemesterId,
    setSelectedSemesterId,
    hasSemesters,
  } = useStudentDashboard(user?.id);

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
            className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-100/80 dark:bg-mtu-orange-500/10 flex items-center justify-center"
            aria-hidden="true"
          >
            <RefreshCw className="w-8 h-8 text-mtu-orange-600 dark:text-mtu-orange-400" />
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

  const performance = data?.performance;
  const riskCourses = data?.riskCourses ?? [];

  return (
    <main
      role="main"
      aria-label="Öğrenci Dashboard"
      className="relative min-h-full"
    >
      {/* Soft page-level background gradient (light mode only) */}
      <div
        className="pointer-events-none fixed inset-0 -z-10 dark:hidden"
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-mtu-navy-50/70 via-white to-mtu-turquoise-50/50" />
        <div className="absolute top-0 right-0 w-[600px] h-[400px] rounded-full bg-mtu-turquoise-100/30 blur-3xl" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[400px] rounded-full bg-mtu-navy-100/20 blur-3xl" />
      </div>

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6"
      >
        {/* Welcome Banner - Full Width with semester selector inside */}
        <motion.header variants={itemVariants}>
          <WelcomeBanner
            userName={userName}
            rightSlot={
              <div className="inline-flex items-center gap-2 px-1 py-1 rounded-xl bg-white/15 backdrop-blur-sm border border-white/15">
                <SemesterSelector
                  value={selectedSemesterId}
                  onChange={setSelectedSemesterId}
                  showCurrentBadge
                  compact
                />
              </div>
            }
          />
        </motion.header>

        {/* No Semester Warning */}
        {!isLoading && !hasSemesters && (
          <motion.div variants={itemVariants}>
            <GlassCard
              variant="colored"
              padding="sm"
              className="bg-gradient-to-r from-mtu-orange-500/10 to-mtu-gold-500/5 border border-mtu-orange-400/40 dark:border-mtu-orange-500/30"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-mtu-orange-100 dark:bg-mtu-orange-800/30 flex items-center justify-center shrink-0">
                  <Calendar className="w-5 h-5 text-mtu-orange-600 dark:text-mtu-orange-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-mtu-orange-700 dark:text-mtu-orange-300">
                    Dönem Tanımlanmamış
                  </h3>
                  <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400 mt-1">
                    Sistemde henüz aktif dönem bulunmuyor. Lütfen yöneticinize başvurun.
                  </p>
                </div>
              </div>
            </GlassCard>
          </motion.div>
        )}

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

        {/* Today's Exams */}
        <motion.section variants={itemVariants} aria-label="Bugünkü Sınavlar">
          <TodayExams reducedMotion={reducedMotion} />
        </motion.section>

        {/* Stats Grid */}
        {data?.statistics && (
          <motion.section variants={itemVariants} aria-label="İstatistikler">
            <StatsGrid statistics={data.statistics} />
          </motion.section>
        )}

        {/* Performance Summary */}
        {performance && (
          <motion.section variants={itemVariants} aria-label="Performans Özeti">
            <GlassCard variant="gradient" padding="md" className="border border-mtu-turquoise-400/20 dark:border-mtu-turquoise-500/20">
              <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex items-center gap-3 flex-1 flex-wrap">
                  {performance.consecutiveAttendance > 0 && (
                    <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/40 dark:bg-white/10 backdrop-blur-sm border border-mtu-orange-200/40 dark:border-white/10">
                      <div className="w-9 h-9 rounded-lg bg-mtu-orange-500/20 dark:bg-mtu-orange-500/20 flex items-center justify-center">
                        <Flame className="w-5 h-5 text-mtu-orange-500" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white dark:text-white drop-shadow">
                          {performance.consecutiveAttendance} ardışık
                        </p>
                        <p className="text-xs text-white/70 dark:text-white/60">Seri katılım</p>
                      </div>
                    </div>
                  )}
                  {performance.bestCourseName !== 'Yok' && (
                    <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/40 dark:bg-white/10 backdrop-blur-sm border border-mtu-turquoise-200/40 dark:border-white/10">
                      <div className="w-9 h-9 rounded-lg bg-mtu-turquoise-500/20 flex items-center justify-center">
                        <Award className="w-5 h-5 text-mtu-turquoise-300" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white dark:text-white drop-shadow truncate max-w-[130px]">
                          {performance.bestCourseName}
                        </p>
                        <p className="text-xs text-white/70 dark:text-white/60">
                          En iyi: %{performance.bestCourseRate.toFixed(0)}
                        </p>
                      </div>
                    </div>
                  )}
                  {performance.worstCourseName !== 'Yok' && performance.worstCourseName !== performance.bestCourseName && (
                    <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white/40 dark:bg-white/10 backdrop-blur-sm border border-mtu-gold-200/40 dark:border-white/10">
                      <div className="w-9 h-9 rounded-lg bg-mtu-gold-500/20 flex items-center justify-center">
                        <AlertTriangle className="w-5 h-5 text-mtu-gold-400" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-white dark:text-white drop-shadow truncate max-w-[130px]">
                          {performance.worstCourseName}
                        </p>
                        <p className="text-xs text-white/70 dark:text-white/60">
                          En düşük: %{performance.worstCourseRate.toFixed(0)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
                {performance.thisWeekTotal > 0 && (
                  <Badge variant="glass" size="sm" className="bg-white/20 border-white/30 text-white shrink-0">
                    Bu hafta: {performance.thisWeekAttendance}/{performance.thisWeekTotal}
                  </Badge>
                )}
              </div>
            </GlassCard>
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
            activities={data?.recentAttendances || []}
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
