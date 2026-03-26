'use client';


import { useState, useEffect } from 'react';
import { Modal } from '@/components/organisms/Modal';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { FormField } from '@/components/molecules/FormField';
import { RadioGroup } from '@/components/atoms/RadioGroup';
import { Hash, Percent, AlertCircle } from 'lucide-react';
import type { DnDDraftCourse, Teacher, Classroom } from '../types';

interface DnDCourseEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: DnDDraftCourse | null;
  teachers: Teacher[];
  classrooms: Classroom[];
  onSave: (courseTempId: string, updates: Partial<DnDDraftCourse>) => void;
}

export default function DnDCourseEditModal({
  isOpen,
  onClose,
  course,
  teachers,
  classrooms,
  onSave,
}: DnDCourseEditModalProps) {
  const [formData, setFormData] = useState({
    courseCode: '',
    courseName: '',
    teacherId: 0,
    teacherName: '',
    theoreticalClassroomId: 0,
    practicalClassroomId: 0,
    theoreticalAbsenceLimit: undefined as number | undefined,
    practicalAbsenceLimit: undefined as number | undefined,
    theoreticalAbsenceLimitPercentage: undefined as number | undefined,
    practicalAbsenceLimitPercentage: undefined as number | undefined,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [absenceMode, setAbsenceMode] = useState<Record<string, 'count' | 'percentage'>>({
    theoretical: 'count',
    practical: 'count',
  });

  useEffect(() => {
  
    if (course) {
      setFormData({
        courseCode: course.courseCode,
        courseName: course.courseName,
        teacherId: course.teacherId ?? 0,
        teacherName: course.teacherName,
        theoreticalClassroomId: course.theoreticalClassroomId ?? 0,
        practicalClassroomId: course.practicalClassroomId ?? 0,
        theoreticalAbsenceLimit: course.theoreticalAbsenceLimit ?? undefined,
        practicalAbsenceLimit: course.practicalAbsenceLimit ?? undefined,
        theoreticalAbsenceLimitPercentage: course.theoreticalAbsenceLimitPercentage ?? undefined,
        practicalAbsenceLimitPercentage: course.practicalAbsenceLimitPercentage ?? undefined,
      });
      setAbsenceMode({
        theoretical: course.theoreticalAbsenceLimitPercentage != null ? 'percentage' : 'count',
        practical: course.practicalAbsenceLimitPercentage != null ? 'percentage' : 'count',
      });
    }
    setErrors({});
  }, [course, isOpen]);

  const teacherOptions = [
    { value: '0', label: 'Öğretmen seçin...' },
    ...teachers.map((t) => ({
      value: t.id.toString(),
      label: `${t.firstName} ${t.lastName}`,
    })),
  ];

  const classroomOptions = [
    { value: '0', label: 'Derslik seçin...' },
    ...classrooms.map((c) => ({
      value: c.id.toString(),
      label: c.buildingName ? `${c.buildingName} - ${c.name}` : c.name,
    })),
  ];

  const handleTeacherChange = (value: string | number) => {
  
    const id = parseInt(String(value));
    const teacher = teachers.find((t) => t.id === id);
    setFormData((prev) => ({
      ...prev,
      teacherId: id,
      teacherName: teacher ? `${teacher.firstName} ${teacher.lastName}` : '',
    }));
  };

  const validate = (): boolean => {
  
    const newErrors: Record<string, string> = {};
    if (!formData.courseName.trim()) newErrors.courseName = 'Ders adı gereklidir';
    if (!formData.courseCode.trim()) newErrors.courseCode = 'Ders kodu gereklidir';
    if (!formData.teacherId) newErrors.teacherId = 'Öğretmen seçin';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
  
    if (!validate() || !course) return;
    const thClassroom = classrooms.find((c) => c.id === formData.theoreticalClassroomId);
    const prClassroom = classrooms.find((c) => c.id === formData.practicalClassroomId);
    onSave(course.tempId, {
      courseCode: formData.courseCode,
      courseName: formData.courseName,
      teacherId: formData.teacherId,
      teacherName: formData.teacherName,
      theoreticalClassroomId: formData.theoreticalClassroomId || undefined,
      theoreticalClassroomName: thClassroom?.name,
      theoreticalBuildingName: thClassroom?.buildingName,
      practicalClassroomId: formData.practicalClassroomId || undefined,
      practicalClassroomName: prClassroom?.name,
      practicalBuildingName: prClassroom?.buildingName,
      theoreticalAbsenceLimit: absenceMode.theoretical === 'count' ? formData.theoreticalAbsenceLimit : undefined,
      practicalAbsenceLimit: absenceMode.practical === 'count' ? formData.practicalAbsenceLimit : undefined,
      theoreticalAbsenceLimitPercentage: absenceMode.theoretical === 'percentage' ? formData.theoreticalAbsenceLimitPercentage : undefined,
      practicalAbsenceLimitPercentage: absenceMode.practical === 'percentage' ? formData.practicalAbsenceLimitPercentage : undefined,
    });
    onClose();
  };

  const hasTheoretical = course ? course.theoreticalSessionCount > 0 : false;
  const hasPractical = course ? course.practicalSessionCount > 0 : false;

  const modeOptions = [
    { value: 'count', label: 'Sayısal', icon: <Hash className="w-3.5 h-3.5" /> },
    { value: 'percentage', label: 'Yüzdelik', icon: <Percent className="w-3.5 h-3.5" /> },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Ders Düzenle"
      size="xl"
    >
      <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1">
        {/* Course Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Ders Kodu" error={errors.courseCode} required>
            <Input
              variant="glass-light"
              value={formData.courseCode}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, courseCode: e.target.value }))
              }
              placeholder="CS101"
            />
          </FormField>
          <FormField label="Ders Adı" error={errors.courseName} required>
            <Input
              variant="glass-light"
              value={formData.courseName}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, courseName: e.target.value }))
              }
              placeholder="Programlama"
            />
          </FormField>
        </div>

        <FormField label="Öğretmen" error={errors.teacherId} required>
          <Select
            variant="glass-light"
            value={(formData.teacherId ?? 0).toString()}
            onChange={handleTeacherChange}
            options={teacherOptions}
            searchable
          />
        </FormField>

        {/* Derslik Seçimi */}
        {(hasTheoretical || hasPractical) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {hasTheoretical && (
              <FormField label="Teorik Derslik">
                <Select
                  variant="glass-light"
                  value={formData.theoreticalClassroomId.toString()}
                  onChange={(val) =>
                    setFormData((prev) => ({ ...prev, theoreticalClassroomId: parseInt(String(val)) }))
                  }
                  options={classroomOptions}
                  searchable
                />
              </FormField>
            )}
            {hasPractical && (
              <FormField label="Uygulama Derslik">
                <Select
                  variant="glass-light"
                  value={formData.practicalClassroomId.toString()}
                  onChange={(val) =>
                    setFormData((prev) => ({ ...prev, practicalClassroomId: parseInt(String(val)) }))
                  }
                  options={classroomOptions}
                  searchable
                />
              </FormField>
            )}
          </div>
        )}

        {/* Absence Limits */}
        {!hasTheoretical && !hasPractical ? (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-mtu-gray-50/50 dark:bg-white/5 border border-mtu-navy-200/20 dark:border-white/5">
            <AlertCircle className="w-4 h-4 text-mtu-gray-400 shrink-0" />
            <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
              Devamsızlık limiti belirlemek için oturum ekleyin.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {hasTheoretical && (
              <div className="p-3 rounded-lg border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/15 bg-mtu-turquoise-50/20 dark:bg-mtu-turquoise-500/5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <span className="text-sm font-medium text-mtu-navy-800 dark:text-white">
                    Teorik Devamsızlık Limiti
                  </span>
                  <RadioGroup
                    value={absenceMode.theoretical}
                    onChange={(val) => {
  
                      const mode = val as 'count' | 'percentage';
                      setAbsenceMode((prev) => ({ ...prev, theoretical: mode }));
                      if (mode === 'count') {
                        setFormData((prev) => ({ ...prev, theoreticalAbsenceLimitPercentage: undefined }));
                      } else {
                        setFormData((prev) => ({ ...prev, theoreticalAbsenceLimit: undefined }));
                      }
                    }}
                    options={modeOptions}
                    variant="glass-buttons"
                    orientation="horizontal"
                    size="sm"
                    animated={false}
                  />
                </div>
                {absenceMode.theoretical === 'count' ? (
                  <Input
                    variant="glass-light"
                    type="number"
                    inputSize="sm"
                    min={0}
                    value={formData.theoreticalAbsenceLimit?.toString() || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        theoreticalAbsenceLimit: e.target.value ? parseInt(e.target.value) : undefined,
                      }))
                    }
                    placeholder="Örn: 4"
                  />
                ) : (
                  <div className="flex items-center gap-2">
                    <Input
                      variant="glass-light"
                      type="number"
                      inputSize="sm"
                      min={0}
                      max={100}
                      value={formData.theoreticalAbsenceLimitPercentage?.toString() || ''}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          theoreticalAbsenceLimitPercentage: e.target.value ? parseInt(e.target.value) : undefined,
                        }))
                      }
                      placeholder="Örn: 30"
                    />
                    <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-lg font-medium">%</span>
                  </div>
                )}
              </div>
            )}

            {hasPractical && (
              <div className="p-3 rounded-lg border border-mtu-orange-200/30 dark:border-mtu-orange-500/15 bg-mtu-orange-50/20 dark:bg-mtu-orange-500/5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <span className="text-sm font-medium text-mtu-navy-800 dark:text-white">
                    Uygulama Devamsızlık Limiti
                  </span>
                  <RadioGroup
                    value={absenceMode.practical}
                    onChange={(val) => {
  
                      const mode = val as 'count' | 'percentage';
                      setAbsenceMode((prev) => ({ ...prev, practical: mode }));
                      if (mode === 'count') {
                        setFormData((prev) => ({ ...prev, practicalAbsenceLimitPercentage: undefined }));
                      } else {
                        setFormData((prev) => ({ ...prev, practicalAbsenceLimit: undefined }));
                      }
                    }}
                    options={modeOptions}
                    variant="glass-buttons"
                    orientation="horizontal"
                    size="sm"
                    animated={false}
                  />
                </div>
                {absenceMode.practical === 'count' ? (
                  <Input
                    variant="glass-light"
                    type="number"
                    inputSize="sm"
                    min={0}
                    value={formData.practicalAbsenceLimit?.toString() || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        practicalAbsenceLimit: e.target.value ? parseInt(e.target.value) : undefined,
                      }))
                    }
                    placeholder="Örn: 4"
                  />
                ) : (
                  <div className="flex items-center gap-2">
                    <Input
                      variant="glass-light"
                      type="number"
                      inputSize="sm"
                      min={0}
                      max={100}
                      value={formData.practicalAbsenceLimitPercentage?.toString() || ''}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          practicalAbsenceLimitPercentage: e.target.value ? parseInt(e.target.value) : undefined,
                        }))
                      }
                      placeholder="Örn: 30"
                    />
                    <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-lg font-medium">%</span>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex justify-end gap-3 pt-4 mt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
        <Button variant="outline" onClick={onClose}>
          İptal
        </Button>
        <Button variant="primary" onClick={handleSave}>
          Güncelle
        </Button>
      </div>
    </Modal>
  );
}
