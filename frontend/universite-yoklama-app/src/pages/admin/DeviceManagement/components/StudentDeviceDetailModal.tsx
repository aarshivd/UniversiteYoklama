import { useTranslation } from '@/hooks/useTranslation';
import {
  Shield, Monitor, Smartphone, AppWindow, Fingerprint, Globe, Clock, Calendar,
  Info, RotateCcw, ShieldOff, Cpu, KeyRound, RefreshCw, Tag, ServerCog,
  HelpCircle, Layers, Wifi, FileBadge,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { formatDateTime, formatRelativeTime, getInitials } from '@/utils/formatters';
import { getPlatformBadgeClasses, getPlatformDisplayName } from '@/utils/platformDetection';
import { lookupAaguid } from '@/utils/aaguidLookup';
import {
  normalizeOsVersion,
  formatDeviceModel,
  parseTransports,
  getTransportLabel,
  getSourceLabel,
  getAttestationLabel,
} from '@/utils/deviceFormatters';
import type { StudentDeviceGroup, StudentDeviceItem } from '../types';

function PlatformIcon({ platform, className }: { platform?: string; className?: string }) {
  if (platform === 'Mobile') return <Smartphone className={className} />;
  if (platform === 'MobileWeb') return <AppWindow className={className} />;
  return <Monitor className={className} />;
}

function securityLevelLabel(level?: string): string {
  switch (level?.toLowerCase()) {
    case 'strongbox': return 'Android StrongBox';
    case 'tee': return 'Android TEE';
    case 'secure_enclave': return 'iOS Secure Enclave';
    case 'tpm': return 'Windows TPM';
    case 'software': return 'Yazılım (Fallback)';
    default: return level ? level : '—';
  }
}

function securityLevelTone(level?: string): 'success' | 'warning' | 'secondary' {
  const l = level?.toLowerCase();
  if (l === 'strongbox' || l === 'secure_enclave' || l === 'tpm') return 'success';
  if (l === 'tee') return 'success';
  if (l === 'software') return 'warning';
  return 'secondary';
}

interface FieldProps {
  label: string;
  children: React.ReactNode;
  icon?: React.ReactNode;
  mono?: boolean;
  hint?: string;
}

function Field({ label, children, icon, mono, hint }: FieldProps) {
  return (
    <div className="flex items-start gap-2 min-w-0">
      {icon && <div className="text-mtu-turquoise-500 dark:text-mtu-turquoise-400 mt-0.5 shrink-0">{icon}</div>}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1">
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-[11px] uppercase tracking-wider font-medium">{label}</p>
          {hint && (
            <span title={hint} className="text-mtu-gray-400 hover:text-mtu-turquoise-500 cursor-help">
              <HelpCircle className="w-3 h-3" />
            </span>
          )}
        </div>
        <div className={`mt-0.5 text-sm text-mtu-navy-900 dark:text-white ${mono ? 'font-mono text-xs break-all' : 'font-medium'}`}>
          {children ?? '—'}
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h4 className="text-[11px] font-semibold text-mtu-turquoise-700 dark:text-mtu-turquoise-300 uppercase tracking-wider flex items-center gap-1.5 mb-3">
      <span className="w-5 h-5 rounded-md bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 flex items-center justify-center">
        {icon}
      </span>
      {children}
    </h4>
  );
}

interface DeviceCardProps {
  device: StudentDeviceItem;
  onDeactivate: (device: StudentDeviceItem) => void;
}

function DeviceDetailCard({ device, onDeactivate }: DeviceCardProps) {
  const { t } = useTranslation();
  const isWebAuthn = device.source === 'webauthn';
  const isMobile = device.source === 'student_device';
  const authenticatorName = isWebAuthn ? lookupAaguid(device.aaGuid) : null;
  const hasDeviceTelemetry = Boolean(
    device.deviceModel || device.brand || device.osVersion ||
    device.isHardwareBacked != null || device.securityLevel,
  );

  const modelDisplay = formatDeviceModel(device.deviceModel, device.platform);
  const transports = parseTransports(device.transports);

  return (
    <GlassCard
      variant="light"
      padding="md"
      className="border border-mtu-turquoise-100 dark:border-mtu-turquoise-500/15 hover:border-mtu-turquoise-200 dark:hover:border-mtu-turquoise-500/30 transition-colors"
    >
      {}
      <div className="flex items-center gap-3 mb-4 pb-4 border-b border-mtu-turquoise-100/60 dark:border-mtu-turquoise-500/15">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-mtu-turquoise-100 to-mtu-turquoise-200 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-500/10 flex items-center justify-center shrink-0 shadow-sm">
          <PlatformIcon platform={device.platform} className="w-5 h-5 text-mtu-turquoise-700 dark:text-mtu-turquoise-300" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-base font-semibold text-mtu-navy-900 dark:text-white truncate">
            {device.deviceName || 'Adsız Cihaz'}
          </p>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="text-[11px] text-mtu-gray-500 dark:text-mtu-gray-400">
              {getSourceLabel(device.source)}
            </span>
            {device.lastUsedAt && (
              <>
                <span className="text-mtu-gray-300 dark:text-mtu-gray-600">•</span>
                <span className="text-[11px] text-mtu-gray-500 dark:text-mtu-gray-400">
                  Son kullanım: {formatRelativeTime(device.lastUsedAt)}
                </span>
              </>
            )}
          </div>
        </div>
        {device.platform && (
          <span className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold ${getPlatformBadgeClasses(device.platform)}`}>
            <PlatformIcon platform={device.platform} className="w-3 h-3" />
            {getPlatformDisplayName(device.platform)}
          </span>
        )}
      </div>

      {}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
        {}
        <div className="space-y-4">
          <div>
            <SectionTitle icon={<Layers className="w-3 h-3" />}>Kayıt Bilgileri</SectionTitle>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field
                label="Kayıt Tarihi"
                icon={<Calendar className="w-3.5 h-3.5" />}
              >
                {device.registeredAt ? formatDateTime(device.registeredAt) : '—'}
              </Field>
              <Field
                label="Son Kullanım"
                icon={<Clock className="w-3.5 h-3.5" />}
              >
                {device.lastUsedAt ? formatDateTime(device.lastUsedAt) : '—'}
              </Field>
              <Field
                label="Kayıt IP"
                icon={<Globe className="w-3.5 h-3.5" />}
                mono
              >
                {device.registeredFromIp || '—'}
              </Field>
              <Field
                label="DPoP Parmak İzi"
                icon={<Fingerprint className="w-3.5 h-3.5" />}
                mono
                hint="JWK SHA-256 thumbprint son 12 karakter — cihazın kriptografik kimliği"
              >
                {device.dpopThumbprintSuffix ? `…${device.dpopThumbprintSuffix}` : '—'}
              </Field>
            </div>
          </div>

          {isMobile && device.deviceHashSuffix && (
            <div>
              <SectionTitle icon={<Fingerprint className="w-3 h-3" />}>Mobil Kimlik</SectionTitle>
              <Field
                label={t('admin.deviceHashLabel')}
                mono
                hint="SHA-256 ile hashlenmiş cihaz parmak izi son 12 karakter — KVKK uyumlu"
              >
                …{device.deviceHashSuffix}
              </Field>
            </div>
          )}
        </div>

        {}
        <div className="space-y-4">
          {isWebAuthn && (
            <div>
              <SectionTitle icon={<Shield className="w-3 h-3" />}>WebAuthn / FIDO2</SectionTitle>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field label="Authenticator" icon={<KeyRound className="w-3.5 h-3.5" />}>
                  {authenticatorName ?? (device.aaGuid ? <span className="font-mono text-xs">{device.aaGuid}</span> : '—')}
                </Field>
                <Field label="Sign Count" icon={<RefreshCw className="w-3.5 h-3.5" />} hint="Replay/clone tespiti için. Her başarılı doğrulamada artmalı.">
                  {device.signCount ?? '—'}
                </Field>
                <Field label="Backup Eligible (BE)" hint="Synced passkey mi? Cloud-sync edilebilir credential'lar reddedilir.">
                  <Badge variant={device.backupEligible ? 'warning' : 'success'} size="xs">
                    {device.backupEligible ? 'Evet (Sync)' : 'Hayır (Cihaz-bağlı)'}
                  </Badge>
                </Field>
                <Field label="Backup State (BS)" hint="Şu anda senkronize durumda mı?">
                  <Badge variant={device.backupState ? 'warning' : 'secondary'} size="xs">
                    {device.backupState ? 'Synced' : 'Lokal'}
                  </Badge>
                </Field>
                <Field
                  label={t('admin.attestationFormatLabel')}
                  icon={<FileBadge className="w-3.5 h-3.5" />}
                  hint="Authenticator gerçekliğinin kriptografik kanıtı (varsa)"
                >
                  {getAttestationLabel(device.attestationFormat)}
                </Field>
                {transports.length > 0 && (
                  <Field label="Transports" icon={<Wifi className="w-3.5 h-3.5" />}>
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {transports.map((tp) => (
                        <Badge key={tp} variant="secondary" size="xs">
                          {getTransportLabel(tp)}
                        </Badge>
                      ))}
                    </div>
                  </Field>
                )}
              </div>
            </div>
          )}

          {hasDeviceTelemetry && (
            <div>
              <SectionTitle icon={<Cpu className="w-3 h-3" />}>{t('admin.deviceTelemetryTitle')}</SectionTitle>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Field
                  label={t('admin.deviceModelLabel')}
                  icon={<ServerCog className="w-3.5 h-3.5" />}
                  hint={modelDisplay.hint}
                >
                  <span className={modelDisplay.isEmpty ? 'text-mtu-gray-400 italic font-normal' : ''}>
                    {modelDisplay.text}
                  </span>
                </Field>
                <Field label={t('admin.osVersionLabel')}>
                  {normalizeOsVersion(device.osVersion)}
                </Field>
                <Field label={t('admin.brandLabel')} icon={<Tag className="w-3.5 h-3.5" />}>
                  {device.brand || '—'}
                </Field>
                <Field label={t('admin.hardwareBackedLabel')} hint="DPoP key gerçek bir secure element'te mi tutuluyor?">
                  {device.isHardwareBacked == null ? (
                    '—'
                  ) : (
                    <Badge variant={device.isHardwareBacked ? 'success' : 'warning'} size="xs">
                      {device.isHardwareBacked ? t('admin.hardwareBackedYes') : t('admin.hardwareBackedNo')}
                    </Badge>
                  )}
                </Field>
                <Field label={t('admin.securityLevelLabel')} hint="StrongBox/Secure Enclave/TPM > TEE > Software">
                  <Badge variant={securityLevelTone(device.securityLevel)} size="xs">
                    {securityLevelLabel(device.securityLevel)}
                  </Badge>
                </Field>
              </div>
            </div>
          )}
        </div>
      </div>

      {}
      {device.userAgent && (
        <details className="mt-4 pt-4 border-t border-mtu-turquoise-100/60 dark:border-mtu-turquoise-500/15 text-xs">
          <summary className="cursor-pointer text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-turquoise-600 transition-colors flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5" />
            User Agent (ham)
          </summary>
          <code className="mt-2 block p-2.5 rounded-lg bg-mtu-gray-50 dark:bg-mtu-navy-800/50 font-mono text-[11px] text-mtu-gray-600 dark:text-mtu-gray-300 break-all border border-mtu-gray-100 dark:border-mtu-navy-700/50">
            {device.userAgent}
          </code>
        </details>
      )}

      {}
      <div className="flex flex-col sm:flex-row justify-end mt-4 pt-4 border-t border-mtu-turquoise-100/60 dark:border-mtu-turquoise-500/15">
        <Button variant="danger" size="sm" onClick={() => onDeactivate(device)} className="w-full sm:w-auto gap-1.5">
          <ShieldOff className="w-3.5 h-3.5" />
          Bu Cihazı Deaktive Et
        </Button>
      </div>
    </GlassCard>
  );
}

interface Props {
  student: StudentDeviceGroup;
  onClose: () => void;
  onReset: () => void;
  onDeactivateDevice: (device: StudentDeviceItem) => void;
}

export default function StudentDeviceDetailModal({ student, onClose, onReset, onDeactivateDevice }: Props) {
  const { t } = useTranslation();
  const deviceCount = student.devices.length;

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={t('admin.deviceDetailTitle')}
      size="5xl"
    >
      <div className="space-y-5">
        {}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-mtu-turquoise-500 via-mtu-turquoise-600 to-mtu-navy-700 dark:from-mtu-turquoise-600 dark:via-mtu-turquoise-700 dark:to-mtu-navy-900 shadow-lg">
          {}
          <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/10 blur-2xl" aria-hidden />
          <div className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full bg-white/5 blur-3xl" aria-hidden />

          <div className="relative p-5 sm:p-6">
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/30 flex items-center justify-center text-white text-xl sm:text-2xl font-bold shadow-lg shrink-0">
                {getInitials(student.fullName || '')}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-xl sm:text-2xl font-bold text-white truncate">
                  {student.fullName}
                </h3>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-sm">
                  {student.studentNumber && (
                    <span className="text-white/85 font-mono">
                      {student.studentNumber}
                    </span>
                  )}
                  {student.email && (
                    <span className="text-white/75">{student.email}</span>
                  )}
                </div>
                {student.departmentName && (
                  <p className="text-sm text-white/90 mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/15 backdrop-blur-sm">
                    {student.departmentName}
                  </p>
                )}
              </div>
              <div className="shrink-0">
                {student.hasActiveCredential ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/20 backdrop-blur-sm border border-white/30 text-white text-sm font-semibold">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-300" />
                    </span>
                    {deviceCount === 1 ? t('common.active') : `${deviceCount} cihaz`}
                  </span>
                ) : (
                  <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-white/15 backdrop-blur-sm border border-white/20 text-white/80 text-sm font-medium">
                    Kayıtsız
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {}
        {student.hasActiveCredential ? (
          <div className="space-y-4">
            {student.devices.map((device) => (
              <DeviceDetailCard
                key={`${device.source}-${device.credentialId}`}
                device={device}
                onDeactivate={onDeactivateDevice}
              />
            ))}
          </div>
        ) : (
          <GlassCard variant="light" padding="md">
            <div className="text-center py-8">
              <div className="w-14 h-14 rounded-2xl bg-mtu-gray-100 dark:bg-mtu-navy-700/50 flex items-center justify-center mx-auto mb-3">
                <Info className="w-6 h-6 text-mtu-gray-400" />
              </div>
              <Badge variant="secondary" size="md">Kayıtlı Cihaz Yok</Badge>
              <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mt-2">
                Bu öğrencinin henüz kayıtlı bir cihazı bulunmuyor.
              </p>
            </div>
          </GlassCard>
        )}

        {}
        {student.hasActiveCredential && (
          <div className="flex flex-col sm:flex-row justify-end pt-3 border-t border-mtu-gray-100 dark:border-mtu-navy-700/50">
            <Button variant="outline" onClick={onReset} className="w-full sm:w-auto gap-2">
              <RotateCcw className="w-4 h-4" />
              {t('admin.resetAllDevicesButton')}
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}

