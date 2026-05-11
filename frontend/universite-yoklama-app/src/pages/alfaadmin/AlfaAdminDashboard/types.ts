
import type { LucideIcon } from 'lucide-react';


export interface StatCardConfig {
  title: string;
  value: number | string;
  icon: LucideIcon;
  variant?: 'default' | 'navy' | 'turquoise' | 'gold' | 'orange' | 'gradient';
  change?: number;
  changeType?: 'increase' | 'decrease' | 'neutral';
  subtitle?: string;
}


export interface RoleDistributionData {
  name: string;
  value: number;
  color: string;
  percentage: number;
}


export const ROLE_COLORS = {
  student: '#12A7CD',
  teacher: '#262F59',
  admin: '#10b981',
  superAdmin: '#EF7F1A',
  alfaAdmin: '#B99C71',
};


export interface UnifiedStatItem {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  iconColor: string;
  subtitle: string;
}


