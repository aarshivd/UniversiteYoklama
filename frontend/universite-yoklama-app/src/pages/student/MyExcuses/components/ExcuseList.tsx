'use client';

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

export default function ExcuseList({ excuses, onSelect, isLoading }: Readonly<ExcuseListProps>) {
  // Skeleton loading state
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="p-4 rounded-xl bg-white/5 border border-white/10 animate-pulse"
          >
            <div className="flex items-start gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-white/10" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-3/4 bg-white/10 rounded" />
                <div className="h-3 w-1/2 bg-white/10 rounded" />
              </div>
            </div>
            <div className="space-y-2">
              <div className="h-3 w-full bg-white/10 rounded" />
              <div className="h-3 w-2/3 bg-white/10 rounded" />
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
        title="Mazeret Bulunamadı"
        description="Seçilen kriterlere uygun mazeret kaydı bulunmuyor."
      />
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-1 md:grid-cols-2 gap-4"
    >
      {excuses.map((excuse) => (
        <motion.div key={excuse.id} variants={itemVariants}>
          <ExcuseCard excuse={excuse} onClick={() => onSelect(excuse)} />
        </motion.div>
      ))}
    </motion.div>
  );
}
