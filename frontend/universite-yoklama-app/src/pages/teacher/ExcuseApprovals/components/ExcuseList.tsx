'use client';

import { FileQuestion } from 'lucide-react';
import ExcuseCard from './ExcuseCard';
import type { ExcuseRequest } from '../types';

interface ExcuseListProps {
  excuses: ExcuseRequest[];
  onReview: (excuse: ExcuseRequest) => void;
  isLoading: boolean;
}

export default function ExcuseList({
  excuses,
  onReview,
  isLoading,
}: ExcuseListProps) {
  if (isLoading) {
    return (
      <div className="space-y-3">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="h-28 rounded-xl bg-white/5 border border-white/10 animate-pulse"
          />
        ))}
      </div>
    );
  }

  if (excuses.length === 0) {
    return (
      <div className="text-center py-12">
        <FileQuestion className="w-12 h-12 text-mtu-gray-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-white mb-2">Mazeret Bulunamadı</h3>
        <p className="text-mtu-gray-400">
          Seçili kriterlere uygun mazeret talebi bulunmuyor
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {excuses.map((excuse, index) => (
        <ExcuseCard
          key={excuse.id}
          excuse={excuse}
          onReview={onReview}
          index={index}
        />
      ))}
    </div>
  );
}
