'use client';

import { useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { RefreshCw, Share2, Printer } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { toast } from '@/components/molecules/Toast';
import type { SessionControlsProps } from '../types';

export default function SessionControls({
  sessionCode,
  qrCodeData,
  courseName,
  courseCode,
  expiryTime,
  isRefreshing,
  onRefreshQR,
}: SessionControlsProps) {
  const prefersReducedMotion = useReducedMotion();
  const [copyAnnouncement, setCopyAnnouncement] = useState('');

  // Copy session code to clipboard with screen reader announcement
  const copySessionCode = async () => {
    try {
      await navigator.clipboard.writeText(sessionCode);
      toast.success('Oturum kodu kopyalandı!');
      setCopyAnnouncement(`Oturum kodu ${sessionCode} panoya kopyalandı`);
    } catch {
      toast.error('Kopyalanamadı');
      setCopyAnnouncement('Kopyalama başarısız oldu');
    }
  };

  // QR Yazdırma fonksiyonu
  const handlePrint = async () => {
    try {
      // QR data URL'i React tarafında oluştur (CDN'e bağımlılık yok)
      const QRCode = (await import('qrcode')).default;
      const qrDataUrl = await QRCode.toDataURL(qrCodeData, {
        width: 400,
        margin: 1,
        color: { dark: '#0f172a', light: '#ffffff' },
      });

      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error('Yazdırma penceresi açılamadı. Pop-up engelleyiciyi kontrol edin.');
        return;
      }

      const expiryDate = new Date(expiryTime);
      const expiryTimeStr = expiryDate.toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
      });

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>QR Kod - ${courseCode}</title>
          <style>
            @page { size: A4 portrait; margin: 0; }
            * { margin: 0; padding: 0; box-sizing: border-box; }
            html, body {
              width: 210mm; min-height: 297mm;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
              background: white; -webkit-print-color-adjust: exact; print-color-adjust: exact;
            }
            body {
              display: flex; flex-direction: column; align-items: center; justify-content: center;
              min-height: 297mm; padding: 20mm;
            }
            .container { text-align: center; width: 100%; max-width: 170mm; }
            .header-line { width: 60%; height: 3px; background: #0891b2; margin: 0 auto 20px; border-radius: 2px; }
            .course-code { font-size: 28px; font-weight: 600; color: #0891b2; margin-bottom: 8px; letter-spacing: 2px; }
            .course-name { font-size: 36px; font-weight: 700; color: #1e293b; margin-bottom: 32px; line-height: 1.2; }
            .session-label { font-size: 14px; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 3px; margin-bottom: 8px; }
            .session-code { font-size: 72px; font-weight: 800; letter-spacing: 16px; color: #0f172a; margin-bottom: 36px; font-family: 'Courier New', monospace; }
            .qr-container { background: #f8fafc; border-radius: 20px; padding: 32px; margin: 0 auto 32px; border: 3px solid #e2e8f0; display: inline-block; }
            .qr-image { width: 400px; height: 400px; display: block; }
            .expires { font-size: 20px; color: #64748b; margin-bottom: 16px; }
            .expires strong { color: #0f172a; font-size: 22px; }
            .instructions { font-size: 16px; color: #64748b; margin-top: 24px; line-height: 1.5; }
            .footer { margin-top: auto; padding-top: 24px; border-top: 2px solid #e2e8f0; font-size: 13px; color: #94a3b8; width: 100%; text-align: center; }
            @media print { body { padding: 15mm; } }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header-line"></div>
            <div class="course-code">${courseCode}</div>
            <div class="course-name">${courseName}</div>
            <div class="session-label">Oturum Kodu</div>
            <div class="session-code">${sessionCode}</div>
            <div class="qr-container">
              <img class="qr-image" src="${qrDataUrl}" alt="QR Kod" onload="setTimeout(()=>window.print(),300)" />
            </div>
            <div class="expires">
              Geçerlilik: <strong>${expiryTimeStr}</strong>'e kadar
            </div>
            <div class="instructions">
              Yoklama vermek için akıllı telefonunuzla QR kodu tarayın<br/>
              veya oturum kodunu uygulamaya girin.
            </div>
          </div>
          <div class="footer">
            MTÜ Yoklama Sistemi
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

  return (
    <section className="space-y-3" aria-label="Oturum kontrolleri">
      {/* Screen reader announcement for clipboard */}
      <output aria-live="polite" className="sr-only">
        {copyAnnouncement}
      </output>

      {/* Primary actions - 3 columns */}
      <div className="grid grid-cols-3 gap-2">
        <Button
          variant="outline"
          size="md"
          onClick={onRefreshQR}
          disabled={isRefreshing}
          className="border-mtu-navy-200/30 text-mtu-navy-700 hover:bg-mtu-navy-50 dark:border-white/20 dark:text-white dark:hover:bg-white/10"
          aria-label={isRefreshing ? 'QR kod yenileniyor' : 'QR kodu yenile'}
          aria-busy={isRefreshing}
        >
          <RefreshCw
            className={`w-4 h-4 mr-1.5 ${isRefreshing && !prefersReducedMotion ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          Yenile
        </Button>

        <Button
          variant="outline"
          size="md"
          onClick={handlePrint}
          className="border-mtu-navy-200/30 text-mtu-navy-700 hover:bg-mtu-navy-50 dark:border-white/20 dark:text-white dark:hover:bg-white/10"
          aria-label="QR kodu yazdır"
        >
          <Printer className="w-4 h-4 mr-1.5" aria-hidden="true" />
          Yazdır
        </Button>

        <Button
          variant="outline"
          size="md"
          onClick={copySessionCode}
          className="border-mtu-navy-200/30 text-mtu-navy-700 hover:bg-mtu-navy-50 dark:border-white/20 dark:text-white dark:hover:bg-white/10"
          aria-label={`Oturum kodunu kopyala: ${sessionCode}`}
        >
          <Share2 className="w-4 h-4 mr-1.5" aria-hidden="true" />
          Paylaş
        </Button>
      </div>
    </section>
  );
}
