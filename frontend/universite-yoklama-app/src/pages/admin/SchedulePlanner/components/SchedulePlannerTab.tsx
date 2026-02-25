'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Download, Plus, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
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
      <GlassCard variant="default" padding="md" shadow="sm">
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
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowImportModal(true)}
              disabled={!planner.state.targetSemesterId}
            >
              <Download className="w-4 h-4" />
              Dönemden İçe Aktar
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleAddNewCourse}
              disabled={!planner.state.targetSemesterId}
            >
              <Plus className="w-4 h-4" />
              Yeni Ders Ekle
            </Button>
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
          {/* Toolbar */}
          <PlannerToolbar
            conflictCheckEnabled={planner.state.conflictCheckEnabled}
            onToggleConflictCheck={planner.toggleConflictCheck}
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
          />

          {/* Draft Course Table */}
          {planner.state.courses.length > 0 ? (
            <GlassCard variant="colored" padding="none" className="overflow-hidden">
              <DraftCourseTable
                courses={planner.state.courses}
                onEdit={handleEditCourse}
                onDelete={planner.removeCourse}
                onToggleLock={planner.toggleCourseLock}
              />
            </GlassCard>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={cn(
                'flex flex-col items-center justify-center py-16',
                'rounded-xl border-2 border-dashed',
                'border-mtu-navy-200/30 dark:border-white/10',
                'bg-white/30 dark:bg-white/5'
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
                  <Download className="w-4 h-4" />
                  Dönemden İçe Aktar
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleAddNewCourse}
                >
                  <Plus className="w-4 h-4" />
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
