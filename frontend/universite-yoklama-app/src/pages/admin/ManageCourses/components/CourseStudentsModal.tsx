'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  Search,
  UserPlus,
  Trash2,
  Upload,
  Download,
  CheckCircle,
  XCircle,
  CheckSquare,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { Checkbox } from '@/components/atoms/Checkbox';
import { coursesApi, usersApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import type { Course } from '../types';
import type { BulkAssignResult } from '@/types/course.types';

interface CourseStudentsModalProps {
  course: Course;
  onClose: () => void;
}

export default function CourseStudentsModal({
  course,
  onClose,
}: CourseStudentsModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [selectedStudents, setSelectedStudents] = useState<Set<number>>(new Set());
  const [bulkResult, setBulkResult] = useState<BulkAssignResult | null>(null);
  const queryClient = useQueryClient();

  // Clear selection when switching panels
  useEffect(() => {
    setSelectedStudents(new Set());
  }, [showAddPanel]);

  // Fetch enrolled students
  const { data: enrolledStudents = [], isLoading: loadingEnrolled } = useQuery({
    queryKey: ['course-students', course.id],
    queryFn: () => coursesApi.getStudents(course.id),
  });

  // Fetch all students for adding
  const { data: allStudents = [], isLoading: loadingAll } = useQuery({
    queryKey: ['all-students'],
    queryFn: () => usersApi.getStudents(),
    enabled: showAddPanel,
  });

  // Available students (not enrolled)
  const availableStudents = allStudents.filter(
    (s) => !enrolledStudents.find((e) => e.id === s.id)
  );

  // Filtered students
  const filteredEnrolled = enrolledStudents.filter((s) =>
    searchQuery
      ? `${s.firstName} ${s.lastName} ${s.studentNumber}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      : true
  );

  const filteredAvailable = availableStudents.filter((s) =>
    searchQuery
      ? `${s.firstName} ${s.lastName} ${s.studentNumber}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      : true
  );

  // Assign student mutation (single)
  const assignMutation = useMutation({
    mutationFn: (studentId: number) =>
      coursesApi.assignStudent(course.id, studentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['course-students', course.id] });
      toast.success('Öğrenci eklendi');
    },
    onError: () => toast.error('Öğrenci eklenemedi'),
  });

  // Bulk assign students mutation
  const bulkAssignMutation = useMutation({
    mutationFn: (studentIds: number[]) =>
      coursesApi.bulkAssignStudents({ courseId: course.id, studentIds }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['course-students', course.id] });
      setBulkResult(result);
      setSelectedStudents(new Set());
      const message = `${result.assigned} öğrenci eklendi${result.reactivated > 0 ? `, ${result.reactivated} yeniden aktifleştirildi` : ''}`;
      toast.success(message);
    },
    onError: () => toast.error('Toplu kayıt başarısız'),
  });

  // Select all handler
  const handleSelectAll = () => {
    if (selectedStudents.size === filteredAvailable.length) {
      setSelectedStudents(new Set());
    } else {
      setSelectedStudents(new Set(filteredAvailable.map((s) => s.id)));
    }
  };

  // Toggle single student selection
  const handleToggleStudent = (studentId: number) => {
    const newSelected = new Set(selectedStudents);
    if (newSelected.has(studentId)) {
      newSelected.delete(studentId);
    } else {
      newSelected.add(studentId);
    }
    setSelectedStudents(newSelected);
  };

  // Handle bulk assign
  const handleBulkAssign = () => {
    if (selectedStudents.size > 0) {
      bulkAssignMutation.mutate([...selectedStudents]);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`${course.courseName} - Öğrenci Yönetimi`}
      size="xl"
    >
      <div className="space-y-4">
        {/* Header Stats */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Badge variant="info" size="md">
              <Users className="w-4 h-4 mr-1" />
              {enrolledStudents.length} öğrenci
            </Badge>
            {selectedStudents.size > 0 && (
              <Badge variant="warning" size="sm">
                {selectedStudents.size} seçili
              </Badge>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => toast.info('Dışa aktarma özelliği yakında eklenecek')}
              className="border-white/20"
              title="Listeyi Dışa Aktar"
            >
              <Download className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => toast.info('İçe aktarma özelliği yakında eklenecek')}
              className="border-white/20"
              title="Toplu Öğrenci Ekle"
            >
              <Upload className="w-4 h-4" />
            </Button>
            <Button
              variant={showAddPanel ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setShowAddPanel(!showAddPanel)}
            >
              <UserPlus className="w-4 h-4 mr-2" />
              {showAddPanel ? 'Listeye Dön' : 'Öğrenci Ekle'}
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Öğrenci ara..."
            className="pl-10"
          />
        </div>

        <AnimatePresence mode="wait">
          {showAddPanel ? (
            /* Add Students Panel */
            <motion.div
              key="add"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <GlassCard variant="light" padding="md">
                {/* Header with Select All and Bulk Action */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {filteredAvailable.length > 0 && (
                      <Checkbox
                        variant="glass"
                        size="sm"
                        checked={selectedStudents.size === filteredAvailable.length && filteredAvailable.length > 0}
                        indeterminate={selectedStudents.size > 0 && selectedStudents.size < filteredAvailable.length}
                        onChange={handleSelectAll}
                      />
                    )}
                    <h4 className="text-white font-medium">Eklenebilir Öğrenciler</h4>
                    {filteredAvailable.length > 0 && (
                      <span className="text-sm text-mtu-gray-400">({filteredAvailable.length})</span>
                    )}
                  </div>
                  {selectedStudents.size > 0 && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleBulkAssign}
                      disabled={bulkAssignMutation.isPending}
                    >
                      <CheckSquare className="w-4 h-4 mr-2" />
                      {selectedStudents.size} Öğrenci Ekle
                    </Button>
                  )}
                </div>

                {/* Bulk Result Display */}
                {bulkResult && (
                  <div className="mb-3 p-3 rounded-lg bg-mtu-turquoise-500/10 border border-mtu-turquoise-500/30">
                    <p className="text-white font-medium mb-2 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-mtu-turquoise-400" />
                      İşlem Sonucu
                    </p>
                    <div className="text-sm text-mtu-gray-300 grid grid-cols-2 gap-1">
                      <span>Toplam: {bulkResult.totalRows}</span>
                      <span>Eklenen: {bulkResult.assigned}</span>
                      {bulkResult.reactivated > 0 && (
                        <span>Yeniden aktif: {bulkResult.reactivated}</span>
                      )}
                      {bulkResult.alreadyAssigned > 0 && (
                        <span>Zaten kayıtlı: {bulkResult.alreadyAssigned}</span>
                      )}
                    </div>
                  </div>
                )}

                {loadingAll ? (
                  <div className="flex justify-center py-8">
                    <Spinner />
                  </div>
                ) : filteredAvailable.length === 0 ? (
                  <div className="text-center py-8 text-mtu-gray-400">
                    <XCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Eklenebilir öğrenci bulunamadı</p>
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto space-y-2">
                    {filteredAvailable.slice(0, 50).map((student) => (
                      <div
                        key={student.id}
                        role="button"
                        tabIndex={0}
                        className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
                        onClick={() => handleToggleStudent(student.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleToggleStudent(student.id);
                          }
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <Checkbox
                            variant="glass"
                            size="sm"
                            checked={selectedStudents.has(student.id)}
                            onChange={() => handleToggleStudent(student.id)}
                          />
                          <div>
                            <p className="text-white font-medium">
                              {student.firstName} {student.lastName}
                            </p>
                            <p className="text-sm text-mtu-gray-400">
                              {student.studentNumber}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            assignMutation.mutate(student.id);
                          }}
                          disabled={assignMutation.isPending}
                          title="Tek öğrenci ekle"
                        >
                          <UserPlus className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            </motion.div>
          ) : (
            /* Enrolled Students List */
            <motion.div
              key="list"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <GlassCard variant="light" padding="md">
                <h4 className="text-white font-medium mb-3">Kayıtlı Öğrenciler</h4>
                {loadingEnrolled ? (
                  <div className="flex justify-center py-8">
                    <Spinner />
                  </div>
                ) : filteredEnrolled.length === 0 ? (
                  <div className="text-center py-8 text-mtu-gray-400">
                    <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Kayıtlı öğrenci yok</p>
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto space-y-2">
                    {filteredEnrolled.map((student, index) => (
                      <motion.div
                        key={student.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.02 }}
                        className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-mtu-turquoise-500/20 flex items-center justify-center text-mtu-turquoise-400 text-sm font-medium">
                            {student.firstName[0]}
                            {student.lastName[0]}
                          </div>
                          <div>
                            <p className="text-white font-medium">
                              {student.firstName} {student.lastName}
                            </p>
                            <p className="text-sm text-mtu-gray-400">
                              {student.studentNumber}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="success" size="xs" className="flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            Kayıtlı
                          </Badge>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                            onClick={() => toast.info('Öğrenci çıkarma özelliği yakında eklenecek')}
                            title="Dersten Çıkar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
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
