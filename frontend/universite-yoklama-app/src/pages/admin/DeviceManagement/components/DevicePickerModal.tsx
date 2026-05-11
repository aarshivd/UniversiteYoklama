import { useState, useEffect, useRef } from 'react';
import { Modal } from '@/components/organisms/Modal';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Monitor, Smartphone, AppWindow, ShieldOff } from 'lucide-react';
import { formatRelativeTime } from '@/utils/formatters';
import { getPlatformBadgeClasses, getPlatformDisplayName } from '@/utils/platformDetection';
import type { StudentDeviceGroup, StudentDeviceItem } from '../types';

function PlatformIcon({ platform, className }: { platform?: string; className?: string }) {
  if (platform === 'Mobile') return <Smartphone className={className} />;
  if (platform === 'MobileWeb') return <AppWindow className={className} />;
  return <Monitor className={className} />;
}

interface Props {
  student: StudentDeviceGroup;
  isOpen: boolean;
  onClose: () => void;
  onPick: (device: StudentDeviceItem) => void;
}

export default function DevicePickerModal({ student, isOpen, onClose, onPick }: Props) {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [focusedIdx, setFocusedIdx] = useState(0);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const el = itemRefs.current[focusedIdx];
    if (el) el.focus();
  }, [focusedIdx]);

  const handleKeyDown = (e: React.KeyboardEvent, idx: number, key: string) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusedIdx(Math.min(idx + 1, student.devices.length - 1));
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusedIdx(Math.max(idx - 1, 0));
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelectedKey(key);
    }
  };

  const handleConfirm = () => {
    if (!selectedKey) return;
    const device = student.devices.find(
      (d) => `${d.source}-${d.credentialId}` === selectedKey
    );
    if (device) onPick(device);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Hangi Cihazı Deaktive Etmek İstiyorsunuz?" size="md">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">
            <strong>{student.fullName}</strong> adlı öğrencinin işlem yapılacak cihazını seçin.
          </p>
          <Badge variant="primary" size="xs">
            {student.devices.length} aktif cihaz
          </Badge>
        </div>

        <ul
          role="listbox"
          aria-label="Cihaz seçimi"
          aria-activedescendant={selectedKey ? `device-option-${selectedKey}` : undefined}
          className="space-y-2"
        >
          {student.devices.map((device, i) => {
            const key = `${device.source}-${device.credentialId}`;
            const isSelected = selectedKey === key;
            return (
              <li
                key={key}
                id={`device-option-${key}`}
                role="option"
                aria-selected={isSelected}
                tabIndex={focusedIdx === i ? 0 : -1}
                ref={(el) => { itemRefs.current[i] = el; }}
                onClick={() => { setSelectedKey(key); setFocusedIdx(i); }}
                onKeyDown={(e) => handleKeyDown(e, i, key)}
                className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors outline-none focus-visible:ring-2 focus-visible:ring-mtu-turquoise-400 focus-visible:ring-offset-2 ${
                  isSelected
                    ? 'border-mtu-turquoise-400 bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10'
                    : 'border-mtu-gray-200 dark:border-mtu-navy-700/50 hover:bg-mtu-gray-50 dark:hover:bg-mtu-navy-800/30'
                }`}
              >
                <div className="w-9 h-9 rounded-lg bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 flex items-center justify-center shrink-0">
                  <PlatformIcon platform={device.platform} className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-mtu-navy-900 dark:text-white truncate">
                    {device.deviceName || 'Adsız Cihaz'}
                  </p>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                    {device.lastUsedAt ? `Son kullanım: ${formatRelativeTime(device.lastUsedAt)}` : 'Hiç kullanılmadı'}
                  </p>
                </div>
                {device.platform && (
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold ${getPlatformBadgeClasses(device.platform)}`}>
                    <PlatformIcon platform={device.platform} className="w-3 h-3" />
                    {getPlatformDisplayName(device.platform)}
                  </span>
                )}
              </li>
            );
          })}
        </ul>

        <div className="flex justify-end gap-3 pt-3 border-t border-mtu-gray-100 dark:border-mtu-navy-700/50">
          <Button variant="outline" onClick={onClose}>İptal</Button>
          <Button variant="danger" onClick={handleConfirm} disabled={!selectedKey} className="gap-2">
            <ShieldOff className="w-4 h-4" />
            Devam Et
          </Button>
        </div>
      </div>
    </Modal>
  );
}
