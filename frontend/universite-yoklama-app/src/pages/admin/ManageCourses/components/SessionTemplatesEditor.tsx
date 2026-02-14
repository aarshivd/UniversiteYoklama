'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, AlertCircle } from 'lucide-react';
import { useFieldArray, useWatch } from 'react-hook-form';
import type { Control, FieldErrors, UseFormSetValue } from 'react-hook-form';
import { Button } from '@/components/atoms/Button';
import { Select } from '@/components/atoms/Select';
import { TimePicker } from '@/components/atoms/TimePicker';
import { Badge } from '@/components/atoms/Badge';
import type { CreateCourseFormData, Classroom } from '../types';
import { DAYS_OF_WEEK, SESSION_TYPES } from '../types';

interface SessionTemplatesEditorProps {
  control: Control<CreateCourseFormData>;
  errors: FieldErrors<CreateCourseFormData>;
  classrooms: Classroom[];
  setValue: UseFormSetValue<CreateCourseFormData>;
}

export default function SessionTemplatesEditor({
  control,
  errors,
  classrooms,
  setValue,
}: SessionTemplatesEditorProps) {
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-white font-medium">Oturum Şablonları</h4>
          <p className="text-sm text-mtu-gray-400">
            Haftalık tekrarlanan ders saatleri
          </p>
        </div>
        <Badge variant="outline" size="sm">
          {fields.length} şablon
        </Badge>
      </div>

      {/* Error message */}
      {errors.sessionTemplates?.message && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/30">
          <AlertCircle className="w-4 h-4 text-red-400" />
          <p className="text-sm text-red-400">{errors.sessionTemplates.message}</p>
        </div>
      )}

      {/* Templates list */}
      <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
        <AnimatePresence>
          {fields.map((field, index) => (
            <motion.div
              key={field.id}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-4 rounded-xl bg-white/5 border border-white/10"
            >
              <div className="flex items-start justify-between gap-4 mb-3">
                <Badge variant="outline" size="xs">
                  Şablon {index + 1}
                </Badge>
                {fields.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => remove(index)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
                {/* Session Type */}
                <div>
                  <label className="text-xs text-mtu-gray-400 mb-1 block">Tip</label>
                  <Select
                    value={watchedTemplates?.[index]?.sessionType ?? field.sessionType}
                    onChange={(val) => {
                      const stringValue = String(val);
                      setValue(`sessionTemplates.${index}.sessionType` as any, stringValue as any);
                    }}
                    options={sessionTypeOptions}
                  />
                </div>

                {/* Day of Week */}
                <div>
                  <label className="text-xs text-mtu-gray-400 mb-1 block">Gün</label>
                  <Select
                    value={(watchedTemplates?.[index]?.dayOfWeek ?? field.dayOfWeek).toString()}
                    onChange={(val) => {
                      const stringValue = String(val);
                      const dayOfWeek = Number.parseInt(stringValue, 10);
                      setValue(`sessionTemplates.${index}.dayOfWeek` as any, dayOfWeek);
                    }}
                    options={dayOptions}
                  />
                </div>

                {/* Classroom */}
                <div>
                  <label className="text-xs text-mtu-gray-400 mb-1 block">Derslik</label>
                  <Select
                    value={(watchedTemplates?.[index]?.classroomId ?? field.classroomId).toString()}
                    onChange={(val) => {
                      const stringValue = String(val);
                      const classroomId = Number.parseInt(stringValue, 10);
                      setValue(`sessionTemplates.${index}.classroomId` as any, classroomId);
                    }}
                    options={classroomOptions}
                  />
                </div>

                {/* Start Time */}
                <div>
                  <label className="text-xs text-mtu-gray-400 mb-1 block">Başlangıç</label>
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

                {/* End Time */}
                <div>
                  <label className="text-xs text-mtu-gray-400 mb-1 block">Bitiş</label>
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

              {/* Field errors */}
              {errors.sessionTemplates?.[index] && (
                <div className="mt-2 text-xs text-red-400">
                  {Object.values(errors.sessionTemplates[index] || {})
                    .map((e: any) => e?.message)
                    .filter(Boolean)
                    .join(', ')}
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Add button */}
      <Button
        type="button"
        variant="outline"
        onClick={addTemplate}
        className="w-full border-dashed border-white/20 text-mtu-gray-400 hover:text-white hover:border-white/40"
      >
        <Plus className="w-4 h-4 mr-2" />
        Oturum Şablonu Ekle
      </Button>
    </div>
  );
}
