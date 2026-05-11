

import { useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Smartphone,
  Monitor,
  Globe,
  ShieldCheck,
  Trash2,
  Loader2,
  Key,
  Copy,
  Printer,
  RefreshCw,
  Info,
  Fingerprint,
  AlertCircle,
  Bell,
  BellOff,
  Lock,
  Download,
  Eye,
} from 'lucide-react';
import { devicesApi } from '@/services/api';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { useTranslation } from '@/hooks/useTranslation';
import { useWebAuthn } from '@/hooks/useWebAuthn';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { cn } from '@/utils/cn';
import { encryptWithPin, decryptWithPin, buildRecoveryKitText } from '@/utils/aesGcm';
import { toast } from '@/components/molecules/Toast';
import type { MyDevice, BackupCodeGenerate } from '@/types/device.types';

function platformIcon(platform?: string) {
  if (!platform) return Globe;
  const p = platform.toLowerCase();
  if (p.includes('mobile')) return Smartphone;
  if (p.includes('web')) return Monitor;
  return Globe;
}

function formatDate(dateString: string, locale: string): string {
  return new Date(dateString).toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function deviceLabel(d: MyDevice, fallback: string): string {
  if (d.deviceName) return d.deviceName;
  if (!d.userAgent) return fallback;
  const ua = d.userAgent;
  let browser = 'Browser';
  if (ua.includes('Edg/') || ua.includes('Edge/')) browser = 'Edge';
  else if (ua.includes('Firefox/')) browser = 'Firefox';
  else if (ua.includes('Chrome/')) browser = 'Chrome';
  else if (ua.includes('Safari/')) browser = 'Safari';
  let os = '—';
  if (ua.includes('Windows')) os = 'Windows';
  else if (ua.includes('Mac')) os = 'macOS';
  else if (ua.includes('Android')) os = 'Android';
  else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';
  else if (ua.includes('Linux')) os = 'Linux';
  return `${browser} - ${os}`;
}

export default function SecurityPage() {
  const { t, dateLocale } = useTranslation();

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6 lg:space-y-8">
      {}
      <header className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-mtu-turquoise-50 via-white to-mtu-navy-50 dark:from-mtu-turquoise-900/20 dark:via-mtu-navy-900/40 dark:to-mtu-navy-900/60 border border-mtu-turquoise-100 dark:border-mtu-turquoise-500/20 p-5 lg:p-7">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-mtu-turquoise-500 to-mtu-turquoise-600 shadow-lg shadow-mtu-turquoise-500/20 shrink-0">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl sm:text-2xl font-bold text-mtu-navy-900 dark:text-white tracking-tight">
              {t('security.pageTitle')}
            </h1>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400 mt-1 leading-relaxed">
              {t('security.pageDescription')}
            </p>
          </div>
        </div>
      </header>

      {}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-6 lg:gap-8">
        <section className="xl:col-span-3 space-y-5">
          <SectionHeader icon={<Smartphone className="w-5 h-5" />} title={t('security.devicesTab')} />
          <DevicesTab dateLocale={dateLocale} />
        </section>

        <section className="xl:col-span-2 space-y-5">
          <SectionHeader icon={<Key className="w-5 h-5" />} title={t('security.backupCodesTab')} />
          <BackupCodesTab />

          <SectionHeader icon={<Bell className="w-5 h-5" />} title="Bildirimler" />
          <NotificationsTab />
        </section>
      </div>
    </div>
  );
}

