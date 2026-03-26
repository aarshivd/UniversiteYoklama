'use client';


import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Clock, AlertTriangle } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Input } from '@/components/atoms/Input';
import { Button } from '@/components/atoms/Button';
import { useSystemSettings } from '../hooks/useSystemSettings';
import { attendanceSettingsSchema, type AttendanceSettingsFormData } from '../types';

export default function AttendanceSettings() {
  const { settings, saveAttendanceSettings, isSavingAttendance } = useSystemSettings();

  const { register, handleSubmit, formState: { errors, isDirty }, reset } = useForm<AttendanceSettingsFormData>({
    resolver: zodResolver(attendanceSettingsSchema),
    defaultValues: settings?.attendance,
  });

  useEffect(() => {
  
    if (settings?.attendance) reset(settings.attendance);
  }, [settings?.attendance, reset]);

  const onSubmit = (data: AttendanceSettingsFormData) => {
  
    saveAttendanceSettings(data);
  };

  return (
    <GlassCard variant="default" padding="lg">
      {/* Section Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2.5 rounded-xl bg-mtu-navy-100 dark:bg-mtu-navy-500/20 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
          <Clock className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-300" />
        </div>
        <div>
          <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Yoklama Ayarları</h3>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Devamsızlık limitleri ve oturum ayarları</p>
        </div>
      </div>

      {/* Navy divider */}
      <div className="h-px bg-linear-to-r from-mtu-navy-200 via-mtu-navy-100 to-transparent dark:from-mtu-navy-500/30 dark:via-mtu-navy-500/10 dark:to-transparent mb-6" />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Teorik Ders Devamsızlık Limiti (%)" error={errors.theoreticalAbsenceLimit?.message} required>
            <Input
              type="number"
              {...register('theoreticalAbsenceLimit', { valueAsNumber: true })}
              min="0"
              max="100"
              aria-label="Teorik ders devamsızlık limiti"
            />
          </FormField>
          <FormField label="Uygulama Ders Devamsızlık Limiti (%)" error={errors.practicalAbsenceLimit?.message} required>
            <Input
              type="number"
              {...register('practicalAbsenceLimit', { valueAsNumber: true })}
              min="0"
              max="100"
              aria-label="Uygulama ders devamsızlık limiti"
            />
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Geç Kalma Toleransı (dakika)" error={errors.lateGracePeriodMinutes?.message} required>
            <Input
              type="number"
              {...register('lateGracePeriodMinutes', { valueAsNumber: true })}
              min="0"
              max="60"
              aria-label="Geç kalma toleransı"
            />
          </FormField>
          <FormField label="Oturum Otomatik Kapanma (dakika)" error={errors.autoCloseSessionMinutes?.message} required>
            <Input
              type="number"
              {...register('autoCloseSessionMinutes', { valueAsNumber: true })}
              min="30"
              max="180"
              aria-label="Oturum kapanma süresi"
            />
          </FormField>
        </div>

        {/* Warning box with gold accent */}
        <div className="p-4 rounded-xl bg-mtu-gold-50 dark:bg-mtu-gold-500/10 border border-mtu-gold-200 dark:border-mtu-gold-500/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-mtu-gold-700 dark:text-mtu-gold-400 font-medium text-sm mb-1">Uyarı</p>
              <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
                Bu değişiklikler tüm mevcut dersleri etkileyecektir.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-mtu-navy-100 dark:border-white/10 flex justify-end gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={() => reset()}
            disabled={!isDirty || isSavingAttendance}
          >
            Sıfırla
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!isDirty || isSavingAttendance}
          >
            {isSavingAttendance ? 'Kaydediliyor...' : 'Kaydet'}
          </Button>
        </div>
      </form>
    </GlassCard>
  );
}
