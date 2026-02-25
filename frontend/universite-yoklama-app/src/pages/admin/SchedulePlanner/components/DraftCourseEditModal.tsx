'use client';

import { useState, useEffect } from 'react';
import { Modal } from '@/components/organisms/Modal';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { FormField } from '@/components/molecules/FormField';
import { TimePicker } from '@/components/atoms/TimePicker';
import { Plus, Trash2, Clock } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { DraftCourse, DraftSessionTemplate, Teacher, Classroom } from '../types';
import { DAYS_OF_WEEK, SESSION_TYPES } from '../types';

interface DraftCourseEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: DraftCourse | null;
  teachers: Teacher[];
  classrooms: Classroom[];
  onSave: (course: DraftCourse) => void;
  isNew?: boolean;
}

export default function DraftCourseEditModal({
  isOpen,
  onClose,
  course,
  teachers,
  classrooms,
  onSave,
  isNew = false,
}: DraftCourseEditModalProps) {
  const [formData, setFormData] = useState<DraftCourse>({
    tempId: '',
    courseName: '',
    courseCode: '',
    teacherId: 0,
    teacherName: '',
    sessionTemplates: [],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (course) {
      setFormData({ ...course });
    } else if (isNew) {
      setFormData({
        tempId: crypto.randomUUID(),
        courseName: '',
        courseCode: '',
        teacherId: 0,
        teacherName: '',
        sessionTemplates: [],
      });
    }
    setErrors({});
  }, [course, isNew, isOpen]);

  const teacherOptions = [
    { value: '0', label: 'Öğretmen seçin...' },
    ...teachers.map((t) => ({
      value: t.id.toString(),
      label: `${t.firstName} ${t.lastName}`,
    })),
  ];

  const classroomOptions = [
    { value: '0', label: 'Sınıf seçin...' },
    ...classrooms.map((c) => ({
      value: c.id.toString(),
      label: c.buildingName ? `${c.buildingName} - ${c.name}` : c.name,
    })),
  ];

  const dayOptions = DAYS_OF_WEEK.map((d) => ({
    value: d.value.toString(),
    label: d.label,
  }));

  const sessionTypeOptions = SESSION_TYPES.map((s) => ({
    value: s.value,
    label: s.label,
  }));

  const handleTeacherChange = (value: string) => {
    const id = parseInt(value);
    const teacher = teachers.find((t) => t.id === id);
    setFormData((prev) => ({
      ...prev,
      teacherId: id,
      teacherName: teacher ? `${teacher.firstName} ${teacher.lastName}` : '',
    }));
  };

  const addSessionTemplate = () => {
    const newTemplate: DraftSessionTemplate = {
      tempId: crypto.randomUUID(),
      sessionType: 'Theoretical',
      dayOfWeek: 1,
      classroomId: 0,
      classroomName: '',
      buildingName: '',
      startTime: '09:00',
      endTime: '10:00',
    };
    setFormData((prev) => ({
      ...prev,
      sessionTemplates: [...prev.sessionTemplates, newTemplate],
    }));
  };

  const updateSessionTemplate = (
    tempId: string,
    updates: Partial<DraftSessionTemplate>
  ) => {
    setFormData((prev) => ({
      ...prev,
      sessionTemplates: prev.sessionTemplates.map((st) =>
        st.tempId === tempId ? { ...st, ...updates } : st
      ),
    }));
  };

  const removeSessionTemplate = (tempId: string) => {
    setFormData((prev) => ({
      ...prev,
      sessionTemplates: prev.sessionTemplates.filter((st) => st.tempId !== tempId),
    }));
  };

  const handleClassroomChange = (templateTempId: string, value: string) => {
    const id = parseInt(value);
    const classroom = classrooms.find((c) => c.id === id);
    updateSessionTemplate(templateTempId, {
      classroomId: id,
      classroomName: classroom?.name || '',
      buildingName: classroom?.buildingName || '',
    });
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.courseName.trim()) newErrors.courseName = 'Ders adı gereklidir';
    if (!formData.courseCode.trim()) newErrors.courseCode = 'Ders kodu gereklidir';
    if (!formData.teacherId) newErrors.teacherId = 'Öğretmen seçin';
    if (formData.sessionTemplates.length === 0)
      newErrors.sessions = 'En az bir oturum şablonu ekleyin';

    for (const st of formData.sessionTemplates) {
      if (!st.classroomId) {
        newErrors[`classroom-${st.tempId}`] = 'Sınıf seçin';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    onSave(formData);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isNew ? 'Yeni Taslak Ders' : 'Taslak Ders Düzenle'}
      size="3xl"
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
            value={formData.teacherId.toString()}
            onChange={handleTeacherChange}
            options={teacherOptions}
          />
        </FormField>

        {/* Absence Limits */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <FormField label="Teorik Limit (Sayı)">
            <Input
              variant="glass-light"
              type="number"
              inputSize="sm"
              value={formData.theoreticalAbsenceLimit?.toString() || ''}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  theoreticalAbsenceLimit: e.target.value ? parseInt(e.target.value) : null,
                }))
              }
              placeholder="-"
            />
          </FormField>
          <FormField label="Uygulama Limit (Sayı)">
            <Input
              variant="glass-light"
              type="number"
              inputSize="sm"
              value={formData.practicalAbsenceLimit?.toString() || ''}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  practicalAbsenceLimit: e.target.value ? parseInt(e.target.value) : null,
                }))
              }
              placeholder="-"
            />
          </FormField>
          <FormField label="Teorik Limit (%)">
            <Input
              variant="glass-light"
              type="number"
              inputSize="sm"
              value={formData.theoreticalAbsenceLimitPercentage?.toString() || ''}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  theoreticalAbsenceLimitPercentage: e.target.value ? parseInt(e.target.value) : null,
                }))
              }
              placeholder="-"
            />
          </FormField>
          <FormField label="Uygulama Limit (%)">
            <Input
              variant="glass-light"
              type="number"
              inputSize="sm"
              value={formData.practicalAbsenceLimitPercentage?.toString() || ''}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  practicalAbsenceLimitPercentage: e.target.value ? parseInt(e.target.value) : null,
                }))
              }
              placeholder="-"
            />
          </FormField>
        </div>

        {/* Session Templates */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-mtu-navy-900 dark:text-white">
              Oturum Şablonları
            </h3>
            <Button variant="outline" size="sm" onClick={addSessionTemplate}>
              <Plus className="w-4 h-4 mr-1" />
              Oturum Ekle
            </Button>
          </div>

          {errors.sessions && (
            <p className="text-sm text-red-500 mb-2">{errors.sessions}</p>
          )}

          <div className="space-y-3">
            {formData.sessionTemplates.map((st, index) => (
              <div
                key={st.tempId}
                className="p-3 rounded-lg border border-mtu-navy-200/30 dark:border-white/10 bg-white/50 dark:bg-white/5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <Badge variant="secondary" size="xs">
                    Oturum {index + 1}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeSessionTemplate(st.tempId)}
                    className="text-red-400 hover:text-red-500 hover:bg-red-50/50 dark:hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <Select
                    variant="glass-light"
                    value={st.sessionType}
                    onChange={(val) =>
                      updateSessionTemplate(st.tempId, {
                        sessionType: val as 'Theoretical' | 'Practical',
                      })
                    }
                    options={sessionTypeOptions}
                  />
                  <Select
                    variant="glass-light"
                    value={st.dayOfWeek.toString()}
                    onChange={(val) =>
                      updateSessionTemplate(st.tempId, {
                        dayOfWeek: parseInt(val),
                      })
                    }
                    options={dayOptions}
                  />
                  <div>
                    <Select
                      variant="glass-light"
                      value={st.classroomId.toString()}
                      onChange={(val) => handleClassroomChange(st.tempId, val)}
                      options={classroomOptions}
                    />
                    {errors[`classroom-${st.tempId}`] && (
                      <p className="text-xs text-red-500 mt-1">
                        {errors[`classroom-${st.tempId}`]}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <FormField label="Başlangıç">
                    <TimePicker
                      value={st.startTime}
                      onChange={(val) =>
                        updateSessionTemplate(st.tempId, { startTime: val })
                      }
                      variant="glass-light"
                      size="sm"
                    />
                  </FormField>
                  <FormField label="Bitiş">
                    <TimePicker
                      value={st.endTime}
                      onChange={(val) =>
                        updateSessionTemplate(st.tempId, { endTime: val })
                      }
                      variant="glass-light"
                      size="sm"
                    />
                  </FormField>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-end gap-3 pt-4 mt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
        <Button variant="outline" onClick={onClose}>
          İptal
        </Button>
        <Button variant="primary" onClick={handleSave}>
          {isNew ? 'Ekle' : 'Güncelle'}
        </Button>
      </div>
    </Modal>
  );
}
