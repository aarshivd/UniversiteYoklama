import { ConfirmModal } from '@/components/organisms/Modal';
import type { StudentDeviceOverview } from '../types';

interface Props {
  student: StudentDeviceOverview;
  isOpen: boolean;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function DeactivateDeviceModal({ student, isOpen, isLoading, onClose, onConfirm }: Props) {
  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Cihaz Deaktive Et"
      description={`${student.fullName} (${student.studentNumber}) adlı öğrencinin cihazı (${student.deviceName || 'Adsız Cihaz'}) deaktive edilecek. Öğrencinin mevcut oturumu sonlandırılacak ve yeniden cihaz kaydı yapması gerekecek. Bu işlemi onaylıyor musunuz?`}
      confirmText="Deaktive Et"
      cancelText="İptal"
      variant="danger"
      isLoading={isLoading}
    />
  );
}
