'use client';

import { Clock } from 'lucide-react';
import { durationPresets } from '../types';

interface DurationSliderProps {
  value: number;
  onChange: (value: number) => void;
  error?: string;
}

export default function DurationSlider({
  value,
  onChange,
  error,
}: DurationSliderProps) {
  // Calculate slider percentage for gradient
  const percentage = ((value - 5) / (120 - 5)) * 100;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-mtu-gray-300">
          Geçerlilik Süresi
        </label>
        <div className="flex items-center gap-2 text-mtu-turquoise-400">
          <Clock className="w-4 h-4" />
          <span className="font-bold text-lg">{value} dk</span>
        </div>
      </div>

      {/* Quick presets */}
      <div className="flex flex-wrap gap-2">
        {durationPresets.map((preset) => (
          <button
            key={preset.value}
            type="button"
            onClick={() => onChange(preset.value)}
            className={`
              px-3 py-1.5 rounded-lg text-sm font-medium transition-all
              ${value === preset.value
                ? 'bg-mtu-turquoise-500 text-white'
                : 'bg-white/5 text-mtu-gray-400 hover:bg-white/10 border border-white/10'
              }
            `}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Custom slider */}
      <div className="pt-2">
        <div className="relative">
          {/* Track background */}
          <div className="absolute inset-0 h-2 top-1/2 -translate-y-1/2 rounded-full bg-white/10" />

          {/* Track fill */}
          <div
            className="absolute h-2 top-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-mtu-turquoise-500 to-mtu-turquoise-400"
            style={{ width: `${percentage}%` }}
          />

          {/* Input range */}
          <input
            type="range"
            min={5}
            max={120}
            step={5}
            value={value}
            onChange={(e) => onChange(parseInt(e.target.value, 10))}
            className="
              relative w-full h-2 bg-transparent appearance-none cursor-pointer z-10
              [&::-webkit-slider-thumb]:appearance-none
              [&::-webkit-slider-thumb]:w-5
              [&::-webkit-slider-thumb]:h-5
              [&::-webkit-slider-thumb]:rounded-full
              [&::-webkit-slider-thumb]:bg-white
              [&::-webkit-slider-thumb]:border-2
              [&::-webkit-slider-thumb]:border-mtu-turquoise-500
              [&::-webkit-slider-thumb]:shadow-lg
              [&::-webkit-slider-thumb]:cursor-pointer
              [&::-webkit-slider-thumb]:transition-transform
              [&::-webkit-slider-thumb]:hover:scale-110
              [&::-moz-range-thumb]:w-5
              [&::-moz-range-thumb]:h-5
              [&::-moz-range-thumb]:rounded-full
              [&::-moz-range-thumb]:bg-white
              [&::-moz-range-thumb]:border-2
              [&::-moz-range-thumb]:border-mtu-turquoise-500
              [&::-moz-range-thumb]:cursor-pointer
            "
          />
        </div>

        {/* Min/Max labels */}
        <div className="flex justify-between mt-2 text-xs text-mtu-gray-500">
          <span>5 dk</span>
          <span>120 dk</span>
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-400">{error}</p>
      )}

      {/* Info text */}
      <p className="text-xs text-mtu-gray-500">
        QR kod bu süre boyunca geçerli olacaktır. Süre dolduğunda yoklama otomatik kapanır.
      </p>
    </div>
  );
}
