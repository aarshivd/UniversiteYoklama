'use client';


import { useState, useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw, BookOpen, Building, Beaker, WifiOff } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Skeleton } from '@/components/atoms/Skeleton';
import { ConfirmModal } from '@/components/organisms/Modal';

import QRCodeDisplay from './components/QRCodeDisplay';
import SessionTimer from './components/SessionTimer';
import LiveAttendanceList from './components/LiveAttendanceList';
import AttendanceProgress from './components/AttendanceProgress';
import SessionControls from './components/SessionControls';
import FullScreenQR from './components/FullScreenQR';
import BlockSessionBanner from './components/BlockSessionBanner';

import { useActiveSession } from './hooks/useActiveSession';

import { sessionTypeConfig } from '../StartSession/types';

type SessionType = 'Theoretical' | 'Practical';
const isValidSessionType = (type: string): type is SessionType => {
  
  return type === 'Theoretical' || type === 'Practical';
};

function ActiveSessionSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Oturum yükleniyor">
      {}
      <div className="flex items-start gap-4">
        <Skeleton shape="rectangle" className="w-10 h-10 rounded-lg" />
        <div className="space-y-2 flex-1">
          <div className="flex gap-2">
            <Skeleton shape="rectangle" className="w-20 h-6 rounded-full" />
            <Skeleton shape="rectangle" className="w-24 h-6 rounded-full" />
            <Skeleton shape="rectangle" className="w-16 h-6 rounded-full" />
          </div>
          <Skeleton shape="rectangle" className="w-48 h-8" />
          <Skeleton shape="rectangle" className="w-32 h-4" />
        </div>
      </div>

      {}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {}
        <div className="space-y-6">
          <Skeleton variant="card" className="h-80" />
          <Skeleton variant="card" className="h-32" />
          <Skeleton variant="card" className="h-40" />
        </div>
        {}
        <div className="lg:col-span-2 space-y-6">
          <Skeleton variant="card" className="h-48" />
          <Skeleton variant="card" className="h-96" />
        </div>
      </div>
      <span className="sr-only">Oturum verileri yükleniyor, lütfen bekleyin...</span>
    </div>
  );
}

