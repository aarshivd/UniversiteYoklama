'use client';

import { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Clock, Check, User } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { FormField } from '@/components/molecules/FormField';
import { Button } from '@/components/atoms/Button';
import { Select } from '@/components/atoms/Select';
import { Spinner } from '@/components/atoms/Spinner';
import { TimePicker } from '@/components/atoms/TimePicker';
import { DatePicker } from '@/components/atoms/DatePicker';
import { sessionOverridesApi, coursesApi, scheduleApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { format, parse, addDays } from 'date-fns';

import type { CalendarSession } from '../types';
import { DAYS_OF_WEEK } from '../types';

// ═══════════════════════════════════════════════════════════════════════════════
// TYPES & SCHEMA
// ═══════════════════════════════════════════════════════════════════════════════

const editSessionSchema = z.object({
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Geçerli bir saat giriniz'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Geçerli bir saat giriniz'),
  classroomId: z.number().min(1, 'Derslik seçilmelidir'),
  teacherId: z.number().optional(),
  date: z.string().optional(),
}).refine((data) => {
  const [startH, startM] = data.startTime.split(':').map(Number);
  const [endH, endM] = data.endTime.split(':').map(Number);
  return (endH * 60 + endM) > (startH * 60 + startM);
}, {
  message: 'Bitiş zamanı başlangıç zamanından sonra olmalıdır',
  path: ['endTime'],
}).refine((data) => {
  const [startH, startM] = data.startTime.split(':').map(Number);
  const [endH, endM] = data.endTime.split(':').map(Number);
  const duration = (endH * 60 + endM) - (startH * 60 + startM);
  return duration >= 30 && duration <= 240;
}, {
  message: 'Oturum süresi 30-240 dakika arasında olmalıdır',
  path: ['endTime'],
});

type EditSessionFormData = z.infer<typeof editSessionSchema>;

interface EditSessionModalProps {
  isOpen: boolean;
  session: CalendarSession;
  onClose: () => void;
  onSuccess: () => void;
  classrooms: { id: number; name: string; buildingName: string }[];
  courses: { id: number; courseCode: string; courseName: string; teacherId: number }[];
  teachers: { id: number; fullName: string }[];
  weekStartDate?: Date;
}

// ═══════════════════════════════════════════════════════════════════════════════
// COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

