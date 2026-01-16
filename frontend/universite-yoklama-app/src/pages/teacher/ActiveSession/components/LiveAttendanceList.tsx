'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Clock, Check, X, Search } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { Input } from '@/components/atoms/Input';
import type { AttendedStudent, NotAttendedStudent, AttendanceTab } from '../types';
import { attendanceStatusConfig } from '../types';

interface LiveAttendanceListProps {
  attendedStudents: AttendedStudent[];
  notAttendedStudents: NotAttendedStudent[];
  newAttendeeIds: number[];
  onClearNewAttendees: () => void;
}

export default function LiveAttendanceList({
  attendedStudents,
  notAttendedStudents,
  newAttendeeIds,
  onClearNewAttendees,
}: LiveAttendanceListProps) {
  const [activeTab, setActiveTab] = useState<AttendanceTab>('present');
  const [searchQuery, setSearchQuery] = useState('');

  // Clear new attendee animations after delay
  useEffect(() => {
    if (newAttendeeIds.length > 0) {
      const timer = setTimeout(() => {
        onClearNewAttendees();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [newAttendeeIds, onClearNewAttendees]);

  // Filter by search
  const filteredAttended = attendedStudents.filter(
    s => s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
         s.studentNumber.includes(searchQuery)
  );

  const filteredNotAttended = notAttendedStudents.filter(
    s => s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
         s.studentNumber.includes(searchQuery)
  );

  // Format time
  const formatTime = (timeString: string) => {
    const date = new Date(timeString);
    return date.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="h-full flex flex-col">
      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-white/5 rounded-xl mb-4">
        <button
          onClick={() => setActiveTab('present')}
          className={`
            flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all
            ${activeTab === 'present'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'text-mtu-gray-400 hover:text-white hover:bg-white/5'
            }
          `}
        >
          <Check className="w-4 h-4" />
          Katılanlar
          <Badge variant="success" size="xs">{attendedStudents.length}</Badge>
        </button>
        <button
          onClick={() => setActiveTab('absent')}
          className={`
            flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition-all
            ${activeTab === 'absent'
              ? 'bg-red-500/20 text-red-400 border border-red-500/30'
              : 'text-mtu-gray-400 hover:text-white hover:bg-white/5'
            }
          `}
        >
          <X className="w-4 h-4" />
          Katılmayanlar
          <Badge variant="error" size="xs">{notAttendedStudents.length}</Badge>
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
        <Input
          type="text"
          placeholder="İsim veya numara ile ara..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-mtu-gray-500 h-10"
        />
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
        <AnimatePresence mode="popLayout">
          {activeTab === 'present' ? (
            filteredAttended.length === 0 ? (
              <div className="text-center py-8 text-mtu-gray-500">
                {searchQuery ? 'Aramanızla eşleşen öğrenci bulunamadı' : 'Henüz katılım yok'}
              </div>
            ) : (
              filteredAttended.map((student, index) => {
                const isNew = newAttendeeIds.includes(student.studentId);
                const statusConfig = attendanceStatusConfig[student.status];

                return (
                  <motion.div
                    key={student.studentId}
                    initial={isNew ? { opacity: 0, x: -20, scale: 0.95 } : false}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 20 }}
                    transition={{ duration: 0.3, delay: isNew ? index * 0.1 : 0 }}
                    className={`
                      flex items-center gap-3 p-3 rounded-xl border transition-all
                      ${isNew
                        ? 'bg-emerald-500/20 border-emerald-500/50 animate-pulse'
                        : 'bg-white/5 border-white/10'
                      }
                    `}
                  >
                    {/* Avatar */}
                    <div className={`
                      w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0
                      ${isNew ? 'bg-emerald-500/30' : 'bg-white/10'}
                    `}>
                      <User className={`w-5 h-5 ${isNew ? 'text-emerald-400' : 'text-mtu-gray-400'}`} />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-white truncate">
                          {student.fullName}
                        </p>
                        {isNew && (
                          <Badge variant="success" size="xs">Yeni</Badge>
                        )}
                      </div>
                      <p className="text-xs text-mtu-gray-400">
                        {student.studentNumber}
                      </p>
                    </div>

                    {/* Status & Time */}
                    <div className="text-right flex-shrink-0">
                      <Badge
                        variant="soft"
                        size="xs"
                        className={`${statusConfig.color}`}
                      >
                        {statusConfig.label}
                      </Badge>
                      <div className="flex items-center gap-1 mt-1 text-xs text-mtu-gray-500">
                        <Clock className="w-3 h-3" />
                        {formatTime(student.attendanceTime)}
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )
          ) : (
            filteredNotAttended.length === 0 ? (
              <div className="text-center py-8 text-mtu-gray-500">
                {searchQuery ? 'Aramanızla eşleşen öğrenci bulunamadı' : 'Tüm öğrenciler katılım yaptı!'}
              </div>
            ) : (
              filteredNotAttended.map((student) => (
                <motion.div
                  key={student.studentId}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/10"
                >
                  {/* Avatar */}
                  <div className="w-10 h-10 rounded-full bg-red-500/10 flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-red-400" />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-white truncate">
                      {student.fullName}
                    </p>
                    <p className="text-xs text-mtu-gray-400">
                      {student.studentNumber}
                    </p>
                  </div>

                  {/* Status */}
                  <Badge variant="error" size="xs">
                    Bekleniyor
                  </Badge>
                </motion.div>
              ))
            )
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
