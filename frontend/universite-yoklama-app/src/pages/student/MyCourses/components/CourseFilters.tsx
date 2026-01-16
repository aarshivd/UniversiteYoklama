'use client';

import { motion } from 'framer-motion';
import { Filter } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import type { FilterStatus } from '../types';

interface CourseFiltersProps {
  value: FilterStatus;
  onChange: (value: FilterStatus) => void;
  counts?: {
    all: number;
    active: number;
    atRisk: number;
  };
}

const filters: { value: FilterStatus; label: string; variant: 'default' | 'success' | 'warning' }[] = [
  { value: 'all', label: 'T\u00fcm\u00fc', variant: 'default' },
  { value: 'active', label: 'Aktif', variant: 'success' },
  { value: 'at-risk', label: 'Riskli', variant: 'warning' },
];

export default function CourseFilters({ value, onChange, counts }: CourseFiltersProps) {
  return (
    <div className="flex items-center gap-2">
      <Filter className="w-4 h-4 text-mtu-gray-400" />
      <div className="flex gap-2">
        {filters.map((filter) => {
          const isActive = value === filter.value;
          const count = counts?.[filter.value === 'at-risk' ? 'atRisk' : filter.value];

          return (
            <motion.button
              key={filter.value}
              onClick={() => onChange(filter.value)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`
                px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                flex items-center gap-2
                ${isActive
                  ? 'bg-mtu-turquoise-500/20 text-mtu-turquoise-400 border border-mtu-turquoise-500/30'
                  : 'bg-white/5 text-mtu-gray-400 border border-white/10 hover:bg-white/10'
                }
              `}
            >
              {filter.label}
              {count !== undefined && count > 0 && (
                <Badge
                  variant={isActive ? 'info' : 'soft'}
                  size="sm"
                  className="ml-1"
                >
                  {count}
                </Badge>
              )}
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
