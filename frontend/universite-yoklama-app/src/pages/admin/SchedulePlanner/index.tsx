'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, List, GripVertical } from 'lucide-react';
import { Spinner } from '@/components/atoms/Spinner';
import { Button } from '@/components/atoms/Button';
import { usersApi, classroomsApi } from '@/services/api';
import { cn } from '@/utils/cn';

import SchedulePlannerTab from './components/SchedulePlannerTab';
import DnDScheduleView from './components/DnDScheduleView';
import type { Teacher, Classroom } from './types';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

type ViewMode = 'list' | 'dnd';

export default function SchedulePlanner() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>('dnd');

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [teachersData, classroomsData] = await Promise.all([
        usersApi.getTeachers(),
        classroomsApi.getAll(),
      ]);
      setTeachers(teachersData.items);
      setClassrooms(classroomsData);
    } catch (err) {
      console.error('SchedulePlanner fetch error:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  if (isLoading && !teachers.length && !classrooms.length) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Veriler yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white flex items-center gap-3">
            <div className="p-2.5 rounded-xl glass-card bg-gradient-to-br from-mtu-turquoise-100/80 to-mtu-navy-100/40 dark:from-mtu-turquoise-500/20 dark:to-mtu-navy-500/10 border border-mtu-turquoise-300/50 dark:border-mtu-turquoise-500/30 shadow-md shadow-mtu-turquoise-500/10">
              <CalendarDays className="w-6 h-6 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
            </div>
            Program Planlama
          </h1>
          <p className="text-mtu-navy-600 dark:text-mtu-gray-400 mt-1">
            Dönem için toplu ders programı oluşturun
          </p>
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center gap-1 p-1.5 rounded-xl glass-light bg-mtu-navy-50/60 dark:bg-mtu-navy-800/40 border border-mtu-navy-200/40 dark:border-mtu-navy-600/30 shadow-sm">
          <button
            onClick={() => setViewMode('list')}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200',
              viewMode === 'list'
                ? 'bg-gradient-to-r from-mtu-turquoise-500 to-mtu-turquoise-600 text-white shadow-md shadow-mtu-turquoise-500/30'
                : 'text-mtu-navy-600 dark:text-mtu-gray-400 hover:text-mtu-navy-800 dark:hover:text-white hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-turquoise-500/10'
            )}
          >
            <List className="w-4 h-4" />
            Liste
          </button>
          <button
            onClick={() => setViewMode('dnd')}
            className={cn(
              'flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold transition-all duration-200',
              viewMode === 'dnd'
                ? 'bg-gradient-to-r from-mtu-turquoise-500 to-mtu-turquoise-600 text-white shadow-md shadow-mtu-turquoise-500/30'
                : 'text-mtu-navy-600 dark:text-mtu-gray-400 hover:text-mtu-navy-800 dark:hover:text-white hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-turquoise-500/10'
            )}
          >
            <GripVertical className="w-4 h-4" />
            Sürükle-Bırak
          </button>
        </div>
      </motion.div>

      {/* Content based on view mode */}
      <motion.div variants={itemVariants}>
        {viewMode === 'list' ? (
          <SchedulePlannerTab
            teachers={teachers}
            classrooms={classrooms}
          />
        ) : (
          <DnDScheduleView
            teachers={teachers}
            classrooms={classrooms}
          />
        )}
      </motion.div>
    </motion.div>
  );
}
