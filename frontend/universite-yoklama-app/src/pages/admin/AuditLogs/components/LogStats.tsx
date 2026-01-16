'use client';

import { motion } from 'framer-motion';
import {
  Activity,
  Plus,
  Edit,
  Trash2,
  LogIn,
  Calendar,
} from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import type { AuditLogSummary } from '../types';

interface LogStatsProps {
  summary: AuditLogSummary;
}

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function LogStats({ summary }: LogStatsProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      <motion.div variants={itemVariants}>
        <StatCard
          title="Toplam Kayıt"
          value={summary.totalLogs}
          icon={<Activity className="w-5 h-5" />}
          variant="navy"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Bugün"
          value={summary.todayLogs}
          icon={<Calendar className="w-5 h-5" />}
          variant="turquoise"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Oluşturma"
          value={summary.createCount}
          icon={<Plus className="w-5 h-5" />}
          variant="navy"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Güncelleme"
          value={summary.updateCount}
          icon={<Edit className="w-5 h-5" />}
          variant="navy"
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Silme"
          value={summary.deleteCount}
          icon={<Trash2 className="w-5 h-5" />}
          variant={summary.deleteCount > 10 ? 'orange' : 'navy'}
        />
      </motion.div>

      <motion.div variants={itemVariants}>
        <StatCard
          title="Giriş"
          value={summary.loginCount}
          icon={<LogIn className="w-5 h-5" />}
          variant="navy"
        />
      </motion.div>
    </div>
  );
}
