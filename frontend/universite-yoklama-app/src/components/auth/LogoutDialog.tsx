import { useState } from 'react';
import { LogOut, Smartphone, KeyRound, AlertTriangle } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/utils/cn';

type LogoutMode = 'keep' | 'forget';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function LogoutDialog({ open, onClose }: Props) {
  const { logout } = useAuth();
  const [mode, setMode] = useState<LogoutMode>('keep');
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleConfirm = async () => {
    setSubmitting(true);
    try {
      await logout(mode);
    } finally {
      setSubmitting(false);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-dialog-title"
      onClick={onClose}
    >
      <GlassCard
        variant="strong"
        padding="lg"
        className="w-full max-w-md"
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 rounded-xl bg-mtu-orange-50 dark:bg-mtu-orange-900/20">
            <LogOut className="w-5 h-5 text-mtu-orange-600 dark:text-mtu-orange-400" />
          </div>
          <h2
            id="logout-dialog-title"
            className="text-lg font-semibold text-mtu-navy-900 dark:text-white"
          >
            Çıkış
          </h2>
        </div>

        <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400 mb-5 leading-relaxed">
          Çıkış yaparken bu cihazın güvenlik anahtarına ne yapmak istersin?
        </p>

        <div className="space-y-3 mb-6">
          <ModeOption
            value="keep"
            selected={mode === 'keep'}
            onSelect={() => setMode('keep')}
            icon={<Smartphone className="w-5 h-5" />}
            title="Bu cihazı hatırla (Önerilen)"
            description="Sadece çıkış yap. Bir sonraki girişte biyometrik tarama hızlı olur."
          />
          <ModeOption
            value="forget"
            selected={mode === 'forget'}
            onSelect={() => setMode('forget')}
            icon={<KeyRound className="w-5 h-5" />}
            title="Bu cihazı unut ve çıkış yap"
            description="Cihazın güvenlik anahtarı silinir. Bir sonraki girişte yeniden biyometrik kayıt gerekir."
            warning
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            İptal
          </Button>
          <Button
            variant={mode === 'forget' ? 'danger' : 'primary'}
            onClick={handleConfirm}
            isLoading={submitting}
            loadingText="Çıkış yapılıyor..."
          >
            Çıkış Yap
          </Button>
        </div>
      </GlassCard>
    </div>
  );
}

interface ModeOptionProps {
  value: LogoutMode;
  selected: boolean;
  onSelect: () => void;
  icon: React.ReactNode;
  title: string;
  description: string;
  warning?: boolean;
}

function ModeOption({ selected, onSelect, icon, title, description, warning }: ModeOptionProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'w-full text-left p-4 rounded-xl border-2 transition-all',
        selected
          ? warning
            ? 'border-mtu-orange-400 bg-mtu-orange-50/50 dark:border-mtu-orange-500/50 dark:bg-mtu-orange-900/10'
            : 'border-mtu-turquoise-400 bg-mtu-turquoise-50/50 dark:border-mtu-turquoise-500/50 dark:bg-mtu-turquoise-900/10'
          : 'border-mtu-gray-200 dark:border-mtu-navy-700 hover:border-mtu-gray-300 dark:hover:border-mtu-navy-600',
      )}
      aria-pressed={selected}
    >
      <div className="flex items-start gap-3">
        <div
          className={cn(
            'p-2 rounded-lg shrink-0',
            warning
              ? 'bg-mtu-orange-100 dark:bg-mtu-orange-900/30 text-mtu-orange-700 dark:text-mtu-orange-300'
              : 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-900/30 text-mtu-turquoise-700 dark:text-mtu-turquoise-300',
          )}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-sm text-mtu-navy-900 dark:text-white mb-0.5">{title}</p>
          <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 leading-relaxed">
            {description}
          </p>
          {warning && selected && (
            <div className="mt-2 flex items-start gap-1.5 text-xs text-mtu-orange-700 dark:text-mtu-orange-300">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>Cihaz unutulduktan sonra yedek kodlarla veya admin onayıyla yeniden kayıt yapılır.</span>
            </div>
          )}
        </div>
      </div>
    </button>
  );
}

