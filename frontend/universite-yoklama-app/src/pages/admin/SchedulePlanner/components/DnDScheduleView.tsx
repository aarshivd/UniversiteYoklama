'use client';

import { useState, useCallback, useMemo } from 'react';
import { DndContext, DragOverlay, pointerWithin, type DragStartEvent, type DragEndEvent, type DragOverEvent } from '@dnd-kit/core';
import { motion } from 'framer-motion';
import {
  Calendar,
  Info,
  FileCheck,
  CheckCircle2,
  Trash2,
  BookOpen,
  Clock,
  AlertTriangle,
  GripVertical,
  Lock,
  Pencil,
  X,
  ChevronDown,
  Unlock,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Select } from '@/components/atoms/Select';
import { Spinner } from '@/components/atoms/Spinner';
import { ConfirmModal } from '@/components/organisms/Modal';
import { cn } from '@/utils/cn';

// Hooks
import { useDnDSchedule } from '../hooks/useDnDSchedule';

// Components
import SessionPalette from './SessionPalette';
import DnDWeeklyGrid from './DnDWeeklyGrid';
import TimeAssignModal from './TimeAssignModal';
import ConflictPanel from './ConflictPanel';
import SimpleCourseCreateModal from './SimpleCourseCreateModal';
import ConflictReportModal from './ConflictReportModal';

// Types
import type { Teacher, Classroom, UnscheduledSession, ScheduledSession } from '../types';

interface DnDScheduleViewProps {
  teachers: Teacher[];
  classrooms: Classroom[];
}