export default function ActiveSession() {
  const prefersReducedMotion = useReducedMotion();

  const containerVariants = prefersReducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : {
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: { staggerChildren: 0.1 },
        },
      };

  const itemVariants = prefersReducedMotion
    ? { hidden: { opacity: 0 }, visible: { opacity: 1 } }
    : {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 },
      };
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
    isPollingPaused,
    refreshQR,
    toggleAutoRefresh,
    finalizeAttendance,
    refetch,
    retryConnection,
    isFullScreenQROpen,
    setIsFullScreenQROpen,
    newAttendees,
    clearNewAttendees,
    lastRefreshAt,
  } = useActiveSession(numericSessionId);

  const [verifiedIds, setVerifiedIds] = useState<Set<number>>(new Set());
  const [manuallyRemoved, setManuallyRemoved] = useState<Set<number>>(new Set());
  const [isConfirmFinalizeOpen, setIsConfirmFinalizeOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'qr' | 'attendance'>('qr');

  useEffect(() => {

    const validIds = (session?.attendedStudents || [])
      .filter(s => s.isLocationValid)
      .map(s => s.studentId);
    setVerifiedIds(prev => {

      const next = new Set(prev);
      for (const id of validIds) {
        if (!manuallyRemoved.has(id)) {
          next.add(id);
        }
      }
      return next;
    });
  }, [session?.attendedStudents, manuallyRemoved]);

  const toggleStudent = (studentId: number) => {
  
    setVerifiedIds(prev => {
  
      const next = new Set(prev);
      if (next.has(studentId)) {
        next.delete(studentId);
        setManuallyRemoved(prev2 => new Set(prev2).add(studentId));
      } else {
        next.add(studentId);
        setManuallyRemoved(prev2 => {
  
          const next2 = new Set(prev2);
          next2.delete(studentId);
          return next2;
        });
      }
      return next;
    });
  };

  const toggleAll = () => {
  
    const allChecked = verifiedIds.size === (session?.attendedStudents?.length ?? 0);
    if (allChecked) {
      setVerifiedIds(new Set());
      setManuallyRemoved(new Set((session?.attendedStudents || []).map(s => s.studentId)));
    } else {
      setVerifiedIds(new Set((session?.attendedStudents || []).map(s => s.studentId)));
      setManuallyRemoved(new Set());
    }
  };

  const handleFinalize = () => {
  
    setIsConfirmFinalizeOpen(true);
  };

  const handleConfirmFinalize = () => {
  
    finalizeAttendance(Array.from(verifiedIds));
  };

  if (isLoading && !session) {
    return <ActiveSessionSkeleton />;
  }

  if (error && !session) {
    return (
      <div
        className="flex items-center justify-center min-h-[60vh]"
        role="alert"
        aria-live="assertive"
      >
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-red-500" aria-hidden="true" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Bir Hata Oluştu
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" onClick={() => navigate(-1)} aria-label="Önceki sayfaya geri dön">
              Geri Dön
            </Button>
            <Button variant="turquoise" onClick={() => refetch()} aria-label="Oturumu tekrar yüklemeyi dene">
              Tekrar Dene
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div
        className="flex items-center justify-center min-h-[60vh]"
        role="status"
        aria-live="polite"
      >
        <div className="text-center">
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Oturum Bulunamadı
          </h2>
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400 mb-4">
            Bu oturum mevcut değil veya sonlandırılmış olabilir.
          </p>
          <Button variant="turquoise" onClick={() => navigate('/teacher/courses')} aria-label="Derslerim sayfasına dön">
            Derslerime Dön
          </Button>
        </div>
      </div>
    );
  }

  const typeConfig = session.sessionType && isValidSessionType(session.sessionType)
    ? sessionTypeConfig[session.sessionType]
    : null;

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
      aria-label={`${session.courseName} aktif yoklama oturumu`}
    >
      {}
      {isPollingPaused && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 px-6 py-3 bg-red-500/90 backdrop-blur-sm rounded-xl shadow-lg flex items-center gap-3"
          role="alert"
          aria-live="assertive"
        >
          <WifiOff className="w-5 h-5 text-white" aria-hidden="true" />
          <span className="text-white font-medium">Bağlantı kesildi</span>
          <Button
            variant="ghost"
            size="sm"
            onClick={retryConnection}
            className="text-white hover:bg-white/20"
            aria-label="Bağlantıyı yeniden kur"
          >
            Yeniden Bağlan
          </Button>
        </motion.div>
      )}

      {}
      <motion.header variants={itemVariants} className="flex items-start justify-between gap-3 sm:gap-4">
        <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1">
          <button
            onClick={() => navigate('/teacher/courses')}
            className="p-2 rounded-lg hover:bg-mtu-navy-100/50 dark:hover:bg-white/10 transition-colors mt-1 shrink-0"
            aria-label="Derslerim sayfasına dön"
          >
            <ArrowLeft className="w-5 h-5 sm:w-6 sm:h-6 text-mtu-gray-400" aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <Badge variant="outline" size="sm">{session.courseCode}</Badge>
              {typeConfig && (
                <Badge
                  variant="outline"
                  size="sm"
                  className={`${typeConfig.bgColor} border ${typeConfig.borderColor}`}
                >
                  <span className={typeConfig.color}>
                    {session.sessionType === 'Theoretical' ? (
                      <BookOpen className="w-3 h-3 inline mr-1" aria-hidden="true" />
                    ) : (
                      <Beaker className="w-3 h-3 inline mr-1" aria-hidden="true" />
                    )}
                    {typeConfig.label}
                  </span>
                </Badge>
              )}
              <Badge variant="success" size="sm" aria-label="Oturum aktif">
                <span className="relative flex h-2 w-2 mr-1" aria-hidden="true">
                  <span className={`${prefersReducedMotion ? '' : 'animate-ping'} absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75`}></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                Aktif
              </Badge>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold text-mtu-navy-900 dark:text-white truncate">
              {session.courseName}
            </h1>
            <div className="flex items-center gap-2 mt-1 text-sm sm:text-base text-mtu-gray-600 dark:text-mtu-gray-400">
              <Building className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{session.classroomName}</span>
            </div>
          </div>
        </div>
      </motion.header>

      {}
      <div className="lg:hidden flex glass-inner rounded-xl p-1">
        <button
          type="button"
          onClick={() => setMobileTab('qr')}
          className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
            mobileTab === 'qr'
              ? 'bg-gradient-to-r from-mtu-turquoise-500 to-mtu-turquoise-600 text-white shadow-md'
              : 'text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-700 dark:hover:text-white'
          }`}
        >
          QR Kod
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('attendance')}
          className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
            mobileTab === 'attendance'
              ? 'bg-gradient-to-r from-mtu-turquoise-500 to-mtu-turquoise-600 text-white shadow-md'
              : 'text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-700 dark:hover:text-white'
          }`}
        >
          Katılım ({session.attendedStudents?.length ?? 0})
        </button>
      </div>

      {session.blockGroupId && session.blockSize && session.blockSize > 1 && session.blockMembers && (
        <motion.div variants={itemVariants}>
          <BlockSessionBanner
            blockSize={session.blockSize}
            members={session.blockMembers}
          />
        </motion.div>
      )}

      {}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {}
        <motion.aside
          variants={itemVariants}
          className={`lg:col-span-5 xl:col-span-4 space-y-6 min-w-0 ${mobileTab === 'qr' ? '' : 'hidden lg:block'}`}
          aria-label="QR kod ve oturum kontrolleri"
        >
          {}
          <GlassCard variant="strong" padding="lg">
            <QRCodeDisplay
              qrCodeData={session.qrCodeData}
              sessionCode={session.sessionCode}
              expiryTime={session.qrCodeExpiry}
              isRefreshing={isRefreshingQR}
              onRefresh={refreshQR}
              onFullScreen={() => setIsFullScreenQROpen(true)}
              autoRefreshEnabled={session.autoRefreshEnabled}
              onToggleAutoRefresh={toggleAutoRefresh}
              lastRefreshAt={lastRefreshAt}
            />
          </GlassCard>

          {}
          <GlassCard variant="light" padding="md">
            <SessionTimer
              expiryTime={session.qrCodeExpiry}
              validityDuration={session.validityDurationMinutes}
            />
          </GlassCard>

          {}
          <GlassCard variant="light" padding="md">
            <SessionControls
              sessionCode={session.sessionCode}
              qrCodeData={session.qrCodeData}
              courseName={session.courseName}
              courseCode={session.courseCode}
              expiryTime={session.qrCodeExpiry}
              isRefreshing={isRefreshingQR}
              onRefreshQR={refreshQR}
            />
          </GlassCard>
        </motion.aside>

        {}
        <motion.section
          variants={itemVariants}
          className={`lg:col-span-7 xl:col-span-8 space-y-6 min-w-0 ${mobileTab === 'attendance' ? '' : 'hidden lg:block'}`}
          aria-label="Katılım bilgileri"
        >
          {}
          <GlassCard variant="light" padding="lg">
            <AttendanceProgress stats={stats} />
          </GlassCard>

          {}
          <GlassCard variant="light" padding="lg" className="min-h-[400px]">
            <LiveAttendanceList
              attendedStudents={session.attendedStudents || []}
              notAttendedStudents={session.notAttendedStudents || []}
              newAttendeeIds={newAttendees}
              onClearNewAttendees={clearNewAttendees}
              verifiedIds={verifiedIds}
              onToggleStudent={toggleStudent}
              onToggleAll={toggleAll}
              onFinalize={handleFinalize}
              isEnding={isEnding}
            />
          </GlassCard>
        </motion.section>
      </main>

      {}
      <ConfirmModal
        isOpen={isConfirmFinalizeOpen}
        onClose={() => setIsConfirmFinalizeOpen(false)}
        onConfirm={handleConfirmFinalize}
        title={session.blockGroupId ? 'Blok Yoklamasını Sonuçlandır' : 'Yoklamayı Sonlandır'}
        description={
          session.blockGroupId && session.blockSize && session.blockSize > 1
            ? `Bu işlem ${session.blockSize} oturumun tamamı için yoklama kaydı oluşturacak. ${verifiedIds.size} öğrenci onaylı, ${(session.attendedStudents?.length ?? 0) - verifiedIds.size + (session.notAttendedStudents?.length ?? 0)} öğrenci devamsız işaretlenecek. Bu işlem geri alınamaz.`
            : `${verifiedIds.size} öğrenci onaylı olarak, ${(session.attendedStudents?.length ?? 0) - verifiedIds.size + (session.notAttendedStudents?.length ?? 0)} öğrenci devamsız olarak işaretlenecektir. Bu işlem geri alınamaz.`
        }
        confirmText={session.blockGroupId ? `Bloku Sonuçlandır (${session.blockSize ?? 0} oturum)` : 'Sonlandır'}
        cancelText="İptal"
        variant="danger"
        isLoading={isEnding}
      />

      {}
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
        autoRefreshEnabled={session.autoRefreshEnabled}
        lastRefreshAt={lastRefreshAt}
      />

    </motion.div>
  );
}

