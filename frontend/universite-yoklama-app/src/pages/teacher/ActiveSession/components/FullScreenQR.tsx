'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { X, Clock, Users, RefreshCw, Minimize2 } from 'lucide-react';
import { Button } from '@/components/atoms/Button';

interface FullScreenQRProps {
  isOpen: boolean;
  onClose: () => void;
  qrCodeData: string;
  sessionCode: string;
  courseName: string;
  courseCode: string;
  expiryTime: string;
  presentCount: number;
  totalStudents: number;
  onRefreshQR: () => void;
  isRefreshing: boolean;
}

export default function FullScreenQR({
  isOpen,
  onClose,
  qrCodeData,
  sessionCode,
  courseName,
  courseCode,
  expiryTime,
  presentCount,
  totalStudents,
  onRefreshQR,
  isRefreshing,
}: FullScreenQRProps) {
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  // Update timer
  useEffect(() => {
    if (!isOpen) return;

    const updateTimer = () => {
      const now = new Date().getTime();
      const expiry = new Date(expiryTime).getTime();
      const remaining = Math.max(0, Math.floor((expiry - now) / 1000));
      setRemainingSeconds(remaining);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [expiryTime, isOpen]);

  // Format time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      // Lock body scroll
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  const attendanceRate = totalStudents > 0
    ? Math.round((presentCount / totalStudents) * 100)
    : 0;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-mtu-navy-900 flex flex-col items-center justify-center p-8"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-6 right-6 p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
          >
            <X className="w-8 h-8 text-white" />
          </button>

          {/* Course info */}
          <div className="text-center mb-8">
            <p className="text-2xl font-bold text-mtu-turquoise-400">{courseCode}</p>
            <h1 className="text-4xl font-bold text-white mt-2">{courseName}</h1>
          </div>

          {/* QR Code - Large */}
          <div className="p-8 bg-white rounded-3xl shadow-2xl mb-8">
            <QRCodeSVG
              value={qrCodeData}
              size={350}
              level="H"
              includeMargin={false}
            />
          </div>

          {/* Session code - Large */}
          <div className="text-center mb-8">
            <p className="text-mtu-gray-400 text-lg mb-2">Oturum Kodu</p>
            <p className="text-6xl font-mono font-bold text-white tracking-[0.3em]">
              {sessionCode}
            </p>
          </div>

          {/* Stats bar */}
          <div className="flex items-center gap-8 text-white">
            {/* Timer */}
            <div className="flex items-center gap-3 px-6 py-3 rounded-xl bg-white/10">
              <Clock className={`w-6 h-6 ${remainingSeconds < 60 ? 'text-red-400' : 'text-mtu-turquoise-400'}`} />
              <div>
                <p className="text-xs text-mtu-gray-400">Kalan Süre</p>
                <p className={`text-2xl font-bold ${remainingSeconds < 60 ? 'text-red-400' : 'text-white'}`}>
                  {formatTime(remainingSeconds)}
                </p>
              </div>
            </div>

            {/* Attendance */}
            <div className="flex items-center gap-3 px-6 py-3 rounded-xl bg-white/10">
              <Users className="w-6 h-6 text-mtu-turquoise-400" />
              <div>
                <p className="text-xs text-mtu-gray-400">Katılım</p>
                <p className="text-2xl font-bold text-white">
                  {presentCount} / {totalStudents}
                </p>
              </div>
            </div>

            {/* Rate */}
            <div className="flex items-center gap-3 px-6 py-3 rounded-xl bg-white/10">
              <div className={`
                w-3 h-3 rounded-full
                ${attendanceRate >= 80 ? 'bg-emerald-500' : attendanceRate >= 50 ? 'bg-amber-500' : 'bg-red-500'}
              `} />
              <div>
                <p className="text-xs text-mtu-gray-400">Oran</p>
                <p className="text-2xl font-bold text-white">%{attendanceRate}</p>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-4 mt-8">
            <Button
              variant="outline"
              size="lg"
              onClick={onRefreshQR}
              disabled={isRefreshing}
              className="border-white/20 text-white hover:bg-white/10"
            >
              <RefreshCw className={`w-5 h-5 mr-2 ${isRefreshing ? 'animate-spin' : ''}`} />
              QR Yenile
            </Button>
            <Button
              variant="outline"
              size="lg"
              onClick={onClose}
              className="border-white/20 text-white hover:bg-white/10"
            >
              <Minimize2 className="w-5 h-5 mr-2" />
              Küçült
            </Button>
          </div>

          {/* Live indicator */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-2">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <span className="text-emerald-400">Canlı</span>
          </div>

          {/* ESC hint */}
          <p className="absolute bottom-6 right-6 text-mtu-gray-500 text-sm">
            ESC tuşu ile çıkış yapabilirsiniz
          </p>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
