'use client';


// SuperAdmin Dönem Yönetimi sayfası
// Admin'deki ManageSemesters ile aynı yapıyı kullanır (hook ve types paylaşılır)
// Fark: SuperAdmin yetkisi gereklidir (backend'de Roles = "SuperAdmin" kontrolü)

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  CalendarDays,
  Plus,
  RefreshCw,
  Search,
  X,
  CheckCircle,
  Edit2,
  Trash2,
  Star,
  BookOpen,
  ChevronDown,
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

// Mevcut Admin ManageSemesters hook ve types'ını paylaş
import { useManageSemesters } from '@/pages/admin/ManageSemesters/hooks/useManageSemesters';
import type { Semester, SemesterFilters, CreateSemesterFormData } from '@/pages/admin/ManageSemesters/types';
import { STATUS_OPTIONS, createSemesterSchema } from '@/pages/admin/ManageSemesters/types';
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

export default function SuperAdminManageSemesters() {
  const [filters, setFilters] = useState<SemesterFilters>({
    search: '',
    status: 'all',
  });

  const [showFormModal, setShowFormModal] = useState(false);
  const [editingSemester, setEditingSemester] = useState<Semester | null>(null);
  const [deletingSemester, setDeletingSemester] = useState<Semester | null>(null);
  const [settingCurrentId, setSettingCurrentId] = useState<number | null>(null);
  const [showExamDates, setShowExamDates] = useState(false);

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
    },
  });

  const handleOpenForm = (semester?: Semester) => {
  
    if (semester) {
      setEditingSemester(semester);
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
      });
    } else {
      setEditingSemester(null);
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
      if (editingSemester) {
        await updateSemester({
          id: editingSemester.id,
          dto: {
            name: data.name,
            startDate: data.startDate,
            endDate: data.endDate,
            ...examDates,
          },
        });
      } else {
        await createSemester({
          name: data.name,
          startDate: data.startDate,
          endDate: data.endDate,
          isCurrent: data.isCurrent,
          ...examDates,
        });
      }
      handleCloseForm();
    } catch {
      // Error handled by mutation
    }
  };

  const handleDelete = async () => {
  
    if (!deletingSemester) return;
    try {
      await deleteSemester(deletingSemester.id);
      setDeletingSemester(null);
    } catch {
      // Error handled by mutation
    }
  };

  const handleSetCurrent = async () => {
  
    if (!settingCurrentId) return;
    try {
      await setCurrentSemester(settingCurrentId);
      setSettingCurrentId(null);
    } catch {
      // Error handled by mutation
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
      {/* Header */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="gradient" padding="lg" shadow="lg" className="relative overflow-hidden">
          <div className="absolute inset-0 opacity-25" aria-hidden="true">
            <div className="absolute top-0 right-0 w-48 h-48 bg-mtu-turquoise-500 rounded-full blur-3xl translate-x-1/4 -translate-y-1/4" />
            <div className="absolute bottom-0 left-0 w-36 h-36 bg-mtu-gold-500 rounded-full blur-3xl -translate-x-1/4 translate-y-1/4" />
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 shadow-sm">
                <Calendar className="w-7 h-7 text-mtu-turquoise-600 dark:text-mtu-turquoise-300" />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-2xl font-bold text-white">Dönem Yönetimi</h1>
                  <Badge variant="primary" size="sm">{allSemesters.length} dönem</Badge>
                </div>
                <p className="text-mtu-gray-200 dark:text-mtu-gray-300">Fakülte dönemlerini oluşturun ve yönetin</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="primary" onClick={() => handleOpenForm()}>
                <Plus className="w-4 h-4 mr-2" />
                Yeni Dönem
              </Button>
            </div>
          </div>
        </GlassCard>
      </motion.div>

      {/* Filters */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="md" shadow="sm">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400 z-10" />
              <Input
                variant="default"
                glow
                placeholder="Dönem ara..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                className="pl-10"
              />
            </div>
            <Select
              variant="default"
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

      {/* Content */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="light" padding="lg" shadow="md">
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
              {semesters.map((semester, index) => (
                <motion.div
                  key={semester.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.03 }}
                  className={cn(
                    'p-4 rounded-xl transition-all duration-300',
                    semester.isCurrent
                      ? 'glass-inner border-l-4 border-l-mtu-turquoise-500! bg-mtu-turquoise-50/50! dark:bg-mtu-turquoise-500/15! shadow-[0_0_25px_rgba(18,167,205,0.18)] dark:shadow-[0_0_25px_rgba(18,167,205,0.22)]'
                      : 'glass-inner bg-mtu-navy-50/20! dark:bg-mtu-navy-800/20! hover:shadow-[0_4px_20px_rgba(38,47,89,0.12)] hover:bg-mtu-turquoise-50/40! dark:hover:bg-mtu-turquoise-500/8! hover:border-mtu-turquoise-400/40 dark:hover:border-mtu-turquoise-500/25 hover:-translate-y-1'
                  )}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                    <div className="flex items-start gap-3 sm:gap-4">
                      {/* Row number */}
                      <span className={cn(
                        'w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0 mt-1',
                        semester.isCurrent
                          ? 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-700 dark:text-mtu-turquoise-300'
                          : 'bg-mtu-navy-100 dark:bg-mtu-navy-500/20 text-mtu-navy-600 dark:text-mtu-navy-300'
                      )}>
                        {index + 1}
                      </span>
                      {/* Semester icon */}
                      <div
                        className={cn(
                          'p-3 rounded-xl shadow-sm border',
                          semester.isCurrent
                            ? 'bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20'
                            : 'bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border-mtu-navy-200/50 dark:border-mtu-navy-500/20'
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
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <Badge variant="info" size="sm">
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

      {/* Create/Edit Modal */}
      <Modal
        isOpen={showFormModal}
        onClose={handleCloseForm}
        title={editingSemester ? 'Dönem Düzenle' : 'Yeni Dönem Oluştur'}
        size="xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Info box — turquoise gradient */}
          <div className="p-3 rounded-xl bg-linear-to-r from-mtu-turquoise-500/10 to-mtu-turquoise-400/5 dark:from-mtu-turquoise-500/15 dark:to-mtu-turquoise-400/5 border border-mtu-turquoise-300/30 dark:border-mtu-turquoise-500/20 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 flex-shrink-0">
              <Calendar className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            <p className="text-sm font-medium text-mtu-turquoise-700 dark:text-mtu-turquoise-300">
              {editingSemester ? 'Dönem bilgilerini güncelleyin.' : 'Yeni bir akademik dönem oluşturmak için bilgileri doldurun.'}
            </p>
          </div>

          {/* Dönem Adı — navy accent */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="w-1 h-4 rounded-full bg-mtu-navy-500 dark:bg-mtu-navy-400" />
              <label className="text-sm font-semibold text-mtu-navy-700 dark:text-mtu-gray-200">
                Dönem Adı <span className="text-red-500">*</span>
              </label>
            </div>
            <Input variant="glass" glow {...register('name')} placeholder="2024-2025 Güz Dönemi" />
            {errors.name?.message && (
              <p className="text-xs text-red-500 mt-1">{errors.name.message}</p>
            )}
          </div>

          {/* Dönem Tarihleri — vivid gold section */}
          <div className="p-4 rounded-xl bg-linear-to-br from-mtu-gold-50 to-mtu-gold-50/40 dark:from-mtu-gold-500/10 dark:to-mtu-gold-400/5 border border-mtu-gold-200/60 dark:border-mtu-gold-500/20 shadow-sm">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
                <CalendarDays className="w-3.5 h-3.5 text-mtu-gold-600 dark:text-mtu-gold-400" />
              </div>
              <span className="text-sm font-semibold text-mtu-gold-700 dark:text-mtu-gold-400">Dönem Tarihleri</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Başlangıç Tarihi" error={errors.startDate?.message} required>
                <Controller
                  name="startDate"
                  control={control}
                  render={({ field }) => (
                    <DatePicker
                      value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                      onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                      variant="glass"
                      size="md"
                      clearable
                      floatingLabel={false}
                      placeholder="Başlangıç tarihi"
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
                      variant="glass"
                      size="md"
                      clearable
                      floatingLabel={false}
                      placeholder="Bitiş tarihi"
                      minDate={watch('startDate') ? parse(watch('startDate'), 'yyyy-MM-dd', new Date()) : undefined}
                    />
                  )}
                />
              </FormField>
            </div>
          </div>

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

          {/* Exam Dates Section — navy toggle */}
          <div className="border border-mtu-navy-200/40 dark:border-white/10 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowExamDates(!showExamDates)}
              className="w-full flex items-center justify-between px-4 py-3 bg-linear-to-r from-mtu-navy-50 to-transparent dark:from-mtu-navy-800/50 dark:to-transparent hover:from-mtu-turquoise-50 dark:hover:from-mtu-turquoise-500/10 transition-all duration-200"
            >
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 rounded-lg bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
                  <BookOpen className="w-3.5 h-3.5 text-mtu-navy-600 dark:text-mtu-navy-300" />
                </div>
                <span className="text-sm font-semibold text-mtu-navy-700 dark:text-mtu-gray-200">Sınav Tarihleri</span>
              </div>
              <ChevronDown className={cn('w-4 h-4 text-mtu-navy-500 dark:text-mtu-gray-400 transition-transform duration-200', showExamDates && 'rotate-180')} />
            </button>

            {showExamDates && (
              <div className="px-4 pb-4 space-y-3 border-t border-mtu-navy-100/50 dark:border-white/10 pt-4">
                {/* Midterm — turquoise */}
                <div className="p-3 rounded-xl bg-mtu-turquoise-50/50 dark:bg-mtu-turquoise-500/8 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-2 h-2 rounded-full bg-mtu-turquoise-500 shadow-[0_0_6px_rgba(18,167,205,0.5)]" />
                    <p className="text-xs font-semibold text-mtu-turquoise-700 dark:text-mtu-turquoise-400">Vize Sınav Dönemi</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField label="Başlangıç" error={errors.midtermStartDate?.message}>
                      <Controller
                        name="midtermStartDate"
                        control={control}
                        render={({ field }) => (
                          <DatePicker
                            value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                            onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                            variant="glass"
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
                            variant="glass"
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

                {/* Final — gold */}
                <div className="p-3 rounded-xl bg-mtu-gold-50/50 dark:bg-mtu-gold-500/8 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-2 h-2 rounded-full bg-mtu-gold-500 shadow-[0_0_6px_rgba(185,156,113,0.5)]" />
                    <p className="text-xs font-semibold text-mtu-gold-700 dark:text-mtu-gold-400">Final Sınav Dönemi</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField label="Başlangıç" error={errors.finalStartDate?.message}>
                      <Controller
                        name="finalStartDate"
                        control={control}
                        render={({ field }) => (
                          <DatePicker
                            value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                            onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                            variant="glass"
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
                            variant="glass"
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

                {/* Makeup — orange */}
                <div className="p-3 rounded-xl bg-mtu-orange-50/50 dark:bg-mtu-orange-500/8 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-2 h-2 rounded-full bg-mtu-orange-500 shadow-[0_0_6px_rgba(239,127,26,0.5)]" />
                    <p className="text-xs font-semibold text-mtu-orange-700 dark:text-mtu-orange-400">Bütünleme Sınav Dönemi</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormField label="Başlangıç" error={errors.makeupStartDate?.message}>
                      <Controller
                        name="makeupStartDate"
                        control={control}
                        render={({ field }) => (
                          <DatePicker
                            value={field.value ? parse(field.value, 'yyyy-MM-dd', new Date()) : undefined}
                            onChange={(date) => field.onChange(date ? format(date, 'yyyy-MM-dd') : '')}
                            variant="glass"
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
                            variant="glass"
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

          <div className="flex justify-end gap-3 pt-4 mt-2 border-t border-mtu-navy-100/50 dark:border-white/10 bg-linear-to-r from-transparent via-mtu-turquoise-50/30 to-transparent dark:via-transparent">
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

      {/* Delete Confirm Modal */}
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

      {/* Set Current Confirm Modal */}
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
