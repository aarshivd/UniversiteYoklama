'use client';


import { useState, useEffect } from 'react';
import { Modal } from '@/components/organisms/Modal';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { FormField } from '@/components/molecules/FormField';
import { BookOpen, Plus } from 'lucide-react';
import { cn } from '@/utils/cn';
import type { DnDDraftCourse, Teacher, Classroom } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  teachers: Teacher[];
  classrooms: Classroom[];
  onSave: (course: DnDDraftCourse) => void;
}

type LimitMode = 'count' | 'percentage';

interface FormData {
  courseCode: string;
  courseName: string;
  teacherId: number;
  theoreticalSessionCount: number;
  practicalSessionCount: number;
  theoreticalClassroomId: number;
  practicalClassroomId: number;
  theoreticalLimitMode: LimitMode;
  practicalLimitMode: LimitMode;
  theoreticalAbsenceLimit: string;
  practicalAbsenceLimit: string;
  theoreticalAbsenceLimitPercentage: string;
  practicalAbsenceLimitPercentage: string;
}

const initialFormData: FormData = {
  courseCode: '',
  courseName: '',
  teacherId: 0,
  theoreticalSessionCount: 1,
  practicalSessionCount: 0,
  theoreticalClassroomId: 0,
  practicalClassroomId: 0,
  theoreticalLimitMode: 'count',
  practicalLimitMode: 'count',
  theoreticalAbsenceLimit: '',
  practicalAbsenceLimit: '',
  theoreticalAbsenceLimitPercentage: '',
  practicalAbsenceLimitPercentage: '',
};

