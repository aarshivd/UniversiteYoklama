'use client';


import { useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { RefreshCw, Share2, Printer } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { toast } from '@/components/molecules/Toast';
import { useTranslation } from '@/hooks/useTranslation';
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
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [copyAnnouncement, setCopyAnnouncement] = useState('');

  // Copy session code to clipboard with screen reader announcement
  const copySessionCode = async () => {

    try {
      await navigator.clipboard.writeText(sessionCode);
      toast.success(t('attendance.codeCopied'));
      setCopyAnnouncement(t('attendance.codeAnnouncedCopied', { code: sessionCode }));
    } catch {
      toast.error(t('attendance.copyFailed'));
      setCopyAnnouncement(t('attendance.copyFailedAnnouncement'));
    }
  };

  // QR Yazdırma fonksiyonu
  const handlePrint = async () => {
  
    try {
      // QR data URL'i React tarafında oluştur (CDN'e bağımlılık yok)
      const QRCode = (await import('qrcode')).default;
      const qrDataUrl = await QRCode.toDataURL(qrCodeData, {
        width: 500,
        margin: 2,
        errorCorrectionLevel: 'H',
        version: 10,
        color: { dark: '#000000', light: '#ffffff' },
      });

      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error(t('attendance.printWindowError'));
        return;
      }

      const expiryDate = new Date(expiryTime);
      const expiryTimeStr = expiryDate.toLocaleTimeString('tr-TR', {
        hour: '2-digit',
        minute: '2-digit',
      });

      printWindow.document.write(`
        <!DOCTYPE html>
        <html lang="tr">
        <head>
          <meta charset="UTF-8" />
          <title>QR Kod - ${courseCode}</title>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
          <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
          <style>
            @page { size: A4 portrait; margin: 0; }
            * { margin: 0; padding: 0; box-sizing: border-box; }
            html, body {
              width: 210mm; min-height: 297mm;
              font-family: 'Poppins', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
              background: white; -webkit-print-color-adjust: exact; print-color-adjust: exact;
            }
            body {
              display: flex; flex-direction: column; align-items: center;
              min-height: 297mm; padding: 18mm 20mm;
            }

            /* Header gradient strip */
            .header-strip {
              width: 100%; height: 4px;
              background: linear-gradient(90deg, #12A7CD, #B99C71, #12A7CD);
              border-radius: 2px;
              margin-bottom: 28px;
            }

            .container { text-align: center; width: 100%; max-width: 170mm; flex: 1; }

            /* Branding */
            .uni-name { font-size: 13px; font-weight: 600; color: #B99C71; text-transform: uppercase; letter-spacing: 4px; margin-bottom: 4px; }
            .system-label { font-size: 10px; font-weight: 500; color: #8d93ab; text-transform: uppercase; letter-spacing: 3px; margin-bottom: 24px; }

            /* Course info */
            .course-code { font-size: 22px; font-weight: 700; color: #12A7CD; letter-spacing: 3px; margin-bottom: 4px; }
            .course-name { font-size: 30px; font-weight: 800; color: #262F59; margin-bottom: 28px; line-height: 1.25; }

            /* QR section */
            .qr-wrapper { display: inline-block; position: relative; margin-bottom: 24px; }
            .qr-container {
              background: #ffffff; border-radius: 20px; padding: 28px;
              border: 2px solid #12A7CD; display: inline-block;
              box-shadow: 0 4px 24px rgba(18, 167, 205, 0.08);
            }
            .qr-image { width: 420px; height: 420px; display: block; }

            /* Session code */
            .session-label { font-size: 11px; font-weight: 600; color: #8d93ab; text-transform: uppercase; letter-spacing: 4px; margin-bottom: 6px; }
            .session-code {
              font-size: 52px; font-weight: 800; letter-spacing: 12px; color: #262F59;
              font-family: 'Courier New', monospace; margin-bottom: 20px;
            }

            /* Divider */
            .divider { width: 60px; height: 2px; background: linear-gradient(90deg, #12A7CD, #B99C71); margin: 0 auto 20px; border-radius: 1px; }

            /* Expiry */
            .expires { font-size: 16px; color: #676f8f; margin-bottom: 12px; }
            .expires strong { color: #262F59; font-weight: 700; }

            /* Instructions */
            .instructions { font-size: 14px; color: #8d93ab; line-height: 1.6; margin-bottom: 8px; }
            .warning { font-size: 12px; color: #EF7F1A; font-weight: 600; margin-top: 10px; }

            /* Footer */
            .footer {
              width: 100%; padding-top: 16px; margin-top: auto;
              border-top: 1px solid #e8f7fb;
              display: flex; justify-content: space-between; align-items: center;
              font-size: 11px; color: #b3b7c7;
            }
            .footer-logo { font-weight: 700; color: #262F59; letter-spacing: 1px; }

            @media print { body { padding: 15mm 18mm; } }
          </style>
        </head>
        <body>
          <div class="header-strip"></div>
          <div class="container">
            <div class="uni-name">Malatya Turgut \u00d6zal \u00dcniversitesi</div>
            <div class="system-label">Yoklama Sistemi</div>

            <div class="course-code">${courseCode}</div>
            <div class="course-name">${courseName}</div>

            <div class="qr-wrapper">
              <div class="qr-container">
                <img class="qr-image" src="${qrDataUrl}" alt="QR Kod" onload="setTimeout(()=>window.print(),300)" />
              </div>
            </div>

            <div class="session-label">Oturum Kodu</div>
            <div class="session-code">${sessionCode}</div>

            <div class="divider"></div>

            <div class="expires">
              Ge\u00e7erlilik: <strong>${expiryTimeStr}</strong>'e kadar
            </div>
            <div class="instructions">
              Yoklama vermek i\u00e7in ak\u0131ll\u0131 telefonunuzla<br/>QR kodu taray\u0131n veya oturum kodunu girin.
            </div>
            <div class="warning">
              \u26a0 QR kod yenilenirse bu bask\u0131 ge\u00e7ersiz olur.
            </div>
          </div>
          <div class="footer">
            <span class="footer-logo">MT\u00dc</span>
            <span>Yoklama Sistemi</span>
          </div>
        </body>
        </html>
      `);
      printWindow.document.close();
    } catch (err) {
      console.error('Print error:', err);
      toast.error(t('attendance.printError'));
    }
  };

  return (
    <section className="space-y-3" aria-label={t('attendance.sessionControls')}>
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
          aria-label={isRefreshing ? t('attendance.refreshingQR') : t('attendance.refreshQR')}
          aria-busy={isRefreshing}
        >
          <RefreshCw
            className={`w-4 h-4 mr-1.5 ${isRefreshing && !prefersReducedMotion ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          {t('common.refresh')}
        </Button>

        <Button
          variant="outline"
          size="md"
          onClick={handlePrint}
          className="border-mtu-navy-200/30 text-mtu-navy-700 hover:bg-mtu-navy-50 dark:border-white/20 dark:text-white dark:hover:bg-white/10"
          aria-label={t('attendance.printQRAria')}
        >
          <Printer className="w-4 h-4 mr-1.5" aria-hidden="true" />
          {t('common.print')}
        </Button>

        <Button
          variant="outline"
          size="md"
          onClick={copySessionCode}
          className="border-mtu-navy-200/30 text-mtu-navy-700 hover:bg-mtu-navy-50 dark:border-white/20 dark:text-white dark:hover:bg-white/10"
          aria-label={t('attendance.copyCodeAria', { code: sessionCode })}
        >
          <Share2 className="w-4 h-4 mr-1.5" aria-hidden="true" />
          {t('common.share')}
        </Button>
      </div>
    </section>
  );
}
