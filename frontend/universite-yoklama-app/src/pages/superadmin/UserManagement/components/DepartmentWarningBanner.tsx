'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// DEPARTMENT WARNING BANNER
// Glassmorphism banner showing departments without advisor
// ═══════════════════════════════════════════════════════════════════════════════

import { Building2 } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import type { DepartmentOption } from '../types';

interface DepartmentWarningBannerProps {
  departments: DepartmentOption[];
}

export default function DepartmentWarningBanner({
  departments,
}: DepartmentWarningBannerProps) {
  if (departments.length === 0) return null;

  const displayNames = departments.slice(0, 3).map((d) => d.name).join(', ');
  const remaining = departments.length > 3 ? ` ve ${departments.length - 3} bölüm daha` : '';

  return (
    <GlassCard variant="light" padding="sm" className="border-l-4 border-l-mtu-gold-500">
      <div className="flex items-start gap-3 p-1">
        <div className="w-10 h-10 rounded-lg bg-mtu-gold-100/80 dark:bg-mtu-gold-800/30 flex items-center justify-center shrink-0 backdrop-blur-sm border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
          <Building2 className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400" />
        </div>
        <div>
          <h3 className="font-semibold text-mtu-gold-800 dark:text-mtu-gold-200 text-sm">
            Boş Pozisyonlar
          </h3>
          <p className="text-sm text-mtu-gold-700 dark:text-mtu-gold-300 mt-0.5">
            <strong>{departments.length} bölüm</strong> danışman ataması bekliyor: {displayNames}{remaining}
          </p>
        </div>
      </div>
    </GlassCard>
  );
}
