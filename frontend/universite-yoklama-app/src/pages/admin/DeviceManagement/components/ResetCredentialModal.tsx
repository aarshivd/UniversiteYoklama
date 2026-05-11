import { useEffect, useMemo, useState } from 'react';
import {
  RotateCcw, AlertTriangle, KeyRound, Smartphone, ShieldX,
  RefreshCcw, FileText, Clock, Undo2, History,
  Monitor, AppWindow, Globe, Fingerprint,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Checkbox } from '@/components/atoms/Checkbox';
import { formatRelativeTime } from '@/utils/formatters';
import { getPlatformBadgeClasses, getPlatformDisplayName } from '@/utils/platformDetection';
import type { StudentDeviceGroup, StudentDeviceItem } from '../types';

type ImpactTone = 'orange' | 'turquoise' | 'navy';

function PlatformIcon({ platform, className }: { platform?: string; className?: string }) {
  if (platform === 'Mobile') return <Smartphone className={className} />;
  if (platform === 'MobileWeb') return <AppWindow className={className} />;
  return <Monitor className={className} />;
}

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

function deviceKey(d: StudentDeviceItem) {
  return `${d.source}-${d.credentialId}`;
}

interface Props {
  student: StudentDeviceGroup;
  isOpen: boolean;
  isLoading: boolean;
  onClose: () => void;

  onConfirm: (selected: StudentDeviceItem[]) => void;
}