export default function SimpleCourseCreateModal({
  isOpen,
  onClose,
  teachers,
  classrooms,
  onSave,
}: Props) {
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
  
    if (isOpen) {
      setFormData(initialFormData);
      setErrors({});
    }
  }, [isOpen]);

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

  const validate = (): boolean => {
  
    const newErrors: Record<string, string> = {};

    if (!formData.courseCode.trim()) newErrors.courseCode = 'Ders kodu gereklidir';
    if (!formData.courseName.trim()) newErrors.courseName = 'Ders adı gereklidir';
    if (!formData.teacherId) newErrors.teacherId = 'Öğretmen seçin';
    if (formData.theoreticalSessionCount + formData.practicalSessionCount === 0) {
      newErrors.sessions = 'En az bir oturum ekleyin';
    }
    if (formData.theoreticalSessionCount < 0) {
      newErrors.theoreticalSessionCount = 'Geçersiz sayı';
    }
    if (formData.practicalSessionCount < 0) {
      newErrors.practicalSessionCount = 'Geçersiz sayı';
    }

    // Absence limit validation — required when session type exists
    if (formData.theoreticalSessionCount > 0) {
      if (formData.theoreticalLimitMode === 'count') {
        if (!formData.theoreticalAbsenceLimit || parseInt(formData.theoreticalAbsenceLimit) <= 0) {
          newErrors.theoreticalLimit = 'Teorik devamsızlık limiti gereklidir';
        }
      } else {
        if (!formData.theoreticalAbsenceLimitPercentage || parseInt(formData.theoreticalAbsenceLimitPercentage) <= 0) {
          newErrors.theoreticalLimit = 'Teorik devamsızlık yüzdesi gereklidir';
        } else if (parseInt(formData.theoreticalAbsenceLimitPercentage) > 100) {
          newErrors.theoreticalLimit = 'Yüzde en fazla 100 olabilir';
        }
      }
    }

    if (formData.practicalSessionCount > 0) {
      if (formData.practicalLimitMode === 'count') {
        if (!formData.practicalAbsenceLimit || parseInt(formData.practicalAbsenceLimit) <= 0) {
          newErrors.practicalLimit = 'Uygulama devamsızlık limiti gereklidir';
        }
      } else {
        if (!formData.practicalAbsenceLimitPercentage || parseInt(formData.practicalAbsenceLimitPercentage) <= 0) {
          newErrors.practicalLimit = 'Uygulama devamsızlık yüzdesi gereklidir';
        } else if (parseInt(formData.practicalAbsenceLimitPercentage) > 100) {
          newErrors.practicalLimit = 'Yüzde en fazla 100 olabilir';
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
  
    if (!validate()) return;

    const teacher = teachers.find((t) => t.id === formData.teacherId);

    const theoreticalClassroom = classrooms.find((c) => c.id === formData.theoreticalClassroomId);
    const practicalClassroom = classrooms.find((c) => c.id === formData.practicalClassroomId);

    const course: DnDDraftCourse = {
      tempId: crypto.randomUUID(),
      courseCode: formData.courseCode.trim(),
      courseName: formData.courseName.trim(),
      teacherId: formData.teacherId,
      teacherName: teacher ? `${teacher.firstName} ${teacher.lastName}` : '',
      theoreticalSessionCount: formData.theoreticalSessionCount,
      practicalSessionCount: formData.practicalSessionCount,
      isExisting: false,
      isLocked: false,
      theoreticalClassroomId: formData.theoreticalClassroomId || undefined,
      theoreticalClassroomName: theoreticalClassroom?.name,
      theoreticalBuildingName: theoreticalClassroom?.buildingName,
      practicalClassroomId: formData.practicalClassroomId || undefined,
      practicalClassroomName: practicalClassroom?.name,
      practicalBuildingName: practicalClassroom?.buildingName,
      theoreticalAbsenceLimit:
        formData.theoreticalSessionCount > 0 && formData.theoreticalLimitMode === 'count'
          ? parseInt(formData.theoreticalAbsenceLimit)
          : null,
      practicalAbsenceLimit:
        formData.practicalSessionCount > 0 && formData.practicalLimitMode === 'count'
          ? parseInt(formData.practicalAbsenceLimit)
          : null,
      theoreticalAbsenceLimitPercentage:
        formData.theoreticalSessionCount > 0 && formData.theoreticalLimitMode === 'percentage'
          ? parseInt(formData.theoreticalAbsenceLimitPercentage)
          : null,
      practicalAbsenceLimitPercentage:
        formData.practicalSessionCount > 0 && formData.practicalLimitMode === 'percentage'
          ? parseInt(formData.practicalAbsenceLimitPercentage)
          : null,
    };

    onSave(course);
    onClose();
  };

  const totalSessions = formData.theoreticalSessionCount + formData.practicalSessionCount;

  const handleLimitModeChange = (
    type: 'theoretical' | 'practical',
    mode: LimitMode
  ) => {
  
    setFormData((prev) => ({
      ...prev,
      [`${type}LimitMode`]: mode,
      // Clear the other mode's value
      ...(mode === 'count'
        ? { [`${type}AbsenceLimitPercentage`]: '' }
        : { [`${type}AbsenceLimit`]: '' }),
    }));
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Yeni Ders Ekle" size="xl">
      <div className="space-y-5">
        {/* Bilgi Notu */}
        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-mtu-turquoise-50/50 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <BookOpen className="w-5 h-5 text-mtu-turquoise-500 shrink-0 mt-0.5" />
          <p className="text-sm text-mtu-navy-700 dark:text-mtu-gray-300">
            Dersin temel bilgilerini, oturum sayılarını ve derslik bilgilerini girin.
            Gün ve saat bilgileri sürükle-bırak takvimde belirlenecektir.
          </p>
        </div>

        {/* Temel Bilgiler */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Ders Kodu" error={errors.courseCode} required>
            <Input
              variant="glass-light"
              value={formData.courseCode}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, courseCode: e.target.value }))
              }
              placeholder="BIL301"
            />
          </FormField>
          <FormField label="Ders Adı" error={errors.courseName} required>
            <Input
              variant="glass-light"
              value={formData.courseName}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, courseName: e.target.value }))
              }
              placeholder="Algoritma Analizi"
            />
          </FormField>
        </div>

        <FormField label="Öğretmen" error={errors.teacherId} required>
          <Select
            variant="glass-light"
            value={formData.teacherId.toString()}
            onChange={(val) =>
              setFormData((prev) => ({ ...prev, teacherId: parseInt(String(val)) }))
            }
            options={teacherOptions}
            searchable
          />
        </FormField>

        {/* Oturum Sayıları */}
        <div>
          <h3 className="text-sm font-semibold text-mtu-turquoise-700 dark:text-mtu-turquoise-300 mb-3">
            Oturum Sayıları
          </h3>
          {errors.sessions && (
            <p className="text-sm text-red-500 mb-2">{errors.sessions}</p>
          )}
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Teorik Oturum" error={errors.theoreticalSessionCount}>
              <Input
                variant="glass-light"
                type="number"
                min={0}
                max={10}
                value={formData.theoreticalSessionCount.toString()}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    theoreticalSessionCount: Math.max(0, parseInt(e.target.value) || 0),
                  }))
                }
              />
            </FormField>
            <FormField label="Uygulama Oturum" error={errors.practicalSessionCount}>
              <Input
                variant="glass-light"
                type="number"
                min={0}
                max={10}
                value={formData.practicalSessionCount.toString()}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    practicalSessionCount: Math.max(0, parseInt(e.target.value) || 0),
                  }))
                }
              />
            </FormField>
          </div>
          {totalSessions > 0 && (
            <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-2">
              Toplam {totalSessions} oturum takvime yerleştirilecek
            </p>
          )}
        </div>

        {/* Derslik Seçimi */}
        {(formData.theoreticalSessionCount > 0 || formData.practicalSessionCount > 0) && (
          <div>
            <h3 className="text-sm font-semibold text-mtu-navy-700 dark:text-mtu-navy-300 mb-3">
              Derslik Seçimi
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {formData.theoreticalSessionCount > 0 && (
                <FormField label="Teorik Derslik" error={errors.theoreticalClassroom}>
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
              {formData.practicalSessionCount > 0 && (
                <FormField label="Uygulama Derslik" error={errors.practicalClassroom}>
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
          </div>
        )}

        {/* Devamsızlık Limitleri */}
        {(formData.theoreticalSessionCount > 0 || formData.practicalSessionCount > 0) && (
          <div>
            <h3 className="text-sm font-semibold text-mtu-gold-700 dark:text-mtu-gold-300 mb-3">
              Devamsızlık Limitleri
            </h3>
            <div className="space-y-4">
              {/* Teorik Limit */}
              {formData.theoreticalSessionCount > 0 && (
                <AbsenceLimitRow
                  label="Teorik"
                  mode={formData.theoreticalLimitMode}
                  onModeChange={(mode) => handleLimitModeChange('theoretical', mode)}
                  countValue={formData.theoreticalAbsenceLimit}
                  onCountChange={(val) =>
                    setFormData((prev) => ({ ...prev, theoreticalAbsenceLimit: val }))
                  }
                  percentValue={formData.theoreticalAbsenceLimitPercentage}
                  onPercentChange={(val) =>
                    setFormData((prev) => ({ ...prev, theoreticalAbsenceLimitPercentage: val }))
                  }
                  error={errors.theoreticalLimit}
                />
              )}

              {/* Uygulama Limit */}
              {formData.practicalSessionCount > 0 && (
                <AbsenceLimitRow
                  label="Uygulama"
                  mode={formData.practicalLimitMode}
                  onModeChange={(mode) => handleLimitModeChange('practical', mode)}
                  countValue={formData.practicalAbsenceLimit}
                  onCountChange={(val) =>
                    setFormData((prev) => ({ ...prev, practicalAbsenceLimit: val }))
                  }
                  percentValue={formData.practicalAbsenceLimitPercentage}
                  onPercentChange={(val) =>
                    setFormData((prev) => ({ ...prev, practicalAbsenceLimitPercentage: val }))
                  }
                  error={errors.practicalLimit}
                />
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex justify-end gap-3 pt-4 mt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
        <Button variant="outline" onClick={onClose}>
          İptal
        </Button>
        <Button variant="primary" onClick={handleSave}>
          <Plus className="w-4 h-4" />
          Ders Ekle
        </Button>
      </div>
    </Modal>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ABSENCE LIMIT ROW (count/percentage toggle + input)
// ═══════════════════════════════════════════════════════════════════════════════

function AbsenceLimitRow({
  label,
  mode,
  onModeChange,
  countValue,
  onCountChange,
  percentValue,
  onPercentChange,
  error,
}: {
  label: string;
  mode: LimitMode;
  onModeChange: (mode: LimitMode) => void;
  countValue: string;
  onCountChange: (val: string) => void;
  percentValue: string;
  onPercentChange: (val: string) => void;
  error?: string;
}) {
  return (
    <div
      className={cn(
        'p-3.5 rounded-xl border',
        'bg-mtu-gold-50/20 dark:bg-mtu-gold-900/10 backdrop-blur-sm',
        error
          ? 'border-red-300/60 dark:border-red-500/30'
          : 'border-mtu-navy-200/30 dark:border-white/10'
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-mtu-navy-800 dark:text-mtu-gray-200">
          {label} Devamsızlık Limiti
        </span>

        {/* Toggle: Sayı / Yüzde */}
        <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-mtu-navy-100/40 dark:bg-white/5 border border-mtu-navy-200/20 dark:border-white/10">
          <button
            type="button"
            onClick={() => onModeChange('count')}
            className={cn(
              'px-3 py-1 rounded-md text-xs font-medium transition-all duration-200',
              mode === 'count'
                ? 'bg-mtu-turquoise-500 text-white shadow-sm'
                : 'text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-700 dark:hover:text-white'
            )}
          >
            Sayı
          </button>
          <button
            type="button"
            onClick={() => onModeChange('percentage')}
            className={cn(
              'px-3 py-1 rounded-md text-xs font-medium transition-all duration-200',
              mode === 'percentage'
                ? 'bg-mtu-turquoise-500 text-white shadow-sm'
                : 'text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-700 dark:hover:text-white'
            )}
          >
            Yüzde (%)
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {mode === 'count' ? (
          <Input
            variant="glass-light"
            type="number"
            inputSize="sm"
            min={1}
            placeholder="Ör: 3"
            value={countValue}
            onChange={(e) => onCountChange(e.target.value)}
            className="flex-1"
          />
        ) : (
          <div className="flex items-center gap-2 flex-1">
            <Input
              variant="glass-light"
              type="number"
              inputSize="sm"
              min={1}
              max={100}
              placeholder="Ör: 20"
              value={percentValue}
              onChange={(e) => onPercentChange(e.target.value)}
              className="flex-1"
            />
            <span className="text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">%</span>
          </div>
        )}
      </div>

      {error && (
        <p className="text-xs text-red-500 mt-2">{error}</p>
      )}

      <p className="text-[11px] text-mtu-gray-400 dark:text-mtu-gray-500 mt-2">
        {mode === 'count'
          ? 'Öğrencinin yapabileceği maksimum devamsızlık sayısı'
          : 'Toplam oturum sayısına göre devamsızlık yüzdesi'}
      </p>
    </div>
  );
}
