'use client';

import { useState, useMemo, useCallback } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar, MapPin, Clock, CheckCircle, XCircle,
  AlertCircle, FileText, RotateCcw, Shield, Users,
} from 'lucide-react';
import { Modal, ConfirmModal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { Select } from '@/components/atoms/Select';
import { ProgressRing } from '@/components/molecules/ProgressRing';
import { DataTable, type Column } from '@/components/organisms/DataTable';
import { reportsApi } from '@/services/api';
import type { SessionStudentAttendanceItem } from '@/types/report.types';
import type { AttendanceStatusType, AdminBulkUpdateAttendanceDto } from '@/types/attendance.types';
import {
  ATTENDANCE_SELECT_OPTIONS,
  getDisplayStatus,
  mapBackendStatusToEditableType,
  getAttendanceColor,
  getCourseTypeConfig,
  type PendingChange,
} from '../types';

interface SessionAttendanceModalProps {
  sessionId: number;
  isCurrentSemester: boolean;
  onClose: () => void;
  onBulkUpdate: (dto: AdminBulkUpdateAttendanceDto) => Promise<unknown>;
  isUpdating: boolean;
}

export default function SessionAttendanceModal({
  sessionId,
  isCurrentSemester,
  onClose,
  onBulkUpdate,
  isUpdating,
}: SessionAttendanceModalProps) {
  const [pendingChanges, setPendingChanges] = useState<Map<number, PendingChange>>(new Map());
  const [showConfirm, setShowConfirm] = useState(false);
  const [selectedRows, setSelectedRows] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<string>('');


  const { t } = useTranslation();

  const { data: report, isLoading } = useQuery({
    queryKey: ['admin-session-details', sessionId],
    queryFn: () => reportsApi.getAdminSessionAttendanceDetails(sessionId),
    staleTime: 60 * 1000,
  });

  // ── Single row status change ──────────────────────────────────────────────
  const handleStatusChange = useCallback((student: SessionStudentAttendanceItem, newStatus: AttendanceStatusType) => {
    const originalStatus = mapBackendStatusToEditableType(student.attendanceStatus);

    setPendingChanges(prev => {
      const next = new Map(prev);
      if (newStatus === originalStatus) {
        next.delete(student.recordId);
      } else {
        next.set(student.recordId, {
          recordId: student.recordId,
          studentName: student.studentName,
          originalStatus: student.attendanceStatus,
          newStatus,
        });
      }
      return next;
    });
  }, []);

  // ── Bulk apply ────────────────────────────────────────────────────────────
  const handleBulkApply = useCallback(() => {
    if (!bulkStatus || selectedRows.length === 0 || !report) return;

    const newStatus = bulkStatus as AttendanceStatusType;
    const students = report.studentAttendances || [];

    setPendingChanges(prev => {
      const next = new Map(prev);

      for (const rowKey of selectedRows) {
        const student = students.find(s => String(s.studentId) === rowKey);
        if (!student || student.recordId === 0) continue;

        const originalStatus = mapBackendStatusToEditableType(student.attendanceStatus);
        if (newStatus === originalStatus) {
          next.delete(student.recordId);
        } else {
          next.set(student.recordId, {
            recordId: student.recordId,
            studentName: student.studentName,
            originalStatus: student.attendanceStatus,
            newStatus,
          });
        }
      }

      return next;
    });

    setSelectedRows([]);
    setBulkStatus('');
  }, [bulkStatus, selectedRows, report]);

  const resetChanges = useCallback(() => {
    setPendingChanges(new Map());
    setSelectedRows([]);
    setBulkStatus('');
  }, []);

  const handleSave = useCallback(async () => {
    if (pendingChanges.size === 0) return;

    const dto: AdminBulkUpdateAttendanceDto = {
      sessionId,
      updates: Array.from(pendingChanges.values()).map(change => ({
        recordId: change.recordId,
        newStatus: change.newStatus,
      })),
    };

    await onBulkUpdate(dto);
    setPendingChanges(new Map());
    setShowConfirm(false);
  }, [pendingChanges, sessionId, onBulkUpdate]);

  const getEffectiveStatus = useCallback((student: SessionStudentAttendanceItem): AttendanceStatusType => {
    const pending = pendingChanges.get(student.recordId);
    if (pending) return pending.newStatus;
    return mapBackendStatusToEditableType(student.attendanceStatus);
  }, [pendingChanges]);

  // ── Table columns ─────────────────────────────────────────────────────────
  const columns: Column<SessionStudentAttendanceItem>[] = useMemo(() => [
    {
      id: 'studentNumber',
      header: 'Numara',
      accessor: 'studentNumber',
      sortable: true,
      width: '110px',
      cell: (_val: unknown, row: SessionStudentAttendanceItem) => (
        <span className="text-mtu-turquoise-600 dark:text-mtu-turquoise-400 font-mono text-sm font-semibold">
          {row.studentNumber}
        </span>
      ),
    },
    {
      id: 'studentName',
      header: 'Ad Soyad',
      accessor: 'studentName',
      sortable: true,
      cell: (_val: unknown, row: SessionStudentAttendanceItem) => (
        <span className="text-mtu-navy-900 dark:text-white text-sm font-medium">{row.studentName}</span>
      ),
    },
    {
      id: 'status',
      header: 'Durum',
      accessor: 'attendanceStatus',
      sortable: true,
      width: '180px',
      align: 'center',
      cell: (_val: unknown, row: SessionStudentAttendanceItem) => {
        const effectiveStatus = getEffectiveStatus(row);
        const isChanged = pendingChanges.has(row.recordId);

        // Read-only mode: past semester or no record
        if (!isCurrentSemester || row.recordId === 0) {
          const display = getDisplayStatus(row.attendanceStatus);
          return (
            <Badge variant={display.badgeVariant} size="sm">
              {display.label}
            </Badge>
          );
        }

        return (
          <div className={`rounded-lg transition-all duration-200 ${isChanged ? 'ring-2 ring-mtu-gold-400/50 ring-offset-1 ring-offset-transparent' : ''}`}>
            <Select
              options={ATTENDANCE_SELECT_OPTIONS}
              value={effectiveStatus}
              onChange={(val) => handleStatusChange(row, val as AttendanceStatusType)}
              variant="glass-light"
              size="sm"
            />
          </div>
        );
      },
    },
    {
      id: 'attendanceTime',
      header: 'Saat',
      accessor: 'attendanceTime',
      sortable: true,
      width: '80px',
      align: 'center',
      cell: (_val: unknown, row: SessionStudentAttendanceItem) => {
        if (!row.attendanceTime) return <span className="text-mtu-gray-400">—</span>;
        return (
          <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
            {new Date(row.attendanceTime).toLocaleTimeString('tr-TR', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        );
      },
    },
    {
      id: 'location',
      header: 'Konum',
      accessor: 'isLocationValid',
      width: '70px',
      align: 'center',
      cell: (_val: unknown, row: SessionStudentAttendanceItem) => {
        if (!row.isPresent) return <span className="text-mtu-gray-400">—</span>;
        return row.isLocationValid ? (
          <CheckCircle className="w-4 h-4 text-emerald-500 dark:text-emerald-400 mx-auto" />
        ) : (
          <XCircle className="w-4 h-4 text-mtu-orange-500 dark:text-mtu-orange-400 mx-auto" />
        );
      },
    },
    {
      id: 'distance',
      header: 'Mesafe',
      accessor: 'distanceFromClassroom',
      sortable: true,
      width: '80px',
      align: 'center',
      cell: (_val: unknown, row: SessionStudentAttendanceItem) => {
        if (row.distanceFromClassroom == null || !row.isPresent) {
          return <span className="text-mtu-gray-400">—</span>;
        }
        return (
          <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm">
            {row.distanceFromClassroom < 1000
              ? `${Math.round(row.distanceFromClassroom)}m`
              : `${(row.distanceFromClassroom / 1000).toFixed(1)}km`}
          </span>
        );
      },
    },
    {
      id: 'excuse',
      header: 'Mazeret',
      accessor: 'isExcused',
      width: '90px',
      align: 'center',
      cell: (_val: unknown, row: SessionStudentAttendanceItem) => {
        if (!row.isExcused) return <span className="text-mtu-gray-400">—</span>;
        if (!row.excuseStatus) return <span className="text-mtu-gray-400">—</span>;
        return (
          <span title={row.excuseReason ?? ''}>
            <Badge
              variant={row.excuseStatus === 'Approved' ? 'success' : 'warning'}
              size="sm"
            >
              {row.excuseStatus === 'Approved' ? 'Onaylı' : 'Bekliyor'}
            </Badge>
          </span>
        );
      },
    },
  ], [getEffectiveStatus, pendingChanges, isCurrentSemester, handleStatusChange]);

  // ── Derived values ────────────────────────────────────────────────────────
  const sessionDate = report ? new Date(report.sessionDate).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }) : '';

  const modalTitle = report
    ? `${report.courseCode} — ${sessionDate}`
    : 'Oturum Yoklama Detayı';

  const changesCount = pendingChanges.size;
  const sessionTypeConfig = report ? getCourseTypeConfig(report.sessionType) : null;

  return (
    <>
      <Modal isOpen onClose={onClose} title={modalTitle} size="full">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Spinner size="lg" />
          </div>
        ) : report ? (
          <div className="space-y-4">
            {/* Read-only mode warning */}
            {!isCurrentSemester && (
              <GlassCard variant="colored" padding="sm" className="border-amber-300 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-500/5">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <p className="text-sm text-amber-700 dark:text-amber-300 font-medium">
                    Geçmiş dönem verileri salt okunurdur. Düzenleme yapılamaz.
                  </p>
                </div>
              </GlassCard>
            )}

            {/* Session Info Card */}
            <GlassCard variant="colored" padding="sm" className="border-mtu-turquoise-200/60 dark:border-mtu-turquoise-500/20 bg-mtu-turquoise-50/30 dark:bg-mtu-turquoise-500/5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.title')}</p>
                    <p className="text-sm text-mtu-navy-900 dark:text-white font-medium truncate">{report.courseName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300 shrink-0" />
                  <div>
                    <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Saat</p>
                    <p className="text-sm text-mtu-navy-900 dark:text-white font-medium">{report.startTime} - {report.endTime}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-mtu-orange-500 dark:text-mtu-orange-400 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Sınıf</p>
                    <p className="text-sm text-mtu-navy-900 dark:text-white font-medium truncate">{report.classroomName} — {report.buildingName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-mtu-gold-500 dark:text-mtu-gold-400 shrink-0" />
                  <div>
                    <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.courseType')}</p>
                    {sessionTypeConfig && (
                      <Badge variant={sessionTypeConfig.badgeVariant} size="sm" className={sessionTypeConfig.className}>
                        {sessionTypeConfig.label}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </GlassCard>

            {/* Attendance Stats */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {/* Katılım — turquoise ring */}
              <GlassCard variant="colored" padding="sm" className="border-mtu-turquoise-200 dark:border-mtu-turquoise-500/20">
                <div className="text-center">
                  <ProgressRing
                    value={report.attendanceRate ?? 0}
                    size={48}
                    strokeWidth={4}
                    color={getAttendanceColor(report.attendanceRate ?? 0)}
                    showValue
                    className="mx-auto mb-1"
                  />
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 font-medium">Katılım</p>
                </div>
              </GlassCard>

              {/* Katıldı — emerald */}
              <GlassCard variant="colored" padding="sm" className="border-emerald-200 dark:border-emerald-500/20 bg-emerald-50/40 dark:bg-emerald-500/5">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-500 dark:text-emerald-400 shrink-0" />
                  <div>
                    <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{report.attendedStudentsCount}</p>
                    <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('attendance.present')}</p>
                  </div>
                </div>
              </GlassCard>

              {/* Katılmadı — red */}
              <GlassCard variant="colored" padding="sm" className="border-red-200 dark:border-red-500/20 bg-red-50/40 dark:bg-red-500/5">
                <div className="flex items-center gap-2">
                  <XCircle className="w-5 h-5 text-red-500 dark:text-red-400 shrink-0" />
                  <div>
                    <p className="text-lg font-bold text-red-600 dark:text-red-400">{report.absentStudentsCount}</p>
                    <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('attendance.absent')}</p>
                  </div>
                </div>
              </GlassCard>

              {/* Sınıf Dışı — orange */}
              <GlassCard variant="colored" padding="sm" className="border-mtu-orange-200 dark:border-mtu-orange-500/20 bg-mtu-orange-50/40 dark:bg-mtu-orange-500/5">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-mtu-orange-500 dark:text-mtu-orange-400 shrink-0" />
                  <div>
                    <p className="text-lg font-bold text-mtu-orange-600 dark:text-mtu-orange-400">{report.outOfClassStudentsCount}</p>
                    <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Sınıf Dışı</p>
                  </div>
                </div>
              </GlassCard>

              {/* Mazeretli — blue/turquoise */}
              <GlassCard variant="colored" padding="sm" className="border-mtu-turquoise-200 dark:border-mtu-turquoise-500/20 bg-mtu-turquoise-50/40 dark:bg-mtu-turquoise-500/5">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400 shrink-0" />
                  <div>
                    <p className="text-lg font-bold text-mtu-turquoise-600 dark:text-mtu-turquoise-400">{report.excusedStudentsCount}</p>
                    <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('attendance.excused')}</p>
                  </div>
                </div>
              </GlassCard>
            </div>

            {/* Bulk Action Toolbar — visible when rows are selected */}
            {isCurrentSemester && selectedRows.length > 0 && (
              <GlassCard variant="colored" padding="sm" className="border-mtu-gold-300 dark:border-mtu-gold-500/30 bg-mtu-gold-50/50 dark:bg-mtu-gold-500/5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" />
                    <Badge variant="warning" size="sm">
                      {selectedRows.length} öğrenci seçildi
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <div className="w-48">
                      <Select
                        options={ATTENDANCE_SELECT_OPTIONS}
                        value={bulkStatus}
                        onChange={(val) => setBulkStatus(String(val))}
                        placeholder="Durum seçin..."
                        variant="glass-light"
                        size="sm"
                      />
                    </div>
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      onClick={handleBulkApply}
                      disabled={!bulkStatus}
                    >
                      Seçilenlere Uygula
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => { setSelectedRows([]); setBulkStatus(''); }}
                    >
                      Seçimi Temizle
                    </Button>
                  </div>
                </div>
              </GlassCard>
            )}

            {/* Students Table */}
            <DataTable<SessionStudentAttendanceItem>
              data={report.studentAttendances || []}
              columns={columns}
              rowKey="studentId"
              sortable
              selectable={isCurrentSemester}
              selectedRows={selectedRows}
              onSelectionChange={setSelectedRows}
              defaultSort={{ column: 'studentNumber', direction: 'asc' }}
              emptyTitle="Öğrenci bulunamadı"
              emptyDescription="Bu oturumda kayıtlı öğrenci bilgisi yok."
              variant="glass"
              maxHeight="350px"
              stickyHeader
              rowClassName={(row) => {
                const isChanged = pendingChanges.has(row.recordId);
                if (isChanged) {
                  return 'bg-mtu-gold-50/50 dark:bg-mtu-gold-500/5 border-l-2 border-l-mtu-gold-400';
                }
                return '';
              }}
            />

            {/* Footer Actions */}
            {isCurrentSemester && (
              <div className="flex items-center justify-between pt-3 border-t border-mtu-turquoise-100/60 dark:border-mtu-turquoise-500/10">
                <div>
                  {changesCount > 0 && (
                    <Badge variant="warning" size="sm">
                      {changesCount} değişiklik bekliyor
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  {changesCount > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={resetChanges}
                    >
                      <RotateCcw className="w-4 h-4 mr-2" />
                      Sıfırla
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={() => setShowConfirm(true)}
                    disabled={changesCount === 0}
                    isLoading={isUpdating}
                  >
                    Değişiklikleri Kaydet
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-8 text-mtu-gray-500 dark:text-mtu-gray-400">
            Oturum verisi yüklenemedi.
          </div>
        )}
      </Modal>

      {/* Confirm save modal */}
      <ConfirmModal
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        onConfirm={handleSave}
        title="Yoklama Değişikliklerini Kaydet"
        description={`${changesCount} öğrencinin yoklama durumu güncellenecek. Bu işlem geri alınamaz. Devam etmek istiyor musunuz?`}
        confirmText="Kaydet"
        cancelText="Vazgeç"
        variant="warning"
        isLoading={isUpdating}
      />
    </>
  );
}
