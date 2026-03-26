'use client';


import { useState, useEffect, useMemo, useId } from 'react';
import { motion, AnimatePresence, useReducedMotion, type Variants } from 'framer-motion';
import { User, Clock, Check, X, Search, CheckCircle, CheckSquare, MapPin } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Checkbox } from '@/components/atoms/Checkbox';
import { Input } from '@/components/atoms/Input';
import { Spinner } from '@/components/atoms/Spinner';
import { useDebounce } from '@/hooks/useDebounce';
import { useTranslation } from '@/hooks/useTranslation';
import type { LiveAttendanceListProps, AttendanceTab, AttendedStudent, NotAttendedStudent } from '../types';
import { attendanceStatusConfig } from '../types';

// Map AttendanceStatus to Badge variant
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

// Helper function for tab button classes
const getTabButtonClasses = (isActive: boolean, variant: 'success' | 'error') => {
  
  const activeClasses = variant === 'success'
    ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-400'
    : 'bg-red-500/10 text-red-600 border-red-500/30 dark:bg-red-500/20 dark:text-red-400';

  const inactiveClasses = 'text-mtu-gray-500 hover:text-mtu-navy-700 hover:bg-mtu-navy-50/50 dark:text-mtu-gray-400 dark:hover:text-white dark:hover:bg-white/5 border-transparent';

  return `
    flex-1 inline-flex items-center justify-center gap-2 h-9 px-3 text-sm
    font-medium rounded-xl transition-all duration-200 ease-out border
    focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-mtu-turquoise-500
    ${isActive ? activeClasses : inactiveClasses}
  `;
};

// Attended Student Item Component (with checkbox)
interface AttendedStudentItemProps {
  student: AttendedStudent;
  isNew: boolean;
  isVerified: boolean;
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
  onToggle,
  itemVariants,
  prefersReducedMotion,
  index,
  formatTime,
  newLabel,
}: AttendedStudentItemProps) {
  const statusConfig = attendanceStatusConfig[student.status];

  return (
    <motion.li
      key={student.studentId}
      variants={itemVariants}
      initial={isNew ? "initial" : false}
      animate="animate"
      exit="exit"
      transition={{
        duration: prefersReducedMotion ? 0 : 0.3,
        delay: isNew && !prefersReducedMotion ? index * 0.1 : 0,
      }}
      className={`
        flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer
        ${
          isNew
            ? `bg-emerald-500/20 border-emerald-500/50 ${prefersReducedMotion ? '' : 'animate-pulse'}`
            : isVerified
              ? 'bg-emerald-500/5 border-emerald-500/20 hover:bg-emerald-500/10'
              : 'bg-red-500/5 border-red-500/20 hover:bg-red-500/10'
        }
      `}
      onClick={onToggle}
    >
      <Checkbox
        checked={isVerified}
        onChange={onToggle}
        variant="glass"
        size="sm"
      />

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-medium text-mtu-navy-900 dark:text-white truncate">{student.fullName}</p>
          {isNew && <Badge variant="success" size="xs">{newLabel}</Badge>}
        </div>
        <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">{student.studentNumber}</p>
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
    </motion.li>
  );
}

// Not Attended Student Item Component
interface NotAttendedStudentItemProps {
  student: NotAttendedStudent;
  prefersReducedMotion: boolean | null;
  pendingLabel: string;
}

function NotAttendedStudentItem({ student, prefersReducedMotion, pendingLabel }: NotAttendedStudentItemProps) {
  return (
    <motion.li
      key={student.studentId}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: prefersReducedMotion ? 0 : 0.2 }}
      className="flex items-center gap-3 p-3 rounded-xl bg-mtu-navy-50/40 dark:bg-white/5 border border-mtu-navy-200/20 dark:border-white/10"
    >
      <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center shrink-0">
        <User className="w-5 h-5 text-red-400" aria-hidden="true" />
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-medium text-mtu-navy-900 dark:text-white truncate">{student.fullName}</p>
        <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">{student.studentNumber}</p>
      </div>

      <Badge variant="error" size="xs">
        {pendingLabel}
      </Badge>
    </motion.li>
  );
}

