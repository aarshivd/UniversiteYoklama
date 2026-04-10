'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState, useCallback, useMemo } from 'react';
import { DndContext, DragOverlay, pointerWithin, type DragStartEvent, type DragEndEvent, type DragOverEvent } from '@dnd-kit/core';
import { motion } from 'framer-motion';
import {
  Calendar,
  Info,
  CheckCircle2,
  BookOpen,
  Clock,
  AlertTriangle,
  GripVertical,
  Lock,
  Pencil,
  ChevronDown,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Select } from '@/components/atoms/Select';
import { Spinner } from '@/components/atoms/Spinner';
import { ActionMenu, ActionMenuTrigger, ActionMenuContent, ActionMenuItem } from '@/components/atoms/ActionMenu';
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
import DnDCourseEditModal from './DnDCourseEditModal';
import ConflictReportModal from './ConflictReportModal';
import PrintableCourseSchedule from './PrintableCourseSchedule';

// Types
import type { Teacher, Classroom, DnDDraftCourse, UnscheduledSession, ScheduledSession } from '../types';

interface DnDScheduleViewProps {
  teachers: Teacher[];
  classrooms: Classroom[];
}

export default function DnDScheduleView({
  teachers,
  classrooms,
}: DnDScheduleViewProps) {
  const { t } = useTranslation();
  const dnd = useDnDSchedule();

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState<'all' | 'unlocked' | null>(null);
  const [showConflictModal, setShowConflictModal] = useState(false);
  const [editingDnDCourse, setEditingDnDCourse] = useState<DnDDraftCourse | null>(null);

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

  const selectedSemesterName = useMemo(() => {
  
    return dnd.semesters.find((s: any) => s.id === dnd.state.targetSemesterId)?.name || '2025-2026 GÜZ DÖNEMİ';
  }, [dnd.semesters, dnd.state.targetSemesterId]);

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
        <GlassCard variant="gradient" padding="md" shadow="sm">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1">
              <label className="block text-sm font-semibold text-mtu-navy-900 dark:text-white mb-1.5">
                Hedef Dönem
              </label>
              <Select
                variant="glass-light"
                value={dnd.state.targetSemesterId?.toString() || '0'}
                onChange={(val) => dnd.setTargetSemester(parseInt(String(val)) || null)}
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
              className="rounded-2xl p-4 shadow-[0_8px_32px_rgba(0,0,0,0.06)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)] backdrop-blur-2xl bg-gradient-to-r from-white/90 to-blue-50/80 dark:from-white/10 dark:to-white/5 border border-mtu-navy-300/40 dark:border-white/10"
            >
              <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-3 sm:gap-4">
                {/* Actions */}
                {!dnd.isEditMode ? (
                  /* ── VIEW MODE ── */
                  <div className="flex items-center gap-2">
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={dnd.enterEditMode}
                    >
                      Düzenle
                    </Button>
                    <Button
                      variant="outline-turquoise"
                      size="sm"
                      onClick={() => window.print()}
                      disabled={dnd.scheduledCount === 0}
                    >
                      Programı İndir
                    </Button>
                  </div>
                ) : (
                  /* ── EDIT MODE ── */
                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={handleValidate}
                      disabled={dnd.state.isValidating || dnd.state.scheduledSessions.length === 0}
                    >
                      {dnd.state.isValidating ? (
                        <>
                          <Spinner size="xs" variant="white" />
                          Doğrulanıyor...
                        </>
                      ) : (
                        <>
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
                          Onayla
                        </>
                      )}
                    </Button>

                    {/* Clear dropdown */}
                    <ActionMenu>
                      <ActionMenuTrigger asChild>
                        <Button variant="action" size="sm" disabled={dnd.totalCourses === 0}>
                          Temizle
                          <ChevronDown className="w-3 h-3 ml-1" />
                        </Button>
                      </ActionMenuTrigger>
                      <ActionMenuContent align="start">
                        <ActionMenuItem onClick={() => setShowClearConfirm('unlocked')}>
                          Kilitli Olmayanları Kaldır
                        </ActionMenuItem>
                        <ActionMenuItem variant="danger" onClick={() => setShowClearConfirm('all')}>
                          Tümünü Temizle
                        </ActionMenuItem>
                      </ActionMenuContent>
                    </ActionMenu>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => dnd.exitEditMode(true)}
                      className="border-mtu-navy-300 dark:border-mtu-navy-500/40 text-mtu-navy-600 dark:text-mtu-navy-300 bg-mtu-navy-50/40 dark:bg-mtu-navy-700/20 hover:bg-mtu-navy-100/60 dark:hover:bg-mtu-navy-600/30"
                    >
                      İptal
                    </Button>
                  </div>
                )}

                <div className="hidden sm:block h-6 w-px bg-mtu-navy-200/30 dark:bg-white/10" />

                {/* Stats */}
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="navy" size="sm">
                    <BookOpen className="w-3 h-3" />
                    {dnd.totalCourses} Ders
                  </Badge>
                  <Badge variant="primary" size="sm">
                    <Clock className="w-3 h-3" />
                    {dnd.scheduledCount}/{dnd.totalSessions} Yerleşti
                  </Badge>
                  {existingCount > 0 && (
                    <Badge variant="gold" size="sm">
                      <Lock className="w-3 h-3" />
                      {lockedCount}/{existingCount} Kilitli
                    </Badge>
                  )}
                  {draftCount > 0 && (
                    <Badge variant="primary" size="sm">
                      {draftCount} Taslak
                    </Badge>
                  )}
                  {dnd.isEditMode && (
                    <Badge variant="orange" size="sm">
                      <Pencil className="w-3 h-3" />
                      Düzenleme Modu
                    </Badge>
                  )}

                  {!dnd.state.validationResult && dnd.state.isDirty && dnd.totalSessions > 0 && (
                    <Badge variant="orange" size="sm">
                      <AlertTriangle className="w-3 h-3" />
                      Doğrulama Bekleniyor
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

            {/* Edit Mode Banner */}
            {dnd.isEditMode && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-gradient-to-r from-mtu-turquoise-50/80 to-mtu-gold-50/40 dark:from-mtu-turquoise-500/10 dark:to-mtu-gold-500/5 border border-mtu-turquoise-300/40 dark:border-mtu-turquoise-500/20"
              >
                <div className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-mtu-turquoise-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-mtu-turquoise-500" />
                </div>
                <span className="text-xs font-medium text-mtu-navy-700 dark:text-mtu-turquoise-300">
                  Düzenleme modu aktif — değişikliklerinizi kaydetmek için <strong>{t('common.confirm')}</strong> butonuna basın veya <strong>{t('common.cancel')}</strong> ile çıkın.
                </span>
              </motion.div>
            )}

            {/* Conflict Panel */}
            <ConflictPanel conflicts={dnd.state.conflicts} />

            {/* Main Layout: Palette + Calendar */}
            <div className={cn("flex flex-col lg:flex-row gap-5", dnd.isEditMode && "ring-2 ring-mtu-turquoise-400/20 dark:ring-mtu-turquoise-500/10 rounded-2xl p-1")} style={{ minHeight: '600px' }}>
              {/* Left: Session Palette */}
              <GlassCard variant="light" padding="none" className="overflow-hidden">
                <SessionPalette
                  courseGroups={dnd.courseSessionGroups}
                  isEditMode={dnd.isEditMode}
                  onAddCourse={() => setShowCreateModal(true)}
                  onRemoveCourse={dnd.removeCourse}
                  onRemoveSession={dnd.removeSession}
                  onAddSession={dnd.addSessionToCourse}
                  onToggleLock={dnd.toggleCourseLock}
                  onEditCourse={(course) => setEditingDnDCourse(course)}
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
                    isEditMode={dnd.isEditMode}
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
        classrooms={classrooms}
        onSave={dnd.addCourse}
      />

      <DnDCourseEditModal
        isOpen={!!editingDnDCourse}
        onClose={() => setEditingDnDCourse(null)}
        course={editingDnDCourse}
        teachers={teachers}
        classrooms={classrooms}
        onSave={(courseTempId, updates) => {
  
          dnd.updateCourse(courseTempId, updates);
        }}
      />

      <TimeAssignModal
        isOpen={!!timeAssignData}
        onClose={() => setTimeAssignData(null)}
        session={timeAssignData?.session ?? null}
        dayOfWeek={timeAssignData?.dayOfWeek ?? 1}
        timeSlot={timeAssignData?.timeSlot ?? '09:00'}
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

      <PrintableCourseSchedule 
        scheduledSessions={dnd.state.scheduledSessions} 
        semesterName={selectedSemesterName}
      />
    </DndContext>
  );
}
