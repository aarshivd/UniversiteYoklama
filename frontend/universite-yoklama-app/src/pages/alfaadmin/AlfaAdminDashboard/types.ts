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

export interface TrendDataPoint {
  date: string;
  attendance: number;
  sessions: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// CHART COLORS
// ─────────────────────────────────────────────────────────────────────────────

export const CHART_COLORS = {
  primary: '#12A7CD',
  secondary: '#262F59',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
  purple: '#8b5cf6',
  pink: '#ec4899',
};

export const ROLE_COLORS = {
  student: '#12A7CD',
  teacher: '#262F59',
  admin: '#22c55e',
  superAdmin: '#f59e0b',
  alfaAdmin: '#8b5cf6',
};
