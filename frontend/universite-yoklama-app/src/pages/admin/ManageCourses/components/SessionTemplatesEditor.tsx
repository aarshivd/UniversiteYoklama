'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, AlertCircle } from 'lucide-react';
import { useFieldArray, useWatch } from 'react-hook-form';
import type { Control, FieldErrors, UseFormSetValue } from 'react-hook-form';
import { Button } from '@/components/atoms/Button';
import { Select } from '@/components/atoms/Select';
import { TimePicker } from '@/components/atoms/TimePicker';
import { Badge } from '@/components/atoms/Badge';
import { ConflictWarningBadge } from '@/components/molecules/ConflictWarningBadge';
import type { CreateCourseFormData, Classroom } from '../types';
import { DAYS_OF_WEEK, SESSION_TYPES } from '../types';

interface SessionTemplatesEditorProps {
  control: Control<CreateCourseFormData>;
  errors: FieldErrors<CreateCourseFormData>;
  classrooms: Classroom[];
  setValue: UseFormSetValue<CreateCourseFormData>;
  teacherId?: number;
  courseId?: number;
}

export default function SessionTemplatesEditor({
  control,
  errors,
  classrooms,
  setValue,
  teacherId,
  courseId,
}: SessionTemplatesEditorProps) {
  const { t } = useTranslation();
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'sessionTemplates',
  });

  const watchedTemplates = useWatch({ control, name: 'sessionTemplates' });

  const addTemplate = () => {
  
    append({
      sessionType: 'Theoretical',
      dayOfWeek: 1,
      classroomId: classrooms[0]?.id || 0,
      startTime: '09:00',
      endTime: '10:00',
    });
  };

  const dayOptions = DAYS_OF_WEEK.map((d) => ({
    value: d.value.toString(),
    label: d.label,
  }));

  const sessionTypeOptions = SESSION_TYPES.map((t) => ({
    value: t.value,
    label: t.label,
  }));

  const classroomOptions = classrooms.map((c) => ({
    value: c.id.toString(),
    label: `${c.name} - ${c.buildingName}`,
  }));

  return (
    <div className="space-y-4">
      {}
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-mtu-navy-800 dark:text-white font-medium">{t('course.sessionTemplatesTitle')}</h4>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
            {t('course.sessionTemplatesDesc')}
          </p>
        </div>
        <Badge variant="primary" size="sm">
          {fields.length}
        </Badge>
      </div>

      {}
      {errors.sessionTemplates?.message && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-mtu-orange-500/10 border border-mtu-orange-500/30">
          <AlertCircle className="w-4 h-4 text-mtu-orange-400" />
          <p className="text-sm text-mtu-orange-400">{errors.sessionTemplates.message}</p>
        </div>
      )}

      {}
      <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
        <AnimatePresence>
          {fields.map((field, index) => (
            <motion.div
              key={field.id}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 rounded-xl glass-inner border-l-3 border-l-mtu-turquoise-400 dark:border-l-mtu-turquoise-500"
            >
              <div className="flex items-start justify-between gap-4 mb-3">
                <Badge variant="glass" size="xs">
                  {t('course.templateLabel', { index: index + 1 })}
                </Badge>
                {fields.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => remove(index)}
                    aria-label={t('course.removeTemplate')}
                    title={t('course.removeTemplate')}
                    className="text-mtu-orange-500 hover:text-mtu-orange-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
                {}
                <div>
                  <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">{t('courses.courseType')}</label>
                  <Select
                    variant="glass-light"
                    value={watchedTemplates?.[index]?.sessionType ?? field.sessionType}
                    onChange={(val) => {
  
                      const stringValue = String(val);
                      setValue(`sessionTemplates.${index}.sessionType` as any, stringValue as any);
                    }}
                    options={sessionTypeOptions}
                  />
                </div>

                {}
                <div>
                  <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">{t('course.dayLabel')}</label>
                  <Select
                    variant="glass-light"
                    searchable
                    value={(watchedTemplates?.[index]?.dayOfWeek ?? field.dayOfWeek).toString()}
                    onChange={(val) => {
  
                      const stringValue = String(val);
                      const dayOfWeek = Number.parseInt(stringValue, 10);
                      setValue(`sessionTemplates.${index}.dayOfWeek` as any, dayOfWeek);
                    }}
                    options={dayOptions}
                  />
                </div>

                {}
                <div>
                  <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">{t('exam.classroom')}</label>
                  <Select
                    variant="glass-light"
                    searchable
                    value={(watchedTemplates?.[index]?.classroomId ?? field.classroomId).toString()}
                    onChange={(val) => {
  
                      const stringValue = String(val);
                      const classroomId = Number.parseInt(stringValue, 10);
                      setValue(`sessionTemplates.${index}.classroomId` as any, classroomId);
                    }}
                    options={classroomOptions}
                  />
                </div>

                {}
                <div>
                  <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">{t('course.startLabel')}</label>
                  <TimePicker
                    value={watchedTemplates?.[index]?.startTime ?? field.startTime}
                    onChange={(time) => {
  
                      setValue(`sessionTemplates.${index}.startTime` as any, time);
                    }}
                    variant="glass"
                    size="sm"
                    format="24h"
                    step={15}
                    placeholder="09:00"
                  />
                </div>

                {}
                <div>
                  <label className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mb-1 block">{t('course.endLabel')}</label>
                  <TimePicker
                    value={watchedTemplates?.[index]?.endTime ?? field.endTime}
                    onChange={(time) => {
  
                      setValue(`sessionTemplates.${index}.endTime` as any, time);
                    }}
                    variant="glass"
                    size="sm"
                    format="24h"
                    step={15}
                    placeholder="10:00"
                  />
                </div>
              </div>

              {}
              {errors.sessionTemplates?.[index] && (
                <div className="mt-2 text-xs text-mtu-orange-400">
                  {Object.values(errors.sessionTemplates[index] || {})
                    .map((e: any) => e?.message)
                    .filter(Boolean)
                    .join(', ')}
                </div>
              )}

              {teacherId && (
                <ConflictWarningBadge
                  mode="template"
                  classroomId={watchedTemplates?.[index]?.classroomId ?? field.classroomId}
                  teacherId={teacherId}
                  courseId={courseId}
                  dayOfWeek={watchedTemplates?.[index]?.dayOfWeek ?? field.dayOfWeek}
                  startTime={watchedTemplates?.[index]?.startTime ?? field.startTime}
                  endTime={watchedTemplates?.[index]?.endTime ?? field.endTime}
                  excludeTemplateId={courseId}
                />
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {}
      <Button
        type="button"
        variant="outline"
        onClick={addTemplate}
        className="w-full border-dashed border-mtu-navy-200/30 dark:border-white/20 text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-700 dark:hover:text-white hover:border-mtu-navy-300/50 dark:hover:border-white/40"
      >
        <Plus className="w-4 h-4 mr-2" />
        Oturum Şablonu Ekle
      </Button>
    </div>
  );
}

