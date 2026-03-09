'use client';

import { motion } from 'framer-motion';
import {
  Activity,
  Calendar,
  CheckCircle,
  XCircle,
  BookOpen,
  ClipboardList,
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
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      <motion.div variants={itemVariants}>
        <StatCard
          title="Toplam Kayıt"
          value={summary.totalLogs.toLocaleString('tr-TR')}
          subtitle="Tüm zamanlar"
          icon={Activity}
          variant="navy"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Bugün"
          value={summary.todayLogs.toLocaleString('tr-TR')}
          subtitle="Son 24 saat"
          icon={Calendar}
          variant="turquoise"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Başarılı"
          value={summary.successCount.toLocaleString('tr-TR')}
          subtitle="Tamamlanan işlemler"
          icon={CheckCircle}
          variant="success"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Başarısız"
          value={summary.failureCount.toLocaleString('tr-TR')}
          subtitle="Hatalı işlemler"
          icon={XCircle}
          variant="danger"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Ders İşlemleri"
          value={summary.courseActions.toLocaleString('tr-TR')}
          subtitle="Ders yönetimi"
          icon={BookOpen}
          variant="gold"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Yoklama İşlemleri"
          value={summary.attendanceActions.toLocaleString('tr-TR')}
          subtitle="Oturum & yoklama"
          icon={ClipboardList}
          variant="orange"
        />
      </motion.div>
    </div>
  );
}
