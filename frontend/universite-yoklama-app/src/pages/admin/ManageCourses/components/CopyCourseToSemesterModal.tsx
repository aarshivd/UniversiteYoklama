'use client';

import { useState } from 'react';
import { Copy, Info } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Button } from '@/components/atoms/Button';
import { Select } from '@/components/atoms/Select';
import { Badge } from '@/components/atoms/Badge';
import { coursesApi } from '@/services/api';
import { useSemesters } from '@/hooks/useSemesters';
import { useTranslation } from '@/hooks/useTranslation';
import { toast } from '@/components/molecules/Toast';
import type { Course } from '@/types/course.types';

interface CopyCourseToSemesterModalProps {
  course: Course;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CopyCourseToSemesterModal({
  course,
  onClose,
  onSuccess,
}: Readonly<CopyCourseToSemesterModalProps>) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { semesters } = useSemesters();
  const [targetSemesterId, setTargetSemesterId] = useState<number | null>(null);

  const copyMutation = useMutation({
    mutationFn: (semId: number) =>
      coursesApi.copyToSemester(course.id, { targetSemesterId: semId }),
    onSuccess: (newCourse) => {
      queryClient.invalidateQueries({ queryKey: ['admin-courses'] });
      const targetSem = semesters.find(s => s.id === newCourse.semesterId);
      toast.success(t('courses.copySuccess', { semester: targetSem?.name ?? '' }));
      onSuccess();
      onClose();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error || error.response?.data?.message || t('courses.copyError'));
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetSemesterId) {
      toast.warning(t('courses.copyTargetRequired'));
      return;
    }
    copyMutation.mutate(targetSemesterId);
  };

  const targetSemesterOptions = semesters
    .filter(s => s.isActive && s.id !== course.semesterId)
    .map(s => ({
      value: s.id.toString(),
      label: `${s.name}${s.isCurrent ? ' (Aktif)' : ''}`,
    }));

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={t('courses.copyTitle')}
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {}
        <GlassCard variant="default" padding="md">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-mtu-turquoise-100/60 dark:bg-mtu-turquoise-500/10 shrink-0">
              <Copy className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap mb-1">
                <Badge variant="outline" size="xs">{course.courseCode}</Badge>
                {course.semesterName && (
                  <Badge variant="secondary" size="xs">{course.semesterName}</Badge>
                )}
              </div>
              <h4 className="text-sm font-semibold text-mtu-navy-900 dark:text-white">{course.courseName}</h4>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
                {course.totalSessionCount} oturum şablonu
              </p>
            </div>
          </div>
        </GlassCard>

        {}
        <FormField label={t('courses.copyTargetSemester')} required>
          <Select
            variant="glass-light"
            value={targetSemesterId?.toString() || ''}
            onChange={(val) => {
              const strVal = typeof val === 'number' ? val.toString() : val;
              const parsed = parseInt(strVal, 10);
              setTargetSemesterId(Number.isNaN(parsed) ? null : parsed);
            }}
            options={[
              { value: '', label: t('courses.semesterSelect') },
              ...targetSemesterOptions,
            ]}
          />
        </FormField>

        {}
        <div className="p-3 rounded-lg bg-blue-50/60 dark:bg-blue-500/10 border border-blue-200/40 dark:border-blue-500/20 flex items-start gap-3">
          <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
          <p className="text-xs text-blue-700 dark:text-blue-300 leading-relaxed">
            {t('courses.copyStructureOnly')}
          </p>
        </div>

        {}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={copyMutation.isPending}>
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            variant="turquoise"
            disabled={!targetSemesterId || copyMutation.isPending}
          >
            {copyMutation.isPending ? t('common.processing') : t('courses.copyConfirm')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

