'use client';


import { useState, useEffect, useMemo, useId, useRef } from 'react';
import { motion, useReducedMotion, type Variants } from 'framer-motion';
import { useVirtualizer } from '@tanstack/react-virtual';
import { Clock, Check, X, Search, CheckCircle, CheckSquare, MapPin, Users, AlertTriangle, QrCode, Network } from 'lucide-react';
import { Avatar } from '@/components/atoms/Avatar';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Checkbox } from '@/components/atoms/Checkbox';
import { Input } from '@/components/atoms/Input';
import { Spinner } from '@/components/atoms/Spinner';
import { useDebounce } from '@/hooks/useDebounce';
import { useTranslation } from '@/hooks/useTranslation';
import { getStudentPhotoSrc } from '@/utils/profilePhoto';
import type { LiveAttendanceListProps, AttendanceTab, AttendedStudent, NotAttendedStudent } from '../types';
import { attendanceStatusConfig } from '../types';
import { buildDuplicateIpMap, buildDuplicateStudentSet } from '../utils/duplicateIp';

const getStatusVariant = (status: string): 'success' | 'error' | 'warning' | 'info' => {

  switch (status) {
    case 'Present':
      return 'success';
    case 'Absent':
      return 'error';
    case 'Late':
      return 'warning';
    case 'Excused':
      return 'info';
    default:
      return 'success';
  }
};

const getTabButtonClasses = (isActive: boolean, variant: 'primary' | 'success' | 'error') => {

  let activeClasses: string;
  if (variant === 'success') {
    activeClasses = 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-400';
  } else if (variant === 'error') {
    activeClasses = 'bg-red-500/10 text-red-600 border-red-500/30 dark:bg-red-500/20 dark:text-red-400';
  } else {
    activeClasses = 'bg-mtu-turquoise-500/10 text-mtu-turquoise-600 border-mtu-turquoise-500/30 dark:bg-mtu-turquoise-500/20 dark:text-mtu-turquoise-400';
  }

  const inactiveClasses = 'text-mtu-gray-500 hover:text-mtu-navy-700 hover:bg-mtu-navy-50/50 dark:text-mtu-gray-400 dark:hover:text-white dark:hover:bg-white/5 border-transparent';

  return `
    flex-1 inline-flex items-center justify-center gap-2 h-9 px-3 text-sm
    font-medium rounded-xl transition-all duration-200 ease-out border
    focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-mtu-turquoise-500
    ${isActive ? activeClasses : inactiveClasses}
  `;
};

interface ClassStudentItemProps {
  studentId: number;
  fullName: string;
  studentNumber: string;
  profilePhotoUpdatedAt?: string | null;
  attended?: AttendedStudent;
  isVerified: boolean;
  isDuplicateIp: boolean;
  onToggle: () => void;
  prefersReducedMotion: boolean | null;
}

