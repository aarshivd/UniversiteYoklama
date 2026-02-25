'use client';

import { Button } from '@/components/atoms/Button';
import { Slider } from '@/components/atoms/Slider';
import { durationPresets } from '../types';

interface DurationSliderProps {
  readonly value: number;
  readonly onChange: (value: number) => void;
  readonly error?: string;
}

export default function DurationSlider({
  value,
  onChange,
  error,
}: Readonly<DurationSliderProps>) {
  return (
    <div className="space-y-4">
      {/* Quick presets */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Hızlı süre seçenekleri">
        {durationPresets.map((preset) => (
          <Button
            key={preset.value}
            type="button"
            variant={value === preset.value ? 'turquoise' : 'outline'}
            size="sm"
            onClick={() => onChange(preset.value)}
            aria-pressed={value === preset.value ? 'true' : 'false'}
          >
            {preset.label}
          </Button>
        ))}
      </div>

      {/* Slider with integrated label and value display */}
      <Slider
        id="duration-slider"
        value={value}
        onChange={onChange}
        min={5}
        max={120}
        step={5}
        label="Geçerlilik Süresi"
        valueSuffix=" dk"
        variant="glass"
        size="lg"
        showValue
        showTooltip
        error={error}
        hint="QR kod bu süre boyunca geçerli olacaktır. Süre dolduğunda yoklama otomatik kapanır."
      />
    </div>
  );
}
