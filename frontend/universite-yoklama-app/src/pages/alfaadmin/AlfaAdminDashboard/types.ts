// ═══════════════════════════════════════════════════════════════════════════════
// ALFAADMIN DASHBOARD TYPES
// Types for AlfaAdmin dashboard components
// ═══════════════════════════════════════════════════════════════════════════════

import type { LucideIcon } from 'lucide-react';

// ─────────────────────────────────────────────────────────────────────────────
// STAT CARD CONFIG
// ─────────────────────────────────────────────────────────────────────────────

export interface StatCardConfig {
  title: string;
  value: number | string;
  icon: LucideIcon;
  variant?: 'default' | 'navy' | 'turquoise' | 'gold' | 'orange' | 'gradient';
  change?: number;
  changeType?: 'increase' | 'decrease' | 'neutral';
  subtitle?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// CHART DATA
// ─────────────────────────────────────────────────────────────────────────────

export interface RoleDistributionData {
  name: string;
  value: number;
  color: string;
  percentage: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// ROLE COLORS
// ─────────────────────────────────────────────────────────────────────────────

export const ROLE_COLORS = {
  student: '#12A7CD',
  teacher: '#262F59',
  admin: '#10b981',
  superAdmin: '#EF7F1A',
  alfaAdmin: '#B99C71',
};

// ─────────────────────────────────────────────────────────────────────────────
// UNIFIED STAT ITEM (for embedded gradient stats)
// ─────────────────────────────────────────────────────────────────────────────

export interface UnifiedStatItem {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  subtitle: string;
}

