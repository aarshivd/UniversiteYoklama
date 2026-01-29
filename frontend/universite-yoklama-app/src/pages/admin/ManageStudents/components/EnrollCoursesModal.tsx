'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Search,
  Plus,
  Trash2,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { coursesApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import type { Student } from '../types';

interface EnrollCoursesModalProps {
  student: Student;
  onClose: () => void;
}

export default function EnrollCoursesModal({
  student,
  onClose,
}: EnrollCoursesModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddPanel, setShowAddPanel] = useState(false);
  const queryClient = useQueryClient();

  // Fetch all courses
  const { data: allCourses = [], isLoading: loadingCourses } = useQuery({
    queryKey: ['all-courses'],
    queryFn: () => coursesApi.getAll(),
    staleTime: 30000,
  });

  // Fetch enrolled courses for this student
  const { data: enrolledCoursesData = [], isLoading: loadingEnrolled } = useQuery({
    queryKey: ['student-enrolled-courses', student.id],
    queryFn: () => coursesApi.getByStudent(student.id),
    staleTime: 30000,
  });

  // Extract enrolled course IDs
  const enrolledCourseIds = enrolledCoursesData.map((c) => c.id);

  // Filter courses - use API data for enrolled, filter allCourses for available
  const enrolledCourses = enrolledCoursesData;
  const availableCourses = allCourses.filter((c) => !enrolledCourseIds.includes(c.id));

  const filteredEnrolled = enrolledCourses.filter((c) =>
    searchQuery
      ? `${c.courseCode} ${c.courseName}`.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  const filteredAvailable = availableCourses.filter((c) =>
    searchQuery
      ? `${c.courseCode} ${c.courseName}`.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

  // Enroll mutation
  const enrollMutation = useMutation({
    mutationFn: (courseId: number) => coursesApi.assignStudent(courseId, student.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-enrolled-courses', student.id] });
      queryClient.invalidateQueries({ queryKey: ['admin-students'] });
      toast.success('Öğrenci derse kaydedildi');
    },
    onError: () => toast.error('Kayıt oluşturulamadı'),
  });

  // Unenroll mutation
  const unenrollMutation = useMutation({
    mutationFn: (courseId: number) => coursesApi.removeStudent(courseId, student.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-enrolled-courses', student.id] });
      queryClient.invalidateQueries({ queryKey: ['admin-students'] });
      toast.success('Ders kaydı silindi');
    },
    onError: () => toast.error('Kayıt silinemedi'),
  });

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`${student.firstName} ${student.lastName} - Ders Kayıtları`}
      size="xl"
    >
      <div className="space-y-4">
        {/* Header Stats */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Badge variant="info" size="md">
              <BookOpen className="w-4 h-4 mr-1" />
              {enrolledCourses.length} ders kayıtlı
            </Badge>
            {enrolledCourses.length > 0 && (
              <Badge variant="success" size="sm" className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                Aktif
              </Badge>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant={showAddPanel ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setShowAddPanel(!showAddPanel)}
            >
              <Plus className="w-4 h-4 mr-2" />
              {showAddPanel ? 'Listeye Dön' : 'Ders Ekle'}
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
                <h4 className="text-white font-medium mb-3">Eklenebilir Dersler</h4>
                {loadingCourses ? (
                  <div className="flex justify-center py-8">
                    <Spinner />
                  </div>
                ) : filteredAvailable.length === 0 ? (
                  <div className="text-center py-8 text-mtu-gray-400">
                    <AlertCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Eklenebilir ders bulunamadı</p>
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
                            {course.courseCode} • {course.teacherName || 'Öğretmen atanmadı'}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => enrollMutation.mutate(course.id)}
                          disabled={enrollMutation.isPending}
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
            /* Enrolled Courses List */
            <motion.div
              key="list"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <GlassCard variant="light" padding="md">
                <h4 className="text-white font-medium mb-3">Kayıtlı Dersler</h4>
                {loadingEnrolled ? (
                  <div className="flex justify-center py-8">
                    <Spinner />
                  </div>
                ) : filteredEnrolled.length === 0 ? (
                  <div className="text-center py-8 text-mtu-gray-400">
                    <BookOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Kayıtlı ders yok</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-4 border-white/20"
                      onClick={() => setShowAddPanel(true)}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Ders Ekle
                    </Button>
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto space-y-2">
                    {filteredEnrolled.map((course, index) => (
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
                            <p className="text-sm text-mtu-gray-400">
                              {course.courseCode} • {course.teacherName || 'Öğretmen atanmadı'}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => unenrollMutation.mutate(course.id)}
                          disabled={unenrollMutation.isPending}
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