function ClassStudentItem({
  studentId,
  fullName,
  studentNumber,
  profilePhotoUpdatedAt,
  attended,
  isVerified,
  isDuplicateIp,
  onToggle,
  prefersReducedMotion,
}: Readonly<ClassStudentItemProps>) {
  const isInsideClass = attended?.isLocationValid === true;
  const isOutsideClass = attended != null && attended.isLocationValid === false;
  const noQrScan = attended == null;

  let bgColor = 'bg-mtu-navy-50/40 dark:bg-white/5 border-mtu-navy-200/20 dark:border-white/10';
  if (isDuplicateIp) {
    bgColor = 'bg-mtu-gold-500/15 border-mtu-gold-500/60 dark:bg-mtu-gold-500/20 dark:border-mtu-gold-500/60';
  } else if (isVerified && isInsideClass) {
    bgColor = 'bg-emerald-500/5 border-emerald-500/30 dark:bg-emerald-500/10 dark:border-emerald-500/30';
  } else if (isVerified && (isOutsideClass || noQrScan)) {
    bgColor = 'bg-mtu-gold-500/10 border-mtu-gold-500/40 dark:bg-mtu-gold-500/15 dark:border-mtu-gold-500/40';
  } else if (isOutsideClass) {
    bgColor = 'bg-mtu-orange-500/5 border-mtu-orange-400/30 dark:bg-mtu-orange-500/10 dark:border-mtu-orange-500/30';
  }

  const photoSrc = getStudentPhotoSrc(studentId, profilePhotoUpdatedAt);

  return (
    <motion.div
      key={studentId}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
      onClick={onToggle}
      className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer hover:brightness-110 ${bgColor}`}
    >
      <Checkbox
        checked={isVerified}
        onChange={onToggle}
        variant="glass"
        size="sm"
      />

      <Avatar src={photoSrc} name={fullName} size="sm" />

      <div className="flex-1 min-w-0">
        <p className="font-medium text-mtu-navy-900 dark:text-white truncate">{fullName}</p>
        <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">{studentNumber}</p>
        {attended?.ipAddress && (
          <span
            className="flex items-center gap-1 text-[10px] text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5 font-mono"
            title={attended.userAgent ?? undefined}
          >
            <Network className="w-2.5 h-2.5" aria-hidden="true" />
            {attended.ipAddress}
          </span>
        )}
      </div>

      <div className="flex flex-col items-end gap-1 shrink-0">
        {isDuplicateIp && (
          <Badge variant="warning" size="xs" className="border-mtu-gold-500/60">
            <AlertTriangle className="w-3 h-3 mr-1" aria-hidden="true" />
            Şüpheli IP
          </Badge>
        )}
        {isInsideClass && (
          <Badge variant="success" size="xs">
            <QrCode className="w-3 h-3 mr-1" />
            Sınıf-İçi
          </Badge>
        )}
        {isOutsideClass && (
          <Badge variant="warning" size="xs">
            <AlertTriangle className="w-3 h-3 mr-1" />
            Sınıf Dışı
          </Badge>
        )}
        {noQrScan && !isVerified && (
          <Badge variant="default" size="xs">
            QR Yok
          </Badge>
        )}
        {isVerified && (isOutsideClass || noQrScan) && (
          <Badge variant="warning" size="xs" className="border-mtu-gold-500/40">
            Manuel
          </Badge>
        )}
        {attended?.distanceFromClassroom != null && (
          <span className="flex items-center gap-1 text-[10px] text-mtu-gray-500">
            <MapPin className="w-2.5 h-2.5" />
            {Math.round(attended.distanceFromClassroom)}m
          </span>
        )}
      </div>
    </motion.div>
  );
}

interface AttendedStudentItemProps {
  student: AttendedStudent;
  isNew: boolean;
  isVerified: boolean;
  isDuplicateIp: boolean;
  onToggle: () => void;
  itemVariants: Variants;
  prefersReducedMotion: boolean | null;
  index: number;
  formatTime: (time: string) => string;
  newLabel: string;
}

function AttendedStudentItem({
  student,
  isNew,
  isVerified,
  isDuplicateIp,
  onToggle,
  itemVariants,
  prefersReducedMotion,
  index,
  formatTime,
  newLabel,
}: AttendedStudentItemProps) {
  const statusConfig = attendanceStatusConfig[student.status];

  let rowClass: string;
  if (isDuplicateIp) {
    rowClass = `bg-mtu-gold-500/15 border-mtu-gold-500/60 hover:bg-mtu-gold-500/20 ${prefersReducedMotion ? '' : 'animate-pulse'}`;
  } else if (isNew) {
    rowClass = `bg-emerald-500/20 border-emerald-500/50 ${prefersReducedMotion ? '' : 'animate-pulse'}`;
  } else if (isVerified) {
    rowClass = 'bg-emerald-500/5 border-emerald-500/20 hover:bg-emerald-500/10';
  } else {
    rowClass = 'bg-red-500/5 border-red-500/20 hover:bg-red-500/10';
  }

  const photoSrc = getStudentPhotoSrc(student.studentId, student.profilePhotoUpdatedAt);

  return (
    <motion.div
      key={student.studentId}
      variants={itemVariants}
      initial={isNew ? "initial" : false}
      animate="animate"
      transition={{
        duration: prefersReducedMotion ? 0 : 0.3,
        delay: isNew && !prefersReducedMotion ? Math.min(index * 0.02, 0.3) : 0,
      }}
      className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer ${rowClass}`}
      onClick={onToggle}
    >
      <Checkbox
        checked={isVerified}
        onChange={onToggle}
        variant="glass"
        size="sm"
      />

      <Avatar src={photoSrc} name={student.fullName} size="sm" />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-medium text-mtu-navy-900 dark:text-white truncate">{student.fullName}</p>
          {isNew && <Badge variant="success" size="xs">{newLabel}</Badge>}
          {isDuplicateIp && (
            <Badge variant="warning" size="xs" className="border-mtu-gold-500/60">
              <AlertTriangle className="w-3 h-3 mr-1" aria-hidden="true" />
              Şüpheli IP
            </Badge>
          )}
        </div>
        <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">{student.studentNumber}</p>
        {student.ipAddress && (
          <span
            className="flex items-center gap-1 text-[10px] text-mtu-gray-500 dark:text-mtu-gray-400 mt-0.5 font-mono"
            title={student.userAgent ?? undefined}
          >
            <Network className="w-2.5 h-2.5" aria-hidden="true" />
            {student.ipAddress}
          </span>
        )}
      </div>

      <div className="text-right shrink-0">
        <Badge variant={getStatusVariant(student.status)} size="xs">
          {statusConfig.label}
        </Badge>
        {student.distanceFromClassroom != null && (
          <div className="flex items-center justify-end gap-1 mt-1 text-xs">
            <MapPin className="w-3 h-3" aria-hidden="true" />
            <span className={student.isLocationValid ? 'text-emerald-400' : 'text-red-400'}>
              {Math.round(student.distanceFromClassroom)}m
            </span>
          </div>
        )}
        <div className="flex items-center justify-end gap-1 mt-1 text-xs text-mtu-gray-500">
          <Clock className="w-3 h-3" aria-hidden="true" />
          <time dateTime={student.attendanceTime}>{formatTime(student.attendanceTime)}</time>
        </div>
      </div>
    </motion.div>
  );
}

