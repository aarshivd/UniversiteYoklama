'use client';

import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Bell, Mail, FileText } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Input } from '@/components/atoms/Input';
import { Checkbox } from '@/components/atoms/Checkbox';
import { Button } from '@/components/atoms/Button';
import { useSystemSettings } from '../hooks/useSystemSettings';
import { notificationSettingsSchema, type NotificationSettingsFormData } from '../types';

export default function NotificationSettings() {
  const { settings, saveNotificationSettings, isSavingNotification } = useSystemSettings();

  const { register, handleSubmit, formState: { errors, isDirty }, reset, control } = useForm<NotificationSettingsFormData>({
    resolver: zodResolver(notificationSettingsSchema),
    defaultValues: settings?.notifications,
  });

  useEffect(() => {
    if (settings?.notifications) reset(settings.notifications);
  }, [settings?.notifications, reset]);

  const onSubmit = (data: NotificationSettingsFormData) => {
    saveNotificationSettings(data);
  };

  return (
    <GlassCard variant="light" padding="lg">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-purple-500/20">
          <Bell className="w-5 h-5 text-purple-400" />
        </div>
        <div>
          <h3 className="text-white font-semibold">Bildirim Ayarları</h3>
          <p className="text-sm text-mtu-gray-400">E-posta ve sistem bildirimleri</p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="flex items-center justify-between p-4 rounded-lg bg-white/5">
          <div className="flex items-center gap-3">
            <Mail className="w-5 h-5 text-mtu-gray-400" />
            <div>
              <p className="text-white font-medium">E-posta Bildirimleri</p>
              <p className="text-sm text-mtu-gray-400">Devamsızlık uyarıları için e-posta</p>
            </div>
          </div>
          <Controller
            name="emailNotifications"
            control={control}
            render={({ field }) => (
              <Checkbox
                checked={field.value}
                onChange={(e) => field.onChange(e.target.checked)}
                variant="glass"
                aria-label="E-posta bildirimleri"
              />
            )}
          />
        </div>

        <div className="flex items-center justify-between p-4 rounded-lg bg-white/5">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-mtu-gray-400" />
            <div>
              <p className="text-white font-medium">Haftalık Raporlar</p>
              <p className="text-sm text-mtu-gray-400">Dekanlara haftalık özet</p>
            </div>
          </div>
          <Controller
            name="sendWeeklyReports"
            control={control}
            render={({ field }) => (
              <Checkbox
                checked={field.value}
                onChange={(e) => field.onChange(e.target.checked)}
                variant="glass"
                aria-label="Haftalık raporlar"
              />
            )}
          />
        </div>

        <FormField label="Devamsızlık Uyarı Eşiği (%)" error={errors.absenceWarningThreshold?.message} required>
          <Input
            type="number"
            {...register('absenceWarningThreshold', { valueAsNumber: true })}
            min="50"
            max="100"
            aria-label="Uyarı eşiği"
          />
        </FormField>

        <div className="mt-6 pt-4 border-t border-white/10 flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => reset()}
            disabled={!isDirty || isSavingNotification}
          >
            Sıfırla
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!isDirty || isSavingNotification}
          >
            {isSavingNotification ? 'Kaydediliyor...' : 'Kaydet'}
          </Button>
        </div>
      </form>
    </GlassCard>
  );
}