export default function DnDScheduleView({
  teachers,
  classrooms,
}: DnDScheduleViewProps) {
  const dnd = useDnDSchedule();

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState<'all' | 'unlocked' | null>(null);
  const [showConflictModal, setShowConflictModal] = useState(false);
  const [showClearDropdown, setShowClearDropdown] = useState(false);

  // DnD states
  const [activeSession, setActiveSession] = useState<UnscheduledSession | ScheduledSession | null>(null);
  const [activeOverCellId, setActiveOverCellId] = useState<string | null>(null);

  // TimeAssign modal state
  const [timeAssignData, setTimeAssignData] = useState<{
    session: UnscheduledSession | ScheduledSession;
    dayOfWeek: number;
    timeSlot: string;
    isMove: boolean;
  } | null>(null);

  // Semester options
  const semesterOptions = useMemo(
    () => [
      { value: '0', label: 'Hedef dönem seçin...' },
      ...dnd.semesters.map((s: { id: number; name: string }) => ({
        value: s.id.toString(),
        label: s.name,
      })),
    ],
    [dnd.semesters]
  );

  // ─── DnD HANDLERS ───────────────────────────────────────────────────────
  const handleDragStart = useCallback((event: DragStartEvent) => {
    const { active } = event;
    const data = active.data.current;

    if (data?.type === 'unscheduled-session') {
      setActiveSession(data.session as UnscheduledSession);
    } else if (data?.type === 'scheduled-session') {
      setActiveSession(data.session as ScheduledSession);
    }
  }, []);

  const handleDragOver = useCallback((event: DragOverEvent) => {
    const { over } = event;
    if (over?.data.current?.type === 'calendar-cell') {
      setActiveOverCellId(over.id as string);
    } else {
      setActiveOverCellId(null);
    }
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      const { active, over } = event;

      setActiveSession(null);
      setActiveOverCellId(null);

      if (!over || over.data.current?.type !== 'calendar-cell') return;

      const activeData = active.data.current;
      const { dayOfWeek, timeSlot } = over.data.current as {
        dayOfWeek: number;
        timeSlot: string;
      };

      if (activeData?.type === 'unscheduled-session') {
        // Yeni yerleştirme — modal aç
        setTimeAssignData({
          session: activeData.session as UnscheduledSession,
          dayOfWeek,
          timeSlot,
          isMove: false,
        });
      } else if (activeData?.type === 'scheduled-session') {
        // Mevcut oturumu taşıma — modal aç
        setTimeAssignData({
          session: activeData.session as ScheduledSession,
          dayOfWeek,
          timeSlot,
          isMove: true,
        });
      }
    },
    []
  );

  const handleDragCancel = useCallback(() => {
    setActiveSession(null);
    setActiveOverCellId(null);
  }, []);

  // ─── TIME ASSIGN HANDLERS ───────────────────────────────────────────────
  const handleTimeAssignConfirm = useCallback(
    (
      sessionTempId: string,
      dayOfWeek: number,
      startTime: string,
      endTime: string,
      classroomId: number,
      classroomName: string,
      buildingName: string
    ) => {
      if (timeAssignData?.isMove) {
        dnd.moveSession(
          sessionTempId,
          dayOfWeek,
          startTime,
          endTime,
          classroomId,
          classroomName,
          buildingName
        );
      } else {
        dnd.scheduleSession(
          sessionTempId,
          dayOfWeek,
          startTime,
          endTime,
          classroomId,
          classroomName,
          buildingName
        );
      }
      setTimeAssignData(null);
    },
    [timeAssignData, dnd]
  );

  // ─── ACTION HANDLERS ────────────────────────────────────────────────────
  const handleValidate = async () => {
    const result = await dnd.validateBatch();
    if (result && !result.isValid) {
      setShowConflictModal(true);
    }
  };

  const handleApply = async () => {
    await dnd.applyBatch();
  };

  const isTheoretical = activeSession?.sessionType === 'Theoretical';

  // Actionable courses: new or unlocked existing
  const hasActionableCourses = dnd.state.courses.some((c) => !c.isLocked);
  const existingCount = dnd.state.courses.filter((c) => c.isExisting).length;
  const draftCount = dnd.state.courses.filter((c) => !c.isExisting).length;
  const lockedCount = dnd.state.courses.filter((c) => c.isLocked).length;

  return (
    <DndContext
      collisionDetection={pointerWithin}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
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
                value={dnd.state.targetSemesterId?.toString() || '0'}
                onChange={(val) => dnd.setTargetSemester(parseInt(val) || null)}
                options={semesterOptions}
              />
            </div>
          </div>

          {!dnd.state.targetSemesterId && (
            <div className="mt-3 flex items-center gap-2 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              <Info className="w-4 h-4 flex-shrink-0" />
              <span>Sürükle-bırak planlamasına başlamak için hedef dönemi seçin.</span>
            </div>
          )}
        </GlassCard>

        {/* Loading existing courses */}
        {dnd.isLoadingExisting && (
          <div className="flex flex-col items-center justify-center py-16 gap-3">
            <Spinner size="lg" />
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              Mevcut dersler yükleniyor...
            </p>
          </div>
        )}

        {/* Main Content — only when semester selected */}
        {dnd.state.targetSemesterId && !dnd.isLoadingExisting && (
          <>
            {/* Toolbar */}
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl p-4 bg-white/60 dark:bg-white/5 backdrop-blur-md border border-mtu-navy-200/30 dark:border-white/10"
            >
              <div className="flex flex-wrap items-center gap-4">
                {/* Actions */}
                {!dnd.isEditMode ? (
                  /* ── VIEW MODE ── */
                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={dnd.enterEditMode}
                    >
                      <Pencil className="w-4 h-4" />
                      Düzenle
                    </Button>
                  </div>
                ) : (
                  /* ── EDIT MODE ── */
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleValidate}
                      disabled={dnd.state.isValidating || !hasActionableCourses}
                    >
                      {dnd.state.isValidating ? (
                        <>
                          <Spinner size="xs" variant="white" />
                          Doğrulanıyor...
                        </>
                      ) : (
                        <>
                          <FileCheck className="w-4 h-4" />
                          Kontrol Et
                        </>
                      )}
                    </Button>

                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleApply}
                      disabled={
                        dnd.state.isApplying ||
                        dnd.state.validationResult?.isValid !== true ||
                        !hasActionableCourses
                      }
                    >
                      {dnd.state.isApplying ? (
                        <>
                          <Spinner size="xs" variant="white" />
                          Uygulanıyor...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          Onayla
                        </>
                      )}
                    </Button>

                    {/* Clear dropdown */}
                    <div className="relative">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowClearDropdown(!showClearDropdown)}
                        disabled={dnd.totalCourses === 0}
                        className="text-mtu-orange-500 hover:text-mtu-orange-600 hover:bg-mtu-orange-50/50 dark:hover:bg-mtu-orange-500/10"
                      >
                        <Trash2 className="w-4 h-4" />
                        Temizle
                        <ChevronDown className="w-3 h-3 ml-1" />
                      </Button>
                      {showClearDropdown && (
                        <>
                          <div className="fixed inset-0 z-10" onClick={() => setShowClearDropdown(false)} />
                          <div className="absolute top-full left-0 mt-1 z-20 w-52 py-1 rounded-lg bg-white dark:bg-mtu-navy-800 border border-mtu-navy-200/50 dark:border-white/10 shadow-lg">
                            <button
                              className="w-full px-4 py-2 text-left text-sm text-mtu-navy-700 dark:text-mtu-gray-300 hover:bg-mtu-navy-50 dark:hover:bg-white/5 flex items-center gap-2"
                              onClick={() => { setShowClearDropdown(false); setShowClearConfirm('unlocked'); }}
                            >
                              <Unlock className="w-3.5 h-3.5" />
                              Kilitli Olmayanları Kaldır
                            </button>
                            <button
                              className="w-full px-4 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 flex items-center gap-2"
                              onClick={() => { setShowClearDropdown(false); setShowClearConfirm('all'); }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Tümünü Temizle
                            </button>
                          </div>
                        </>
                      )}
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => dnd.exitEditMode(true)}
                      className="text-mtu-gray-500 hover:text-mtu-gray-700 dark:hover:text-mtu-gray-300"
                    >
                      <X className="w-4 h-4" />
                      İptal
                    </Button>
                  </div>
                )}

                <div className="h-6 w-px bg-mtu-navy-200/30 dark:bg-white/10" />

                {/* Stats */}
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="primary" size="sm">
                    <BookOpen className="w-3 h-3" />
                    {dnd.totalCourses} Ders
                  </Badge>
                  <Badge variant="secondary" size="sm">
                    <Clock className="w-3 h-3" />
                    {dnd.scheduledCount}/{dnd.totalSessions} Yerleşti
                  </Badge>
                  {existingCount > 0 && (
                    <Badge variant="warning" size="sm">
                      <Lock className="w-3 h-3" />
                      {lockedCount}/{existingCount} Kilitli
                    </Badge>
                  )}
                  {draftCount > 0 && (
                    <Badge variant="info" size="sm">
                      {draftCount} Taslak
                    </Badge>
                  )}
                  {dnd.isEditMode && (
                    <Badge variant="info" size="sm">
                      <Pencil className="w-3 h-3" />
                      Düzenleme Modu
                    </Badge>
                  )}

                  {dnd.state.validationResult?.isValid === true && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200/60 dark:border-emerald-500/30">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        Doğrulama Başarılı
                      </span>
                    </div>
                  )}
                  {dnd.state.validationResult?.isValid === false && (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 dark:bg-red-500/10 border border-red-200/60 dark:border-red-500/30">
                      <AlertTriangle className="w-4 h-4 text-red-500" />
                      <span className="text-xs font-semibold text-red-700 dark:text-red-400">
                        {dnd.state.validationResult.conflictCount} Çakışma
                      </span>
                    </div>
                  )}
                  {dnd.hasConflicts && (
                    <Badge variant="warning" size="sm">
                      <AlertTriangle className="w-3 h-3" />
                      {dnd.state.conflicts.length} Çakışma
                    </Badge>
                  )}
                </div>
              </div>
            </motion.div>

            {/* Conflict Panel */}
            <ConflictPanel conflicts={dnd.state.conflicts} />

            {/* Main Layout: Palette + Calendar */}
            <div className="flex gap-5" style={{ minHeight: '600px' }}>
              {/* Left: Session Palette */}
              <GlassCard variant="light" padding="none" className="overflow-hidden">
                <SessionPalette
                  courseGroups={dnd.courseSessionGroups}
                  onAddCourse={() => setShowCreateModal(true)}
                  onRemoveCourse={dnd.removeCourse}
                  onRemoveSession={dnd.removeSession}
                  onToggleLock={dnd.toggleCourseLock}
                  totalScheduled={dnd.scheduledCount}
                  totalUnscheduled={dnd.unscheduledCount}
                />
              </GlassCard>

              {/* Right: Calendar Grid */}
              <div className="flex-1 min-w-0">
                {dnd.totalCourses > 0 ? (
                  <DnDWeeklyGrid
                    scheduledSessions={dnd.state.scheduledSessions}
                    conflicts={dnd.state.conflicts}
                    onUnschedule={dnd.unscheduleSession}
                    activeOverCellId={activeOverCellId}
                    lockedCourseIds={dnd.lockedCourseIds}
                  />
                ) : (
                  <div
                    className={cn(
                      'flex flex-col items-center justify-center h-full min-h-[400px]',
                      'rounded-xl border-2 border-dashed',
                      'border-mtu-navy-200/30 dark:border-white/10',
                      'bg-white/30 dark:bg-white/5'
                    )}
                  >
                    <div className="p-4 rounded-full bg-mtu-turquoise-100/50 dark:bg-mtu-turquoise-500/10 mb-4">
                      <Calendar className="w-8 h-8 text-mtu-turquoise-500" />
                    </div>
                    <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-2">
                      Ders Ekleyerek Başlayın
                    </h3>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 text-center max-w-md mb-6">
                      Sol panelden yeni ders ekleyin, ardından oturumları bu takvime
                      sürükleyip bırakarak programınızı oluşturun.
                    </p>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setShowCreateModal(true)}
                    >
                      <BookOpen className="w-4 h-4" />
                      Yeni Ders Ekle
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Drag Overlay — ghost following cursor */}
      <DragOverlay dropAnimation={null}>
        {activeSession && (
          <div
            className={cn(
              'flex items-center gap-2 px-3 py-2 rounded-lg shadow-lg',
              'border-2 backdrop-blur-md',
              'select-none pointer-events-none',
              isTheoretical
                ? 'bg-mtu-turquoise-100/95 border-mtu-turquoise-400'
                : 'bg-mtu-orange-100/95 border-mtu-orange-400'
            )}
          >
            <GripVertical className="w-3.5 h-3.5 text-mtu-gray-500" />
            <Badge
              variant={isTheoretical ? 'primary' : 'warning'}
              size="xs"
            >
              {isTheoretical ? 'T' : 'U'}
            </Badge>
            <span className="text-xs font-bold text-mtu-navy-900">
              {activeSession.courseCode}
            </span>
            <span className="text-[11px] text-mtu-gray-600">
              {isTheoretical ? 'Teorik' : 'Uygulama'} {activeSession.sessionIndex}
            </span>
          </div>
        )}
      </DragOverlay>

      {/* Modals */}
      <SimpleCourseCreateModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        teachers={teachers}
        onSave={dnd.addCourse}
      />

      <TimeAssignModal
        isOpen={!!timeAssignData}
        onClose={() => setTimeAssignData(null)}
        session={timeAssignData?.session ?? null}
        dayOfWeek={timeAssignData?.dayOfWeek ?? 1}
        timeSlot={timeAssignData?.timeSlot ?? '09:00'}
        classrooms={classrooms}
        onConfirm={handleTimeAssignConfirm}
        checkConflicts={dnd.checkDropConflicts}
        getDefaultClassroom={dnd.getDefaultClassroom}
        isMove={timeAssignData?.isMove}
      />

      {dnd.state.validationResult && !dnd.state.validationResult.isValid && (
        <ConflictReportModal
          isOpen={showConflictModal}
          onClose={() => setShowConflictModal(false)}
          validationResult={dnd.state.validationResult}
        />
      )}

      <ConfirmModal
        isOpen={showClearConfirm === 'all'}
        onClose={() => setShowClearConfirm(null)}
        onConfirm={() => {
          dnd.clearAll();
          setShowClearConfirm(null);
        }}
        title="Tüm Taslakları Temizle"
        description={`${dnd.totalCourses} ders ve ${dnd.totalSessions} oturum taslağı silinecek. Bu işlem geri alınamaz.`}
        confirmText="Temizle"
        cancelText="İptal"
        variant="danger"
      />

      <ConfirmModal
        isOpen={showClearConfirm === 'unlocked'}
        onClose={() => setShowClearConfirm(null)}
        onConfirm={() => {
          dnd.clearUnlocked();
          setShowClearConfirm(null);
        }}
        title="Kilitli Olmayanları Kaldır"
        description="Kilidi açılmış ve yeni eklenen dersler kaldırılacak. Kilitli mevcut dersler korunacak."
        confirmText="Kaldır"
        cancelText="İptal"
        variant="warning"
      />
    </DndContext>
  );
}
