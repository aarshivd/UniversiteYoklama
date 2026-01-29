'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { FileText, Plus, RefreshCw, Clock, CheckCircle, XCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';

// Local components
import ExcuseList from './components/ExcuseList';
import ExcuseDetailModal from './components/ExcuseDetailModal';

// Local hook and types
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

const filterOptions: { value: FilterStatus; label: string; icon: typeof Clock }[] = [
  { value: 'all', label: 'T\u00fcm\u00fc', icon: FileText },
  { value: 'Pending', label: 'Beklemede', icon: Clock },
  { value: 'Approved', label: 'Onayl\u0131', icon: CheckCircle },
  { value: 'Rejected', label: 'Reddedilen', icon: XCircle },
];

export default function MyExcuses() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedExcuse, setSelectedExcuse] = useState<StudentExcuse | null>(null);

  const {
    excuses,
    stats,
    filter,
    setFilter,
    isLoading,
    error,
    refetch,
  } = useStudentExcuses(user?.id);

  // Loading state
  if (isLoading && excuses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            Mazeretler y\u00fckleniyor...
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && excuses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Bir Hata Olu\u015ftu
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Tekrar Dene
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
      {/* Header */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white">
            Mazeretlerim
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {stats.total} mazeret kayd\u0131
          </p>
        </div>

        <Button
          variant="turquoise"
          onClick={() => navigate('/student/submit-excuse')}
        >
          <Plus className="w-4 h-4 mr-2" />
          Yeni Mazeret
        </Button>
      </motion.div>

      {/* Stats */}
      <motion.div variants={itemVariants}>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <GlassCard variant="light" padding="sm" className="text-center">
            <div className="text-2xl font-bold text-mtu-turquoise-400">{stats.total}</div>
            <div className="text-xs text-mtu-gray-400">Toplam</div>
          </GlassCard>
          <GlassCard variant="light" padding="sm" className="text-center bg-amber-500/10">
            <div className="text-2xl font-bold text-amber-400">{stats.pending}</div>
            <div className="text-xs text-mtu-gray-400">Beklemede</div>
          </GlassCard>
          <GlassCard variant="light" padding="sm" className="text-center bg-emerald-500/10">
            <div className="text-2xl font-bold text-emerald-400">{stats.approved}</div>
            <div className="text-xs text-mtu-gray-400">Onayl\u0131</div>
          </GlassCard>
          <GlassCard variant="light" padding="sm" className="text-center bg-red-500/10">
            <div className="text-2xl font-bold text-red-400">{stats.rejected}</div>
            <div className="text-xs text-mtu-gray-400">Reddedilen</div>
          </GlassCard>
        </div>
      </motion.div>

      {/* Filters */}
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
                  flex items-center gap-2
                  ${isActive
                    ? 'bg-mtu-turquoise-500/20 text-mtu-turquoise-400 border border-mtu-turquoise-500/30'
                    : 'bg-white/5 text-mtu-gray-400 border border-white/10 hover:bg-white/10'
                  }
                `}
              >
                <Icon className="w-4 h-4" />
                {option.label}
                {count > 0 && (
                  <Badge variant={isActive ? 'info' : 'default'} size="xs">
                    {count}
                  </Badge>
                )}
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      {/* Excuse List */}
      <motion.div variants={itemVariants}>
        <ExcuseList
          excuses={excuses}
          onSelect={setSelectedExcuse}
          isLoading={isLoading}
        />
      </motion.div>

      {/* Detail Modal */}
      <ExcuseDetailModal
        excuse={selectedExcuse}
        onClose={() => setSelectedExcuse(null)}
      />

      {/* Loading overlay */}
      {isLoading && excuses.length > 0 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="fixed bottom-4 right-4 px-4 py-2 rounded-full bg-mtu-turquoise-500 text-white text-sm flex items-center gap-2 shadow-lg"
        >
          <RefreshCw className="w-4 h-4 animate-spin" />
          G\u00fcncelleniyor...
        </motion.div>
      )}
    </motion.div>
  );
}
