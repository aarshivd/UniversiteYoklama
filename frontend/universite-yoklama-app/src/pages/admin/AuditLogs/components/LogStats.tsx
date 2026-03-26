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

const formatCompactNumber = (num: number) => {
  
  if (num >= 10000) {
    return new Intl.NumberFormat('tr-TR', { notation: 'compact', compactDisplay: 'short' }).format(num);
  }
  return num.toLocaleString('tr-TR');
};

export default function LogStats({ summary }: Readonly<LogStatsProps>) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      <motion.div variants={itemVariants}>
        <StatCard
          title="Toplam Kayıt"
          value={formatCompactNumber(summary.totalLogs)}
          subtitle="Tüm zamanlar"
          icon={Activity}
          variant="navy"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Bugün"
          value={formatCompactNumber(summary.todayLogs)}
          subtitle="Son 24 saat"
          icon={Calendar}
          variant="turquoise"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Başarılı"
          value={formatCompactNumber(summary.successCount)}
          subtitle="Tamamlanan işlemler"
          icon={CheckCircle}
          variant="success"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Başarısız"
          value={formatCompactNumber(summary.failureCount)}
          subtitle="Hatalı işlemler"
          icon={XCircle}
          variant="danger"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Ders İşlemleri"
          value={formatCompactNumber(summary.courseActions)}
          subtitle="Ders yönetimi"
          icon={BookOpen}
          variant="gold"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Yoklama İşlemleri"
          value={formatCompactNumber(summary.attendanceActions)}
          subtitle="Oturum & yoklama"
          icon={ClipboardList}
          variant="orange"
        />
      </motion.div>
    </div>
  );
}
