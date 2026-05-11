import { useEffect, useState } from 'react';
import {
  ShieldOff, Monitor, Smartphone, AppWindow, AlertTriangle,
  LogOut, KeyRound, RefreshCcw, ShieldCheck, Clock, Globe, Fingerprint,
  Undo2, FileText,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Checkbox } from '@/components/atoms/Checkbox';
import { formatRelativeTime } from '@/utils/formatters';
import { getPlatformBadgeClasses, getPlatformDisplayName } from '@/utils/platformDetection';
import type { StudentDeviceGroup, StudentDeviceItem } from '../types';

function PlatformIcon({ platform, className }: { platform?: string; className?: string }) {
  if (platform === 'Mobile') return <Smartphone className={className} />;
  if (platform === 'MobileWeb') return <AppWindow className={className} />;
  return <Monitor className={className} />;
}

type ImpactTone = 'orange' | 'turquoise' | 'navy';

function ImpactRow({
  icon, title, description, tone,
}: { icon: React.ReactNode; title: string; description: string; tone: ImpactTone }) {
  const toneClass =
    tone === 'orange'
      ? 'bg-mtu-orange-50 dark:bg-mtu-orange-500/10 text-mtu-orange-700 dark:text-mtu-orange-300 border-mtu-orange-200/60 dark:border-mtu-orange-500/20'
      : tone === 'turquoise'
        ? 'bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10 text-mtu-turquoise-700 dark:text-mtu-turquoise-300 border-mtu-turquoise-200/60 dark:border-mtu-turquoise-500/20'
        : 'bg-mtu-navy-50 dark:bg-mtu-navy-500/10 text-mtu-navy-700 dark:text-mtu-navy-200 border-mtu-navy-200/60 dark:border-mtu-navy-500/20';

  return (
    <div className="flex items-start gap-3">
      <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${toneClass}`}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-mtu-navy-900 dark:text-white">{title}</p>
        <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5">{description}</p>
      </div>
    </div>
  );
}

interface Props {
  student: StudentDeviceGroup;
  device: StudentDeviceItem;
  isOpen: boolean;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function DeactivateDeviceModal({
  student, device, isOpen, isLoading, onClose, onConfirm,
}: Props) {
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    if (!isOpen) setAcknowledged(false);
  }, [isOpen]);

  const deviceLabel = device.deviceName || 'Adsız Cihaz';
  const platformLabel = device.platform ? getPlatformDisplayName(device.platform) : 'Bilinmeyen platform';
  const otherDevicesCount = Math.max(0, student.devices.length - 1);

  return (
    <Modal
      isOpen={isOpen}
      onClose={isLoading ? () => undefined : onClose}
      size="2xl"
      showCloseButton={false}
      role="alertdialog"
      ariaLabel="Cihaz Devre Dışı Bırakılacak — Geri Alınamaz İşlem"
      closeOnBackdrop={!isLoading}
      closeOnEscape={!isLoading}
    >
      <div className="space-y-5">
        {}
        <GlassCard variant="gradient" padding="md" shadow="md" className="relative overflow-hidden">
          <div className="absolute -top-12 -right-12 w-44 h-44 rounded-full bg-white/10 blur-2xl pointer-events-none" aria-hidden />
          <div className="absolute -bottom-14 -left-12 w-44 h-44 rounded-full bg-mtu-turquoise-300/20 blur-3xl pointer-events-none" aria-hidden />

          <div className="relative flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/30 flex items-center justify-center shrink-0 shadow-lg">
              <ShieldOff className="w-7 h-7 text-white drop-shadow" />
            </div>
            <div className="flex-1 min-w-0 text-white">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="danger" size="xs" dot>
                  Geri Alınamaz İşlem
                </Badge>
                {otherDevicesCount > 0 && (
                  <Badge variant="glass" size="xs">
                    Diğer {otherDevicesCount} cihaz korunur
                  </Badge>
                )}
              </div>
              <h2 className="mt-2 text-xl sm:text-2xl font-bold leading-tight">
                Cihaz Deaktive Edilecek
              </h2>
              <p className="mt-1 text-sm text-white/90">
                Sadece <span className="font-semibold underline decoration-white/40">seçilen tek cihaz</span> deaktive edilir; öğrencinin diğer cihazları çalışmaya devam eder.
              </p>
            </div>
          </div>
        </GlassCard>

        {}
        <GlassCard variant="light" padding="md" shadow="xs">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/15 border border-mtu-turquoise-200/60 dark:border-mtu-turquoise-500/20 flex items-center justify-center shrink-0">
              <PlatformIcon platform={device.platform} className="w-5 h-5 text-mtu-turquoise-700 dark:text-mtu-turquoise-300" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-base font-semibold text-mtu-navy-900 dark:text-white truncate">
                  {deviceLabel}
                </p>
                {device.platform && (
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${getPlatformBadgeClasses(device.platform)}`}>
                    <PlatformIcon platform={device.platform} className="w-3 h-3" />
                    {platformLabel}
                  </span>
                )}
              </div>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                <div className="flex items-center gap-1.5 text-mtu-gray-500 dark:text-mtu-gray-400">
                  <Clock className="w-3 h-3" />
                  <span>{device.lastUsedAt ? formatRelativeTime(device.lastUsedAt) : 'Hiç kullanılmadı'}</span>
                </div>
                {device.registeredFromIp && (
                  <div className="flex items-center gap-1.5 text-mtu-gray-500 dark:text-mtu-gray-400 font-mono">
                    <Globe className="w-3 h-3" />
                    <span className="truncate">{device.registeredFromIp}</span>
                  </div>
                )}
                {device.dpopThumbprintSuffix && (
                  <div className="flex items-center gap-1.5 text-mtu-gray-500 dark:text-mtu-gray-400 font-mono">
                    <Fingerprint className="w-3 h-3" />
                    <span className="truncate">…{device.dpopThumbprintSuffix}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-mtu-navy-100/50 dark:border-white/10 flex items-center gap-2 text-[12px] text-mtu-gray-500 dark:text-mtu-gray-400">
            <span className="font-medium text-mtu-navy-700 dark:text-mtu-gray-300">{student.fullName}</span>
            {student.studentNumber && (
              <>
                <span className="text-mtu-gray-300 dark:text-mtu-gray-600">•</span>
                <span className="font-mono">{student.studentNumber}</span>
              </>
            )}
          </div>
        </GlassCard>

        {}
        <div>
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-mtu-gray-500 dark:text-mtu-gray-400 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-mtu-orange-500" />
              Bu işlem ne yapacak?
            </h3>
            <Badge variant="orange" size="xs">
              {otherDevicesCount > 0 ? '4 etki' : '3 etki'}
            </Badge>
          </div>
          <GlassCard variant="light" padding="sm" shadow="none">
            <div className="space-y-3">
              <ImpactRow
                tone="orange"
                icon={<LogOut className="w-4 h-4" />}
                title="Bu cihazdan giriş yapılamayacak"
                description="Aktif oturum derhal sonlandırılır, JWT bir sonraki istekte geçersiz olur."
              />
              <ImpactRow
                tone="orange"
                icon={<KeyRound className="w-4 h-4" />}
                title="DPoP anahtarı geçersiz kılınacak"
                description="Cihazın kriptografik kimliği iptal edilir; replay/clone koruması devreye girer."
              />
              <ImpactRow
                tone="orange"
                icon={<RefreshCcw className="w-4 h-4" />}
                title="Yeniden kayıt gerekecek"
                description="Öğrenci bu cihazda WebAuthn / mobil onay sürecini baştan tamamlamalı."
              />
              {otherDevicesCount > 0 && (
                <ImpactRow
                  tone="turquoise"
                  icon={<ShieldCheck className="w-4 h-4" />}
                  title={`Diğer ${otherDevicesCount} cihaz korunur`}
                  description="Bu işlem yalnızca seçilen cihazı etkiler — öğrencinin diğer aktif cihaz(lar)ı çalışmaya devam eder."
                />
              )}
            </div>
          </GlassCard>
        </div>

        {}
        <GlassCard variant="colored" padding="sm" shadow="none">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-mtu-turquoise-700 dark:text-mtu-turquoise-300 flex items-center gap-1.5 mb-2.5">
            <FileText className="w-3.5 h-3.5" />
            Şeffaflık & Geri Alınabilirlik
          </h3>
          <ul className="space-y-2 text-sm text-mtu-navy-800 dark:text-mtu-gray-200">
            <li className="flex items-start gap-2">
              <Clock className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-300 mt-0.5 shrink-0" />
              <span><strong>Etki anında geçerli</strong> — JWT ve DPoP doğrulaması bir sonraki istekte reddedilir.</span>
            </li>
            <li className="flex items-start gap-2">
              <FileText className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-300 mt-0.5 shrink-0" />
              <span><strong>Audit log'a kaydedilir</strong> — admin kim, ne zaman, hangi sebeple deaktive ettiği izlenebilir.</span>
            </li>
            <li className="flex items-start gap-2">
              <Undo2 className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-300 mt-0.5 shrink-0" />
              <span><strong>Geri alma yolu</strong> — öğrenci yeniden cihaz kaydı yaptığında otomatik aktif olur, yeni DPoP anahtarı üretilir.</span>
            </li>
          </ul>
        </GlassCard>

        {}
        <div className="p-3 rounded-2xl bg-white/40 dark:bg-mtu-navy-800/40 border border-mtu-gray-200/70 dark:border-white/10 hover:bg-white/60 dark:hover:bg-mtu-navy-800/60 transition-colors">
          <Checkbox
            variant="glass-light"
            checked={acknowledged}
            onChange={(e) => setAcknowledged(e.target.checked)}
            disabled={isLoading}
            glow
            label={
              <span className="text-sm text-mtu-navy-800 dark:text-mtu-gray-200">
                Yukarıdaki etkileri okudum ve{' '}
                <strong className="font-semibold text-mtu-navy-900 dark:text-white">"{deviceLabel}"</strong>{' '}
                cihazını deaktive etmek istediğimi onaylıyorum.
              </span>
            }
          />
        </div>

        {}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-mtu-navy-100/50 dark:border-white/10">
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            İptal
          </Button>
          <Button
            variant="danger"
            onClick={onConfirm}
            isLoading={isLoading}
            disabled={!acknowledged || isLoading}
            leftIcon={<ShieldOff className="w-4 h-4" />}
          >
            Cihazı Deaktive Et
          </Button>
        </div>
      </div>
    </Modal>
  );
}