interface NotAttendedStudentItemProps {
  student: NotAttendedStudent;
  prefersReducedMotion: boolean | null;
  pendingLabel: string;
}

function NotAttendedStudentItem({ student, prefersReducedMotion, pendingLabel }: NotAttendedStudentItemProps) {
  const photoSrc = getStudentPhotoSrc(student.studentId, student.profilePhotoUpdatedAt);
  return (
    <motion.div
      key={student.studentId}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
      className="flex items-center gap-3 p-3 rounded-xl bg-mtu-navy-50/40 dark:bg-white/5 border border-mtu-navy-200/20 dark:border-white/10"
    >
      <Avatar src={photoSrc} name={student.fullName} size="md" />

      <div className="flex-1 min-w-0">
        <p className="font-medium text-mtu-navy-900 dark:text-white truncate">{student.fullName}</p>
        <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">{student.studentNumber}</p>
      </div>

      <Badge variant="error" size="xs">
        {pendingLabel}
      </Badge>
    </motion.div>
  );
}

export default function LiveAttendanceList({
  attendedStudents,
  notAttendedStudents,
  newAttendeeIds,
  onClearNewAttendees,
  verifiedIds,
  onToggleStudent,
  onToggleAll,
  onFinalize,
  isEnding,
}: LiveAttendanceListProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<AttendanceTab>('class');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);
  const prefersReducedMotion = useReducedMotion();

  const tabListId = useId();
  const classPanelId = `panel-class-${tabListId}`;
  const presentPanelId = `panel-present-${tabListId}`;
  const absentPanelId = `panel-absent-${tabListId}`;

  const allStudents = useMemo(() => {

    const attendedById = new Map(attendedStudents.map(s => [s.studentId, s]));
    const merged = [
      ...attendedStudents.map(s => ({
        studentId: s.studentId,
        fullName: s.fullName,
        studentNumber: s.studentNumber,
        profilePhotoUpdatedAt: s.profilePhotoUpdatedAt ?? null,
        attended: attendedById.get(s.studentId),
      })),
      ...notAttendedStudents.map(s => ({
        studentId: s.studentId,
        fullName: s.fullName,
        studentNumber: s.studentNumber,
        profilePhotoUpdatedAt: s.profilePhotoUpdatedAt ?? null,
        attended: undefined as AttendedStudent | undefined,
      })),
    ];
    return merged.sort((a, b) => a.fullName.localeCompare(b.fullName, 'tr'));
  }, [attendedStudents, notAttendedStudents]);

  const totalEnrolled = allStudents.length;

  const insideClassCount = useMemo(() => attendedStudents.filter(s => s.isLocationValid).length, [attendedStudents]);
  const outsideClassCount = useMemo(() => attendedStudents.filter(s => !s.isLocationValid).length, [attendedStudents]);

  const allInsideAreVerified = useMemo(() => {

    if (insideClassCount === 0) return false;
    return attendedStudents
      .filter(s => s.isLocationValid)
      .every(s => verifiedIds.has(s.studentId));
  }, [attendedStudents, verifiedIds, insideClassCount]);

  const manualCount = useMemo(() => {

    let n = 0;
    for (const id of verifiedIds) {
      const att = attendedStudents.find(a => a.studentId === id);
      if (!att || !att.isLocationValid) n++;
    }
    return n;
  }, [verifiedIds, attendedStudents]);

  const allChecked = verifiedIds.size === attendedStudents.length && attendedStudents.length > 0;

  useEffect(() => {

    if (newAttendeeIds.length > 0) {
      const timer = setTimeout(onClearNewAttendees, 3000);
      return () => clearTimeout(timer);
    }
  }, [newAttendeeIds, onClearNewAttendees]);

  const lc = debouncedSearch.toLowerCase();
  const duplicateIpMap = useMemo(
    () => buildDuplicateIpMap(attendedStudents),
    [attendedStudents]
  );

  const duplicateStudentIds = useMemo(
    () => buildDuplicateStudentSet(duplicateIpMap),
    [duplicateIpMap]
  );

  const duplicateIpGroupCount = duplicateIpMap.size;

  const filteredAll = useMemo(
    () => {
      const filtered = allStudents.filter(s => s.fullName.toLowerCase().includes(lc) || s.studentNumber.includes(debouncedSearch));
      return [...filtered].sort((a, b) => {
        const aDup = duplicateStudentIds.has(a.studentId) ? 0 : 1;
        const bDup = duplicateStudentIds.has(b.studentId) ? 0 : 1;
        return aDup - bDup;
      });
    },
    [allStudents, lc, debouncedSearch, duplicateStudentIds]
  );

  const filteredAttended = useMemo(
    () => {
      const filtered = attendedStudents.filter(
        (s) =>
          s.fullName.toLowerCase().includes(lc) ||
          s.studentNumber.includes(debouncedSearch)
      );
      return [...filtered].sort((a, b) => {
        const aDup = duplicateStudentIds.has(a.studentId) ? 0 : 1;
        const bDup = duplicateStudentIds.has(b.studentId) ? 0 : 1;
        return aDup - bDup;
      });
    },
    [attendedStudents, lc, debouncedSearch, duplicateStudentIds]
  );

  const filteredNotAttended = useMemo(
    () =>
      notAttendedStudents.filter(
        (s) =>
          s.fullName.toLowerCase().includes(lc) ||
          s.studentNumber.includes(debouncedSearch)
      ),
    [notAttendedStudents, lc, debouncedSearch]
  );

  const listRef = useRef<HTMLDivElement>(null);

  const allVirtualizer = useVirtualizer({
    count: filteredAll.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => 72,
    overscan: 5,
  });

  const attendedVirtualizer = useVirtualizer({
    count: filteredAttended.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => 84,
    overscan: 5,
  });

  const absentVirtualizer = useVirtualizer({
    count: filteredNotAttended.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => 72,
    overscan: 5,
  });

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [activeTab]);

  const formatTime = (timeString: string) => {

    const date = new Date(timeString);
    return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  };

  const handleTabKeyDown = (e: React.KeyboardEvent) => {

    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const order: AttendanceTab[] = ['class', 'present', 'absent'];
      const idx = order.indexOf(activeTab);
      const next = e.key === 'ArrowRight' ? (idx + 1) % order.length : (idx - 1 + order.length) % order.length;
      const target = order[next] ?? 'class';
      setActiveTab(target);
    }
  };

  const handleToggleAllInside = () => {

    onToggleAll();
  };

  const itemVariants = prefersReducedMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, x: -20, scale: 0.95 },
        animate: { opacity: 1, x: 0, scale: 1 },
        exit: { opacity: 0, x: 20 },
      };

  let activePanelId = classPanelId;
  if (activeTab === 'present') activePanelId = presentPanelId;
  else if (activeTab === 'absent') activePanelId = absentPanelId;

  return (
    <div className="h-full flex flex-col" role="region" aria-label={t('attendance.attendanceList')}>
      {}
      <div
        className="flex gap-2 p-1 bg-mtu-navy-100/50 dark:bg-white/5 rounded-xl mb-4"
        role="tablist"
        aria-label={t('attendance.filterByStatus')}
      >
        <button
          type="button"
          role="tab"
          id={`tab-class-${tabListId}`}
          {...{ 'aria-selected': activeTab === 'class' ? 'true' : 'false' }}
          aria-controls={classPanelId}
          tabIndex={activeTab === 'class' ? 0 : -1}
          onClick={() => setActiveTab('class')}
          onKeyDown={handleTabKeyDown}
          className={getTabButtonClasses(activeTab === 'class', 'primary')}
          aria-label={`Sınıf — ${totalEnrolled} öğrenci`}
        >
          <Users className="w-4 h-4" aria-hidden="true" />
          <span>Sınıf</span>
          <Badge variant="info" size="xs" aria-hidden="true">
            {totalEnrolled}
          </Badge>
        </button>
        <button
          type="button"
          role="tab"
          id={`tab-present-${tabListId}`}
          {...{ 'aria-selected': activeTab === 'present' ? 'true' : 'false' }}
          aria-controls={presentPanelId}
          tabIndex={activeTab === 'present' ? 0 : -1}
          onClick={() => setActiveTab('present')}
          onKeyDown={handleTabKeyDown}
          className={getTabButtonClasses(activeTab === 'present', 'success')}
          aria-label={t('attendance.showAttended', { count: String(attendedStudents.length) })}
        >
          <Check className="w-4 h-4" aria-hidden="true" />
          <span>{t('attendance.attended')}</span>
          <Badge variant="success" size="xs" aria-hidden="true">
            {attendedStudents.length}
          </Badge>
        </button>
        <button
          type="button"
          role="tab"
          id={`tab-absent-${tabListId}`}
          {...{ 'aria-selected': activeTab === 'absent' ? 'true' : 'false' }}
          aria-controls={absentPanelId}
          tabIndex={activeTab === 'absent' ? 0 : -1}
          onClick={() => setActiveTab('absent')}
          onKeyDown={handleTabKeyDown}
          className={getTabButtonClasses(activeTab === 'absent', 'error')}
          aria-label={t('attendance.showNotAttended', { count: String(notAttendedStudents.length) })}
        >
          <X className="w-4 h-4" aria-hidden="true" />
          <span>{t('attendance.notAttended')}</span>
          <Badge variant="error" size="xs" aria-hidden="true">
            {notAttendedStudents.length}
          </Badge>
        </button>
      </div>

      {}
      {activeTab === 'class' && totalEnrolled > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="text-mtu-gray-600 dark:text-mtu-gray-400">
              <strong className="text-mtu-navy-900 dark:text-white">{verifiedIds.size}</strong> / {totalEnrolled} onaylı
            </span>
            <span className="text-emerald-600 dark:text-emerald-400">• {insideClassCount} sınıf-içi</span>
            {outsideClassCount > 0 && (
              <span className="text-mtu-orange-600 dark:text-mtu-orange-400">• {outsideClassCount} sınıf-dışı</span>
            )}
            {manualCount > 0 && (
              <span className="text-mtu-gold-600 dark:text-mtu-gold-400">• {manualCount} manuel</span>
            )}
          </div>
          {insideClassCount > 0 && (
            <Button variant="ghost" size="sm" onClick={handleToggleAllInside} className="text-xs">
              <CheckSquare className="w-3.5 h-3.5 mr-1" />
              {allInsideAreVerified ? 'Sınıf-İçi Tikleri Kaldır' : 'Sınıf-İçi Tümünü Seç'}
            </Button>
          )}
        </div>
      )}

      {}
      {activeTab === 'present' && attendedStudents.length > 0 && (
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">
            {t('attendance.selectedCount', { verified: String(verifiedIds.size), total: String(attendedStudents.length) })}
          </span>
          <Button variant="ghost" size="sm" onClick={onToggleAll} className="text-xs">
            <CheckSquare className="w-3.5 h-3.5 mr-1" />
            {allChecked ? t('attendance.deselectAll') : t('common.selectAll')}
          </Button>
        </div>
      )}

      {duplicateIpGroupCount > 0 && (
        <div
          className="mb-3 p-3 rounded-xl bg-mtu-gold-500/10 border border-mtu-gold-500/40 text-xs flex items-start gap-2"
          role="alert"
        >
          <AlertTriangle className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-mtu-gold-700 dark:text-mtu-gold-300">
              Şüpheli IP tespit edildi
            </p>
            <p className="text-mtu-gold-700/80 dark:text-mtu-gold-300/80 mt-0.5">
              {duplicateStudentIds.size} öğrenci, {duplicateIpGroupCount} farklı IP'de gruplandı. Aynı cihazdan giriş yapan öğrenciler listenin en üstüne sabitlendi.
            </p>
          </div>
        </div>
      )}

      {}
      <div className="relative mb-4">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400"
          aria-hidden="true"
        />
        <Input
          type="search"
          placeholder={t('attendance.searchPlaceholder')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-mtu-navy-50/40 border-mtu-navy-200/20 text-mtu-navy-900 placeholder:text-mtu-gray-400 dark:bg-white/5 dark:border-white/10 dark:text-white dark:placeholder:text-mtu-gray-500 h-10"
          aria-label={t('attendance.searchStudents')}
          aria-describedby="search-hint"
        />
        <span id="search-hint" className="sr-only">
          {t('attendance.searchHint')}
        </span>
      </div>

      {}
      <div
        ref={listRef}
        role="tabpanel"
        id={activePanelId}
        aria-labelledby={`tab-${activeTab}-${tabListId}`}
        className="flex-1 overflow-y-auto min-h-0"
      >
        {activeTab === 'class' && (
          filteredAll.length === 0 ? (
            <div className="text-center py-8 text-mtu-gray-500" role="status">
              {searchQuery ? t('attendance.noSearchResults') : 'Bu derse kayıtlı öğrenci yok'}
            </div>
          ) : (
            <div
              style={{ height: `${allVirtualizer.getTotalSize()}px`, position: 'relative' }}
              role="list"
              aria-label="Sınıf öğrencileri"
            >
              {allVirtualizer.getVirtualItems().map((virtualRow) => {
                const s = filteredAll[virtualRow.index]!;
                return (
                  <div
                    key={virtualRow.key}
                    data-index={virtualRow.index}
                    ref={allVirtualizer.measureElement}
                    role="listitem"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      transform: `translateY(${virtualRow.start}px)`,
                      paddingBottom: '8px',
                    }}
                  >
                    <ClassStudentItem
                      studentId={s.studentId}
                      fullName={s.fullName}
                      studentNumber={s.studentNumber}
                      profilePhotoUpdatedAt={s.profilePhotoUpdatedAt}
                      attended={s.attended}
                      isVerified={verifiedIds.has(s.studentId)}
                      isDuplicateIp={duplicateStudentIds.has(s.studentId)}
                      onToggle={() => onToggleStudent(s.studentId)}
                      prefersReducedMotion={prefersReducedMotion}
                    />
                  </div>
                );
              })}
            </div>
          )
        )}
        {activeTab === 'present' && (
          filteredAttended.length === 0 ? (
            <div className="text-center py-8 text-mtu-gray-500" role="status">
              {searchQuery ? t('attendance.noSearchResults') : t('attendance.noAttendances')}
            </div>
          ) : (
            <div
              style={{ height: `${attendedVirtualizer.getTotalSize()}px`, position: 'relative' }}
              role="list"
              aria-label="Katılan öğrenciler"
            >
              {attendedVirtualizer.getVirtualItems().map((virtualRow) => {
                const student = filteredAttended[virtualRow.index]!;
                return (
                  <div
                    key={virtualRow.key}
                    data-index={virtualRow.index}
                    ref={attendedVirtualizer.measureElement}
                    role="listitem"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      transform: `translateY(${virtualRow.start}px)`,
                      paddingBottom: '8px',
                    }}
                  >
                    <AttendedStudentItem
                      student={student}
                      isNew={newAttendeeIds.includes(student.studentId)}
                      isVerified={verifiedIds.has(student.studentId)}
                      isDuplicateIp={duplicateStudentIds.has(student.studentId)}
                      onToggle={() => onToggleStudent(student.studentId)}
                      itemVariants={itemVariants}
                      prefersReducedMotion={prefersReducedMotion}
                      index={virtualRow.index}
                      formatTime={formatTime}
                      newLabel={t('common.new')}
                    />
                  </div>
                );
              })}
            </div>
          )
        )}
        {activeTab === 'absent' && (
          filteredNotAttended.length === 0 ? (
            <div className="text-center py-8 text-mtu-gray-500" role="status">
              {searchQuery ? t('attendance.noSearchResults') : t('attendance.allAttended')}
            </div>
          ) : (
            <div
              style={{ height: `${absentVirtualizer.getTotalSize()}px`, position: 'relative' }}
              role="list"
              aria-label="Katılmayan öğrenciler"
            >
              {absentVirtualizer.getVirtualItems().map((virtualRow) => {
                const student = filteredNotAttended[virtualRow.index]!;
                return (
                  <div
                    key={virtualRow.key}
                    data-index={virtualRow.index}
                    ref={absentVirtualizer.measureElement}
                    role="listitem"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      transform: `translateY(${virtualRow.start}px)`,
                      paddingBottom: '8px',
                    }}
                  >
                    <NotAttendedStudentItem
                      student={student}
                      prefersReducedMotion={prefersReducedMotion}
                      pendingLabel={t('attendance.statusPending')}
                    />
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>

      {}
      <div className="pt-4 mt-4 border-t border-mtu-navy-200/20 dark:border-white/10">
        <Button
          variant="primary"
          size="lg"
          onClick={onFinalize}
          disabled={isEnding}
          className="w-full bg-red-500 hover:bg-red-600 border-red-500"
        >
          {isEnding ? (
            <>
              <Spinner size="sm" className="mr-2" />
              {t('attendance.ending')}
            </>
          ) : (
            <>
              <CheckCircle className="w-5 h-5 mr-2" />
              {t('attendance.endSessionWithCount', { count: String(verifiedIds.size) })}
            </>
          )}
        </Button>
        <p className="text-xs text-mtu-gray-500 text-center mt-2">
          {t('attendance.finalizeHint')}
        </p>
      </div>
    </div>
  );
}

