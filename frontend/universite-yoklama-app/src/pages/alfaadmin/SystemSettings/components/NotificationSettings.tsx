'use client';

import { Bell, Mail, FileText } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Input } from '@/components/atoms/Input';
import { Button } from '@/components/atoms/Button';
import { toast } from '@/components/molecules/Toast';

export default function NotificationSettings() {
  const handleSave = () => {
    toast.success('Bildirim ayarları kaydedildi');
  };

  return (
    <GlassCard variant="solid" padding="lg">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-purple-500/20">
          <Bell className="w-5 h-5 text-purple-400" />
        </div>
        <div>
          <h3 className="text-white font-semibold">Bildirim Ayarları</h3>
          <p className="text-sm text-mtu-gray-400">E-posta ve sistem bildirimleri</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 rounded-lg bg-white/5">
          <div className="flex items-center gap-3">
            <Mail className="w-5 h-5 text-mtu-gray-400" />
            <div>
              <p className="text-white font-medium">E-posta Bildirimleri</p>
              <p className="text-sm text-mtu-gray-400">Devamsızlık uyarıları için e-posta gönder</p>
            </div>
          </div>
          <input type="checkbox" defaultChecked className="w-5 h-5 rounded" />
        </div>

        <div className="flex items-center justify-between p-4 rounded-lg bg-white/5">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-mtu-gray-400" />
            <div>
              <p className="text-white font-medium">Haftalık Raporlar</p>
              <p className="text-sm text-mtu-gray-400">Dekanlara haftalık özet rapor gönder</p>
            </div>
          </div>
          <input type="checkbox" defaultChecked className="w-5 h-5 rounded" />
        </div>

        <FormField label="Devamsızlık Uyarı Eşiği (%)">
          <Input type="number" defaultValue="70" min="50" max="100" />
          <p className="text-xs text-mtu-gray-500 mt-1">Bu oranın altına düşen öğrencilere uyarı gönderilir</p>
        </FormField>
      </div>

      <div className="mt-6 pt-4 border-t border-white/10 flex justify-end">
        <Button variant="primary" onClick={handleSave}>Kaydet</Button>
      </div>
    </GlassCard>
  );
}
