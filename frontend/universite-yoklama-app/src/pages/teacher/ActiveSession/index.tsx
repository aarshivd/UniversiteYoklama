'use client';

import { motion } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw, BookOpen, Building, Beaker } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { Badge } from '@/components/atoms/Badge';

// Components
import QRCodeDisplay from './components/QRCodeDisplay';
import SessionTimer from './components/SessionTimer';
import LiveAttendanceList from './components/LiveAttendanceList';
import AttendanceProgress from './components/AttendanceProgress';
import SessionControls from './components/SessionControls';
import FullScreenQR from './components/FullScreenQR';
import EndSessionModal from './components/EndSessionModal';

// Hook
import { useActiveSession } from './hooks/useActiveSession';

// Types
import { sessionTypeConfig } from '../StartSession/types';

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

export default function ActiveSession() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const numericSessionId = sessionId ? parseInt(sessionId, 10) : undefined;

  const {
    session,
    stats,
    isLoading,
    isRefreshingQR,
    isEnding,
    error,
    refreshQR,
    endSession,
    refetch,
    isEndModalOpen,
    setIsEndModalOpen,
    isFullScreenQROpen,
    setIsFullScreenQROpen,
    newAttendees,
    clearNewAttendees,
  } = useActiveSession(numericSessionId);

  // Loading state
  if (isLoading && !session) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            Oturum yükleniyor...
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && !session) {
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
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={() => navigate(-1)}>
              Geri Dön
            </Button>
            <Button variant="turquoise" onClick={() => refetch()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Tekrar Dene
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <h2 className="text-xl font-bold text-white mb-2">
            Oturum Bulunamadı
          </h2>
          <p className="text-mtu-gray-400 mb-4">
            Bu oturum mevcut değil veya sonlandırılmış olabilir.
          </p>
          <Button variant="turquoise" onClick={() => navigate('/teacher/courses')}>
            Derslerime Dön
          </Button>
        </div>
      </div>
    );
  }

  const typeConfig = session.sessionType ? sessionTypeConfig[session.sessionType] : null;

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-4">
          <button
            onClick={() => navigate('/teacher/courses')}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors mt-1"
          >
            <ArrowLeft className="w-6 h-6 text-mtu-gray-400" />
          </button>
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <Badge variant="outline" size="sm">{session.courseCode}</Badge>
              {typeConfig && (
                <Badge variant="soft" size="sm" className={typeConfig.bgColor}>
                  <span className={typeConfig.color}>
                    {session.sessionType === 'Theoretical' ? (
                      <BookOpen className="w-3 h-3 inline mr-1" />
                    ) : (
                      <Beaker className="w-3 h-3 inline mr-1" />
                    )}
                    {typeConfig.label}
                  </span>
                </Badge>
              )}
              <Badge variant="success" size="sm">
                <span className="relative flex h-2 w-2 mr-1">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                Aktif
              </Badge>
            </div>
            <h1 className="text-2xl font-bold text-white">
              {session.courseName}
            </h1>
            <div className="flex items-center gap-2 mt-1 text-mtu-gray-400">
              <Building className="w-4 h-4" />
              <span>{session.classroomName}</span>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - QR Code & Controls */}
        <motion.div variants={itemVariants} className="lg:col-span-1 space-y-6">
          {/* QR Code Card */}
          <GlassCard variant="gradient" padding="lg">
            <QRCodeDisplay
              qrCodeData={session.qrCodeData}
              sessionCode={session.sessionCode}
              expiryTime={session.qrCodeExpiry}
              isRefreshing={isRefreshingQR}
              onRefresh={refreshQR}
              onFullScreen={() => setIsFullScreenQROpen(true)}
            />
          </GlassCard>

          {/* Session Timer */}
          <GlassCard variant="light" padding="md">
            <SessionTimer
              expiryTime={session.qrCodeExpiry}
              validityDuration={session.validityDurationMinutes}
            />
          </GlassCard>

          {/* Session Controls */}
          <GlassCard variant="light" padding="md">
            <SessionControls
              sessionCode={session.sessionCode}
              isRefreshing={isRefreshingQR}
              isEnding={isEnding}
              onRefreshQR={refreshQR}
              onEndSession={() => setIsEndModalOpen(true)}
            />
          </GlassCard>
        </motion.div>

        {/* Right Column - Attendance */}
        <motion.div variants={itemVariants} className="lg:col-span-2 space-y-6">
          {/* Progress */}
          <GlassCard variant="light" padding="lg">
            <AttendanceProgress stats={stats} />
          </GlassCard>

          {/* Attendance List */}
          <GlassCard variant="light" padding="lg" className="min-h-[400px]">
            <LiveAttendanceList
              attendedStudents={session.attendedStudents || []}
              notAttendedStudents={session.notAttendedStudents || []}
              newAttendeeIds={newAttendees}
              onClearNewAttendees={clearNewAttendees}
            />
          </GlassCard>
        </motion.div>
      </div>

      {/* Full Screen QR */}
      <FullScreenQR
        isOpen={isFullScreenQROpen}
        onClose={() => setIsFullScreenQROpen(false)}
        qrCodeData={session.qrCodeData}
        sessionCode={session.sessionCode}
        courseName={session.courseName}
        courseCode={session.courseCode}
        expiryTime={session.qrCodeExpiry}
        presentCount={stats.presentCount}
        totalStudents={stats.totalStudents}
        onRefreshQR={refreshQR}
        isRefreshing={isRefreshingQR}
      />

      {/* End Session Modal */}
      <EndSessionModal
        isOpen={isEndModalOpen}
        onClose={() => setIsEndModalOpen(false)}
        onConfirm={endSession}
        presentCount={stats.presentCount}
        absentCount={stats.absentCount}
        isEnding={isEnding}
      />
    </motion.div>
  );
}