function NotificationsTab() {
  const { permission, available, isRegistering, isUnregistering, currentToken, requestAndRegister, unregister } =
    usePushNotifications();

  const isGranted = permission === 'granted' && currentToken !== null;
  const isUnsupported = permission === 'unsupported';
  const isUnconfigured = permission === 'unconfigured';
  const isDenied = permission === 'denied';

  return (
    <div className="space-y-4">
      <GlassCard
        variant="light"
        padding="md"
        className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20"
      >
        <div className="flex items-start gap-4">
          <div
            className={cn(
              'p-3 rounded-lg shrink-0',
              isGranted
                ? 'bg-emerald-50 dark:bg-emerald-900/20'
                : 'bg-mtu-gray-50 dark:bg-mtu-navy-800/50',
            )}
          >
            {isGranted ? (
              <Bell className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <BellOff className="w-6 h-6 text-mtu-gray-500 dark:text-mtu-gray-400" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-mtu-navy-900 dark:text-white">
              Cross-device bildirimler
            </p>
            <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 mt-1 leading-relaxed">
              Yeni bir cihazdan giriş denemesi olduğunda bu cihaza bildirim alarak hesabını koruyabilirsin.
            </p>
            {isGranted && (
              <Badge variant="success" size="sm" className="mt-2">
                <ShieldCheck className="w-3 h-3 mr-1 inline" />
                Aktif
              </Badge>
            )}
            {isDenied && (
              <p className="text-xs text-mtu-orange-700 dark:text-mtu-orange-300 mt-2">
                Tarayıcıda bildirim izni reddedildi. Tarayıcı ayarlarından bu site için izin ver.
              </p>
            )}
          </div>
        </div>
      </GlassCard>

      {isUnsupported && (
        <InfoBanner
          tone="warning"
          icon={<AlertCircle className="w-5 h-5" />}
          message="Bu tarayıcı bildirim API'sini desteklemiyor."
        />
      )}

      {isUnconfigured && (
        <InfoBanner
          tone="warning"
          icon={<Info className="w-5 h-5" />}
          message="Bildirim altyapısı henüz yapılandırılmamış. Yöneticiye başvur."
        />
      )}

      {available && !isGranted && !isDenied && (
        <Button
          variant="primary"
          fullWidth
          size="lg"
          onClick={requestAndRegister}
          isLoading={isRegistering}
          loadingText="İzin isteniyor..."
          leftIcon={Bell}
        >
          Bildirimleri aç
        </Button>
      )}

      {isGranted && (
        <Button
          variant="ghost"
          fullWidth
          size="lg"
          onClick={unregister}
          isLoading={isUnregistering}
          loadingText="Kapatılıyor..."
          leftIcon={BellOff}
        >
          Bildirimleri kapat
        </Button>
      )}
    </div>
  );
}

function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-3 mb-5">
      <div className="p-2 rounded-xl bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/20 ring-1 ring-mtu-turquoise-200 dark:ring-mtu-turquoise-700/30">
        <span className="text-mtu-turquoise-600 dark:text-mtu-turquoise-400">{icon}</span>
      </div>
      <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white tracking-tight">{title}</h2>
    </div>
  );
}

