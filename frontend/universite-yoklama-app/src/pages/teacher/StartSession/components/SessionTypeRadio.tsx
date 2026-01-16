'use client';

import { BookOpen, Beaker } from 'lucide-react';
import type { SessionType } from '../types';
import { sessionTypeConfig } from '../types';

interface SessionTypeRadioProps {
  value: SessionType;
  onChange: (value: SessionType) => void;
  error?: string;
}

const icons = {
  book: BookOpen,
  beaker: Beaker,
};

export default function SessionTypeRadio({
  value,
  onChange,
  error,
}: SessionTypeRadioProps) {
  const sessionTypes: SessionType[] = ['Theoretical', 'Practical'];

  return (
    <div className="space-y-3">
      <label className="block text-sm font-medium text-mtu-gray-300">
        Oturum Tipi <span className="text-red-400">*</span>
      </label>

      <div className="grid grid-cols-2 gap-3">
        {sessionTypes.map((type) => {
          const config = sessionTypeConfig[type];
          const Icon = icons[config.icon];
          const isSelected = value === type;

          return (
            <button
              key={type}
              type="button"
              onClick={() => onChange(type)}
              className={`
                relative p-4 rounded-xl border-2 transition-all duration-200
                text-left
                ${isSelected
                  ? `${config.bgColor} ${config.borderColor}`
                  : 'bg-white/5 border-white/10 hover:border-white/20'
                }
              `}
            >
              {/* Radio indicator */}
              <div className={`
                absolute top-3 right-3 w-5 h-5 rounded-full border-2
                flex items-center justify-center transition-all
                ${isSelected
                  ? `${config.borderColor.replace('border-', 'border-')} ${config.color}`
                  : 'border-white/30'
                }
              `}>
                {isSelected && (
                  <div className={`w-2.5 h-2.5 rounded-full ${config.bgColor.replace('/20', '')}`} />
                )}
              </div>

              {/* Content */}
              <div className="flex items-start gap-3">
                <div className={`
                  w-10 h-10 rounded-lg flex items-center justify-center
                  ${isSelected ? config.bgColor : 'bg-white/10'}
                `}>
                  <Icon className={`w-5 h-5 ${isSelected ? config.color : 'text-mtu-gray-400'}`} />
                </div>
                <div>
                  <h4 className={`font-semibold ${isSelected ? config.color : 'text-white'}`}>
                    {config.label}
                  </h4>
                  <p className="text-xs text-mtu-gray-400 mt-0.5">
                    {config.description}
                  </p>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {error && (
        <p className="text-sm text-red-400">{error}</p>
      )}
    </div>
  );
}
