'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { motion } from 'framer-motion';
import { FileText } from 'lucide-react';
import { EmptyState } from '@/components/molecules/EmptyState';
import ExcuseCard from './ExcuseCard';
import type { StudentExcuse } from '../types';

interface ExcuseListProps {
  excuses: StudentExcuse[];
  onSelect: (excuse: StudentExcuse) => void;
  isLoading?: boolean;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

const skeletonColors = [
  'bg-mtu-gold-100/60 dark:bg-mtu-gold-500/10',
  'bg-mtu-turquoise-100/60 dark:bg-mtu-turquoise-500/10',
  'bg-mtu-orange-100/60 dark:bg-mtu-orange-500/10',
  'bg-mtu-navy-100/60 dark:bg-mtu-navy-500/10',
];

export default function ExcuseList({ excuses, onSelect, isLoading }: Readonly<ExcuseListProps>) {
  const { t } = useTranslation();

  // Skeleton loading state
  if (isLoading) {
  
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`p-5 rounded-xl ${skeletonColors[i]} border border-mtu-gray-200/50 dark:border-white/10 animate-pulse border-l-4 border-l-mtu-gray-300 dark:border-l-white/20`}
          >
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-mtu-gray-200/80 dark:bg-white/10" />
              <div className="flex-1 space-y-2">
                <div className="flex gap-2">
                  <div className="h-5 w-16 bg-mtu-gray-200/80 dark:bg-white/10 rounded-full" />
                  <div className="h-5 w-20 bg-mtu-gray-200/80 dark:bg-white/10 rounded-full" />
                </div>
                <div className="h-4 w-3/4 bg-mtu-gray-200/80 dark:bg-white/10 rounded" />
                <div className="h-3 w-1/2 bg-mtu-gray-200/80 dark:bg-white/10 rounded" />
                <div className="h-3 w-full bg-mtu-gray-200/80 dark:bg-white/10 rounded" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (excuses.length === 0) {
  
    return (
      <EmptyState
        icon={FileText}
        title={t('excuse.notFound')}
        description={t('excuse.notFoundDesc')}
      />
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className={`grid gap-4 ${excuses.length === 1 ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}
    >
      {excuses.map((excuse, idx) => (
        <motion.div key={excuse.id} variants={itemVariants}>
          <ExcuseCard excuse={excuse} index={idx + 1} onClick={() => onSelect(excuse)} />
        </motion.div>
      ))}
    </motion.div>
  );
}
