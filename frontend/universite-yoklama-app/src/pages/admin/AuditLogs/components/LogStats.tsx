'use client';

import { motion } from 'framer-motion';
import {
  Activity,
  Calendar,
  CheckCircle,
  XCircle,
  Smartphone,
  LogIn,
} from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import type { AuditLogSummary } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// PROPS INTERFACE
// ═══════════════════════════════════════════════════════════════════════════════

interface LogStatsProps {
  summary: AuditLogSummary;
}

// ═══════════════════════════════════════════════════════════════════════════════
// ANIMATION VARIANTS
// ═══════════════════════════════════════════════════════════════════════════════

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export default function LogStats({ summary }: Readonly<LogStatsProps>) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      <motion.div variants={itemVariants}>
        <StatCard
          title="Toplam Kayıt"
          value={summary.totalLogs}
          icon={Activity}
          variant="navy"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Bugün"
          value={summary.todayLogs}
          icon={Calendar}
          variant="turquoise"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Başarılı"
          value={summary.successCount}
          icon={CheckCircle}
          variant="navy"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Başarısız"
          value={summary.failureCount}
          icon={XCircle}
          variant={summary.failureCount > 10 ? 'orange' : 'navy'}
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Cihaz Kaydı"
          value={summary.deviceRegistrations}
          icon={Smartphone}
          variant="navy"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Giriş Denemesi"
          value={summary.loginAttempts}
          icon={LogIn}
          variant="navy"
        />
      </motion.div>
    </div>
  );
}
