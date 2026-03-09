'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Info } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Select } from '@/components/atoms/Select';
import { Spinner } from '@/components/atoms/Spinner';
import { ConfirmModal } from '@/components/organisms/Modal';
import { cn } from '@/utils/cn';

// Hooks
import { useSchedulePlanner } from '../hooks/useSchedulePlanner';

// Components
import PlannerToolbar from './PlannerToolbar';
import ImportSemesterModal from './ImportSemesterModal';
import DraftCourseTable from './DraftCourseTable';
import DraftCourseEditModal from './DraftCourseEditModal';
import ConflictReportModal from './ConflictReportModal';
import ConflictPanel from './ConflictPanel';

// Types
import type { DraftCourse, Teacher, Classroom } from '../types';

interface SchedulePlannerTabProps {
  teachers: Teacher[];
  classrooms: Classroom[];
}

export default function SchedulePlannerTab({
  teachers,
  classrooms,
}: SchedulePlannerTabProps) {
  const planner = useSchedulePlanner();

  // Modal states
  const [showImportModal, setShowImportModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showConflictModal, setShowConflictModal] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [editingCourse, setEditingCourse] = useState<DraftCourse | null>(null);
  const [isNewCourse, setIsNewCourse] = useState(false);

  // Semester options
  const semesterOptions = [
    { value: '0', label: 'Hedef dönem seçin...' },
    ...planner.semesters.map((s) => ({
      value: s.id.toString(),
      label: s.name,
    })),
  ];

  // Handlers
  const handleSemesterChange = (value: string) => {
    const id = parseInt(value);
    planner.setTargetSemester(id || null);
  };

  const handleAddNewCourse = () => {
    setEditingCourse(null);
    setIsNewCourse(true);
    setShowEditModal(true);
  };

  const handleEditCourse = (course: DraftCourse) => {
    setEditingCourse(course);
    setIsNewCourse(false);
    setShowEditModal(true);
  };

  const handleSaveCourse = (course: DraftCourse) => {
    if (isNewCourse) {
      planner.addCourse(course);
    } else {
      planner.updateCourse(course.tempId, course);
    }
  };

  const handleValidate = async () => {
    const result = await planner.validateBatch();
    if (result && !result.isValid) {
      setShowConflictModal(true);
    }
  };

  const handleApply = async () => {
    const success = await planner.applyBatch();
    if (success) {
      // State cleared by hook
    }
  };

  const handleClear = () => {
    setShowClearConfirm(true);
  };

  const confirmClear = () => {
    planner.clearAll();
    setShowClearConfirm(false);
  };

  return (
    <div className="space-y-5">
      {/* Semester Selection */}
      <GlassCard variant="gradient" padding="md" shadow="sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex-1">
            <label className="block text-sm font-semibold text-mtu-navy-900 dark:text-white mb-1.5">
              Hedef Dönem
            </label>
            <Select
              variant="glass-light"
              value={planner.state.targetSemesterId?.toString() || '0'}
              onChange={handleSemesterChange}
              options={semesterOptions}
            />
          </div>
          <div className="flex items-end gap-2">
            {planner.isEditMode ? (
              <>
                <Button variant="secondary" size="sm" onClick={() => setShowImportModal(true)} disabled={!planner.state.targetSemesterId}>
                  Dönemden İçe Aktar
                </Button>
                <Button variant="outline-turquoise" size="sm" onClick={handleAddNewCourse} disabled={!planner.state.targetSemesterId}>
                  Yeni Ders Ekle
                </Button>
                <Button variant="outline" size="sm" onClick={() => planner.exitEditMode(true)} className="border-mtu-navy-300 dark:border-mtu-navy-500/40 text-mtu-navy-600 dark:text-mtu-navy-300 bg-mtu-navy-50/40 dark:bg-mtu-navy-700/20 hover:bg-mtu-navy-100/60 dark:hover:bg-mtu-navy-600/30">
                  İptal
                </Button>
              </>
            ) : (
              <Button variant="primary" size="sm" onClick={() => planner.enterEditMode()} disabled={!planner.state.targetSemesterId}>
                Düzenle
              </Button>
            )}
          </div>
        </div>

        {!planner.state.targetSemesterId && (
          <div className="mt-3 flex items-center gap-2 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
            <Info className="w-4 h-4 flex-shrink-0" />
            <span>Program planlamasına başlamak için hedef dönemi seçin.</span>
          </div>
        )}
      </GlassCard>

      {/* Loading existing courses */}
      {planner.isLoadingExisting && (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Spinner size="lg" />
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
            Mevcut dersler yükleniyor...
          </p>
        </div>
      )}

      {/* Toolbar + Content - only show when semester selected */}
      {planner.state.targetSemesterId && !planner.isLoadingExisting && (
        <>
          {/* Edit Mode Banner */}
          {planner.isEditMode && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2.5 p-3 rounded-xl border border-mtu-turquoise-300/40 dark:border-mtu-turquoise-500/20 bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/10 backdrop-blur-sm"
            >
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
              </span>
              <span className="text-sm font-medium text-mtu-turquoise-800 dark:text-mtu-turquoise-300">
                Düzenleme modu aktif — değişikliklerinizi kaydetmek için &apos;Programı Uygula&apos; butonuna basın
              </span>
            </motion.div>
          )}

          {/* Toolbar */}
          {planner.isEditMode && (
            <PlannerToolbar
              onValidate={handleValidate}
              onApply={handleApply}
              onClear={handleClear}
              totalCourses={planner.totalCourses}
              totalSessions={planner.totalSessions}
              isValidating={planner.state.isValidating}
              isApplying={planner.state.isApplying}
              isValid={planner.state.validationResult?.isValid ?? null}
              conflictCount={planner.state.validationResult?.conflictCount ?? 0}
              isDirty={planner.state.isDirty}
              isConflictCheckActive={planner.isConflictCheckActive}
              localConflictCount={planner.localConflicts.length}
              onToggleConflictCheck={planner.toggleConflictCheck}
            />
          )}

          {/* Local Conflict Panel */}
          {planner.isConflictCheckActive && planner.localConflicts.length > 0 && (
            <ConflictPanel conflicts={planner.localConflicts} />
          )}

          {/* Draft Course Table */}
          {planner.state.courses.length > 0 ? (
            <GlassCard
              variant="colored"
              padding="none"
              className={cn(
                'overflow-hidden',
                planner.isEditMode && 'ring-2 ring-mtu-turquoise-400/20 dark:ring-mtu-turquoise-500/15'
              )}
            >
              <DraftCourseTable
                courses={planner.state.courses}
                onEdit={planner.isEditMode ? handleEditCourse : undefined}
                onDelete={planner.isEditMode ? planner.removeCourse : undefined}
                onToggleLock={planner.isEditMode ? planner.toggleCourseLock : undefined}
                conflicts={planner.localConflicts}
                conflictSessionIds={planner.conflictSessionIds}
              />
            </GlassCard>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={cn(
                'flex flex-col items-center justify-center py-16',
                'rounded-xl border-2 border-dashed',
                'border-mtu-turquoise-300/40 dark:border-mtu-turquoise-500/20',
                'bg-gradient-to-br from-mtu-turquoise-50/30 to-mtu-navy-50/20 dark:from-mtu-turquoise-500/5 dark:to-mtu-navy-800/20',
                'backdrop-blur-sm'
              )}
            >
              <div className="p-4 rounded-full bg-mtu-turquoise-100/50 dark:bg-mtu-turquoise-500/10 mb-4">
                <Calendar className="w-8 h-8 text-mtu-turquoise-500" />
              </div>
              <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
                Henüz Taslak Ders Yok
              </h3>
              <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 text-center max-w-md mb-6">
                Önceki dönemden dersler içe aktararak veya yeni ders ekleyerek
                program planlamaya başlayın.
              </p>
              <div className="flex gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setShowImportModal(true)}
                >
                  Dönemden İçe Aktar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAddNewCourse}
                >
                  Yeni Ders Ekle
                </Button>
              </div>
            </motion.div>
          )}
        </>
      )}

      {/* Import Modal */}
      <ImportSemesterModal
        isOpen={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImport={planner.importFromSemester}
        semesters={planner.semesters}
        isImporting={planner.isImporting}
      />

      {/* Edit / Create Modal */}
      <DraftCourseEditModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setEditingCourse(null);
        }}
        course={editingCourse}
        teachers={teachers}
        classrooms={classrooms}
        onSave={handleSaveCourse}
        isNew={isNewCourse}
      />

      {/* Conflict Report Modal */}
      {planner.state.validationResult && !planner.state.validationResult.isValid && (
        <ConflictReportModal
          isOpen={showConflictModal}
          onClose={() => setShowConflictModal(false)}
          validationResult={planner.state.validationResult}
        />
      )}

      {/* Clear Confirmation */}
      <ConfirmModal
        isOpen={showClearConfirm}
        onClose={() => setShowClearConfirm(false)}
        onConfirm={confirmClear}
        title="Tüm Taslakları Temizle"
        description={`${planner.totalCourses} ders ve ${planner.totalSessions} oturum taslağı silinecek. Bu işlem geri alınamaz.`}
        confirmText="Temizle"
        cancelText="İptal"
        variant="danger"
      />
    </div>
  );
}
