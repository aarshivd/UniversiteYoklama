'use client';

import { motion } from 'framer-motion';
import { AlertTriangle, Clock, MapPin, User } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import type { ConflictInfo } from '../types';

interface ConflictAlertProps {
  conflict: ConflictInfo;
}

export default function ConflictAlert({ conflict }: ConflictAlertProps) {
  if (!conflict.hasConflict || !conflict.conflictingSession) {
    return null;
  }

  const { conflictingSession } = conflict;

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
    >
      <GlassCard
        variant="light"
        padding="md"
        className="border-red-500/50 bg-red-500/10"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5 text-red-400" />
          </div>
          <div>
            <h4 className="text-red-400 font-medium">Çakışma Tespit Edildi!</h4>
            <p className="text-sm text-mtu-gray-400 mt-1">
              Bu zaman diliminde zaten planlanmış bir oturum var:
            </p>
            <div className="mt-3 p-3 rounded-lg bg-white/5 space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <span className="text-white font-medium">
                  {conflictingSession.courseName}
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs text-mtu-gray-400">
                <span className="flex items-center gap-1">
                  <User className="w-3 h-3" />
                  {conflictingSession.teacherName}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {conflictingSession.startTime} - {conflictingSession.endTime}
                </span>
                {conflictingSession.classroomName && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {conflictingSession.classroomName}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}
