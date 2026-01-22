'use client';

import { useMemo } from 'react';
import { BookOpen, Beaker } from 'lucide-react';
import { RadioGroup, type RadioOption } from '@/components/atoms/RadioGroup';
import type { SessionType } from '../types';
import { sessionTypeConfig } from '../types';

interface SessionTypeRadioProps {
  readonly value: SessionType;
  readonly onChange: (value: SessionType) => void;
  readonly error?: string;
}

export default function SessionTypeRadio({
  value,
  onChange,
  error,
}: Readonly<SessionTypeRadioProps>) {
  // Convert session types to RadioOption format
  const options: RadioOption[] = useMemo(() => [
    {
      value: 'Theoretical',
      label: sessionTypeConfig.Theoretical.label,
      description: sessionTypeConfig.Theoretical.description,
      icon: BookOpen,
    },
    {
      value: 'Practical',
      label: sessionTypeConfig.Practical.label,
      description: sessionTypeConfig.Practical.description,
      icon: Beaker,
    },
  ], []);

  const handleChange = (newValue: string | number) => {
    onChange(newValue as SessionType);
  };

  return (
    <RadioGroup
      options={options}
      value={value}
      onChange={handleChange}
      label="Oturum Tipi"
      error={error}
      variant="glass-cards"
      orientation="horizontal"
      glow
      animated
    />
  );
}
