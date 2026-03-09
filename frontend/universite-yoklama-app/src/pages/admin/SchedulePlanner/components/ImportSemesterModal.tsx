'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Download, BookOpen, CheckSquare, Square, Loader2 } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Select } from '@/components/atoms/Select';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { semestersApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { cn } from '@/utils/cn';
import type { Semester } from '@/types/semester.types';
import type { SemesterCourseTemplates, CourseTemplate } from '../types';
import { DAYS_OF_WEEK } from '../types';

interface ImportSemesterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (semesterId: number, courseIds?: number[]) => Promise<void>;
  semesters: Semester[];
  isImporting: boolean;
}

export default function ImportSemesterModal({
  isOpen,
  onClose,
  onImport,
  semesters,
  isImporting,
}: ImportSemesterModalProps) {
  const [selectedSemesterId, setSelectedSemesterId] = useState<number | null>(null);
  const [templates, setTemplates] = useState<SemesterCourseTemplates | null>(null);
  const [isLoadingTemplates, setIsLoadingTemplates] = useState(false);
  const [selectedCourseIds, setSelectedCourseIds] = useState<Set<number>>(new Set());

  const semesterOptions = semesters.map((s) => ({
    value: s.id.toString(),
    label: s.name,
  }));

  const handleSemesterChange = async (value: string) => {
    const id = parseInt(value);
    setSelectedSemesterId(id);
    setSelectedCourseIds(new Set());
    setTemplates(null);

    if (!id) return;

    setIsLoadingTemplates(true);
    try {
      const result = await semestersApi.getCourseTemplates(id);
      setTemplates(result);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Ders şablonları yüklenemedi');
    } finally {
      setIsLoadingTemplates(false);
    }
  };

  const toggleCourse = (courseId: number) => {
    setSelectedCourseIds((prev) => {
      const next = new Set(prev);
      if (next.has(courseId)) {
        next.delete(courseId);
      } else {
        next.add(courseId);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (!templates) return;
    if (selectedCourseIds.size === templates.courses.length) {
      setSelectedCourseIds(new Set());
    } else {
      setSelectedCourseIds(new Set(templates.courses.map((c) => c.originalCourseId)));
    }
  };

  const handleImportAll = async () => {
    if (!selectedSemesterId) return;
    await onImport(selectedSemesterId);
    handleClose();
  };

  const handleImportSelected = async () => {
    if (!selectedSemesterId || selectedCourseIds.size === 0) return;
    await onImport(selectedSemesterId, Array.from(selectedCourseIds));
    handleClose();
  };

  const handleClose = () => {
    setSelectedSemesterId(null);
    setTemplates(null);
    setSelectedCourseIds(new Set());
    onClose();
  };

  const getDayLabel = (day: number) =>
    DAYS_OF_WEEK.find((d) => d.value === day)?.label || `Gün ${day}`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Dönemden Ders İçe Aktar"
      size="2xl"
    >
      <div className="space-y-4">
        {/* Semester Select */}
        <div>
          <label className="block text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200 mb-1.5">
            Kaynak Dönem
          </label>
          <Select
            variant="glass-light"
            value={selectedSemesterId?.toString() || ''}
            onChange={handleSemesterChange}
            options={[
              { value: '', label: 'Dönem seçin...' },
              ...semesterOptions,
            ]}
          />
        </div>

        {/* Loading */}
        {isLoadingTemplates && (
          <div className="flex justify-center py-8">
            <Spinner size="lg" />
          </div>
        )}

        {/* Course List */}
        {templates && !isLoadingTemplates && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                {templates.courseCount} ders bulundu
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline-turquoise"
                  size="sm"
                  onClick={toggleAll}
                  className="text-xs"
                >
                  {selectedCourseIds.size === templates.courses.length
                    ? 'Hiçbirini Seçme'
                    : 'Tümünü Seç'}
                </Button>
              </div>
            </div>

            <div className="max-h-[400px] overflow-y-auto space-y-2 pr-1">
              {templates.courses.map((course) => (
                <motion.div
                  key={course.originalCourseId}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={cn(
                    'p-3 rounded-lg border cursor-pointer transition-all duration-200',
                    selectedCourseIds.has(course.originalCourseId)
                      ? 'border-mtu-turquoise-400 bg-mtu-turquoise-50/50 dark:bg-mtu-turquoise-500/10 dark:border-mtu-turquoise-500/40 shadow-sm shadow-mtu-turquoise-500/10 ring-1 ring-mtu-turquoise-300/30 dark:ring-mtu-turquoise-500/20'
                      : 'border-mtu-navy-200/30 dark:border-white/10 hover:border-mtu-turquoise-300/50 dark:hover:border-mtu-turquoise-500/20 bg-white/50 dark:bg-white/5'
                  )}
                  onClick={() => toggleCourse(course.originalCourseId)}
                >
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {selectedCourseIds.has(course.originalCourseId) ? (
                        <CheckSquare className="w-5 h-5 text-mtu-turquoise-500" />
                      ) : (
                        <Square className="w-5 h-5 text-mtu-gray-400" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-mtu-navy-900 dark:text-white text-sm">
                          {course.courseCode}
                        </span>
                        <span className="text-sm text-mtu-navy-700 dark:text-mtu-gray-200">
                          {course.courseName}
                        </span>
                      </div>
                      <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5">
                        {course.teacherName}
                      </p>
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {course.sessionTemplates.map((st, idx) => (
                          <Badge
                            key={idx}
                            variant={st.sessionType === 'Theoretical' ? 'primary' : 'orange'}
                            size="xs"
                          >
                            {st.sessionType === 'Theoretical' ? 'T' : 'U'} {getDayLabel(st.dayOfWeek)} {st.startTime}-{st.endTime}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    <Badge variant="primary" size="xs">
                      {course.sessionTemplates.length} oturum
                    </Badge>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
              <Button variant="outline" onClick={handleClose}>
                İptal
              </Button>
              {selectedCourseIds.size > 0 && (
                <Button
                  variant="primary"
                  onClick={handleImportSelected}
                  disabled={isImporting}
                >
                  {isImporting ? (
                    <Spinner size="sm" className="mr-2" />
                  ) : (
                    <Download className="w-4 h-4 mr-2" />
                  )}
                  Seçilenleri İçe Aktar ({selectedCourseIds.size})
                </Button>
              )}
              <Button
                variant="primary"
                onClick={handleImportAll}
                disabled={isImporting}
              >
                {isImporting ? (
                  <Spinner size="sm" className="mr-2" />
                ) : (
                  <Download className="w-4 h-4 mr-2" />
                )}
                Tümünü İçe Aktar
              </Button>
            </div>
          </>
        )}

        {/* Empty state */}
        {!selectedSemesterId && !isLoadingTemplates && (
          <div className="text-center py-8 text-mtu-gray-400">
            <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">Ders şablonlarını görmek için bir dönem seçin</p>
          </div>
        )}

        {templates && templates.courses.length === 0 && (
          <div className="text-center py-8 text-mtu-gray-400">
            <BookOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p className="text-sm">Bu dönemde ders bulunamadı</p>
          </div>
        )}
      </div>
    </Modal>
  );
}
