'use client';


import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  CalendarDays,
  RefreshCw,
  Search,
  X,
  CheckCircle,
  Edit2,
  Trash2,
  Star,
  ChevronDown,
  BookOpen,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { EmptyState } from '@/components/molecules/EmptyState';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Spinner } from '@/components/atoms/Spinner';
import { Checkbox } from '@/components/atoms/Checkbox';
import { ConfirmModal, Modal } from '@/components/organisms/Modal';
import { cn } from '@/utils/cn';

import { useManageSemesters } from './hooks/useManageSemesters';

import type { Semester, SemesterFilters, CreateSemesterFormData } from './types';
import { STATUS_OPTIONS, createSemesterSchema } from './types';
import { Term, InstructionType } from '@/types/semester.types';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormField } from '@/components/molecules/FormField';
import { DatePicker } from '@/components/atoms/DatePicker';
import { format, parse } from 'date-fns';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function ManageSemesters() {
  const [filters, setFilters] = useState<SemesterFilters>({
    search: '',
    status: 'all',
  });

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingSemester, setEditingSemester] = useState<Semester | null>(null);
  const [deletingSemester, setDeletingSemester] = useState<Semester | null>(null);
  const [settingCurrentId, setSettingCurrentId] = useState<number | null>(null);

  const {
    semesters,
    allSemesters,
    isLoading,
    error,
    refetch,
    createSemester,
    updateSemester,
    deleteSemester,
    setCurrentSemester,
    isCreating,
    isUpdating,
    isDeleting,
    isSettingCurrent,
  } = useManageSemesters(filters);

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    formState: { errors },
  } = useForm<CreateSemesterFormData>({
    resolver: zodResolver(createSemesterSchema),
    defaultValues: {
      name: '',
      startDate: '',
      endDate: '',
      isCurrent: false,
      midtermStartDate: '',
      midtermEndDate: '',
      finalStartDate: '',
      finalEndDate: '',
      makeupStartDate: '',
      makeupEndDate: '',
      // Faz 1 B5 yoklama-odaklı default'lar (YÖK uyumlu)
      term: Term.Fall,
      instructionType: InstructionType.Regular,
      teachingWeeks: 14,
      attendanceThresholdTheory: 70,
      attendanceThresholdPractice: 80,
      semesterBreakStart: '',
      semesterBreakEnd: '',
    },
  });

  const [showExamDates, setShowExamDates] = useState(false);
  const [showAttendanceSettings, setShowAttendanceSettings] = useState(false);

  const handleOpenForm = (semester?: Semester) => {

    if (semester) {
      setEditingSemester(semester);
      const hasExamDates = semester.midtermStartDate || semester.finalStartDate || semester.makeupStartDate;
      setShowExamDates(!!hasExamDates);
      // Yoklama ayarları default değerlerinden farklıysa otomatik aç
      const hasCustomAttendance = (semester.teachingWeeks ?? 14) !== 14
        || (semester.attendanceThresholdTheory ?? 70) !== 70
        || (semester.attendanceThresholdPractice ?? 80) !== 80
        || !!semester.semesterBreakStart;
      setShowAttendanceSettings(hasCustomAttendance);
      reset({
        name: semester.name,
        startDate: semester.startDate.split('T')[0],
        endDate: semester.endDate.split('T')[0],
        midtermStartDate: semester.midtermStartDate?.split('T')[0] || '',
        midtermEndDate: semester.midtermEndDate?.split('T')[0] || '',
        finalStartDate: semester.finalStartDate?.split('T')[0] || '',
        finalEndDate: semester.finalEndDate?.split('T')[0] || '',
        makeupStartDate: semester.makeupStartDate?.split('T')[0] || '',
        makeupEndDate: semester.makeupEndDate?.split('T')[0] || '',
        term: semester.term ?? Term.Fall,
        instructionType: semester.instructionType ?? InstructionType.Regular,
        teachingWeeks: semester.teachingWeeks ?? 14,
        attendanceThresholdTheory: Number(semester.attendanceThresholdTheory ?? 70),
        attendanceThresholdPractice: Number(semester.attendanceThresholdPractice ?? 80),
        semesterBreakStart: semester.semesterBreakStart?.split('T')[0] || '',
        semesterBreakEnd: semester.semesterBreakEnd?.split('T')[0] || '',
      });
    } else {
      setEditingSemester(null);
      setShowExamDates(false);
      setShowAttendanceSettings(false);
      reset({
        name: '',
        startDate: '',
        endDate: '',
        isCurrent: false,
        midtermStartDate: '',
        midtermEndDate: '',
        finalStartDate: '',
        finalEndDate: '',
        makeupStartDate: '',
        makeupEndDate: '',
        term: Term.Fall,
        instructionType: InstructionType.Regular,
        teachingWeeks: 14,
        attendanceThresholdTheory: 70,
        attendanceThresholdPractice: 80,
        semesterBreakStart: '',
        semesterBreakEnd: '',
      });
    }
    setShowFormModal(true);
  };

  const handleCloseForm = () => {
  
    setShowFormModal(false);
    setEditingSemester(null);
    reset();
  };

  const onSubmit = async (data: CreateSemesterFormData) => {

    try {
      const examDates = {
        midtermStartDate: data.midtermStartDate || undefined,
        midtermEndDate: data.midtermEndDate || undefined,
        finalStartDate: data.finalStartDate || undefined,
        finalEndDate: data.finalEndDate || undefined,
        makeupStartDate: data.makeupStartDate || undefined,
        makeupEndDate: data.makeupEndDate || undefined,
      };

      // Faz 1 B5 + Faz 3 F5: yoklama-odaklı yeni alanlar
      const yoklamaFields = {
        term: data.term,
        instructionType: data.instructionType,
        teachingWeeks: data.teachingWeeks,
        attendanceThresholdTheory: data.attendanceThresholdTheory,
        attendanceThresholdPractice: data.attendanceThresholdPractice,
        semesterBreakStart: data.semesterBreakStart || undefined,
        semesterBreakEnd: data.semesterBreakEnd || undefined,
      };

      if (editingSemester) {
        await updateSemester({
          id: editingSemester.id,
          dto: {
            name: data.name,
            startDate: data.startDate,
            endDate: data.endDate,
            ...examDates,
            ...yoklamaFields,
          },
        });
      } else {
        await createSemester({
          name: data.name,
          startDate: data.startDate,
          endDate: data.endDate,
          isCurrent: data.isCurrent,
          ...examDates,
          ...yoklamaFields,
        });
      }
      handleCloseForm();
    } catch {
    }
  };

  const handleDelete = async () => {
  
    if (!deletingSemester) return;
    try {
      await deleteSemester(deletingSemester.id);
      setDeletingSemester(null);
    } catch {
    }
  };

  const handleSetCurrent = async () => {
  
    if (!settingCurrentId) return;
    try {
      await setCurrentSemester(settingCurrentId);
      setSettingCurrentId(null);
    } catch {
    }
  };

  const getStatusVariant = (status: string): 'success' | 'warning' | 'secondary' => {
  
    switch (status) {
      case 'Aktif':
        return 'success';
      case 'Gelecek':
        return 'warning';
      case 'Geçmiş':
        return 'secondary';
      default:
        return 'secondary';
    }
  };

  const hasFilters = filters.search || filters.status !== 'all';

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-5 lg:space-y-6"
    >
      {}
      <motion.div variants={itemVariants}>
        <GlassCard variant="gradient" padding="lg" shadow="lg" className="relative overflow-hidden">
          {}
          <div className="absolute inset-0 opacity-25" aria-hidden="true">
            <div className="absolute top-0 right-0 w-48 h-48 bg-mtu-turquoise-500 rounded-full blur-3xl translate-x-1/4 -translate-y-1/4" />
            <div className="absolute bottom-0 left-0 w-36 h-36 bg-mtu-gold-500 rounded-full blur-3xl -translate-x-1/4 translate-y-1/4" />
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-white/15 border border-white/20 shadow-sm">
                <Calendar className="w-7 h-7 text-mtu-turquoise-300" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-2xl font-bold text-white">Dönem Yönetimi</h1>
                  <Badge variant="glass" size="sm">{allSemesters.length} dönem</Badge>
                </div>
                <p className="text-mtu-gray-300">Güz ve Bahar dönemlerini yönetin</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="primary" onClick={() => handleOpenForm()}>
                Yeni Dönem
              </Button>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <GlassCard variant="default" padding="md" shadow="sm">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 z-10" />
              <Input
                variant="glass-light"
                glow
                placeholder="Dönem ara..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                className="pl-10"
              />
            </div>
            <Select
              variant="glass-light"
              value={filters.status}
              onChange={(val) => setFilters({ ...filters, status: val as SemesterFilters['status'] })}
              options={STATUS_OPTIONS}
              className="w-full sm:w-40"
            />
            {hasFilters && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setFilters({ search: '', status: 'all' })}
                title="Filtreleri temizle"
                className="text-mtu-gray-400 hover:text-red-500 hover:bg-red-50/50 dark:hover:bg-red-500/10"
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        </GlassCard>
      </motion.div>

      {}
      <motion.div variants={itemVariants}>
        <GlassCard variant="colored" padding="lg" shadow="md">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : error ? (
            <EmptyState
              icon={RefreshCw}
              title="Dönemler yüklenirken hata oluştu"
              description="Lütfen sayfayı yenileyin veya daha sonra tekrar deneyin."
              action={{ label: 'Tekrar Dene', onClick: () => refetch() }}
              size="md"
            />
          ) : semesters.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title={hasFilters ? 'Filtrelere uygun dönem bulunamadı' : 'Henüz dönem eklenmemiş'}
              description={hasFilters ? 'Farklı filtreler deneyebilirsiniz.' : 'İlk dönemi oluşturarak başlayın.'}
              action={hasFilters
                ? { label: 'Filtreleri Temizle', onClick: () => setFilters({ search: '', status: 'all' }) }
                : { label: 'Yeni Dönem Oluştur', onClick: () => handleOpenForm() }
              }
              size="md"
            />
          ) : (
            <div className="grid gap-3 sm:gap-4">
              {semesters.map((semester) => (
                <motion.div
                  key={semester.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={cn(
                    'p-4 rounded-xl transition-all duration-300',
                    semester.isCurrent
                      ? 'glass-inner border-l-4 border-l-mtu-turquoise-500! bg-mtu-turquoise-50/50! dark:bg-mtu-turquoise-500/15! shadow-[0_0_25px_rgba(18,167,205,0.18)] dark:shadow-[0_0_25px_rgba(18,167,205,0.22)]'
                      : 'glass-inner bg-mtu-navy-50/20! dark:bg-mtu-navy-800/20! hover:shadow-[0_4px_20px_rgba(38,47,89,0.12)] hover:bg-mtu-turquoise-50/40! dark:hover:bg-mtu-turquoise-500/8! hover:border-mtu-turquoise-400/40 dark:hover:border-mtu-turquoise-500/25 hover:-translate-y-1'
                  )}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                    <div className="flex items-start gap-3 sm:gap-4">
                      <div
                        className={cn(
                          'p-3 rounded-xl shadow-sm',
                          semester.isCurrent
                            ? 'bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10'
                            : 'bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10'
                        )}
                      >
                        <Calendar
                          className={cn(
                            'w-6 h-6',
                            semester.isCurrent
                              ? 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400'
                              : 'text-mtu-navy-500 dark:text-mtu-navy-300'
                          )}
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
                            {semester.name}
                          </h3>
                          {semester.isCurrent ? (
                            <Badge variant="success" size="sm">
                              <Star className="w-3 h-3 mr-1" />
                              Aktif
                            </Badge>
                          ) : (
                            <Badge variant={getStatusVariant(semester.status)} size="sm">
                              {semester.status}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1.5 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                          <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {new Date(semester.startDate).toLocaleDateString('tr-TR')} –{' '}
                            {new Date(semester.endDate).toLocaleDateString('tr-TR')}
                          </span>
                          <Badge variant="primary" size="xs" className="ml-1">
                            {semester.totalWeeks} hafta
                          </Badge>
                        </div>
                        {(semester.midtermStartDate || semester.finalStartDate || semester.makeupStartDate) && (
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                            <BookOpen className="w-3 h-3 shrink-0 text-mtu-turquoise-500" />
                            {semester.midtermStartDate && semester.midtermEndDate && (
                              <span>
                                <span className="font-medium">Vize:</span>{' '}
                                {new Date(semester.midtermStartDate).toLocaleDateString('tr-TR')} –{' '}
                                {new Date(semester.midtermEndDate).toLocaleDateString('tr-TR')}
                              </span>
                            )}
                            {semester.finalStartDate && semester.finalEndDate && (
                              <span>
                                <span className="font-medium">Final:</span>{' '}
                                {new Date(semester.finalStartDate).toLocaleDateString('tr-TR')} –{' '}
                                {new Date(semester.finalEndDate).toLocaleDateString('tr-TR')}
                              </span>
                            )}
                            {semester.makeupStartDate && semester.makeupEndDate && (
                              <span>
                                <span className="font-medium">Bütünleme:</span>{' '}
                                {new Date(semester.makeupStartDate).toLocaleDateString('tr-TR')} –{' '}
                                {new Date(semester.makeupEndDate).toLocaleDateString('tr-TR')}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant="secondary" size="sm">
                        {semester.courseCount} ders
                      </Badge>

                      {!semester.isCurrent && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSettingCurrentId(semester.id)}
                          title="Aktif dönem yap"
                          className="rounded-lg hover:text-mtu-turquoise-500 hover:bg-mtu-turquoise-50/50 dark:hover:bg-mtu-turquoise-500/10"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenForm(semester)}
                        title="Düzenle"
                        className="rounded-lg hover:text-mtu-navy-600 dark:hover:text-mtu-turquoise-400 hover:bg-mtu-navy-50/50 dark:hover:bg-white/5"
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeletingSemester(semester)}
                        disabled={semester.isCurrent}
                        title="Sil"
                        className={cn(
                          'rounded-lg',
                          semester.isCurrent
                            ? 'opacity-50 cursor-not-allowed'
                            : 'hover:text-red-500 hover:bg-red-50/50 dark:hover:bg-red-500/10'
                        )}
                      >
                        <Trash2 className="w-4 h-4 text-red-400" />
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </GlassCard>
      </motion.div>

      {}
      <Modal
        isOpen={showFormModal}
        onClose={handleCloseForm}
        title={editingSemester ? 'Dönem Düzenle' : 'Yeni Dönem Oluştur'}
        size="md"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Dönem Adı" error={errors.name?.message} required>
            <Input variant="glass-light" {...register('name')} placeholder="2024-2025 Güz Dönemi" />
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Başlangıç Tarihi" error={errors.startDate?.message} required>
              <Controller
                name="startDate"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                    onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                    variant="glass-light"
                    size="md"
                    clearable
                    floatingLabel={false}
                    placeholder="Başlangıç tarihi seçin"
                  />
                )}
              />
            </FormField>
            <FormField label="Bitiş Tarihi" error={errors.endDate?.message} required>
              <Controller
                name="endDate"
                control={control}
                render={({ field }) => (
                  <DatePicker
                    value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                    onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                    variant="glass-light"
                    size="md"
                    clearable
                    floatingLabel={false}
                    placeholder="Bitiş tarihi seçin"
                    minDate={watch('startDate') ? parse(watch('startDate'), 'yyyy-MM-dd', new Date()) : undefined}
                  />
                )}
              />
            </FormField>
          </div>

          <FormField label="Yarıyıl" error={errors.term?.message}>
            <Controller
              name="term"
              control={control}
              render={({ field }) => (
                <div className="flex gap-2">
                  {[
                    { value: Term.Fall, label: 'Güz' },
                    { value: Term.Spring, label: 'Bahar' },
                  ].map((opt) => {
                    const isActive = field.value === opt.value;
                    return (
                      <button
                        type="button"
                        key={opt.value}
                        onClick={() => field.onChange(opt.value)}
                        className={cn(
                          'flex-1 py-2 px-4 rounded-lg border-2 text-sm font-medium transition-all',
                          isActive
                            ? 'border-mtu-turquoise-500 bg-mtu-turquoise-50/50 dark:bg-mtu-turquoise-500/15 text-mtu-turquoise-700 dark:text-mtu-turquoise-300'
                            : 'border-mtu-navy-100 dark:border-white/10 text-mtu-gray-600 dark:text-mtu-gray-400 hover:border-mtu-turquoise-300'
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}
            />
          </FormField>

          {!editingSemester && (
            <Controller
              name="isCurrent"
              control={control}
              render={({ field }) => (
                <Checkbox
                  label="Aktif dönem olarak ayarla"
                  description="Bu dönem aktif olarak ayarlanacak, diğer dönemlerin aktifliği kaldırılacak"
                  checked={field.value || false}
                  onChange={(e) => field.onChange(e.target.checked)}
                  variant="glass-light"
                  size="md"
                />
              )}
            />
          )}

          {}
          <div className="border border-mtu-navy-100/50 dark:border-white/10 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowExamDates(!showExamDates)}
              className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200 hover:bg-mtu-navy-50/50 dark:hover:bg-white/5 transition-colors"
            >
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-mtu-turquoise-500" />
                <span>Sınav Tarihleri</span>
              </div>
              <ChevronDown className={cn('w-4 h-4 transition-transform duration-200', showExamDates && 'rotate-180')} />
            </button>

            {showExamDates && (
              <div className="px-4 pb-4 space-y-4 border-t border-mtu-navy-100/50 dark:border-white/10 pt-4">
                {}
                <div>
                  <p className="text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 mb-2">Vize Sınav Dönemi</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField label="Başlangıç" error={errors.midtermStartDate?.message}>
                      <Controller
                        name="midtermStartDate"
                        control={control}
                        render={({ field }) => (
                          <DatePicker
                            value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                            onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                            variant="glass-light"
                            size="md"
                            clearable
                            floatingLabel={false}
                            placeholder="Başlangıç tarihi"
                          />
                        )}
                      />
                    </FormField>
                    <FormField label="Bitiş" error={errors.midtermEndDate?.message}>
                      <Controller
                        name="midtermEndDate"
                        control={control}
                        render={({ field }) => (
                          <DatePicker
                            value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                            onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                            variant="glass-light"
                            size="md"
                            clearable
                            floatingLabel={false}
                            placeholder="Bitiş tarihi"
                          />
                        )}
                      />
                    </FormField>
                  </div>
                </div>

                {}
                <div>
                  <p className="text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 mb-2">Final Sınav Dönemi</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField label="Başlangıç" error={errors.finalStartDate?.message}>
                      <Controller
                        name="finalStartDate"
                        control={control}
                        render={({ field }) => (
                          <DatePicker
                            value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                            onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                            variant="glass-light"
                            size="md"
                            clearable
                            floatingLabel={false}
                            placeholder="Başlangıç tarihi"
                          />
                        )}
                      />
                    </FormField>
                    <FormField label="Bitiş" error={errors.finalEndDate?.message}>
                      <Controller
                        name="finalEndDate"
                        control={control}
                        render={({ field }) => (
                          <DatePicker
                            value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                            onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                            variant="glass-light"
                            size="md"
                            clearable
                            floatingLabel={false}
                            placeholder="Bitiş tarihi"
                          />
                        )}
                      />
                    </FormField>
                  </div>
                </div>

                {}
                <div>
                  <p className="text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 mb-2">Bütünleme Sınav Dönemi</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField label="Başlangıç" error={errors.makeupStartDate?.message}>
                      <Controller
                        name="makeupStartDate"
                        control={control}
                        render={({ field }) => (
                          <DatePicker
                            value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                            onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                            variant="glass-light"
                            size="md"
                            clearable
                            floatingLabel={false}
                            placeholder="Başlangıç tarihi"
                          />
                        )}
                      />
                    </FormField>
                    <FormField label="Bitiş" error={errors.makeupEndDate?.message}>
                      <Controller
                        name="makeupEndDate"
                        control={control}
                        render={({ field }) => (
                          <DatePicker
                            value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                            onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                            variant="glass-light"
                            size="md"
                            clearable
                            floatingLabel={false}
                            placeholder="Bitiş tarihi"
                          />
                        )}
                      />
                    </FormField>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* F5 + F4 fix: Devam Yoklama Ayarları collapse — TeachingWeeks + AttendanceThreshold + SemesterBreak */}
          <div className="border border-mtu-navy-100/50 dark:border-white/10 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAttendanceSettings(!showAttendanceSettings)}
              className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-mtu-navy-700 dark:text-mtu-gray-200 hover:bg-mtu-navy-50/50 dark:hover:bg-white/5 transition-colors"
            >
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-mtu-turquoise-500" />
                <span>Devam & Yoklama Ayarları (YÖK)</span>
              </div>
              <ChevronDown className={cn('w-4 h-4 transition-transform duration-200', showAttendanceSettings && 'rotate-180')} />
            </button>

            {showAttendanceSettings && (
              <div className="px-4 pb-4 space-y-4 border-t border-mtu-navy-100/50 dark:border-white/10 pt-4">
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
                  YÖK varsayılan: 14 hafta öğretim, %70 teorik / %80 uygulamalı devam zorunluluğu.
                  Senato kararı ile değiştirilebilir.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <FormField label="Öğretim Haftası" error={errors.teachingWeeks?.message}>
                    <Input
                      type="number"
                      min={5}
                      max={20}
                      step={1}
                      variant="glass-light"
                      {...register('teachingWeeks', { valueAsNumber: true })}
                    />
                  </FormField>
                  <FormField label="Teorik Devam (%)" error={errors.attendanceThresholdTheory?.message}>
                    <Input
                      type="number"
                      min={50}
                      max={100}
                      step={1}
                      variant="glass-light"
                      {...register('attendanceThresholdTheory', { valueAsNumber: true })}
                    />
                  </FormField>
                  <FormField label="Uygulama Devam (%)" error={errors.attendanceThresholdPractice?.message}>
                    <Input
                      type="number"
                      min={50}
                      max={100}
                      step={1}
                      variant="glass-light"
                      {...register('attendanceThresholdPractice', { valueAsNumber: true })}
                    />
                  </FormField>
                </div>

                <div>
                  <p className="text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-300 mb-2">
                    Yarıyıl Tatili (opsiyonel — tatil günleri devam hesabından düşülür)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField label="Başlangıç" error={errors.semesterBreakStart?.message}>
                      <Controller
                        name="semesterBreakStart"
                        control={control}
                        render={({ field }) => (
                          <DatePicker
                            value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                            onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                            variant="glass-light"
                            size="md"
                            clearable
                            floatingLabel={false}
                            placeholder="Tatil başlangıç tarihi"
                            minDate={watch('startDate') ? parse(watch('startDate'), 'yyyy-MM-dd', new Date()) : undefined}
                            maxDate={watch('endDate') ? parse(watch('endDate'), 'yyyy-MM-dd', new Date()) : undefined}
                          />
                        )}
                      />
                    </FormField>
                    <FormField label="Bitiş" error={errors.semesterBreakEnd?.message}>
                      <Controller
                        name="semesterBreakEnd"
                        control={control}
                        render={({ field }) => (
                          <DatePicker
                            value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                            onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                            variant="glass-light"
                            size="md"
                            clearable
                            floatingLabel={false}
                            placeholder="Tatil bitiş tarihi"
                            minDate={watch('semesterBreakStart') ? parse(watch('semesterBreakStart'), 'yyyy-MM-dd', new Date()) : undefined}
                            maxDate={watch('endDate') ? parse(watch('endDate'), 'yyyy-MM-dd', new Date()) : undefined}
                          />
                        )}
                      />
                    </FormField>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
            <Button type="button" variant="outline" onClick={handleCloseForm}>
              İptal
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={isCreating || isUpdating}
            >
              {isCreating || isUpdating ? (
                <>
                  <Spinner size="sm" className="mr-2" />
                  {editingSemester ? 'Güncelleniyor...' : 'Oluşturuluyor...'}
                </>
              ) : editingSemester ? (
                'Güncelle'
              ) : (
                'Oluştur'
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {}
      <ConfirmModal
        isOpen={!!deletingSemester}
        onClose={() => setDeletingSemester(null)}
        onConfirm={handleDelete}
        title="Dönem Sil"
        description={`"${deletingSemester?.name}" dönemini silmek istediğinizden emin misiniz?`}
        confirmText="Sil"
        variant="danger"
        isLoading={isDeleting}
      />

      {}
      <ConfirmModal
        isOpen={!!settingCurrentId}
        onClose={() => setSettingCurrentId(null)}
        onConfirm={handleSetCurrent}
        title="Aktif Dönem Değiştir"
        description="Bu dönemi aktif dönem olarak ayarlamak istediğinizden emin misiniz? Mevcut aktif dönem pasif olacaktır."
        confirmText="Aktif Yap"
        variant="warning"
        isLoading={isSettingCurrent}
      />
    </motion.div>
  );
}

