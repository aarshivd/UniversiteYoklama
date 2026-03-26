import { useTranslation } from '@/hooks/useTranslation';
import { Shield, Monitor, Fingerprint, Globe, Clock, Calendar, Info, RotateCcw, ShieldOff } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { formatDateTime, formatRelativeTime, getInitials } from '@/utils/formatters';
import type { StudentDeviceOverview } from '../types';

interface Props {
  student: StudentDeviceOverview;
  onClose: () => void;
  onReset: () => void;
  onDeactivate: () => void;
}

export default function StudentDeviceDetailModal({ student, onClose, onReset, onDeactivate }: Props) {
  const { t } = useTranslation();
  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Cihaz Detayı"
      size="xl"
    >
      <div className="space-y-5">
        {/* Öğrenci Bilgileri — Avatar + Bilgi */}
        <GlassCard variant="light" padding="md">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-mtu-turquoise-400 to-mtu-turquoise-600 flex items-center justify-center text-white text-lg font-bold shadow-md shrink-0">
              {getInitials(student.fullName || '')}
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-bold text-mtu-navy-900 dark:text-white truncate">
                {student.fullName}
              </h3>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                  {student.studentNumber || '—'}
                </span>
                <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                  {student.email}
                </span>
              </div>
              {student.departmentName && (
                <p className="text-sm text-mtu-turquoise-600 dark:text-mtu-turquoise-400 mt-1 font-medium">
                  {student.departmentName}
                </p>
              )}
            </div>
            {student.hasActiveCredential ? (
              <Badge variant="success" size="sm" dot dotPulse>{t('common.active')}</Badge>
            ) : (
              <Badge variant="secondary" size="sm">Kayıtsız</Badge>
            )}
          </div>
        </GlassCard>

        {/* Cihaz/Credential Bilgileri */}
        <GlassCard variant="light" padding="md">
          <h3 className="text-sm font-semibold text-mtu-navy-800 dark:text-mtu-gray-200 mb-3 flex items-center gap-2">
            <Monitor className="w-4 h-4 text-mtu-turquoise-500" />
            Cihaz Bilgileri
          </h3>
          {student.hasActiveCredential ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/15 flex items-center justify-center">
                  <Monitor className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                </div>
                <span className="text-sm font-medium text-mtu-navy-800 dark:text-mtu-gray-200">
                  {student.deviceName || 'Adsız Cihaz'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="w-3.5 h-3.5 text-mtu-gray-400 shrink-0" />
                  <div>
                    <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-xs">Kayıt Tarihi</p>
                    <p className="font-medium text-mtu-navy-900 dark:text-white">
                      {student.registeredAt ? formatDateTime(student.registeredAt) : '—'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-mtu-gray-400 shrink-0" />
                  <div>
                    <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-xs">Son Kullanım</p>
                    <p className="font-medium text-mtu-navy-900 dark:text-white">
                      {student.lastUsedAt ? formatRelativeTime(student.lastUsedAt) : '—'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Güvenlik Detayları */}
              <div className="pt-3 border-t border-mtu-turquoise-100/50 dark:border-mtu-turquoise-500/10">
                <h4 className="text-xs font-semibold text-mtu-gray-500 dark:text-mtu-gray-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" />
                  Güvenlik Bilgileri
                </h4>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-start gap-2">
                    <Fingerprint className="w-3.5 h-3.5 text-mtu-gray-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-xs">DPoP Parmak İzi</p>
                      <p className="font-mono text-xs text-mtu-navy-800 dark:text-mtu-gray-200">
                        {student.dpopThumbprintSuffix ? `...${student.dpopThumbprintSuffix}` : '—'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Globe className="w-3.5 h-3.5 text-mtu-gray-400 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-xs">Kayıt IP</p>
                      <p className="font-mono text-xs text-mtu-navy-800 dark:text-mtu-gray-200">
                        {student.registeredFromIp || '—'}
                      </p>
                    </div>
                  </div>
                  <div>
                    <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-xs">Backup Eligible (BE)</p>
                    <Badge variant={student.backupEligible ? 'warning' : 'success'} size="xs">
                      {student.backupEligible ? 'Evet (Sync)' : 'Hayır (Cihaz-bağlı)'}
                    </Badge>
                  </div>
                  <div>
                    <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-xs">Backup State (BS)</p>
                    <Badge variant={student.backupState ? 'warning' : 'success'} size="xs">
                      {student.backupState ? 'Synced' : 'Lokal'}
                    </Badge>
                  </div>
                </div>
                {student.userAgent && (
                  <div className="mt-2.5 p-2 rounded-lg bg-mtu-gray-50/80 dark:bg-mtu-navy-800/50">
                    <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-xs mb-0.5">User Agent</p>
                    <p className="font-mono text-[11px] text-mtu-gray-600 dark:text-mtu-gray-300 break-all leading-relaxed">
                      {student.userAgent}
                    </p>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="text-center py-6">
              <div className="w-12 h-12 rounded-2xl bg-mtu-gray-100 dark:bg-mtu-navy-700/50 flex items-center justify-center mx-auto mb-3">
                <Info className="w-5 h-5 text-mtu-gray-400" />
              </div>
              <Badge variant="secondary" size="md">Kayıtlı Cihaz Yok</Badge>
              <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mt-2">
                Bu öğrencinin henüz kayıtlı bir WebAuthn credential&apos;ı bulunmuyor.
              </p>
            </div>
          )}
        </GlassCard>

        {/* İşlem Butonları — Footer */}
        {student.hasActiveCredential && (
          <div className="flex justify-end gap-3 pt-1 border-t border-mtu-gray-100 dark:border-mtu-navy-700/50 mt-2">
            <Button variant="outline" onClick={onReset} className="gap-2">
              <RotateCcw className="w-4 h-4" />
              Credential Sıfırla
            </Button>
            <Button variant="danger" onClick={onDeactivate} className="gap-2">
              <ShieldOff className="w-4 h-4" />
              Cihaz Deaktive Et
            </Button>
          </div>
        )}
      </div>
    </Modal>
  );
}
