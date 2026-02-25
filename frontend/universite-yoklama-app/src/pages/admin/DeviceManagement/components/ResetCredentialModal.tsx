import { ConfirmModal } from '@/components/organisms/Modal';
import type { StudentDeviceOverview } from '../types';

interface Props {
  student: StudentDeviceOverview;
  isOpen: boolean;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function ResetCredentialModal({ student, isOpen, isLoading, onClose, onConfirm }: Props) {
  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Credential Sıfırla"
      description={`${student.fullName} (${student.studentNumber}) adlı öğrencinin WebAuthn credential'ı sıfırlanacak. Öğrencinin mevcut oturumu sonlandırılacak ve bir sonraki girişte yeniden cihaz kaydı yapması gerekecek. Bu işlemi onaylıyor musunuz?`}
      confirmText="Sıfırla"
      cancelText="İptal"
      variant="warning"
      isLoading={isLoading}
    />
  );
}