function DevicesTab({ dateLocale }: { dateLocale: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [webAuthnError, setWebAuthnError] = useState<string | null>(null);

  const { isSupported, registerCredential, isLoading: registering } = useWebAuthn();

  const { data: devices, isLoading } = useQuery({
    queryKey: ['my-devices'],
    queryFn: () => devicesApi.student.getMyDevices(),
    staleTime: 30_000,
  });

  const { data: quota } = useQuery({
    queryKey: ['device-quota'],
    queryFn: () => devicesApi.student.getQuota(),
    staleTime: 30_000,
  });

  const deactivateMutation = useMutation({
    mutationFn: ({ source, id }: { source: 'student' | 'webauthn'; id: number }) =>
      devicesApi.student.deactivateMyDevice(source, id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-devices'] });
      queryClient.invalidateQueries({ queryKey: ['device-quota'] });
      setConfirmId(null);
    },
  });

  const selfServiceExhausted = quota ? !quota.canDeactivateSelfService : false;

  const hasActiveWebDevice = useMemo(
    () => devices?.some((d) => d.platform?.toLowerCase().includes('web')) ?? false,
    [devices],
  );

  const handleRegister = async () => {
    setWebAuthnError(null);
    const result = await registerCredential(t('security.addBiometric'));
    if (result?.success) {
      queryClient.invalidateQueries({ queryKey: ['my-devices'] });
    } else {
      setWebAuthnError(result?.message ?? t('common.error'));
    }
  };

  return (
    <div className="space-y-4">
      {}
      {quota && (
        <div
          className={cn(
            'flex items-start gap-3 p-4 rounded-xl border',
            selfServiceExhausted
              ? 'bg-mtu-orange-50 dark:bg-mtu-orange-900/20 border-mtu-orange-200 dark:border-mtu-orange-500/30'
              : 'bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/20 border-mtu-turquoise-200 dark:border-mtu-turquoise-500/30',
          )}
        >
          <ShieldCheck
            className={cn(
              'w-5 h-5 shrink-0 mt-0.5',
              selfServiceExhausted
                ? 'text-mtu-orange-600 dark:text-mtu-orange-400'
                : 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400',
            )}
          />
          <div className="flex-1 text-sm">
            <p className="font-semibold text-mtu-navy-900 dark:text-white mb-2">
              {t('security.semesterQuotaTitle')}
              {quota.currentSemesterName ? ` — ${quota.currentSemesterName}` : ''}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-mtu-gray-600 dark:text-mtu-gray-400">
                  {t('security.selfServiceQuota')}
                </span>
                <span className="font-medium text-mtu-navy-900 dark:text-white">
                  {quota.selfServiceCount} / {quota.selfServiceLimit}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-mtu-gray-600 dark:text-mtu-gray-400">
                  {t('security.changeRequestQuota')}
                </span>
                <span className="font-medium text-mtu-navy-900 dark:text-white">
                  {quota.changeRequestCount} / {quota.changeRequestLimit}
                </span>
              </div>
            </div>
            {selfServiceExhausted && (
              <p className="text-xs text-mtu-orange-700 dark:text-mtu-orange-300 mt-2 leading-relaxed">
                {t('security.selfServiceQuotaExceeded')}
              </p>
            )}
          </div>
        </div>
      )}

      {isLoading && (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-mtu-turquoise-500" />
        </div>
      )}

      {}
      {!isLoading && devices && devices.length === 0 && (
        <InfoBanner
          icon={<Info className="w-5 h-5" />}
          message={t('security.devicesEmptyInfo')}
        />
      )}

      {}
      <div className="space-y-3">
        {devices?.map((device) => {
          const Icon = platformIcon(device.platform);
          const key = `${device.source}-${device.id}`;
          const isConfirming = confirmId === key;
          const isDeactivating = deactivateMutation.isPending;

          return (
            <GlassCard
              key={key}
              variant="light"
              padding="md"
              className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20"
            >
              <div className="flex items-start gap-4">
                <div className="p-2 rounded-lg bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/20">
                  <Icon className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-mtu-navy-900 dark:text-white truncate">
                      {deviceLabel(device, t('common.unknownDevice'))}
                    </h3>
                    {device.isHardwareBacked && (
                      <Badge variant="success" size="sm">
                        <ShieldCheck className="w-3 h-3 mr-1 inline" />
                        {device.securityLevel ?? 'HW'}
                      </Badge>
                    )}
                    {device.platform && (
                      <Badge variant="default" size="sm">
                        {device.platform}
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-1 space-y-0.5">
                    <p>
                      {t('common.registeredAt')}: {formatDate(device.registeredAt, dateLocale)}
                    </p>
                    <p>
                      {t('common.lastSeenAt')}: {formatDate(device.lastSeenAt, dateLocale)}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {isConfirming ? (
                    <div className="flex flex-col gap-1">
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() =>
                          deactivateMutation.mutate({ source: device.source, id: device.id })
                        }
                        disabled={isDeactivating}
                      >
                        {isDeactivating ? '...' : t('common.confirmRemove')}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmId(null)}
                        disabled={isDeactivating}
                      >
                        {t('common.cancel')}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmId(key)}
                      disabled={selfServiceExhausted}
                      title={selfServiceExhausted ? t('security.selfServiceQuotaExceeded') : undefined}
                      className={cn(
                        selfServiceExhausted
                          ? 'text-mtu-gray-400 cursor-not-allowed'
                          : 'text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20',
                      )}
                    >
                      {selfServiceExhausted ? t('security.quotaFull') : t('common.removeDevice')}
                    </Button>
                  )}
                </div>
              </div>
            </GlassCard>
          );
        })}
      </div>

      {}
      {!isLoading && (
        <div className="pt-2">
          {!isSupported ? (
            <InfoBanner
              tone="warning"
              icon={<AlertCircle className="w-5 h-5" />}
              message={t('settings.biometricNotSupported')}
            />
          ) : hasActiveWebDevice ? (
            <InfoBanner
              tone="warning"
              icon={<AlertCircle className="w-5 h-5" />}
              message={t('security.deviceLimitReached')}
            />
          ) : (
            <>
              {webAuthnError && (
                <div className="mb-3">
                  <InfoBanner
                    tone="warning"
                    icon={<AlertCircle className="w-5 h-5" />}
                    message={webAuthnError}
                  />
                </div>
              )}
              <Button
                variant="primary"
                fullWidth
                size="lg"
                onClick={handleRegister}
                isLoading={registering}
                loadingText={t('settings.waiting')}
                leftIcon={Fingerprint}
              >
                {t('security.addBiometric')}
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function BackupCodesTab() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [generated, setGenerated] = useState<BackupCodeGenerate | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [kitPin, setKitPin] = useState('');
  const [encryptedKit, setEncryptedKit] = useState<string | null>(null);
  const [decryptPin, setDecryptPin] = useState('');
  const [decryptedCodes, setDecryptedCodes] = useState<string[] | null>(null);
  const [kitProcessing, setKitProcessing] = useState(false);

  const { data: status, isLoading } = useQuery({
    queryKey: ['backup-codes-status'],
    queryFn: () => devicesApi.student.getBackupCodesStatus(),
  });

  const generateMutation = useMutation({
    mutationFn: () => devicesApi.student.generateBackupCodes(),
    onSuccess: (res) => {
      setGenerated(res);
      setConfirming(false);
      queryClient.invalidateQueries({ queryKey: ['backup-codes-status'] });
    },
  });

  const copyAll = () => {
    if (!generated) return;
    void navigator.clipboard.writeText(generated.codes.join('\n'));
  };

  const handleEncryptAndDownloadKit = async () => {
    if (!generated) return;
    if (kitPin.length < 4) {
      toast.error('PIN en az 4 karakter olmalı.');
      return;
    }

    setKitProcessing(true);
    try {
      const blob = await encryptWithPin(generated.codes.join('\n'), kitPin);
      const kitText = buildRecoveryKitText([blob], generated.generatedAt);

      const file = new Blob([kitText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(file);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mtu-recovery-kit-${Date.now()}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success('Recovery kit indirildi. PIN ile açılır — güvenli bir yerde sakla.');
      setEncryptedKit(blob);
      setKitPin('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Kit oluşturma başarısız.';
      toast.error(msg);
    } finally {
      setKitProcessing(false);
    }
  };

  const handleDecryptKit = async () => {
    if (!encryptedKit) return;
    if (decryptPin.length < 4) {
      toast.error('PIN en az 4 karakter olmalı.');
      return;
    }

    setKitProcessing(true);
    try {
      const plain = await decryptWithPin(encryptedKit, decryptPin);
      setDecryptedCodes(plain.split('\n').filter((c) => c.trim().length > 0));
      setDecryptPin('');
      toast.success('Codes açıldı.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Decrypt başarısız.';
      toast.error(msg);
    } finally {
      setKitProcessing(false);
    }
  };

  const printCodes = () => {
    if (!generated) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>MTÜ Yoklama - Yedek Kodlar</title>
          <style>
            body { font-family: monospace; padding: 40px; }
            h1 { font-size: 18px; }
            ul { list-style: none; padding: 0; column-count: 2; column-gap: 40px; }
            li { padding: 8px 0; font-size: 18px; letter-spacing: 2px; }
            .warn { color: #c00; font-size: 12px; margin-top: 30px; }
          </style>
        </head>
        <body>
          <h1>MTÜ Yoklama Sistemi - Yedek Kodlar</h1>
          <p>Üretildi: ${new Date(generated.generatedAt).toLocaleString('tr-TR')}</p>
          <ul>${generated.codes.map((c) => `<li>${c}</li>`).join('')}</ul>
          <p class="warn">Her kod tek kullanımlıktır. Bu sayfayı güvenli bir yerde saklayın.</p>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="space-y-4">
      {}
      {isLoading ? (
        <GlassCard variant="light" padding="lg" className="flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-mtu-turquoise-500" />
        </GlassCard>
      ) : status?.hasCodes ? (
        <div className="space-y-3">
          <GlassCard
            variant="light"
            padding="md"
            className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20"
          >
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/20">
                <ShieldCheck className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-mtu-navy-900 dark:text-white">
                  {t('common.backupCodesActiveCount', { count: status.activeCount })}
                </p>
                <p className="text-xs text-mtu-gray-500 mt-1">
                  {t('common.backupCodesGeneratedTotal', { total: status.totalGenerated })}
                </p>
              </div>
            </div>
          </GlassCard>

          {}
          <InfoBanner
            icon={<Info className="w-5 h-5" />}
            message={t('security.backupCodesEncryptedInfo')}
          />

          {status.activeCount <= 2 && status.activeCount > 0 && (
            <InfoBanner
              tone="warning"
              icon={<AlertCircle className="w-5 h-5" />}
              title="Yedek kodun azaldı"
              message={`Sadece ${status.activeCount} aktif kod kaldı. Güvenliğin için yeni biometric kayıt yap veya kodlar yenile.`}
            />
          )}
        </div>
      ) : (
        <InfoBanner
          icon={<Info className="w-5 h-5" />}
          message={t('security.backupCodesEmptyInfo')}
        />
      )}

      {}
      {generated && (
        <GlassCard
          variant="light"
          padding="md"
          className="border-2 border-mtu-gold-300 dark:border-mtu-gold-500/40"
        >
          <div className="flex items-start gap-3 mb-4 p-3 rounded-lg bg-mtu-gold-50 dark:bg-mtu-gold-900/20">
            <AlertCircle className="w-5 h-5 text-mtu-gold-700 dark:text-mtu-gold-400 shrink-0 mt-0.5" />
            <p className="text-sm text-mtu-gold-900 dark:text-mtu-gold-200">
              {t('common.backupCodesWarning')}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {generated.codes.map((code) => (
              <button
                key={code}
                onClick={() => void navigator.clipboard.writeText(code)}
                className="px-3 py-3 rounded-lg bg-mtu-navy-50 dark:bg-mtu-navy-800/50 border border-mtu-navy-200 dark:border-mtu-navy-700 font-mono text-sm font-semibold text-mtu-navy-900 dark:text-white hover:bg-mtu-turquoise-50 dark:hover:bg-mtu-turquoise-900/20 transition-colors tracking-wider"
                title={t('common.backupCodesCopySingle')}
              >
                {code}
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <Button variant="secondary" onClick={copyAll} className="flex-1">
              <Copy className="w-4 h-4 mr-2" />
              {t('common.backupCodesCopyAll')}
            </Button>
            <Button variant="secondary" onClick={printCodes} className="flex-1">
              <Printer className="w-4 h-4 mr-2" />
              {t('common.backupCodesPrint')}
            </Button>
          </div>

          <div className="mt-4 p-3 rounded-lg bg-mtu-turquoise-50/50 dark:bg-mtu-turquoise-900/10 border border-mtu-turquoise-200/40 dark:border-mtu-turquoise-500/20">
            <div className="flex items-start gap-2 mb-3">
              <Lock className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold text-sm text-mtu-navy-900 dark:text-white mb-0.5">
                  Şifrelenmiş Recovery Kit (önerilen)
                </p>
                <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 leading-relaxed">
                  Codes'u AES-256-GCM ile PIN korumalı bir dosyaya yazıp indir. Plain text olarak hiçbir yerde kalmaz.
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="password"
                placeholder="PIN (en az 4 karakter)"
                value={kitPin}
                onChange={(e) => setKitPin(e.target.value)}
                minLength={4}
                className="flex-1 px-3 py-2 rounded-lg border border-mtu-navy-200 dark:border-mtu-navy-700 bg-white/60 dark:bg-mtu-navy-900/40 text-sm text-mtu-navy-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500"
                disabled={kitProcessing}
              />
              <Button
                variant="turquoise"
                onClick={handleEncryptAndDownloadKit}
                disabled={kitProcessing || kitPin.length < 4}
                isLoading={kitProcessing}
              >
                <Download className="w-4 h-4 mr-2" />
                Kit İndir
              </Button>
            </div>
          </div>
        </GlassCard>
      )}

      {encryptedKit && (
        <GlassCard
          variant="light"
          padding="md"
          className="border border-mtu-turquoise-200 dark:border-mtu-turquoise-500/30"
        >
          <div className="flex items-start gap-3 mb-3">
            <div className="p-2 rounded-lg bg-mtu-turquoise-50 dark:bg-mtu-turquoise-900/20">
              <Eye className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm text-mtu-navy-900 dark:text-white">
                Encrypted Kit Test (Aç)
              </p>
              <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">
                Aynı PIN ile blob'u açıp codes'u görebilirsin.
              </p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              placeholder="Aynı PIN"
              value={decryptPin}
              onChange={(e) => setDecryptPin(e.target.value)}
              minLength={4}
              className="flex-1 px-3 py-2 rounded-lg border border-mtu-navy-200 dark:border-mtu-navy-700 bg-white/60 dark:bg-mtu-navy-900/40 text-sm text-mtu-navy-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500"
              disabled={kitProcessing}
            />
            <Button
              variant="secondary"
              onClick={handleDecryptKit}
              disabled={kitProcessing || decryptPin.length < 4}
              isLoading={kitProcessing}
            >
              <Eye className="w-4 h-4 mr-2" />
              Aç
            </Button>
          </div>

          {decryptedCodes && (
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
              {decryptedCodes.map((code) => (
                <div
                  key={code}
                  className="px-2 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700/30 font-mono text-xs text-mtu-navy-900 dark:text-white text-center tracking-wider"
                >
                  {code}
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}

      {}
      {!confirming ? (
        <Button
          variant="primary"
          fullWidth
          size="lg"
          onClick={() => setConfirming(true)}
          disabled={generateMutation.isPending}
        >
          {status?.hasCodes
            ? t('common.backupCodesRegenerate')
            : t('common.backupCodesGenerate')}
        </Button>
      ) : (
        <GlassCard variant="light" padding="md" className="border-2 border-mtu-orange-300">
          <p className="font-semibold text-mtu-navy-900 dark:text-white mb-3">
            {t('common.backupCodesGenerateConfirm')}
          </p>
          <div className="flex gap-2">
            <Button
              variant="danger"
              onClick={() => generateMutation.mutate()}
              disabled={generateMutation.isPending}
              className="flex-1"
            >
              {generateMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {t('common.backupCodesGenerate')}
            </Button>
            <Button
              variant="ghost"
              onClick={() => setConfirming(false)}
              disabled={generateMutation.isPending}
              className="flex-1"
            >
              {t('common.cancel')}
            </Button>
          </div>
        </GlassCard>
      )}
    </div>
  );
}

function renderMd(text: string): React.ReactNode[] {
  return text.split(/\*\*(.*?)\*\*/g).map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part,
  );
}

const TONE_STYLES = {
  info: {
    wrap: 'bg-blue-50/80 dark:bg-blue-900/10 border-blue-200/70 dark:border-blue-500/20',
    iconBg: 'bg-blue-100 dark:bg-blue-900/30',
    icon: 'text-blue-600 dark:text-blue-400',
    text: 'text-blue-800 dark:text-blue-200',
  },
  warning: {
    wrap: 'bg-amber-50/80 dark:bg-amber-900/10 border-amber-200/70 dark:border-amber-500/20',
    iconBg: 'bg-amber-100 dark:bg-amber-900/30',
    icon: 'text-amber-600 dark:text-amber-400',
    text: 'text-amber-800 dark:text-amber-200',
  },
  success: {
    wrap: 'bg-emerald-50/80 dark:bg-emerald-900/10 border-emerald-200/70 dark:border-emerald-500/20',
    iconBg: 'bg-emerald-100 dark:bg-emerald-900/30',
    icon: 'text-emerald-600 dark:text-emerald-400',
    text: 'text-emerald-800 dark:text-emerald-200',
  },
};

function InfoBanner({
  icon,
  message,
  title,
  tone = 'info',
}: {
  icon: React.ReactNode;
  message: string;
  title?: string;
  tone?: 'info' | 'warning' | 'success';
}) {
  const s = TONE_STYLES[tone];
  return (
    <div className={cn('flex items-start gap-3 p-4 rounded-xl border', s.wrap)}>
      <div className={cn('p-1.5 rounded-lg shrink-0 mt-0.5', s.iconBg)}>
        <span className={s.icon}>{icon}</span>
      </div>
      <div className="flex-1 min-w-0">
        {title && (
          <p className={cn('font-semibold text-sm mb-0.5', s.text)}>{title}</p>
        )}
        <p className={cn('text-sm leading-relaxed', s.text)}>
          {renderMd(message)}
        </p>
      </div>
    </div>
  );
}

