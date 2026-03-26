'use client';


import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Settings } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import { useSystemSettings } from '../hooks/useSystemSettings';
import { generalSettingsSchema, type GeneralSettingsFormData } from '../types';

const SEMESTER_OPTIONS = [
  { value: 'fall', label: 'Güz Dönemi' },
  { value: 'spring', label: 'Bahar Dönemi' },
  { value: 'summer', label: 'Yaz Dönemi' },
];

export default function GeneralSettings() {
  const { settings, timezones, saveGeneralSettings, isSavingGeneral } = useSystemSettings();

  const { register, handleSubmit, formState: { errors, isDirty }, reset, watch, setValue } = useForm<GeneralSettingsFormData>({
    resolver: zodResolver(generalSettingsSchema),
    defaultValues: settings?.general,
  });

  useEffect(() => {
  
    if (settings?.general) reset(settings.general);
  }, [settings?.general, reset]);

  const onSubmit = (data: GeneralSettingsFormData) => {
  
    saveGeneralSettings(data);
  };

  // Timezone seçeneklerini API'den gelen listeye göre oluştur
  const timezoneOptions = useMemo(() => {
  
    if (timezones.length > 0) {
      return timezones.map(tz => ({
        value: tz.id,
        label: tz.displayName,
      }));
    }
    // Fallback
    return [{ value: 'Turkey Standard Time', label: '(UTC+03:00) Türkiye Saati' }];
  }, [timezones]);

  return (
    <GlassCard variant="default" padding="lg">
      {/* Section Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2.5 rounded-xl bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <Settings className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <div>
          <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Genel Ayarlar</h3>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Üniversite temel bilgileri</p>
        </div>
      </div>

      {/* Turquoise divider */}
      <div className="h-px bg-linear-to-r from-mtu-turquoise-200 via-mtu-turquoise-100 to-transparent dark:from-mtu-turquoise-500/30 dark:via-mtu-turquoise-500/10 dark:to-transparent mb-6" />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <FormField label="Üniversite Adı" error={errors.universityName?.message} required>
          <Input
            {...register('universityName')}
            placeholder="Üniversite adı"
            aria-label="Üniversite adı"
          />
        </FormField>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Akademik Yıl" error={errors.academicYear?.message} required>
            <Input
              {...register('academicYear')}
              placeholder="Örn: 2024-2025"
              aria-label="Akademik yıl"
            />
          </FormField>
          <FormField label="Dönem" error={errors.semester?.message} required>
            <Select
              value={watch('semester')}
              onChange={(val) => setValue('semester', val as 'fall' | 'spring' | 'summer', { shouldDirty: true })}
              options={SEMESTER_OPTIONS}
              aria-label="Dönem seçimi"
            />
          </FormField>
        </div>

        <FormField label="Zaman Dilimi" error={errors.timezone?.message} required>
          <Select
            value={watch('timezone')}
            onChange={(val) => setValue('timezone', val as string, { shouldDirty: true })}
            options={timezoneOptions}
            aria-label="Zaman dilimi"
          />
        </FormField>

        <div className="mt-6 pt-4 border-t border-mtu-turquoise-100 dark:border-white/10 flex justify-end gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={() => reset()}
            disabled={!isDirty || isSavingGeneral}
          >
            Sıfırla
          </Button>
          <Button
            type="submit"
            variant="secondary"
            disabled={!isDirty || isSavingGeneral}
          >
            {isSavingGeneral ? 'Kaydediliyor...' : 'Kaydet'}
          </Button>
        </div>
      </form>
    </GlassCard>
  );
}
