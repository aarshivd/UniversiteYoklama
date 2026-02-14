'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  MapPin,
  Users,
  RefreshCw,
  Printer,
  Maximize2,
  Share2,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { toast } from '@/components/molecules/Toast';
import { cn } from '@/utils/cn';
import { useInlineSession } from '../hooks/useInlineSession';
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

  const sessionTypeLabel = sessionInfo.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama';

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
            dark: '#1e293b',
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

  // Print handler — QR data URL React tarafında oluşturulur (CDN bağımlılığı yok)
  const handlePrint = async () => {
    if (!session) return;

    try {
      const QRCode = (await import('qrcode')).default;
      const qrDataUrl = await QRCode.toDataURL(session.qrCodeData, {
        width: 280,
        margin: 2,
        color: { dark: '#0f172a', light: '#ffffff' },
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
            .course-code { font-size: 20px; font-weight: 600; color: #0891b2; margin-bottom: 8px; }
            .course-name { font-size: 28px; font-weight: 700; color: #1e293b; margin-bottom: 24px; }
            .session-code { font-size: 56px; font-weight: 800; letter-spacing: 12px; color: #0f172a; margin-bottom: 24px; font-family: 'Courier New', monospace; }
            .qr-container { background: #f8fafc; border-radius: 16px; padding: 24px; margin-bottom: 24px; border: 2px solid #e2e8f0; display: inline-block; }
            .qr-image { width: 280px; height: 280px; display: block; }
            .expires { font-size: 16px; color: #64748b; }
            .expires strong { color: #0f172a; }
            .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; }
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

  // Loading state for the card
  if (isLoading) {
    return (
      <GlassCard variant="dark" padding="lg" className="border-green-500/30">
        <div className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 text-mtu-turquoise-400 animate-spin" />
          <span className="ml-3 text-mtu-gray-400">Oturum yükleniyor...</span>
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
        <GlassCard variant="dark" padding="lg" className="border-green-500/30">
          {/* Header: Course info + LIVE badge */}
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2 py-0.5 text-xs font-medium rounded bg-green-500/20 text-green-400 flex items-center gap-1.5">
                  <span className="relative flex h-2 w-2" aria-hidden="true">
                    <span className={cn(
                      'absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75',
                      !prefersReducedMotion && 'animate-ping'
                    )} />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                  </span>
                  AKTİF
                </span>
                <span className="text-xs text-mtu-gray-500">{sessionTypeLabel}</span>
              </div>
              <h3 className="text-lg font-semibold text-white">
                {sessionInfo.courseCode} - {sessionInfo.courseName}
              </h3>
              <div className="flex flex-wrap items-center gap-4 text-sm text-mtu-gray-400 mt-1">
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" aria-hidden="true" />
                  {sessionInfo.startTime} - {sessionInfo.endTime}
                </span>
                {sessionInfo.classroomName && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                    {sessionInfo.classroomName}
                  </span>
                )}
              </div>
            </div>

            {/* Timer badge */}
            <div className={cn(
              'px-3 py-2 rounded-xl text-center',
              remainingSeconds < 60 ? 'bg-red-500/10 border border-red-500/30' : 'bg-white/5 border border-white/10'
            )}>
              <p className="text-xs text-mtu-gray-500">Kalan</p>
              <p className={cn(
                'text-lg font-bold font-mono',
                remainingSeconds < 60 ? 'text-red-400' : 'text-white'
              )}>
                {formatTime(remainingSeconds)}
              </p>
            </div>
          </div>

          {/* Main content: QR + Controls side by side */}
          <div className="flex flex-col lg:flex-row gap-5">
            {/* Left: QR Code */}
            <div className="flex flex-col items-center">
              <div className="p-4 bg-white rounded-2xl shadow-lg">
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
                <p className="text-xs text-mtu-gray-500">Oturum Kodu</p>
                <p className="text-2xl font-mono font-bold text-white tracking-[0.2em]">
                  {session.sessionCode}
                </p>
              </div>
            </div>

            {/* Right: Stats + Controls */}
            <div className="flex-1 flex flex-col justify-between gap-4">
              {/* Attendance stats */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center">
                  <Users className="w-4 h-4 text-emerald-400 mx-auto mb-1" aria-hidden="true" />
                  <p className="text-xl font-bold text-emerald-400">{stats.presentCount}</p>
                  <p className="text-xs text-emerald-400/70">Katılan</p>
                </div>
                <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-center">
                  <p className="text-xl font-bold text-red-400">{stats.absentCount}</p>
                  <p className="text-xs text-red-400/70">Katılmayan</p>
                </div>
                <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center">
                  <p className="text-xl font-bold text-white">%{attendanceRate}</p>
                  <p className="text-xs text-mtu-gray-500">Oran</p>
                </div>
              </div>

              {/* Compact attended students list */}
              {(session.attendedStudents?.length ?? 0) > 0 && (
                <div>
                  <p className="text-xs text-mtu-gray-500 mb-2">Son Katılanlar</p>
                  <div className="space-y-1 max-h-32 overflow-y-auto scrollbar-thin pr-1">
                    {session.attendedStudents.slice(-5).reverse().map((s) => (
                      <div key={s.studentId} className="flex items-center gap-2 text-xs">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0" />
                        <span className="text-mtu-gray-400 font-mono">{s.studentNumber}</span>
                        <span className="text-white truncate">{s.fullName}</span>
                      </div>
                    ))}
                  </div>
                  {session.attendedStudents.length > 5 && (
                    <p className="text-xs text-mtu-gray-500 mt-1">
                      +{session.attendedStudents.length - 5} daha...
                    </p>
                  )}
                </div>
              )}

              {/* Action buttons - 2x2 grid */}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={refreshQR}
                  disabled={isRefreshingQR}
                  className="border-white/20 text-white hover:bg-white/10"
                  aria-label={isRefreshingQR ? 'QR kod yenileniyor' : 'QR kodu yenile'}
                >
                  <RefreshCw
                    className={cn('w-4 h-4 mr-1.5', isRefreshingQR && !prefersReducedMotion && 'animate-spin')}
                    aria-hidden="true"
                  />
                  QR Yenile
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handlePrint}
                  className="border-white/20 text-white hover:bg-white/10"
                  aria-label="QR kodu yazdır"
                >
                  <Printer className="w-4 h-4 mr-1.5" aria-hidden="true" />
                  Yazdır
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsFullScreenQROpen(true)}
                  className="border-white/20 text-white hover:bg-white/10"
                  aria-label="Tam ekran QR göster"
                >
                  <Maximize2 className="w-4 h-4 mr-1.5" aria-hidden="true" />
                  Tam Ekran
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={copySessionCode}
                  className="border-white/20 text-white hover:bg-white/10"
                  aria-label="Oturum kodunu kopyala"
                >
                  <Share2 className="w-4 h-4 mr-1.5" aria-hidden="true" />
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
