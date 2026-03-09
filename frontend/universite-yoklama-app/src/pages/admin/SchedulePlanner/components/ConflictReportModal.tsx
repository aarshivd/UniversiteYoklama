'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Building2, AlertTriangle, XCircle, ArrowLeftRight } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { cn } from '@/utils/cn';
import type { BatchValidationResult, BatchConflict } from '../types';

interface ConflictReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  validationResult: BatchValidationResult;
}

type ConflictFilter = 'all' | 'teacher' | 'classroom';

export default function ConflictReportModal({
  isOpen,
  onClose,
  validationResult,
}: ConflictReportModalProps) {
  const [filter, setFilter] = useState<ConflictFilter>('all');

  const filteredConflicts = useMemo(() => {
    if (filter === 'all') return validationResult.conflicts;
    if (filter === 'teacher') {
      return validationResult.conflicts.filter(
        (c) => c.conflictType === 'TeacherOverlap'
      );
    }
    return validationResult.conflicts.filter(
      (c) => c.conflictType === 'ClassroomOverlap'
    );
  }, [validationResult.conflicts, filter]);

  const conflictCounts = useMemo(() => {
    const teacher = validationResult.conflicts.filter(
      (c) => c.conflictType === 'TeacherOverlap'
    ).length;
    const classroom = validationResult.conflicts.filter(
      (c) => c.conflictType === 'ClassroomOverlap'
    ).length;
    return { teacher, classroom, total: teacher + classroom };
  }, [validationResult.conflicts]);

  const getConflictIcon = (conflictType: string) => {
    return conflictType === 'TeacherOverlap' ? (
      <User className="w-4 h-4" />
    ) : (
      <Building2 className="w-4 h-4" />
    );
  };

  const getConflictTypeLabel = (conflictType: string) => {
    return conflictType === 'TeacherOverlap'
      ? 'Öğretmen Çakışması'
      : 'Derslik Çakışması';
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Çakışma Raporu"
      size="lg"
    >
      <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1">
        {/* Summary Section */}
        <div
          className={cn(
            'p-5 rounded-xl border',
            'bg-gradient-to-br from-mtu-orange-50/50 to-mtu-gold-50/50',
            'border-mtu-orange-200/50',
            'dark:from-mtu-orange-950/20 dark:to-mtu-gold-950/20',
            'dark:border-mtu-orange-800/30'
          )}
        >
          <div className="flex items-start gap-4">
            <div
              className={cn(
                'p-3 rounded-lg',
                'bg-mtu-orange-500/10 dark:bg-mtu-orange-500/20',
                'border border-mtu-orange-500/20'
              )}
            >
              <AlertTriangle className="w-6 h-6 text-mtu-orange-600 dark:text-mtu-orange-400" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
                Çakışma Tespit Edildi
              </h3>
              <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400 mb-4">
                Toplu kayıt işlemi sırasında {conflictCounts.total} adet çakışma
                tespit edildi. Devam etmek için çakışmaları gözden geçirin ve
                düzenlemeleri yapın.
              </p>
              <div className="flex flex-wrap gap-3">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-mtu-turquoise-500" />
                  <span className="text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-300">
                    Öğretmen: {conflictCounts.teacher}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-mtu-navy-500" />
                  <span className="text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-300">
                    Derslik: {conflictCounts.classroom}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Filter Buttons */}
        <div className="flex gap-2">
          <Button
            onClick={() => setFilter('all')}
            variant={filter === 'all' ? 'primary' : 'outline'}
            size="sm"
          >
            Tümü ({conflictCounts.total})
          </Button>
          <Button
            onClick={() => setFilter('teacher')}
            variant={filter === 'teacher' ? 'secondary' : 'outline'}
            size="sm"
            className={filter !== 'teacher' ? 'border-mtu-turquoise-300/50 dark:border-mtu-turquoise-500/30 text-mtu-turquoise-700 dark:text-mtu-turquoise-400' : ''}
          >
            Öğretmen ({conflictCounts.teacher})
          </Button>
          <Button
            onClick={() => setFilter('classroom')}
            variant={filter === 'classroom' ? 'primary' : 'outline'}
            size="sm"
            className={filter !== 'classroom' ? 'border-mtu-navy-300/50 dark:border-mtu-navy-500/30 text-mtu-navy-700 dark:text-mtu-navy-400' : ''}
          >
            Derslik ({conflictCounts.classroom})
          </Button>
        </div>

        {/* Conflicts List */}
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filteredConflicts.map((conflict, index) => (
              <motion.div
                key={`${conflict.conflictType}-${conflict.resourceName}-${index}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2, delay: index * 0.03 }}
                className={cn(
                  'p-4 rounded-xl border-l-4',
                  'bg-white/50 dark:bg-white/5',
                  'border border-mtu-navy-200/30 dark:border-white/10',
                  conflict.conflictType === 'TeacherOverlap'
                    ? 'border-l-mtu-turquoise-400 dark:border-l-mtu-turquoise-500'
                    : 'border-l-mtu-navy-400 dark:border-l-mtu-navy-500',
                  'backdrop-blur-sm',
                  'hover:shadow-md transition-shadow'
                )}
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div
                      className={cn(
                        'p-1.5 rounded-lg',
                        conflict.conflictType === 'TeacherOverlap'
                          ? 'bg-mtu-turquoise-500/10 text-mtu-turquoise-500'
                          : 'bg-mtu-navy-500/10 text-mtu-navy-500'
                      )}
                    >
                      {getConflictIcon(conflict.conflictType)}
                    </div>
                    <span className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
                      {getConflictTypeLabel(conflict.conflictType)}
                    </span>
                  </div>
                  <Badge
                    variant={conflict.conflictType === 'TeacherOverlap' ? 'primary' : 'navy'}
                    size="sm"
                  >
                    {conflict.resourceName}
                  </Badge>
                </div>

                {/* Course Details */}
                <div className="space-y-3">
                  {/* Course 1 */}
                  <div
                    className={cn(
                      'p-3 rounded-lg',
                      'bg-mtu-navy-50/50 dark:bg-mtu-navy-900/50',
                      'border border-mtu-navy-200/30 dark:border-white/5'
                    )}
                  >
                    <div className="flex items-start justify-between mb-1">
                      <div className="flex-1">
                        <h4 className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
                          {conflict.course1Name}
                        </h4>
                        <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                          {conflict.course1Code}
                        </p>
                      </div>
                      <Badge
                        variant={conflict.course1TempId.startsWith('existing-') ? 'orange' : 'primary'}
                        size="xs"
                      >
                        {conflict.course1TempId.startsWith('existing-') ? 'Düzenlenen' : 'Taslak'}
                      </Badge>
                    </div>
                    <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium mt-1">
                      {conflict.session1Day} &middot; {conflict.session1Time}
                    </p>
                  </div>

                  {/* Separator */}
                  <div className="flex items-center justify-center">
                    <div
                      className={cn(
                        'p-1.5 rounded-full',
                        'bg-mtu-navy-100/50 dark:bg-white/5',
                        'border border-mtu-navy-200/30 dark:border-white/10'
                      )}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5 text-mtu-gray-500 dark:text-mtu-gray-400" />
                    </div>
                  </div>

                  {/* Course 2 */}
                  {conflict.course2TempId ? (
                    <div
                      className={cn(
                        'p-3 rounded-lg',
                        'bg-mtu-navy-50/50 dark:bg-mtu-navy-900/50',
                        'border border-mtu-navy-200/30 dark:border-white/5'
                      )}
                    >
                      <div className="flex items-start justify-between mb-1">
                        <div className="flex-1">
                          <h4 className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
                            {conflict.course2Name}
                          </h4>
                          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                            {conflict.course2Code}
                          </p>
                        </div>
                        <Badge
                          variant={conflict.course2TempId.startsWith('existing-') ? 'orange' : 'primary'}
                          size="xs"
                        >
                          {conflict.course2TempId.startsWith('existing-') ? 'Düzenlenen' : 'Taslak'}
                        </Badge>
                      </div>
                      <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium mt-1">
                        {conflict.session2Day} &middot; {conflict.session2Time}
                      </p>
                    </div>
                  ) : conflict.course2Name ? (
                    <div
                      className={cn(
                        'p-3 rounded-lg',
                        'bg-mtu-orange-50/50 dark:bg-mtu-orange-950/20',
                        'border border-mtu-orange-200/50 dark:border-mtu-orange-800/30'
                      )}
                    >
                      <div className="flex items-start justify-between mb-1">
                        <div className="flex-1">
                          <h4 className="text-sm font-semibold text-mtu-orange-800 dark:text-mtu-orange-300">
                            {conflict.course2Name}
                          </h4>
                          <p className="text-xs text-mtu-orange-600/70 dark:text-mtu-orange-400/70">
                            {conflict.course2Code}
                          </p>
                        </div>
                        <Badge variant="error" size="xs">
                          Veritabanı
                        </Badge>
                      </div>
                      <p className="text-xs text-mtu-orange-600 dark:text-mtu-orange-400 font-medium mt-1">
                        {conflict.session2Day} &middot; {conflict.session2Time}
                      </p>
                    </div>
                  ) : (
                    <div
                      className={cn(
                        'p-3 rounded-lg',
                        'bg-mtu-orange-50/50 dark:bg-mtu-orange-950/20',
                        'border border-mtu-orange-200/50 dark:border-mtu-orange-800/30'
                      )}
                    >
                      <div className="flex items-center gap-2 text-sm text-mtu-orange-700 dark:text-mtu-orange-400">
                        <XCircle className="w-4 h-4" />
                        <span className="font-medium">
                          Veritabanında mevcut çakışma
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {filteredConflicts.length === 0 && (
            <div className="text-center py-8">
              <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                Bu filtrede çakışma bulunamadı
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-end gap-3 pt-4 mt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
        <Button onClick={onClose} variant="primary">
          Düzenlemeye Dön
        </Button>
      </div>
    </Modal>
  );
}