// Main Component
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
  const [activeTab, setActiveTab] = useState<AttendanceTab>('present');
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, 300);
  const prefersReducedMotion = useReducedMotion();

  const tabListId = useId();
  const presentPanelId = `panel-present-${tabListId}`;
  const absentPanelId = `panel-absent-${tabListId}`;

  const allChecked = verifiedIds.size === attendedStudents.length && attendedStudents.length > 0;

  // Clear new attendee animations after delay
  useEffect(() => {
  
    if (newAttendeeIds.length > 0) {
      const timer = setTimeout(onClearNewAttendees, 3000);
      return () => clearTimeout(timer);
    }
  }, [newAttendeeIds, onClearNewAttendees]);

  // Filter students
  const filteredAttended = useMemo(
    () =>
      attendedStudents.filter(
        (s) =>
          s.fullName.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
          s.studentNumber.includes(debouncedSearch)
      ),
    [attendedStudents, debouncedSearch]
  );

  const filteredNotAttended = useMemo(
    () =>
      notAttendedStudents.filter(
        (s) =>
          s.fullName.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
          s.studentNumber.includes(debouncedSearch)
      ),
    [notAttendedStudents, debouncedSearch]
  );

  const formatTime = (timeString: string) => {
  
    const date = new Date(timeString);
    return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  };

  const handleTabKeyDown = (e: React.KeyboardEvent) => {
  
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveTab(activeTab === 'present' ? 'absent' : 'present');
    }
  };

  const itemVariants = prefersReducedMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, x: -20, scale: 0.95 },
        animate: { opacity: 1, x: 0, scale: 1 },
        exit: { opacity: 0, x: 20 },
      };

  return (
    <div className="h-full flex flex-col" role="region" aria-label={t('attendance.attendanceList')}>
      {/* Tabs */}
      <div
        className="flex gap-2 p-1 bg-mtu-navy-100/50 dark:bg-white/5 rounded-xl mb-4"
        role="tablist"
        aria-label={t('attendance.filterByStatus')}
      >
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

      {/* Select all / deselect all (only on present tab) */}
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

      {/* Search */}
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

      {/* Tab Panels */}
      <div
        role="tabpanel"
        id={activeTab === 'present' ? presentPanelId : absentPanelId}
        aria-labelledby={`tab-${activeTab}-${tabListId}`}
        className="flex-1 overflow-y-auto min-h-0"
      >
        <AnimatePresence mode="popLayout">
          {activeTab === 'present' ? (
            filteredAttended.length === 0 ? (
              <div className="text-center py-8 text-mtu-gray-500" role="status">
                {searchQuery ? t('attendance.noSearchResults') : t('attendance.noAttendances')}
              </div>
            ) : (
              <ul className="space-y-2 list-none">
                {filteredAttended.map((student, index) => (
                  <AttendedStudentItem
                    key={student.studentId}
                    student={student}
                    isNew={newAttendeeIds.includes(student.studentId)}
                    isVerified={verifiedIds.has(student.studentId)}
                    onToggle={() => onToggleStudent(student.studentId)}
                    itemVariants={itemVariants}
                    prefersReducedMotion={prefersReducedMotion}
                    index={index}
                    formatTime={formatTime}
                    newLabel={t('common.new')}
                  />
                ))}
              </ul>
            )
          ) : filteredNotAttended.length === 0 ? (
            <div className="text-center py-8 text-mtu-gray-500" role="status">
              {searchQuery ? t('attendance.noSearchResults') : t('attendance.allAttended')}
            </div>
          ) : (
            <ul className="space-y-2 list-none">
              {filteredNotAttended.map((student) => (
                <NotAttendedStudentItem
                  key={student.studentId}
                  student={student}
                  prefersReducedMotion={prefersReducedMotion}
                  pendingLabel={t('attendance.statusPending')}
                />
              ))}
            </ul>
          )}
        </AnimatePresence>
      </div>

      {/* Finalize button at the bottom */}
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