export default function EditSessionModal({
  isOpen,
  session,
  onClose,
  onSuccess,
  classrooms,
  courses,
  teachers,
  weekStartDate,
}: EditSessionModalProps) {
  const queryClient = useQueryClient();
  const isOneTime = !!session.isOneTime;
  const [isCheckingConflict, setIsCheckingConflict] = useState(false);

  const dayName = DAYS_OF_WEEK.find((d) => d.value === session.dayOfWeek)?.label || '';

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditSessionFormData>({
    resolver: zodResolver(editSessionSchema),
    defaultValues: {
      startTime: session.startTime.slice(0, 5),
      endTime: session.endTime.slice(0, 5),
      classroomId: session.classroomId,
      teacherId: session.teacherId || courses.find((c) => c.id === session.courseId)?.teacherId,
      date: session.date || (session.isOneTime ? '' : getWeekDayDate(session.dayOfWeek, weekStartDate)),
    },
  });

  // Reset form when session changes
  useEffect(() => {
    if (session) {
      reset({
        startTime: session.startTime.slice(0, 5),
        endTime: session.endTime.slice(0, 5),
        classroomId: session.classroomId,
        teacherId: session.teacherId || courses.find((c) => c.id === session.courseId)?.teacherId,
        date: session.date || (session.isOneTime ? '' : getWeekDayDate(session.dayOfWeek, weekStartDate)),
      });
    }
  }, [session, reset]);

  // Get teacherId from courses
  const getTeacherId = (): number => {
    const course = courses.find((c) => c.id === session.courseId);
    return course?.teacherId || 0;
  };

  // ── Conflict check helper ─────────────────────────────────────────────────
  const checkConflict = async (data: EditSessionFormData): Promise<boolean> => {
    const teacherId = data.teacherId || getTeacherId();
    if (!teacherId) return true; // skip if no teacher found

    const date = isOneTime
      ? (data.date || session.date || '')
      : getWeekDayDate(session.dayOfWeek, weekStartDate);

    if (!date) return true;

    setIsCheckingConflict(true);
    try {
      const result = await scheduleApi.checkSingleSessionConflict({
        date,
        startTime: data.startTime,
        endTime: data.endTime,
        classroomId: data.classroomId,
        teacherId,
        courseId: session.courseId,
        excludeTemplateId: !isOneTime ? session.templateId : undefined,
        excludeSingleSessionId: isOneTime ? session.singleSessionId : undefined,
      });

      if (result.hasConflict) {
        const messages = result.conflictMessages || [];
        toast.error(
          messages.length > 0
            ? `Çakışma tespit edildi: ${messages.join('; ')}`
            : 'Çakışma tespit edildi'
        );
        return false;
      }
      return true;
    } catch {
      // If conflict check fails, let the backend catch it
      return true;
    } finally {
      setIsCheckingConflict(false);
    }
  };

  // ── Override mutation (haftalık şablon oturumları için) ────────────────────
  const overrideMutation = useMutation({
    mutationFn: async (data: EditSessionFormData) => {
      if (!session.templateId) {
        throw new Error('Bu oturum düzenlenemez (şablon bulunamadı)');
      }

      // Conflict check
      const isOk = await checkConflict(data);
      if (!isOk) throw new Error('Çakışma nedeniyle işlem iptal edildi');

      const overrideDate = data.date || getWeekDayDate(session.dayOfWeek, weekStartDate);

      const courseTeacherId = courses.find((c) => c.id === session.courseId)?.teacherId;

      return sessionOverridesApi.create({
        sessionTemplateId: session.templateId,
        overrideDate,
        overrideStartTime: data.startTime,
        overrideEndTime: data.endTime,
        overrideClassroomId: data.classroomId !== session.classroomId ? data.classroomId : undefined,
        overrideTeacherId: data.teacherId !== courseTeacherId ? data.teacherId : undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-courses-schedule'] });
      queryClient.invalidateQueries({ queryKey: ['session-overrides'] });
      toast.success('Oturum bu hafta için başarıyla düzenlendi');
      onSuccess();
    },
    onError: (error: Error) => {
      if (error.message !== 'Çakışma nedeniyle işlem iptal edildi') {
        toast.error(error.message || 'Oturum düzenlenirken bir hata oluştu');
      }
    },
  });

  // ── Single session mutation (tek seferlik oturumlar için) ─────────────────
  const singleSessionMutation = useMutation({
    mutationFn: async (data: EditSessionFormData) => {
      if (!session.singleSessionId) {
        throw new Error('Bu oturum düzenlenemez (tek seferlik oturum bulunamadı)');
      }

      // Conflict check
      const isOk = await checkConflict(data);
      if (!isOk) throw new Error('Çakışma nedeniyle işlem iptal edildi');

      const courseTeacherId = courses.find((c) => c.id === session.courseId)?.teacherId;

      return coursesApi.updateSingleSession(session.singleSessionId, {
        sessionType: session.sessionType,
        date: data.date || session.date || getWeekDayDate(session.dayOfWeek, weekStartDate),
        classroomId: data.classroomId,
        startTime: data.startTime,
        endTime: data.endTime,
        teacherId: data.teacherId !== courseTeacherId ? data.teacherId : undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['all-courses-schedule'] });
      queryClient.invalidateQueries({ queryKey: ['session-overrides'] });
      toast.success('Tek seferlik oturum başarıyla güncellendi');
      onSuccess();
    },
    onError: (error: any) => {
      if (error.message === 'Çakışma nedeniyle işlem iptal edildi') return;
      const msg = error.response?.data?.error || error.response?.data?.message || error.message || 'Oturum düzenlenirken bir hata oluştu';
      toast.error(msg);
    },
  });

  const onSubmit = (data: EditSessionFormData) => {
    if (isOneTime) {
      singleSessionMutation.mutate(data);
    } else {
      overrideMutation.mutate(data);
    }
  };

  const handleClose = () => {
    reset();
    onClose();
  };

  // Classroom options (sadece sınıf adı)
  const classroomOptions = classrooms.map((cl) => ({
    value: cl.id,
    label: cl.name,
  }));

  const teacherOptions = teachers.map((t) => ({
    value: t.id,
    label: t.fullName,
  }));

  const isLoading = overrideMutation.isPending || singleSessionMutation.isPending || isCheckingConflict;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Oturum Düzenle" size="lg">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Session Info */}
        <div className="p-3 rounded-lg bg-mtu-turquoise-50/30 dark:bg-mtu-turquoise-500/5 border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <p className="font-semibold text-mtu-navy-800 dark:text-white">{session.courseName}</p>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
            {session.courseCode} &bull; {dayName}
            {isOneTime && session.date && ` \u2022 ${session.date}`}
            {!isOneTime && ' \u2022 Haftalık Oturum'}
          </p>
        </div>

        {/* Date */}
        <FormField label={isOneTime ? 'Tarih' : 'Override Tarihi'} error={errors.date?.message}>
          <Controller
            name="date"
            control={control}
            render={({ field }) => (
              <DatePicker
                value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                variant="glass"
                size="md"
                clearable
                floatingLabel={false}
                placeholder={isOneTime ? 'Oturum tarihini seçin' : 'Farklı bir tarih seçin'}
                minDate={new Date()}
              />
            )}
          />
        </FormField>

        {/* Time Pickers */}
        <div className="grid grid-cols-2 gap-4">
          <FormField label="Başlangıç Saati" error={errors.startTime?.message} required>
            <Controller
              name="startTime"
              control={control}
              render={({ field }) => (
                <TimePicker
                  value={field.value}
                  onChange={field.onChange}
                  variant="glass"
                  size="md"
                  icon={<Clock className="w-4 h-4" />}
                />
              )}
            />
          </FormField>

          <FormField label="Bitiş Saati" error={errors.endTime?.message} required>
            <Controller
              name="endTime"
              control={control}
              render={({ field }) => (
                <TimePicker
                  value={field.value}
                  onChange={field.onChange}
                  variant="glass"
                  size="md"
                  icon={<Clock className="w-4 h-4" />}
                />
              )}
            />
          </FormField>
        </div>

        {/* Classroom */}
        <FormField label="Derslik" error={errors.classroomId?.message} required>
          <Controller
            name="classroomId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                onChange={(val) => field.onChange(val)}
                options={classroomOptions}
                placeholder="Derslik seçin"
              />
            )}
          />
        </FormField>

        {/* Öğretmen */}
        <FormField label="Öğretmen">
          <Controller
            name="teacherId"
            control={control}
            render={({ field }) => (
              <Select
                value={field.value}
                onChange={(val) => field.onChange(val)}
                options={teacherOptions}
                placeholder="Öğretmen seçin"
                icon={<User className="w-4 h-4" />}
              />
            )}
          />
        </FormField>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          <Button type="button" variant="ghost" onClick={handleClose} disabled={isLoading}>
            İptal
          </Button>
          <Button type="submit" variant="success" disabled={isLoading}>
            {isLoading ? (
              <>
                <Spinner size="sm" className="mr-2" />
                {isCheckingConflict ? 'Kontrol ediliyor...' : 'Kaydediliyor...'}
              </>
            ) : (
              <>
                <Check className="w-4 h-4 mr-2" />
                Kaydet
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Görüntülenen haftanın ilgili gününün tarihini hesapla
 * weekStartDate: Pazartesi (haftanın başlangıcı)
 * dayOfWeek: 0=Pazar, 1=Pazartesi, ..., 6=Cumartesi
 * Returns: "YYYY-MM-DD" formatında tarih
 */
function getWeekDayDate(dayOfWeek: number, weekStartDate?: Date): string {
  if (weekStartDate) {
    // weekStartDate is Monday (dayOfWeek=1)
    // offset: Pzt=0, Sal=1, ..., Cmt=5, Paz=6
    const offset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    return format(addDays(weekStartDate, offset), 'yyyy-MM-dd');
  }

  // Fallback: en yakın oluşumu hesapla
  const today = new Date();
  const currentDay = today.getDay();
  let daysToAdd = dayOfWeek - currentDay;
  if (daysToAdd < 0) daysToAdd += 7;

  const targetDate = new Date(today);
  targetDate.setDate(today.getDate() + daysToAdd);
  return format(targetDate, 'yyyy-MM-dd');
}
