'use client';


import { motion } from 'framer-motion';
import { AlertTriangle, AlertCircle, AlertOctagon, Info, Users } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import type { StudentAtRiskDetail } from '@/types/report.types';
import { RISK_COLORS, RISK_LABELS } from '../types';
import type { RiskLevel } from '@/types/report.types';

interface RiskAnalysisPanelProps {
  riskBreakdown: {
    total: number;
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  studentsAtRisk: StudentAtRiskDetail[];
  isLoading?: boolean;
}

const riskBgMap: Record<RiskLevel, string> = {
  Critical: 'bg-red-50/80 border border-red-200/40 dark:bg-red-500/10 dark:border-red-500/20',
  High: 'bg-mtu-orange-50/80 border border-mtu-orange-200/40 dark:bg-mtu-orange-500/10 dark:border-mtu-orange-500/20',
  Medium: 'bg-mtu-gold-50/80 border border-mtu-gold-200/40 dark:bg-mtu-gold-500/10 dark:border-mtu-gold-500/20',
  Low: 'bg-emerald-50/80 border border-emerald-200/40 dark:bg-emerald-500/10 dark:border-emerald-500/20',
  Warning: 'bg-mtu-gold-50/80 border border-mtu-gold-200/40 dark:bg-mtu-gold-500/10 dark:border-mtu-gold-500/20',
  Exceeded: 'bg-red-50/80 border border-red-200/40 dark:bg-red-500/10 dark:border-red-500/20',
};

const getRiskConfig = (t: (key: string) => string): { level: RiskLevel; icon: typeof AlertTriangle; label: string; color: string }[] => [
  { level: 'Critical', icon: AlertOctagon, label: t('admin.riskCritical'), color: RISK_COLORS.Critical },
  { level: 'High', icon: AlertTriangle, label: t('admin.riskHigh'), color: RISK_COLORS.High },
  { level: 'Medium', icon: AlertCircle, label: t('admin.riskMedium'), color: RISK_COLORS.Medium },
  { level: 'Low', icon: Info, label: t('admin.riskLow'), color: RISK_COLORS.Low },
];

// Helper function to get risk count by level
const getRiskCount = (
  level: RiskLevel,
  breakdown: { critical: number; high: number; medium: number; low: number }
): number => {
  
  const countMap: Record<RiskLevel, number> = {
    Critical: breakdown.critical,
    High: breakdown.high,
    Medium: breakdown.medium,
    Low: breakdown.low,
    Warning: 0,
    Exceeded: 0,
  };
  return countMap[level];
};

// Helper function to get attendance color based on rate
const getAttendanceRateColor = (rate: number): string => {
  
  if (rate >= 70) return RISK_COLORS.Low;
  if (rate >= 50) return RISK_COLORS.Medium;
  return RISK_COLORS.Critical;
};

export default function RiskAnalysisPanel({
  riskBreakdown,
  studentsAtRisk,
  isLoading,
}: RiskAnalysisPanelProps) {
  const { t } = useTranslation();
  const riskConfig = getRiskConfig(t);

  const getRiskBadgeVariant = (level: RiskLevel) => {

    switch (level) {
      case 'Critical':
        return 'error';
      case 'High':
        return 'warning';
      case 'Medium':
        return 'default';
      case 'Low':
        return 'success';
      default:
        return 'default';
    }
  };

  if (isLoading) {
    return (
      <GlassCard variant="light" padding="md">
        <div className="animate-pulse">
          <div className="h-6 bg-mtu-navy-100/50 dark:bg-white/10 rounded w-40 mb-4" />
          <div className="grid grid-cols-4 gap-4 mb-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-20 bg-mtu-navy-50/30 dark:bg-white/5 rounded" />
            ))}
          </div>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-16 bg-mtu-navy-50/30 dark:bg-white/5 rounded" />
            ))}
          </div>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="light" padding="md">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-mtu-orange-100 dark:bg-mtu-orange-500/20 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20">
            <AlertTriangle className="w-5 h-5 text-mtu-orange-600 dark:text-mtu-orange-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">{t('admin.riskAnalysis')}</h3>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              {t('admin.studentsAtRiskCount', { count: riskBreakdown.total })}
            </p>
          </div>
        </div>
      </div>

      {/* Risk Breakdown Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {riskConfig.map(({ level, icon: Icon, label, color }) => {

          const count = getRiskCount(level, riskBreakdown);
          const percentage =
            riskBreakdown.total > 0
              ? Math.round((count / riskBreakdown.total) * 100)
              : 0;

          return (
            <motion.div
              key={level}
              whileHover={{ scale: 1.02 }}
              className={`p-4 rounded-xl ${riskBgMap[level]}`}
            >
              <div className="flex items-center gap-2 mb-2">
                <Icon className="w-4 h-4" style={{ color }} />
                <span className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{label}</span>
              </div>
              <div className="flex items-end justify-between">
                <span className="text-2xl font-bold text-mtu-navy-900 dark:text-white">{count || 0}</span>
                <span className="text-xs text-mtu-gray-500">%{isNaN(percentage) ? 0 : percentage}</span>
              </div>
              {/* Mini progress bar */}
              <div className="mt-2 h-1 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${percentage}%` }}
                  transition={{ duration: 0.5, delay: 0.2 }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Risk Distribution Visual */}
      {riskBreakdown.total > 0 && (
        <div className="mb-6 p-4 rounded-xl bg-mtu-navy-50/50 dark:bg-white/5">
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 mb-3">{t('admin.riskDistribution')}</p>
          <div className="flex h-4 rounded-full overflow-hidden">
            {riskConfig
              .filter(({ level }) => getRiskCount(level, riskBreakdown) > 0)
              .map(({ level, color }) => {
  
                const count = getRiskCount(level, riskBreakdown);
                const percentage = (count / riskBreakdown.total) * 100;

                return (
                  <motion.div
                    key={level}
                    className="h-full"
                    style={{ backgroundColor: color, width: `${percentage}%` }}
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    transition={{ duration: 0.5 }}
                  />
                );
              })}
          </div>
        </div>
      )}

      {/* Top Risk Students */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm font-medium text-mtu-navy-900 dark:text-white">{t('admin.topAtRiskStudents')}</p>
          <Button variant="ghost" size="sm" className="text-mtu-turquoise-400">
            {t('admin.viewAll')}
          </Button>
        </div>

        {studentsAtRisk.length > 0 ? (
          <div className="space-y-3">
            {studentsAtRisk.slice(0, 5).map((student, index) => (
              <motion.div
                key={student.studentId}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex items-center gap-3 p-3 rounded-lg bg-mtu-navy-50/50 dark:bg-white/5 hover:bg-mtu-navy-100/50 dark:hover:bg-white/10 transition-colors"
              >
                {/* Avatar */}
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-mtu-turquoise-400 to-mtu-turquoise-600 flex items-center justify-center text-white font-medium shadow-sm">
                  {student.studentName.charAt(0)}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="text-mtu-navy-900 dark:text-white font-medium truncate">{student.studentName}</p>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                    {student.studentNumber} • {student.courseName}
                  </p>
                </div>

                {/* Attendance */}
                <div className="text-right">
                  <ProgressRing
                    value={student.attendanceRate ?? 0}
                    size={40}
                    strokeWidth={3}
                    color={getAttendanceRateColor(student.attendanceRate ?? 0)}
                  />
                </div>

                {/* Risk Badge */}
                <Badge
                  variant={getRiskBadgeVariant(student.riskLevel)}
                  size="sm"
                >
                  {RISK_LABELS[student.riskLevel]}
                </Badge>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Users className="w-10 h-10 text-mtu-gray-500 mb-3" />
            <p className="text-mtu-gray-500 dark:text-mtu-gray-400">{t('admin.noStudentsAtRisk')}</p>
          </div>
        )}
      </div>
    </GlassCard>
  );
}
