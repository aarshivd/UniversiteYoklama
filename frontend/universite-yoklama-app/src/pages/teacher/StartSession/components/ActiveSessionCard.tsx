'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  MapPin,
  Users,
  UserMinus,
  BarChart3,
  RefreshCw,
  Printer,
  Maximize2,
  Share2,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { toast } from '@/components/molecules/Toast';
import { cn } from '@/utils/cn';
import { useInlineSession } from '../hooks/useInlineSession';
import { sessionTypeConfig } from '../types';
import type { UpcomingSession } from '@/types/attendance.types';

// Lazy imports for heavy components
import FullScreenQR from '../../ActiveSession/components/FullScreenQR';

interface ActiveSessionCardProps {
  sessionInfo: UpcomingSession;
}

export default function ActiveSessionCard({ sessionInfo }: ActiveSessionCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const navigate = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  const {
    session,
    stats,
    isLoading,
    isRefreshingQR,
    refreshQR,
    isFullScreenQROpen,
    setIsFullScreenQROpen,
  } = useInlineSession(sessionInfo.activeSessionId);

  const isTheoretical = sessionInfo.sessionType === 'Theoretical';
  const typeConfig = sessionTypeConfig[sessionInfo.sessionType as keyof typeof sessionTypeConfig] || sessionTypeConfig.Theoretical;

  // Generate QR code on canvas
  useEffect(() => {
    const generateQR = async () => {
      if (!canvasRef.current || !session?.qrCodeData) return;

      try {
        const QRCode = (await import('qrcode')).default;
        await QRCode.toCanvas(canvasRef.current, session.qrCodeData, {
          width: 200,
          margin: 2,
          color: {
            dark: '#262F59',
            light: '#ffffff',
          },
        });
      } catch (error) {
        console.error('QR code generation failed:', error);
      }
    };

    generateQR();
  }, [session?.qrCodeData]);

  // Timer countdown
  useEffect(() => {
    if (!session?.qrCodeExpiry) return;

    const updateTimer = () => {
      const now = Date.now();
      const expiry = new Date(session.qrCodeExpiry).getTime();
      setRemainingSeconds(Math.max(0, Math.floor((expiry - now) / 1000)));
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [session?.qrCodeExpiry]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Print handler
  const handlePrint = async () => {
    if (!session) return;

    try {
      const QRCode = (await import('qrcode')).default;
      const qrDataUrl = await QRCode.toDataURL(session.qrCodeData, {
        width: 280,
        margin: 2,
        color: { dark: '#262F59', light: '#ffffff' },
      });

      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error('Yazdırma penceresi açılamadı. Pop-up engelleyiciyi kontrol edin.');
        return;
      }

      const expiryDate = new Date(session.qrCodeExpiry);
      const expiryTimeStr = expiryDate.toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
      });

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>QR Kod - ${sessionInfo.courseCode}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              display: flex; flex-direction: column; align-items: center; justify-content: center;
              min-height: 100vh; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              padding: 40px; background: white;
            }
            .container { text-align: center; max-width: 400px; }
            .course-code { font-size: 20px; font-weight: 600; color: #12A7CD; margin-bottom: 8px; }
            .course-name { font-size: 28px; font-weight: 700; color: #262F59; margin-bottom: 24px; }
            .session-code { font-size: 56px; font-weight: 800; letter-spacing: 12px; color: #262F59; margin-bottom: 24px; font-family: 'Courier New', monospace; }
            .qr-container { background: #f8fafc; border-radius: 16px; padding: 24px; margin-bottom: 24px; border: 2px solid #c5ecf5; display: inline-block; }
            .qr-image { width: 280px; height: 280px; display: block; }
            .expires { font-size: 16px; color: #727271; }
            .expires strong { color: #262F59; }
            .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e3e3e3; font-size: 12px; color: #ababab; }
            @media print { body { padding: 20px; } .qr-image { width: 250px; height: 250px; } }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="course-code">${sessionInfo.courseCode}</div>
            <div class="course-name">${sessionInfo.courseName}</div>
            <div class="session-code">${session.sessionCode}</div>
            <div class="qr-container">
              <img class="qr-image" src="${qrDataUrl}" alt="QR Kod" onload="setTimeout(()=>window.print(),300)" />
            </div>
            <div class="expires">Geçerlilik: <strong>${expiryTimeStr}</strong>'e kadar</div>
            <div class="footer">Bu QR kodu akıllı telefonunuzla tarayarak yoklama verebilirsiniz.</div>
          </div>
        </body>
        </html>
      `);
      printWindow.document.close();
    } catch (err) {
      console.error('Print error:', err);
      toast.error('Yazdırma hazırlanırken hata oluştu.');
    }
  };

  // Copy session code
  const copySessionCode = async () => {
    if (!session?.sessionCode) return;
    try {
      await navigator.clipboard.writeText(session.sessionCode);
      toast.success('Oturum kodu kopyalandı!');
    } catch {
      toast.error('Kopyalanamadı');
    }
  };

  const attendanceRate = stats.totalStudents > 0
    ? Math.round(stats.attendanceRate)
    : 0;

  const isTimeLow = remainingSeconds < 60;

  // Loading state for the card
  if (isLoading) {
    return (
      <GlassCard variant="light" padding="lg" className="overflow-hidden">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 animate-spin" />
          <span className="ml-3 text-mtu-gray-500 dark:text-mtu-gray-400">Oturum yükleniyor...</span>
        </div>
      </GlassCard>
    );
  }

  if (!session) return null;

  return (
    <motion.div
      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
      animate={prefersReducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <GlassCard
        variant="light"
        padding="none"
        className={cn(
          'overflow-hidden',
          'shadow-[0_0_24px_rgba(16,185,129,0.1)] dark:shadow-[0_0_24px_rgba(16,185,129,0.15)]'
        )}
      >
        {/* Gradient header strip */}
        <div className={cn(
          'h-1.5 w-full bg-gradient-to-r',
          typeConfig.gradient
        )} />

        <div className="p-5 sm:p-6">
          {/* Header: Course info + Timer badge */}
          <div className="flex items-start justify-between mb-5 gap-4">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <Badge variant="success" size="sm" dot dotPulse>
                  AKTİF
                </Badge>
                <Badge variant={typeConfig.badgeVariant} size="xs">
                  {typeConfig.label}
                </Badge>
              </div>
              <h3 className="text-lg font-bold text-mtu-navy-900 dark:text-white">
                {sessionInfo.courseCode} - {sessionInfo.courseName}
              </h3>
              <div className="flex flex-wrap items-center gap-3 text-sm mt-1.5">
                <span className="flex items-center gap-1.5">
                  <span className="p-1 rounded-md bg-mtu-gold-50 dark:bg-mtu-gold-500/10">
                    <Clock className="w-3.5 h-3.5 text-mtu-gold-600 dark:text-mtu-gold-400" aria-hidden="true" />
                  </span>
                  <span className="text-mtu-gray-600 dark:text-mtu-gray-400">
                    {sessionInfo.startTime} - {sessionInfo.endTime}
                  </span>
                </span>
                {sessionInfo.classroomName && (
                  <span className="flex items-center gap-1.5">
                    <span className="p-1 rounded-md bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10">
                      <MapPin className="w-3.5 h-3.5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
                    </span>
                    <span className="text-mtu-gray-600 dark:text-mtu-gray-400">
                      {sessionInfo.classroomName}
                    </span>
                  </span>
                )}
              </div>
            </div>

            {/* Timer badge — animated pulse when low */}
            <motion.div
              animate={isTimeLow && !prefersReducedMotion ? { scale: [1, 1.05, 1] } : undefined}
              transition={{ repeat: Infinity, duration: 1.5 }}
              className={cn(
                'px-3.5 py-2.5 rounded-xl text-center glass-inner flex-shrink-0',
                isTimeLow
                  ? 'bg-gradient-to-br from-red-50/80 to-red-100/60 dark:from-red-500/15 dark:to-red-500/10 border-red-300/60 dark:border-red-500/30'
                  : 'bg-gradient-to-br from-mtu-gold-50/80 to-mtu-gold-100/60 dark:from-mtu-gold-500/15 dark:to-mtu-gold-500/10 border-mtu-gold-300/60 dark:border-mtu-gold-500/30'
              )}
            >
              <p className={cn(
                'text-xs',
                isTimeLow ? 'text-red-500/70 dark:text-red-400/70' : 'text-mtu-gold-600/70 dark:text-mtu-gold-400/70'
              )}>Kalan</p>
              <p className={cn(
                'text-lg font-bold font-mono',
                isTimeLow ? 'text-red-600 dark:text-red-400' : 'text-mtu-gold-700 dark:text-mtu-gold-300'
              )}>
                {formatTime(remainingSeconds)}
              </p>
            </motion.div>
          </div>

          {/* Main content: QR + Controls side by side */}
          <div className="flex flex-col lg:flex-row gap-5">
            {/* Left: QR Code */}
            <div className="flex flex-col items-center">
              <div className={cn(
                'p-4 bg-white rounded-2xl shadow-lg border-2',
                isTheoretical
                  ? 'border-mtu-turquoise-300/60 dark:border-mtu-turquoise-500/30 shadow-mtu-turquoise-500/10'
                  : 'border-mtu-orange-300/60 dark:border-mtu-orange-500/30 shadow-mtu-orange-500/10'
              )}>
                <canvas
                  ref={canvasRef}
                  width={200}
                  height={200}
                  className="block"
                  aria-label={`Yoklama QR kodu. Oturum kodu: ${session.sessionCode}`}
                />
              </div>
              {/* Session code */}
              <div className="mt-3 text-center">
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Oturum Kodu</p>
                <p className="text-2xl font-mono font-bold text-mtu-navy-900 dark:text-white tracking-[0.2em]">
                  {session.sessionCode}
                </p>
              </div>
            </div>

            {/* Right: Stats + Controls */}
            <div className="flex-1 flex flex-col justify-between gap-4">
              {/* Attendance stats — colorful gradient cards */}
              <div className="grid grid-cols-3 gap-3">
                {/* Katılan — Emerald */}
                <div className="p-3 rounded-xl glass-inner bg-gradient-to-br from-emerald-50 to-emerald-100/40 dark:from-emerald-500/10 dark:to-emerald-500/5 border-emerald-200/50 dark:border-emerald-500/30 text-center">
                  <div className="flex justify-center mb-1.5">
                    <div className="p-1.5 rounded-lg bg-gradient-to-br from-emerald-200 to-emerald-100 dark:from-emerald-500/20 dark:to-emerald-400/10 border border-emerald-300/50 dark:border-emerald-500/20">
                      <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-400">{stats.presentCount}</p>
                  <p className="text-xs text-emerald-600/70 dark:text-emerald-400/70">Katılan</p>
                </div>

                {/* Katılmayan — Orange */}
                <div className="p-3 rounded-xl glass-inner bg-gradient-to-br from-mtu-orange-50 to-mtu-orange-100/40 dark:from-mtu-orange-500/10 dark:to-mtu-orange-500/5 border-mtu-orange-200/50 dark:border-mtu-orange-500/30 text-center">
                  <div className="flex justify-center mb-1.5">
                    <div className="p-1.5 rounded-lg bg-gradient-to-br from-mtu-orange-200 to-mtu-orange-100 dark:from-mtu-orange-500/20 dark:to-mtu-orange-400/10 border border-mtu-orange-300/50 dark:border-mtu-orange-500/20">
                      <UserMinus className="w-3.5 h-3.5 text-mtu-orange-600 dark:text-mtu-orange-400" aria-hidden="true" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-mtu-orange-700 dark:text-mtu-orange-400">{stats.absentCount}</p>
                  <p className="text-xs text-mtu-orange-600/70 dark:text-mtu-orange-400/70">Katılmayan</p>
                </div>

                {/* Katılım Oranı — Turquoise */}
                <div className="p-3 rounded-xl glass-inner bg-gradient-to-br from-mtu-turquoise-50 to-mtu-turquoise-100/40 dark:from-mtu-turquoise-500/10 dark:to-mtu-turquoise-500/5 border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/30 text-center">
                  <div className="flex justify-center mb-1.5">
                    <div className="p-1.5 rounded-lg bg-gradient-to-br from-mtu-turquoise-200 to-mtu-turquoise-100 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-300/50 dark:border-mtu-turquoise-500/20">
                      <BarChart3 className="w-3.5 h-3.5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-mtu-turquoise-700 dark:text-mtu-turquoise-400">%{attendanceRate}</p>
                  <p className="text-xs text-mtu-turquoise-600/70 dark:text-mtu-turquoise-400/70">Oran</p>
                </div>
              </div>

              {/* Compact attended students list */}
              {(session.attendedStudents?.length ?? 0) > 0 && (
                <div>
                  <p className="text-xs font-medium text-mtu-navy-700 dark:text-mtu-gray-400 mb-2">Son Katılanlar</p>
                  <div className="divide-y divide-mtu-gray-100 dark:divide-white/5 max-h-32 overflow-y-auto scrollbar-thin pr-1">
                    {session.attendedStudents.slice(-5).reverse().map((s, idx) => (
                      <div key={s.studentId} className="py-1.5 flex items-center gap-3">
                        <span className="text-xs text-mtu-gray-400 font-mono w-5 text-right flex-shrink-0">
                          {idx + 1}
                        </span>
                        <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" aria-hidden="true" />
                        <span className="text-mtu-navy-500 dark:text-mtu-gray-400 font-mono text-xs w-20 flex-shrink-0">
                          {s.studentNumber}
                        </span>
                        <span className="text-mtu-navy-800 dark:text-white text-sm flex-1 truncate">
                          {s.fullName}
                        </span>
                      </div>
                    ))}
                  </div>
                  {session.attendedStudents.length > 5 && (
                    <p className="text-xs text-mtu-gray-500 mt-1.5">
                      +{session.attendedStudents.length - 5} daha...
                    </p>
                  )}
                </div>
              )}

              {/* Action buttons — colorful hover per button */}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={refreshQR}
                  disabled={isRefreshingQR}
                  className="border-mtu-navy-200/40 dark:border-white/15 text-mtu-navy-700 dark:text-white hover:bg-mtu-turquoise-50 hover:border-mtu-turquoise-300 dark:hover:bg-white/10 dark:hover:border-mtu-turquoise-500/30"
                  aria-label={isRefreshingQR ? 'QR kod yenileniyor' : 'QR kodu yenile'}
                >
                  <RefreshCw
                    className={cn('w-4 h-4 mr-1.5 text-mtu-turquoise-500', isRefreshingQR && !prefersReducedMotion && 'animate-spin')}
                    aria-hidden="true"
                  />
                  QR Yenile
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrint}
                  className="border-mtu-navy-200/40 dark:border-white/15 text-mtu-navy-700 dark:text-white hover:bg-mtu-navy-50 hover:border-mtu-navy-300 dark:hover:bg-white/10 dark:hover:border-mtu-navy-400/30"
                  aria-label="QR kodu yazdır"
                >
                  <Printer className="w-4 h-4 mr-1.5 text-mtu-navy-500 dark:text-mtu-gray-300" aria-hidden="true" />
                  Yazdır
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsFullScreenQROpen(true)}
                  className="border-mtu-navy-200/40 dark:border-white/15 text-mtu-navy-700 dark:text-white hover:bg-mtu-gold-50 hover:border-mtu-gold-300 dark:hover:bg-white/10 dark:hover:border-mtu-gold-500/30"
                  aria-label="Tam ekran QR göster"
                >
                  <Maximize2 className="w-4 h-4 mr-1.5 text-mtu-gold-500" aria-hidden="true" />
                  Tam Ekran
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={copySessionCode}
                  className="border-mtu-navy-200/40 dark:border-white/15 text-mtu-navy-700 dark:text-white hover:bg-mtu-orange-50 hover:border-mtu-orange-300 dark:hover:bg-white/10 dark:hover:border-mtu-orange-500/30"
                  aria-label="Oturum kodunu kopyala"
                >
                  <Share2 className="w-4 h-4 mr-1.5 text-mtu-orange-500" aria-hidden="true" />
                  Paylaş
                </Button>
              </div>

              {/* Navigate to full session page */}
              <Button
                variant="turquoise"
                size="md"
                onClick={() => navigate(`/teacher/active-session/${session.id}`)}
                className="w-full"
                aria-label="Oturum detayları ve öğrenci listesi"
              >
                <ExternalLink className="w-4 h-4 mr-2" aria-hidden="true" />
                Oturum Detayları / Öğrenci Listesi
              </Button>
            </div>
          </div>
        </div>
      </GlassCard>

      {/* FullScreen QR Modal */}
      <FullScreenQR
        isOpen={isFullScreenQROpen}
        onClose={() => setIsFullScreenQROpen(false)}
        qrCodeData={session.qrCodeData}
        sessionCode={session.sessionCode}
        courseName={sessionInfo.courseName}
        courseCode={sessionInfo.courseCode}
        expiryTime={session.qrCodeExpiry}
        presentCount={stats.presentCount}
        totalStudents={stats.totalStudents}
        onRefreshQR={refreshQR}
        isRefreshing={isRefreshingQR}
      />
    </motion.div>
  );
}
