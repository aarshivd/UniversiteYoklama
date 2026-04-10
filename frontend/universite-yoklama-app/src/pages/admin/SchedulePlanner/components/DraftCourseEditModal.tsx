'use client';


import { useState, useEffect } from 'react';
import { Modal } from '@/components/organisms/Modal';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Badge } from '@/components/atoms/Badge';
import { FormField } from '@/components/molecules/FormField';
import { TimePicker } from '@/components/atoms/TimePicker';
import { Trash2, Hash, Percent, AlertCircle } from 'lucide-react';
import { RadioGroup } from '@/components/atoms/RadioGroup';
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
  const [absenceMode, setAbsenceMode] = useState<Record<string, 'count' | 'percentage'>>({
    theoretical: 'count',
    practical: 'count',
  });

  useEffect(() => {
  
    if (course) {
      setFormData({ ...course });
      setAbsenceMode({
        theoretical: course.theoreticalAbsenceLimitPercentage != null ? 'percentage' : 'count',
        practical: course.practicalAbsenceLimitPercentage != null ? 'percentage' : 'count',
      });
    } else if (isNew) {
      setFormData({
        tempId: crypto.randomUUID(),
        courseName: '',
        courseCode: '',
        teacherId: 0,
        teacherName: '',
        sessionTemplates: [],
      });
      setAbsenceMode({ theoretical: 'count', practical: 'count' });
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

  const handleTeacherChange = (value: string | number) => {
  
    const id = parseInt(String(value));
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

  const handleClassroomChange = (templateTempId: string, value: string | number) => {
  
    const id = parseInt(String(value));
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
            value={(formData.teacherId ?? 0).toString()}
            onChange={handleTeacherChange}
            options={teacherOptions}
            searchable
          />
        </FormField>

        {/* Absence Limits — Conditional by session type */}
        {(() => {
  
          const hasTheoretical = formData.sessionTemplates.some(s => s.sessionType === 'Theoretical');
          const hasPractical = formData.sessionTemplates.some(s => s.sessionType === 'Practical');
          const theoreticalCount = formData.sessionTemplates.filter(s => s.sessionType === 'Theoretical').length;
          const practicalCount = formData.sessionTemplates.filter(s => s.sessionType === 'Practical').length;
          const modeOptions = [
            { value: 'count', label: 'Sayısal', icon: <Hash className="w-3.5 h-3.5" /> },
            { value: 'percentage', label: 'Yüzdelik', icon: <Percent className="w-3.5 h-3.5" /> },
          ];

          if (!hasTheoretical && !hasPractical) {
            return (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-mtu-gray-50/50 dark:bg-white/5 border border-mtu-navy-200/20 dark:border-white/5">
                <AlertCircle className="w-4 h-4 text-mtu-gray-400 shrink-0" />
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                  Devamsızlık limiti belirlemek için önce oturum şablonu ekleyin.
                </p>
              </div>
            );
          }

          return (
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
                        setAbsenceMode(prev => ({ ...prev, theoretical: mode }));
                        if (mode === 'count') {
                          setFormData(prev => ({ ...prev, theoreticalAbsenceLimitPercentage: undefined }));
                        } else {
                          setFormData(prev => ({ ...prev, theoreticalAbsenceLimit: undefined }));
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
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <Input
                          variant="glass-light"
                          type="number"
                          inputSize="sm"
                          min={0}
                          value={formData.theoreticalAbsenceLimit?.toString() || ''}
                          onChange={(e) =>
                            setFormData(prev => ({
                              ...prev,
                              theoreticalAbsenceLimit: e.target.value ? parseInt(e.target.value) : undefined,
                            }))
                          }
                          placeholder="Örn: 4"
                        />
                      </div>
                      <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 whitespace-nowrap">
                        / haftalık {theoreticalCount} oturum
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="flex-1 flex items-center gap-2">
                        <Input
                          variant="glass-light"
                          type="number"
                          inputSize="sm"
                          min={0}
                          max={100}
                          value={formData.theoreticalAbsenceLimitPercentage?.toString() || ''}
                          onChange={(e) =>
                            setFormData(prev => ({
                              ...prev,
                              theoreticalAbsenceLimitPercentage: e.target.value ? parseInt(e.target.value) : undefined,
                            }))
                          }
                          placeholder="Örn: 30"
                        />
                        <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-lg font-medium">%</span>
                      </div>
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
                        setAbsenceMode(prev => ({ ...prev, practical: mode }));
                        if (mode === 'count') {
                          setFormData(prev => ({ ...prev, practicalAbsenceLimitPercentage: undefined }));
                        } else {
                          setFormData(prev => ({ ...prev, practicalAbsenceLimit: undefined }));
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
                    <div className="flex items-center gap-3">
                      <div className="flex-1">
                        <Input
                          variant="glass-light"
                          type="number"
                          inputSize="sm"
                          min={0}
                          value={formData.practicalAbsenceLimit?.toString() || ''}
                          onChange={(e) =>
                            setFormData(prev => ({
                              ...prev,
                              practicalAbsenceLimit: e.target.value ? parseInt(e.target.value) : undefined,
                            }))
                          }
                          placeholder="Örn: 4"
                        />
                      </div>
                      <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 whitespace-nowrap">
                        / haftalık {practicalCount} oturum
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="flex-1 flex items-center gap-2">
                        <Input
                          variant="glass-light"
                          type="number"
                          inputSize="sm"
                          min={0}
                          max={100}
                          value={formData.practicalAbsenceLimitPercentage?.toString() || ''}
                          onChange={(e) =>
                            setFormData(prev => ({
                              ...prev,
                              practicalAbsenceLimitPercentage: e.target.value ? parseInt(e.target.value) : undefined,
                            }))
                          }
                          placeholder="Örn: 30"
                        />
                        <span className="text-mtu-gray-600 dark:text-mtu-gray-300 text-lg font-medium">%</span>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* Session Templates */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-mtu-turquoise-700 dark:text-mtu-turquoise-300">
              Oturum Şablonları
            </h3>
            <Button variant="outline-turquoise" size="sm" onClick={addSessionTemplate}>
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
                className={cn(
                  'p-3 rounded-lg border-l-4 space-y-3 backdrop-blur-sm',
                  'border border-mtu-navy-200/30 dark:border-white/10',
                  st.sessionType === 'Theoretical'
                    ? 'border-l-mtu-turquoise-400 bg-mtu-turquoise-50/30 dark:bg-mtu-turquoise-500/8'
                    : 'border-l-mtu-orange-400 bg-mtu-orange-50/30 dark:bg-mtu-orange-500/8'
                )}
              >
                <div className="flex items-center justify-between">
                  <Badge
                    variant={st.sessionType === 'Theoretical' ? 'primary' : 'orange'}
                    size="xs"
                  >
                    {st.sessionType === 'Theoretical' ? 'Teorik' : 'Uygulama'} {index + 1}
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
                    value={(st.dayOfWeek ?? 1).toString()}
                    onChange={(val) =>
                      updateSessionTemplate(st.tempId, {
                        dayOfWeek: parseInt(String(val)),
                      })
                    }
                    options={dayOptions}
                    searchable
                  />
                  <div>
                    <Select
                      variant="glass-light"
                      value={(st.classroomId ?? 0).toString()}
                      onChange={(val) => handleClassroomChange(st.tempId, val)}
                      options={classroomOptions}
                      searchable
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
