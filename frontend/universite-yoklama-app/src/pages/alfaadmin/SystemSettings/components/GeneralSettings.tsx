'use client';

import { Settings, Building, Calendar } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Button } from '@/components/atoms/Button';
import { toast } from '@/components/molecules/Toast';

const SEMESTER_OPTIONS = [
  { value: 'fall', label: 'Güz Dönemi' },
  { value: 'spring', label: 'Bahar Dönemi' },
  { value: 'summer', label: 'Yaz Dönemi' },
];

export default function GeneralSettings() {
  const handleSave = () => {
    toast.success('Genel ayarlar kaydedildi');
  };

  return (
    <GlassCard variant="solid" padding="lg">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
          <Settings className="w-5 h-5 text-mtu-turquoise-400" />
        </div>
        <div>
          <h3 className="text-white font-semibold">Genel Ayarlar</h3>
          <p className="text-sm text-mtu-gray-400">Üniversite temel bilgileri</p>
        </div>
      </div>

      <div className="space-y-4">
        <FormField label="Üniversite Adı">
          <Input defaultValue="Malatya Turgut Özal Üniversitesi" placeholder="Üniversite adı" />
        </FormField>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField label="Akademik Yıl">
            <Input defaultValue="2024-2025" placeholder="Örn: 2024-2025" />
          </FormField>
          <FormField label="Dönem">
            <Select value="fall" onChange={() => {}} options={SEMESTER_OPTIONS} />
          </FormField>
        </div>

        <FormField label="Zaman Dilimi">
          <Select value="Europe/Istanbul" onChange={() => {}} options={[{ value: 'Europe/Istanbul', label: 'Türkiye (UTC+3)' }]} />
        </FormField>
      </div>

      <div className="mt-6 pt-4 border-t border-white/10 flex justify-end">
        <Button variant="primary" onClick={handleSave}>Kaydet</Button>
      </div>
    </GlassCard>
  );
}
