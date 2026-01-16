'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, Clock, Building2, AlertCircle } from 'lucide-react';
import { useFieldArray, Control, FieldErrors } from 'react-hook-form';
import { Button } from '@/components/atoms/Button';
import { Select } from '@/components/atoms/Select';
import { Input } from '@/components/atoms/Input';
import { Badge } from '@/components/atoms/Badge';
import type { CreateCourseFormData, Classroom } from '../types';
import { DAYS_OF_WEEK, SESSION_TYPES } from '../types';

interface SessionTemplatesEditorProps {
  control: Control<CreateCourseFormData>;
  errors: FieldErrors<CreateCourseFormData>;
  classrooms: Classroom[];
}

export default function SessionTemplatesEditor({
  control,
  errors,
  classrooms,
}: SessionTemplatesEditorProps) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: 'sessionTemplates',
  });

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
      <div className="space-y-3">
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
                <Badge variant="soft" size="xs">
                  Şablon {index + 1}
                </Badge>
                {fields.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => remove(index)}
                    className="text-red-400 hover:text-red-300"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {/* Session Type */}
                <div>
                  <label className="text-xs text-mtu-gray-400 mb-1 block">Tip</label>
                  <Select
                    value={field.sessionType}
                    onChange={(val) => {
                      const newFields = [...fields];
                      newFields[index] = { ...newFields[index], sessionType: val as any };
                    }}
                    options={sessionTypeOptions}
                  />
                </div>

                {/* Day of Week */}
                <div>
                  <label className="text-xs text-mtu-gray-400 mb-1 block">Gün</label>
                  <Select
                    value={field.dayOfWeek.toString()}
                    onChange={(val) => {
                      const newFields = [...fields];
                      newFields[index] = { ...newFields[index], dayOfWeek: parseInt(val) };
                    }}
                    options={dayOptions}
                  />
                </div>

                {/* Classroom */}
                <div>
                  <label className="text-xs text-mtu-gray-400 mb-1 block">Derslik</label>
                  <Select
                    value={field.classroomId.toString()}
                    onChange={(val) => {
                      const newFields = [...fields];
                      newFields[index] = { ...newFields[index], classroomId: parseInt(val) };
                    }}
                    options={classroomOptions}
                  />
                </div>

                {/* Start Time */}
                <div>
                  <label className="text-xs text-mtu-gray-400 mb-1 block">Başlangıç</label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-500" />
                    <Input
                      type="time"
                      value={field.startTime}
                      onChange={(e) => {
                        const newFields = [...fields];
                        newFields[index] = { ...newFields[index], startTime: e.target.value };
                      }}
                      className="pl-10"
                    />
                  </div>
                </div>

                {/* End Time */}
                <div>
                  <label className="text-xs text-mtu-gray-400 mb-1 block">Bitiş</label>
                  <div className="relative">
                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-500" />
                    <Input
                      type="time"
                      value={field.endTime}
                      onChange={(e) => {
                        const newFields = [...fields];
                        newFields[index] = { ...newFields[index], endTime: e.target.value };
                      }}
                      className="pl-10"
                    />
                  </div>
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
