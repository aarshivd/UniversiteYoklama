'use client';

import { useEffect, useState } from 'react';
import { Layers, ToggleLeft, ToggleRight } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { systemSettingsApi } from '@/services/api/systemSettingsApi';
import { useFeatureFlags } from '@/contexts/FeatureFlagsContext';
import { toast } from '@/components/molecules/Toast';
import { cn } from '@/utils/cn';

interface FlagDef {
  key: string;
  label: string;
  description: string;
  icon: typeof Layers;
}

const FLAGS: FlagDef[] = [
  {
    key: 'feature.blockAttendance.enabled',
    label: 'Blok Yoklama',
    description:
      'Aynı dersin ardışık oturumlarını birleştirip tek QR ile yoklama almayı sağlar. Öğretmen blok yoklamayı sonuçlandırdığında bütün oturumlar için yoklama kaydı oluşur.',
    icon: Layers,
  },
];

export default function FeatureFlagsSettings() {
  const { refreshFlags } = useFeatureFlags();
  const [values, setValues] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const flags = await systemSettingsApi.getPublicFlags();
        if (!cancelled) {
          setValues(flags);
        }
      } catch {
        if (!cancelled) toast.error('Özellik bayrakları yüklenemedi');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggle = async (key: string) => {
    const next = !values[key];
    setIsSaving((s) => ({ ...s, [key]: true }));
    try {
      await systemSettingsApi.updateSettings({ [key]: next ? 'true' : 'false' });
      setValues((v) => ({ ...v, [key]: next }));
      await refreshFlags();
      toast.success(`${FLAGS.find((f) => f.key === key)?.label}: ${next ? 'açıldı' : 'kapatıldı'}`);
    } catch {
      toast.error('Ayar güncellenemedi');
    } finally {
      setIsSaving((s) => ({ ...s, [key]: false }));
    }
  };

  return (
    <GlassCard variant="default" padding="lg">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2.5 rounded-xl bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <Layers className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <div>
          <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Özellik Bayrakları</h3>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
            Yeni veya deneysel özellikleri açıp kapatın (anında yansır)
          </p>
        </div>
      </div>

      <div className="h-px bg-linear-to-r from-mtu-turquoise-200 via-mtu-turquoise-100 to-transparent dark:from-mtu-turquoise-500/30 dark:via-mtu-turquoise-500/10 dark:to-transparent mb-6" />

      {isLoading ? (
        <div className="text-center py-8 text-mtu-gray-500 dark:text-mtu-gray-400">Yükleniyor...</div>
      ) : (
        <div className="space-y-3">
          {FLAGS.map((flag) => {
            const enabled = !!values[flag.key];
            const saving = !!isSaving[flag.key];
            const Icon = flag.icon;
            return (
              <div
                key={flag.key}
                className={cn(
                  'p-4 rounded-xl border transition-all',
                  enabled
                    ? 'bg-mtu-turquoise-50/60 dark:bg-mtu-turquoise-500/10 border-mtu-turquoise-200 dark:border-mtu-turquoise-500/30'
                    : 'bg-white/40 dark:bg-white/5 border-mtu-navy-100 dark:border-white/10'
                )}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={cn(
                      'p-2 rounded-lg shrink-0',
                      enabled
                        ? 'bg-gradient-to-br from-mtu-turquoise-500 to-mtu-navy-600 text-white'
                        : 'bg-mtu-gray-100 dark:bg-mtu-navy-800/50 text-mtu-gray-500 dark:text-mtu-gray-400'
                    )}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold text-mtu-navy-900 dark:text-white">
                        {flag.label}
                      </h4>
                      <span
                        className={cn(
                          'text-xs px-2 py-0.5 rounded-full font-medium',
                          enabled
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300'
                            : 'bg-mtu-gray-100 text-mtu-gray-600 dark:bg-mtu-navy-700/50 dark:text-mtu-gray-400'
                        )}
                      >
                        {enabled ? 'Aktif' : 'Kapalı'}
                      </span>
                    </div>
                    <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">{flag.description}</p>
                  </div>
                  <Button
                    variant={enabled ? 'turquoise' : 'ghost'}
                    size="sm"
                    onClick={() => handleToggle(flag.key)}
                    disabled={saving}
                    className="shrink-0"
                  >
                    {enabled ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                    {saving ? 'Kaydediliyor...' : enabled ? 'Kapat' : 'Aç'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}

