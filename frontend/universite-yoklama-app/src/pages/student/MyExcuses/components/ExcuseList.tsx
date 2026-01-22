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
  if (excuses.length === 0) {
    return (
      <EmptyState
        icon={FileText}
        title="Mazeret Bulunamad\u0131"
        description="Se\u00e7ilen kriterlere uygun mazeret kayd\u0131 bulunmuyor."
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