export default function ResetCredentialModal({ student, isOpen, isLoading, onClose, onConfirm }: Props) {
  const defaultSelection = useMemo(() => {
    return new Set(
      student.devices
        .filter((d) => d.source === 'webauthn')
        .map(deviceKey),
    );
  }, [student.devices]);

  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(defaultSelection);
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedKeys(new Set(defaultSelection));
      setAcknowledged(false);
    }
  }, [isOpen, defaultSelection]);

  const toggleKey = (k: string) => {
    setSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k); else next.add(k);
      return next;
    });
  };

  const selectAll = () => setSelectedKeys(new Set(student.devices.map(deviceKey)));
  const selectWebAuthnOnly = () =>
    setSelectedKeys(new Set(student.devices.filter((d) => d.source === 'webauthn').map(deviceKey)));
  const selectNone = () => setSelectedKeys(new Set());

  const selectedDevices = student.devices.filter((d) => selectedKeys.has(deviceKey(d)));
  const selectedWebAuthn = selectedDevices.filter((d) => d.source === 'webauthn').length;
  const selectedMobile = selectedDevices.filter((d) => d.source === 'student_device').length;
  const totalSelected = selectedDevices.length;

  const totalMobile = student.devices.filter((d) => d.source === 'student_device').length;
  const protectedMobile = totalMobile - selectedMobile;

  const hasNoDevices = student.devices.length === 0;
  const canSubmit = totalSelected > 0 && acknowledged && !isLoading;

  return (
    <Modal
      isOpen={isOpen}
      onClose={isLoading ? () => undefined : onClose}
      size="3xl"
      showCloseButton={false}
      role="alertdialog"
      ariaLabel="Cihaz Credential Sıfırlama — Çoklu Sıfırlama"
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
              <RotateCcw className="w-7 h-7 text-white drop-shadow" />
            </div>
            <div className="flex-1 min-w-0 text-white">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="warning" size="xs" dot>
                  Çoklu Sıfırlama
                </Badge>
                {totalSelected > 0 && (
                  <Badge variant="glass" size="xs">
                    {totalSelected} cihaz seçili
                  </Badge>
                )}
                {protectedMobile > 0 && (
                  <Badge variant="glass" size="xs">
                    {protectedMobile} mobil korunur
                  </Badge>
                )}
              </div>
              <h2 className="mt-2 text-xl sm:text-2xl font-bold leading-tight">
                Sıfırlanacak Cihazları Seç
              </h2>
              <p className="mt-1 text-sm text-white/90">
                <span className="font-semibold">{student.fullName}</span>
                {student.studentNumber && <span className="text-white/80 ml-1.5 font-mono">({student.studentNumber})</span>}
                {' '}— hangi platformda hangi cihazın sıfırlanacağını işaretleyin.
              </p>
            </div>
          </div>
        </GlassCard>

        {}
        {!hasNoDevices && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-mtu-gray-500 dark:text-mtu-gray-400">
              Hızlı seçim:
            </span>
            <Button variant="outline-turquoise" size="xs" onClick={selectAll} disabled={isLoading}>
              Tümünü Seç ({student.devices.length})
            </Button>
            <Button variant="outline-turquoise" size="xs" onClick={selectWebAuthnOnly} disabled={isLoading}>
              Sadece WebAuthn
            </Button>
            <Button variant="ghost" size="xs" onClick={selectNone} disabled={isLoading}>
              Hiçbirini Seçme
            </Button>
          </div>
        )}

        {}
        {hasNoDevices ? (
          <GlassCard variant="light" padding="md" shadow="none">
            <p className="text-center text-sm text-mtu-gray-500 dark:text-mtu-gray-400 py-3">
              Bu öğrencinin sıfırlanacak cihazı bulunmuyor.
            </p>
          </GlassCard>
        ) : (
          <GlassCard variant="light" padding="sm" shadow="xs">
            <div className="space-y-2">
              {student.devices.map((device) => {
                const k = deviceKey(device);
                const isSelected = selectedKeys.has(k);
                const isMobile = device.source === 'student_device';
                return (
                  <div
                    key={k}
                    onClick={() => !isLoading && toggleKey(k)}
                    className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-mtu-turquoise-50/60 dark:bg-mtu-turquoise-500/10 border-mtu-turquoise-300/60 dark:border-mtu-turquoise-500/30'
                        : 'bg-white/40 dark:bg-mtu-navy-800/40 border-mtu-gray-200/60 dark:border-white/10 hover:border-mtu-turquoise-200 dark:hover:border-mtu-turquoise-500/20'
                    }`}
                  >
                    <div className="shrink-0 mt-1" onClick={(e) => e.stopPropagation()}>
                      <Checkbox
                        variant="glass-light"
                        size="md"
                        checked={isSelected}
                        onChange={() => toggleKey(k)}
                        disabled={isLoading}
                      />
                    </div>

                    <div className="w-10 h-10 rounded-xl bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/15 border border-mtu-turquoise-200/60 dark:border-mtu-turquoise-500/20 flex items-center justify-center shrink-0">
                      <PlatformIcon platform={device.platform} className="w-4 h-4 text-mtu-turquoise-700 dark:text-mtu-turquoise-300" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-mtu-navy-900 dark:text-white truncate">
                          {device.deviceName || 'Adsız Cihaz'}
                        </p>
                        {device.platform && (
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${getPlatformBadgeClasses(device.platform)}`}>
                            <PlatformIcon platform={device.platform} className="w-3 h-3" />
                            {getPlatformDisplayName(device.platform)}
                          </span>
                        )}
                        {isMobile && (
                          <Badge variant="navy" size="xs">Mobil Uygulama</Badge>
                        )}
                      </div>
                      <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px] text-mtu-gray-500 dark:text-mtu-gray-400">
                        <span className="flex items-center gap-1.5">
                          <Clock className="w-3 h-3" />
                          {device.lastUsedAt ? formatRelativeTime(device.lastUsedAt) : 'Hiç kullanılmadı'}
                        </span>
                        {device.registeredFromIp && (
                          <span className="flex items-center gap-1.5 font-mono truncate">
                            <Globe className="w-3 h-3" />
                            {device.registeredFromIp}
                          </span>
                        )}
                        {device.dpopThumbprintSuffix && (
                          <span className="flex items-center gap-1.5 font-mono truncate">
                            <Fingerprint className="w-3 h-3" />
                            …{device.dpopThumbprintSuffix}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        )}

        {}
        {!hasNoDevices && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <GlassCard variant="colored" padding="sm" shadow="xs">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 border border-mtu-turquoise-200/60 dark:border-mtu-turquoise-500/30 flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5 text-mtu-turquoise-700 dark:text-mtu-turquoise-300" />
                </div>
                <div>
                  <p className="text-2xl font-bold leading-none text-mtu-turquoise-700 dark:text-mtu-turquoise-300">{selectedWebAuthn}</p>
                  <p className="text-[11px] mt-1 font-medium text-mtu-navy-700 dark:text-mtu-gray-300">
                    WebAuthn sıfırlanacak
                  </p>
                </div>
              </div>
            </GlassCard>

            <GlassCard variant="mini" padding="sm" shadow="xs">
              <div className="flex items-center gap-3">
                <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
                  selectedMobile > 0
                    ? 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20 border-mtu-orange-200/60 dark:border-mtu-orange-500/30'
                    : 'bg-mtu-gray-100 dark:bg-mtu-navy-700/40 border-mtu-gray-200/60 dark:border-white/10'
                }`}>
                  <Smartphone className={`w-5 h-5 ${
                    selectedMobile > 0
                      ? 'text-mtu-orange-700 dark:text-mtu-orange-300'
                      : 'text-mtu-gray-400'
                  }`} />
                </div>
                <div>
                  <p className={`text-2xl font-bold leading-none ${
                    selectedMobile > 0
                      ? 'text-mtu-orange-700 dark:text-mtu-orange-300'
                      : 'text-mtu-gray-400'
                  }`}>{selectedMobile}</p>
                  <p className="text-[11px] mt-1 font-medium text-mtu-navy-700 dark:text-mtu-gray-300">
                    {selectedMobile > 0 ? 'Mobil dahil edildi' : protectedMobile > 0 ? `${protectedMobile} mobil korunur` : 'Mobil kayıt yok'}
                  </p>
                </div>
              </div>
            </GlassCard>
          </div>
        )}

        {}
        {!hasNoDevices && totalSelected > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-mtu-gray-500 dark:text-mtu-gray-400 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-mtu-orange-500" />
                Bu işlem ne yapacak?
              </h3>
              <Badge variant="orange" size="xs">
                {totalSelected} cihaz etkilenir
              </Badge>
            </div>
            <GlassCard variant="light" padding="sm" shadow="none">
              <div className="space-y-3">
                <ImpactRow
                  tone="orange"
                  icon={<ShieldX className="w-4 h-4" />}
                  title="Seçili cihazların oturumu sonlanır"
                  description="JWT/DPoP doğrulaması bir sonraki istekte reddedilir."
                />
                <ImpactRow
                  tone="orange"
                  icon={<RefreshCcw className="w-4 h-4" />}
                  title="Yeniden kayıt gerekecek"
                  description="Etkilenen platformlardan giriş için passkey / mobil onay süreci tekrarlanır."
                />
                {protectedMobile > 0 && (
                  <ImpactRow
                    tone="turquoise"
                    icon={<Smartphone className="w-4 h-4" />}
                    title={`${protectedMobile} mobil cihaz korunur`}
                    description="Seçilmediği için bu işlemden etkilenmez; mobil uygulama oturumu çalışmaya devam eder."
                  />
                )}
                <ImpactRow
                  tone="navy"
                  icon={<History className="w-4 h-4" />}
                  title="Audit log'a yazılır"
                  description="Hangi admin, hangi cihazları, hangi sebeple sıfırladığı denetim izinde tutulur."
                />
              </div>
            </GlassCard>
          </div>
        )}

        {}
        {!hasNoDevices && (
          <GlassCard variant="colored" padding="sm" shadow="none">
            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-mtu-turquoise-700 dark:text-mtu-turquoise-300 flex items-center gap-1.5 mb-2.5">
              <FileText className="w-3.5 h-3.5" />
              Şeffaflık & Geri Alınabilirlik
            </h3>
            <ul className="space-y-2 text-sm text-mtu-navy-800 dark:text-mtu-gray-200">
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-300 mt-0.5 shrink-0" />
                <span><strong>Etki anında geçerli</strong> — seçili cihazların token'ları bir sonraki istekte reddedilir.</span>
              </li>
              <li className="flex items-start gap-2">
                <FileText className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-300 mt-0.5 shrink-0" />
                <span><strong>Audit log'a kaydedilir</strong> — her cihaz için ayrı kayıt: admin, zaman, sebep.</span>
              </li>
              <li className="flex items-start gap-2">
                <Undo2 className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-300 mt-0.5 shrink-0" />
                <span><strong>Geri alma yolu</strong> — öğrenci yeniden kayıt yaptığında ilgili cihaz otomatik aktif olur.</span>
              </li>
            </ul>
          </GlassCard>
        )}

        {}
        {!hasNoDevices && (
          <div className="p-3 rounded-2xl bg-white/40 dark:bg-mtu-navy-800/40 border border-mtu-gray-200/70 dark:border-white/10 hover:bg-white/60 dark:hover:bg-mtu-navy-800/60 transition-colors">
            <Checkbox
              variant="glass-light"
              checked={acknowledged}
              onChange={(e) => setAcknowledged(e.target.checked)}
              disabled={isLoading || totalSelected === 0}
              glow
              label={
                <span className="text-sm text-mtu-navy-800 dark:text-mtu-gray-200">
                  {totalSelected === 0 ? (
                    <>Sıfırlamak için <strong className="font-semibold">en az bir cihaz</strong> seçmelisiniz.</>
                  ) : (
                    <>
                      Seçilen{' '}
                      <strong className="font-semibold text-mtu-navy-900 dark:text-white">{totalSelected} cihaz</strong>'ın
                      sıfırlanacağını ve öğrencinin ilgili platformlarda yeniden kayıt yapması gerekeceğini onaylıyorum.
                    </>
                  )}
                </span>
              }
            />
          </div>
        )}

        {}
        <div className="flex items-center justify-end gap-3 pt-2 border-t border-mtu-navy-100/50 dark:border-white/10">
          <Button variant="ghost" onClick={onClose} disabled={isLoading}>
            İptal
          </Button>
          <Button
            variant="action"
            onClick={() => onConfirm(selectedDevices)}
            isLoading={isLoading}
            disabled={!canSubmit}
            leftIcon={<RotateCcw className="w-4 h-4" />}
          >
            {totalSelected > 0 ? `${totalSelected} Cihazı Sıfırla` : 'Sıfırla'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

