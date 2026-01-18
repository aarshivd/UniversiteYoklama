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
import type { Teacher } from '../types';

interface AssignCoursesModalProps {
  teacher: Teacher;
  onClose: () => void;
}

interface Course {
  id: number;
  courseCode: string;
  courseName: string;
  teacherId?: number;
  teacherName?: string;
  studentCount?: number;
}

export default function AssignCoursesModal({
  teacher,
  onClose,
}: AssignCoursesModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddPanel, setShowAddPanel] = useState(false);
  const queryClient = useQueryClient();

  // Fetch all courses
  const { data: allCourses = [], isLoading: loadingCourses } = useQuery({
    queryKey: ['all-courses-for-assignment'],
    queryFn: () => coursesApi.getAll(),
    staleTime: 30000,
  });

  // Filter courses
  const assignedCourses = allCourses.filter((c: Course) => c.teacherId === teacher.id);
  const availableCourses = allCourses.filter((c: Course) => c.teacherId !== teacher.id);

  const filteredAssigned = assignedCourses.filter((c: Course) =>
    searchQuery
      ? `${c.courseCode} ${c.courseName}`.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  const filteredAvailable = availableCourses.filter((c: Course) =>
    searchQuery
      ? `${c.courseCode} ${c.courseName}`.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  // Assign mutation
  const assignMutation = useMutation({
    mutationFn: (courseId: number) =>
      coursesApi.update(courseId, { teacherId: teacher.id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-courses-for-assignment'] });
      queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
      toast.success('Ders öğretmene atandı');
    },
    onError: () => toast.error('Ders atanamadı'),
  });

  // Unassign mutation
  const unassignMutation = useMutation({
    mutationFn: (courseId: number) =>
      coursesApi.update(courseId, { teacherId: null }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-courses-for-assignment'] });
      queryClient.invalidateQueries({ queryKey: ['admin-teachers'] });
      toast.success('Ders ataması kaldırıldı');
    },
    onError: () => toast.error('Atama kaldırılamadı'),
  });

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
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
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
                    {filteredAvailable.slice(0, 50).map((course: Course) => (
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
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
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
                    {filteredAssigned.map((course: Course, index: number) => (
                      <motion.div
                        key={course.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.02 }}
                        className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-mtu-turquoise-500/20 flex items-center justify-center text-mtu-turquoise-400 text-sm font-medium">
                            {course.courseCode.substring(0, 2)}
                          </div>
                          <div>
                            <p className="text-white font-medium">{course.courseName}</p>
                            <p className="text-sm text-mtu-gray-400 flex items-center gap-2">
                              {course.courseCode}
                              <Badge variant="outline" size="xs">
                                <Users className="w-3 h-3 mr-1" />
                                {course.studentCount || 0}
                              </Badge>
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => unassignMutation.mutate(course.id)}
                          disabled={unassignMutation.isPending}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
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
