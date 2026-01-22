'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Search,
  Plus,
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
import type { Course } from '@/types/course.types';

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
  const { data: allCourses = [], isLoading: loadingCourses } = useQuery({
    queryKey: ['all-courses-for-assignment'],
    queryFn: () => coursesApi.getAll(),
    staleTime: 30000,
  });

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

  // Note: Unassign functionality removed - backend requires full UpdateCourseDto
  // To change teacher assignment, assign the course to a different teacher
  // TODO: Backend should add PATCH /api/courses/{id}/teacher endpoint for partial updates

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`${teacher.firstName} ${teacher.lastName} - Ders Atamaları`}
      size="xl"
    >
      <div className="space-y-4">
        {/* Header Stats */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Badge variant="info" size="md">
              <BookOpen className="w-4 h-4 mr-1" />
              {assignedCourses.length} ders atanmış
            </Badge>
          </div>
          <div className="flex gap-2">
            <Button
              variant={showAddPanel ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setShowAddPanel(!showAddPanel)}
            >
              <Plus className="w-4 h-4 mr-2" />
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
              <GlassCard variant="light" padding="md">
                <h4 className="text-white font-medium mb-3">Atanabilir Dersler</h4>
                {loadingCourses ? (
                  <div className="flex justify-center py-8">
                    <Spinner />
                  </div>
                ) : filteredAvailable.length === 0 ? (
                  <div className="text-center py-8 text-mtu-gray-400">
                    <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Atanabilir ders bulunamadı</p>
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto space-y-2">
                    {filteredAvailable.slice(0, 50).map((course) => (
                      <div
                        key={course.id}
                        className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                      >
                        <div>
                          <p className="text-white font-medium">{course.courseName}</p>
                          <p className="text-sm text-mtu-gray-400">
                            {course.courseCode}
                            {course.teacherName && ` • Mevcut: ${course.teacherName}`}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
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
              <GlassCard variant="light" padding="md">
                <h4 className="text-white font-medium mb-3">Atanmış Dersler</h4>
                {loadingCourses ? (
                  <div className="flex justify-center py-8">
                    <Spinner />
                  </div>
                ) : filteredAssigned.length === 0 ? (
                  <div className="text-center py-8 text-mtu-gray-400">
                    <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Atanmış ders yok</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4 border-white/20"
                      onClick={() => setShowAddPanel(true)}
                    >
                      <Plus className="w-4 h-4 mr-2" />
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
                        className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <div className="w-8 h-8 rounded-full bg-mtu-turquoise-500/20 flex items-center justify-center text-mtu-turquoise-400 text-sm font-medium">
                            {course.courseCode.substring(0, 2)}
                          </div>
                          <div className="flex-1">
                            <p className="text-white font-medium">{course.courseName}</p>
                            <p className="text-sm text-mtu-gray-400 flex items-center gap-2">
                              {course.courseCode}
                              <Badge variant="outline" size="xs">
                                <Users className="w-3 h-3 mr-1" aria-hidden="true" />
                                {course.studentCount || 0}
                              </Badge>
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Actions */}
        <div className="flex justify-end pt-4 border-t border-white/10">
          <Button variant="outline" onClick={onClose} className="border-white/20">
            Kapat
          </Button>
        </div>
      </div>
    </Modal>
  );
}
