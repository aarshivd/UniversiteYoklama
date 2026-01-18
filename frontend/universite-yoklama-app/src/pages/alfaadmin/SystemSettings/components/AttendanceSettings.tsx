'use client';

import { Clock, AlertTriangle, Smartphone } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Input } from '@/components/atoms/Input';
import { Button } from '@/components/atoms/Button';
import { toast } from '@/components/molecules/Toast';

export default function AttendanceSettings() {
  const handleSave = () => {
    toast.success('Yoklama ayarları kaydedildi');
  };

  return (
    <GlassCard variant="solid" padding="lg">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-blue-500/20">
          <Clock className="w-5 h-5 text-blue-400" />
        </div>
        <div>
          <h3 className="text-white font-semibold">Yoklama Ayarları</h3>
          <p className="text-sm text-mtu-gray-400">Devamsızlık limitleri ve oturum ayarları</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Teorik Ders Devamsızlık Limiti (%)">
            <Input type="number" defaultValue="30" min="0" max="100" />
          </FormField>
          <FormField label="Uygulama Ders Devamsızlık Limiti (%)">
            <Input type="number" defaultValue="20" min="0" max="100" />
          </FormField>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Geç Kalma Toleransı (dakika)">
            <Input type="number" defaultValue="15" min="0" max="60" />
          </FormField>
          <FormField label="Oturum Otomatik Kapanma (dakika)">
            <Input type="number" defaultValue="90" min="30" max="180" />
          </FormField>
        </div>

        <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-yellow-500 font-medium text-sm mb-1">Uyarı</p>
              <p className="text-mtu-gray-300 text-sm">
                Bu değişiklikler tüm mevcut dersleri etkileyecektir. Yeni limitlere uymayan öğrenciler için uyarı gönderilecektir.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-white/10 flex justify-end">
        <Button variant="primary" onClick={handleSave}>Kaydet</Button>
      </div>
    </GlassCard>
  );
}
