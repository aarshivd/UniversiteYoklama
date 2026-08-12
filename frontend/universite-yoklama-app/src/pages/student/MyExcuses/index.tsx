'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { FileText, RefreshCw, Clock, CheckCircle, XCircle, BarChart3 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { useSelectedSemester } from '@/hooks/useSemesters';
import { ChartStatCard as StatCard, StatCardGrid } from '@/components/organisms/Charts';

import ExcuseList from './components/ExcuseList';
import ExcuseDetailModal from './components/ExcuseDetailModal';

import { useStudentExcuses } from './hooks/useStudentExcuses';
import type { StudentExcuse, FilterStatus } from './types';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const filterOptionsMeta: { value: FilterStatus; icon: typeof Clock; activeClass: string; badgeVariant: 'info' | 'warning' | 'success' | 'error' }[] = [
  { value: 'all', icon: FileText, activeClass: 'bg-mtu-navy-100 dark:bg-mtu-navy-500/20 text-mtu-navy-700 dark:text-mtu-navy-200 border-mtu-navy-300 dark:border-mtu-navy-500/30', badgeVariant: 'info' },
  { value: 'Pending', icon: Clock, activeClass: 'bg-mtu-gold-100 dark:bg-mtu-gold-500/20 text-mtu-gold-700 dark:text-mtu-gold-400 border-mtu-gold-300 dark:border-mtu-gold-500/30', badgeVariant: 'warning' },
  { value: 'Approved', icon: CheckCircle, activeClass: 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-700 dark:text-mtu-turquoise-400 border-mtu-turquoise-300 dark:border-mtu-turquoise-500/30', badgeVariant: 'success' },
  { value: 'Rejected', icon: XCircle, activeClass: 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20 text-mtu-orange-700 dark:text-mtu-orange-400 border-mtu-orange-300 dark:border-mtu-orange-500/30', badgeVariant: 'error' },
];

export default function MyExcuses() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { selectedSemesterId, setSelectedSemesterId } = useSelectedSemester();

  const [selectedExcuse, setSelectedExcuse] = useState<StudentExcuse | null>(null);

  const {
    excuses,
    stats,
    filter,
    setFilter,
    isLoading,
    error,
    refetch,
  } = useStudentExcuses(user?.id, selectedSemesterId);

  const filterLabels: Record<FilterStatus, string> = {
    all: t('excuse.all'),
    Pending: t('excuse.pending'),
    Approved: t('excuse.approvedShort'),
    Rejected: t('excuse.rejectedShort'),
  };

  const filterOptions = filterOptionsMeta.map(opt => ({ ...opt, label: filterLabels[opt.value] }));

  if (isLoading && excuses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {t('excuse.loading')}
          </p>
        </div>
      </div>
    );
  }

  if (error && excuses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-100 dark:bg-mtu-orange-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-mtu-orange-600 dark:text-mtu-orange-400" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            {t('dashboard.errorOccurred')}
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            {t('auth.retry')}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white">
            {t('excuse.myExcuses')}
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {t('excuse.totalExcuses', { count: String(stats.total) })}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <SemesterSelector
            value={selectedSemesterId}
            onChange={setSelectedSemesterId}
            showCurrentBadge
          />
          <Button
            variant="turquoise"
            onClick={() => navigate('/student/submit-excuse')}
          >
            <FileText className="w-4 h-4 mr-2" />
            {t('excuse.newExcuse')}
          </Button>
        </div>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <StatCardGrid columns={4}>
          <StatCard
            title={t('common.total')}
            value={stats.total}
            icon={BarChart3}
            iconColor="text-mtu-navy-600 dark:text-mtu-navy-300"
            iconBgColor="bg-mtu-navy-100 dark:bg-mtu-navy-500/20"
            size="sm"
          />
          <StatCard
            title={t('excuse.pending')}
            value={stats.pending}
            icon={Clock}
            iconColor="text-mtu-gold-600 dark:text-mtu-gold-400"
            iconBgColor="bg-mtu-gold-100 dark:bg-mtu-gold-500/20"
            size="sm"
          />
          <StatCard
            title={t('excuse.approvedShort')}
            value={stats.approved}
            icon={CheckCircle}
            iconColor="text-mtu-turquoise-600 dark:text-mtu-turquoise-400"
            iconBgColor="bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20"
            size="sm"
          />
          <StatCard
            title={t('excuse.rejectedShort')}
            value={stats.rejected}
            icon={XCircle}
            iconColor="text-mtu-orange-600 dark:text-mtu-orange-400"
            iconBgColor="bg-mtu-orange-100 dark:bg-mtu-orange-500/20"
            size="sm"
          />
        </StatCardGrid>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <div className="flex flex-wrap gap-2">
          {filterOptions.map((option) => {
            const isActive = filter === option.value;
            const Icon = option.icon;
            const count = option.value === 'all' ? stats.total :
                         option.value === 'Pending' ? stats.pending :
                         option.value === 'Approved' ? stats.approved :
                         stats.rejected;

            return (
              <motion.button
                key={option.value}
                onClick={() => setFilter(option.value)}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`
                  px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200
                  flex items-center gap-2 border
                  ${isActive
                    ? option.activeClass
                    : 'bg-white/60 dark:bg-white/5 text-mtu-gray-600 dark:text-mtu-gray-400 border-mtu-gray-200 dark:border-white/10 hover:bg-mtu-gray-50 dark:hover:bg-white/10'
                  }
                `}
              >
                <Icon className="w-4 h-4" />
                {option.label}
                {count > 0 && (
                  <Badge variant={isActive ? option.badgeVariant : 'default'} size="xs">
                    {count}
                  </Badge>
                )}
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <ExcuseList
          excuses={excuses}
          onSelect={setSelectedExcuse}
          isLoading={isLoading}
        />
      </motion.div>

      {}
      <ExcuseDetailModal
        excuse={selectedExcuse}
        onClose={() => setSelectedExcuse(null)}
      />

      {}
      {isLoading && excuses.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed bottom-4 right-4 px-4 py-2 rounded-full bg-mtu-turquoise-500 text-white text-sm flex items-center gap-2 shadow-lg"
        >
          <RefreshCw className="w-4 h-4 animate-spin" />
          {t('common.loading')}
        </motion.div>
      )}
    </motion.div>
  );
}

