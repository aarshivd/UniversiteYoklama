'use client';


import { useState } from 'react';
import { Controller, useWatch } from 'react-hook-form';
import type { Control, UseFormSetValue } from 'react-hook-form';
import { Input } from '@/components/atoms/Input';
import { RadioGroup } from '@/components/atoms/RadioGroup';
import { Hash, Percent } from 'lucide-react';

interface AbsenceLimitInputProps {
  label: string;
  countFieldName: string;
  percentageFieldName: string;
  control: Control<any>;
  setValue: UseFormSetValue<any>;
  sessionCount: number; // Haftalık oturum sayısı
  weeksPerSemester?: number; // Dönem hafta sayısı (varsayılan: 14)
}

export function AbsenceLimitInput({
  label,
  countFieldName,
  percentageFieldName,
  control,
  setValue,
  sessionCount,
  weeksPerSemester = 14,
}: AbsenceLimitInputProps) {
  // İzlenen değerler
  const countValue = useWatch({ control, name: countFieldName });
  const percentageValue = useWatch({ control, name: percentageFieldName });

  // İlk açılışta hangi modun verisi doluysa o modda başla
  const [mode, setMode] = useState<'count' | 'percentage'>(() =>
    percentageValue != null ? 'percentage' : 'count'
  );

  // Toplam oturum sayısı
  const totalSessions = sessionCount * weeksPerSemester;

  // Mod seçenekleri
  const modeOptions = [
    { value: 'count', label: 'Sayısal', icon: <Hash className="w-4 h-4" /> },
    { value: 'percentage', label: 'Yüzdelik', icon: <Percent className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-3">
      {/* Başlık ve mod seçici */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <span className="text-sm font-medium text-mtu-gray-600 dark:text-mtu-gray-300">{label}</span>
        <RadioGroup
          value={mode}
          onChange={(val) => {
  
            const newMode = val as 'count' | 'percentage';
            setMode(newMode);
            // Diğer modun değerini temizle
            if (newMode === 'count') {
              setValue(percentageFieldName, null);
            } else {
              setValue(countFieldName, null);
            }
          }}
          options={modeOptions}
          variant="glass-buttons"
          orientation="horizontal"
          size="sm"
          animated={false}
        />
      </div>

      {/* Sayısal input */}
      {mode === 'count' && (
        <Controller
          name={countFieldName}
          control={control}
          render={({ field }) => (
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <Input
                  variant="glass-light"
                  type="number"
                  min={0}
                  max={totalSessions}
                  value={field.value ?? ''}
                  onChange={(e) =>
                    field.onChange(e.target.value ? parseInt(e.target.value, 10) : null)
                  }
                  placeholder="Örn: 4"
                />
              </div>
              <span className="text-mtu-gray-500 dark:text-mtu-gray-400 text-sm whitespace-nowrap">
                / {totalSessions} oturum
              </span>
            </div>
          )}
        />
      )}

      {/* Yüzdelik input */}
      {mode === 'percentage' && (
        <Controller
          name={percentageFieldName}
          control={control}
          render={({ field }) => (
            <div className="flex items-center gap-3">
              <div className="flex-1 flex items-center gap-2">
                <Input
                  variant="glass-light"
                  type="number"
                  min={0}
                  max={100}
                  value={field.value ?? ''}
                  onChange={(e) =>
                    field.onChange(e.target.value ? parseInt(e.target.value, 10) : null)
                  }
                  placeholder="Örn: 30"
                />
                <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-lg font-medium">%</span>
              </div>
              {field.value != null && field.value > 0 && (
                <span className="text-mtu-gray-500 text-sm whitespace-nowrap">
                  ≈ {Math.ceil(totalSessions * field.value / 100)} oturum
                </span>
              )}
            </div>
          )}
        />
      )}

      {/* Bilgi notu */}
      <p className="text-xs text-mtu-gray-500">
        {mode === 'count'
          ? `Öğrenci en fazla ${countValue ?? '?'} oturum devamsız yapabilir.`
          : `Toplam ${totalSessions} oturumun %${percentageValue ?? '?'}'sine kadar devamsızlık yapılabilir.`
        }
      </p>
    </div>
  );
}

export default AbsenceLimitInput;
