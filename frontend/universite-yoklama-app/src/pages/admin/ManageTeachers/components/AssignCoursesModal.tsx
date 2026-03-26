'use client';


import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Search,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { coursesApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { Teacher } from '../types';

interface AssignCoursesModalProps {
  teacher: Teacher;
  onClose: () => void;
}

export default function AssignCoursesModal({
  teacher,
  onClose,
}: AssignCoursesModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddPanel, setShowAddPanel] = useState(false);
  const queryClient = useQueryClient();

  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();

  // Fetch all courses
  const { data: allCoursesPage, isLoading: loadingCourses } = useQuery({
    queryKey: ['all-courses-for-assignment', { pageSize: 1000 }],
    queryFn: () => coursesApi.getAll({ pageSize: 1000 }),
    staleTime: 30000,
  });
  const allCourses = allCoursesPage?.items ?? [];

  // Filter courses
  const assignedCourses = allCourses.filter((c) => c.teacherId === teacher.id);
  const availableCourses = allCourses.filter((c) => c.teacherId !== teacher.id);

  const filteredAssigned = assignedCourses.filter((c) =>
    searchQuery
      ? `${c.courseCode} ${c.courseName}`.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  const filteredAvailable = availableCourses.filter((c) =>
    searchQuery
      ? `${c.courseCode} ${c.courseName}`.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  // Assign mutation
  const assignMutation = useMutation({
    mutationFn: async (courseId: number) => {
  
      // Fetch full course data first
      const course = await coursesApi.getById(courseId);

      // Update with full DTO (backend requirement)
      return coursesApi.update(courseId, {
        courseName: course.courseName,
        courseCode: course.courseCode,
        teacherId: teacher.id,
        sessionTemplates: course.sessionTemplates.map(st => ({
          sessionType: st.sessionType,
          dayOfWeek: st.dayOfWeek,
          classroomId: st.classroomId,
          startTime: st.startTime,
          endTime: st.endTime,
        })),
        absenceLimits: {
          theoreticalAbsenceLimit: course.theoreticalAbsenceLimit,
          practicalAbsenceLimit: course.practicalAbsenceLimit,
        },
      });
    },
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['all-courses-for-assignment'] });
      queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
      toast.success('Ders öğretmene atandı');
    },
    onError: () => toast.error('Ders atanamadı'),
  });

  // Unassign mutation
  const unassignMutation = useMutation({
    mutationFn: (courseId: number) => coursesApi.unassignTeacher(courseId),
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['all-courses-for-assignment'] });
      queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
      toast.success('Ders öğretmenden çıkarıldı');
    },
    onError: () => toast.error('Ders çıkarılamadı'),
  });

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`${teacher.firstName} ${teacher.lastName} - Ders Atamaları`}
      size="3xl"
    >
      <div className="space-y-4">
        {/* Header Stats */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Badge variant="warning" size="md">
              <BookOpen className="w-4 h-4 mr-1" />
              {assignedCourses.length} ders atanmış
            </Badge>
          </div>
          <div className="flex gap-2">
            <Button
              variant={showAddPanel ? 'primary' : 'secondary'}
              size="sm"
              onClick={() => setShowAddPanel(!showAddPanel)}
            >
            
              {showAddPanel ? 'Listeye Dön' : 'Ders Ata'}
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Ders ara..."
            className="pl-10"
          />
        </div>

        <AnimatePresence mode="wait">
          {showAddPanel ? (
            /* Add Courses Panel */
            <motion.div
              key="add"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
              transition={{ duration: reducedMotion ? 0 : 0.2 }}
            >
              <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10">
                    <Plus className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                  </div>
                  <h4 className="text-mtu-navy-800 dark:text-white font-medium">Atanabilir Dersler</h4>
                </div>
                {loadingCourses ? (
                  <div className="flex justify-center py-8">
                    <Spinner />
                  </div>
                ) : filteredAvailable.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 flex items-center justify-center mx-auto mb-3">
                      <BookOpen className="w-7 h-7 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                    </div>
                    <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Atanabilir ders bulunamadı</p>
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto space-y-2">
                    {filteredAvailable.slice(0, 50).map((course) => (
                      <div
                        key={course.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-mtu-navy-50/40 dark:bg-white/5 hover:bg-mtu-turquoise-50/40 dark:hover:bg-mtu-turquoise-500/5 transition-colors border-l-2 border-l-transparent hover:border-l-mtu-turquoise-400/50"
                      >
                        <div>
                          <p className="text-mtu-navy-800 dark:text-white font-medium">{course.courseName}</p>
                          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                            {course.courseCode}
                            {course.teacherName && ` • Mevcut: ${course.teacherName}`}
                          </p>
                        </div>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => assignMutation.mutate(course.id)}
                          disabled={assignMutation.isPending}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            </motion.div>
          ) : (
            /* Assigned Courses List */
            <motion.div
              key="list"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -10 }}
              transition={{ duration: reducedMotion ? 0 : 0.2 }}
            >
              <GlassCard variant="light" padding="md" className="border border-mtu-gold-200/30 dark:border-mtu-gold-500/20">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10">
                    <BookOpen className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" />
                  </div>
                  <h4 className="text-mtu-navy-800 dark:text-white font-medium">Atanmış Dersler</h4>
                </div>
                {loadingCourses ? (
                  <div className="flex justify-center py-8">
                    <Spinner />
                  </div>
                ) : filteredAssigned.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10 flex items-center justify-center mx-auto mb-3">
                      <BookOpen className="w-7 h-7 text-mtu-gold-500 dark:text-mtu-gold-400" />
                    </div>
                    <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Atanmış ders yok</p>
                    <Button
                      variant="action"
                      size="sm"
                      className="mt-4"
                      onClick={() => setShowAddPanel(true)}
                    >
                      Ders Ata
                    </Button>
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto space-y-2">
                    {filteredAssigned.map((course, index) => (
                      <motion.div
                        key={course.id}
                        initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
                        animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
                        transition={{ delay: reducedMotion ? 0 : index * 0.02 }}
                        className="flex items-center justify-between p-3 rounded-lg bg-mtu-navy-50/40 dark:bg-white/5 hover:bg-mtu-gold-50/40 dark:hover:bg-mtu-gold-500/5 transition-colors border-l-2 border-l-mtu-gold-400/50"
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-mtu-gold-400 to-mtu-gold-600 flex items-center justify-center text-white text-sm font-medium shadow-sm">
                            {course.courseCode.substring(0, 2)}
                          </div>
                          <div className="flex-1">
                            <p className="text-mtu-navy-800 dark:text-white font-medium">{course.courseName}</p>
                            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 flex items-center gap-2">
                              {course.courseCode}
                              <Badge variant="outline" size="xs">
                                <Users className="w-3 h-3 mr-1" aria-hidden="true" />
                                {course.studentCount || 0}
                              </Badge>
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="danger"
                          size="icon-sm"
                          onClick={() => unassignMutation.mutate(course.id)}
                          disabled={unassignMutation.isPending}
                          title="Dersi çıkar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </motion.div>
                    ))}
                  </div>
                )}
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </Modal>
  );
}
