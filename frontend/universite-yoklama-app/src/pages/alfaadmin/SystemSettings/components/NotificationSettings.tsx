'use client';


import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Bell, Mail, FileText, UserPlus } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Input } from '@/components/atoms/Input';
import { Switch } from '@/components/atoms/Switch';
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
    <GlassCard variant="default" padding="lg">
      {/* Section Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2.5 rounded-xl bg-mtu-gold-100 dark:bg-mtu-gold-500/20 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
          <Bell className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400" />
        </div>
        <div>
          <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Bildirim Ayarları</h3>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">E-posta ve sistem bildirimleri</p>
        </div>
      </div>

      {/* Gold divider */}
      <div className="h-px bg-linear-to-r from-mtu-gold-200 via-mtu-gold-100 to-transparent dark:from-mtu-gold-500/30 dark:via-mtu-gold-500/10 dark:to-transparent mb-6" />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* E-posta Bildirimleri */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-mtu-gold-50/50 dark:bg-white/5 border border-mtu-gold-100 dark:border-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-mtu-gold-100 dark:bg-mtu-gold-500/20">
              <Mail className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" />
            </div>
            <div>
              <p className="text-mtu-navy-900 dark:text-white font-medium text-sm">E-posta Bildirimleri</p>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Devamsızlık uyarıları için e-posta</p>
            </div>
          </div>
          <Controller
            name="emailNotifications"
            control={control}
            render={({ field }) => (
              <Switch
                checked={field.value}
                onChange={(e) => field.onChange(e.target.checked)}
                aria-label="E-posta bildirimleri"
              />
            )}
          />
        </div>

        {/* Haftalık Raporlar */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-mtu-gold-50/50 dark:bg-white/5 border border-mtu-gold-100 dark:border-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-mtu-gold-100 dark:bg-mtu-gold-500/20">
              <FileText className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" />
            </div>
            <div>
              <p className="text-mtu-navy-900 dark:text-white font-medium text-sm">Haftalık Raporlar</p>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Dekanlara haftalık özet</p>
            </div>
          </div>
          <Controller
            name="sendWeeklyReports"
            control={control}
            render={({ field }) => (
              <Switch
                checked={field.value}
                onChange={(e) => field.onChange(e.target.checked)}
                aria-label="Haftalık raporlar"
              />
            )}
          />
        </div>

        {/* Yeni Kayıt Bildirimleri */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-mtu-gold-50/50 dark:bg-white/5 border border-mtu-gold-100 dark:border-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-mtu-gold-100 dark:bg-mtu-gold-500/20">
              <UserPlus className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" />
            </div>
            <div>
              <p className="text-mtu-navy-900 dark:text-white font-medium text-sm">Yeni Kayıt Bildirimleri</p>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Yeni öğrenci kaydında bildirim</p>
            </div>
          </div>
          <Controller
            name="notifyOnNewRegistration"
            control={control}
            render={({ field }) => (
              <Switch
                checked={field.value}
                onChange={(e) => field.onChange(e.target.checked)}
                aria-label="Yeni kayıt bildirimleri"
              />
            )}
          />
        </div>

        {/* Devamsızlık Uyarı Eşiği */}
        <div className="pt-2">
          <FormField label="Devamsızlık Uyarı Eşiği (%)" error={errors.absenceWarningThreshold?.message} required>
            <Input
              type="number"
              {...register('absenceWarningThreshold', { valueAsNumber: true })}
              min="50"
              max="100"
              aria-label="Uyarı eşiği"
            />
          </FormField>
        </div>

        <div className="mt-6 pt-4 border-t border-mtu-gold-100 dark:border-white/10 flex justify-end gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={() => reset()}
            disabled={!isDirty || isSavingNotification}
          >
            Sıfırla
          </Button>
          <Button
            type="submit"
            variant="premium"
            disabled={!isDirty || isSavingNotification}
          >
            {isSavingNotification ? 'Kaydediliyor...' : 'Kaydet'}
          </Button>
        </div>
      </form>
    </GlassCard>
  );
}
