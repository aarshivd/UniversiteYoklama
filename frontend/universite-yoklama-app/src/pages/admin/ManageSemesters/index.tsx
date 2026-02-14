'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Plus,
  RefreshCw,
  Search,
  X,
  CheckCircle,
  Edit2,
  Trash2,
  Star,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Spinner } from '@/components/atoms/Spinner';
import { Checkbox } from '@/components/atoms/Checkbox';
import { ConfirmModal, Modal } from '@/components/organisms/Modal';
import { toast } from '@/components/molecules/Toast';
import { cn } from '@/utils/cn';

// Hook
import { useManageSemesters } from './hooks/useManageSemesters';

// Types & Form
import type { Semester, SemesterFilters, CreateSemesterFormData } from './types';
import { STATUS_OPTIONS, createSemesterSchema } from './types';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormField } from '@/components/molecules/FormField';
import { DatePicker } from '@/components/atoms/DatePicker';
import { format, parse } from 'date-fns';

// Animation variants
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
  // Filters state
  const [filters, setFilters] = useState<SemesterFilters>({
    search: '',
    status: 'all',
  });

  // Modal states
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingSemester, setEditingSemester] = useState<Semester | null>(null);
  const [deletingSemester, setDeletingSemester] = useState<Semester | null>(null);
  const [settingCurrentId, setSettingCurrentId] = useState<number | null>(null);

  // Fetch data
  const {
    semesters,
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

  // Form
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
    },
  });

  // Handlers
  const handleOpenForm = (semester?: Semester) => {
    if (semester) {
      setEditingSemester(semester);
      reset({
        name: semester.name,
        startDate: semester.startDate.split('T')[0],
        endDate: semester.endDate.split('T')[0],
      });
    } else {
      setEditingSemester(null);
      reset({
        name: '',
        startDate: '',
        endDate: '',
        isCurrent: false,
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
      if (editingSemester) {
        await updateSemester({
          id: editingSemester.id,
          dto: {
            name: data.name,
            startDate: data.startDate,
            endDate: data.endDate,
          },
        });
      } else {
        await createSemester({
          name: data.name,
          startDate: data.startDate,
          endDate: data.endDate,
          isCurrent: data.isCurrent,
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

  // Status badge variant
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

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={itemVariants}>
        <GlassCard padding="lg">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <Calendar className="w-8 h-8 text-mtu-turquoise-400" />
              <div>
                <h1 className="text-2xl font-bold text-white">Dönem Yönetimi</h1>
                <p className="text-mtu-gray-400">Güz ve Bahar dönemlerini yönetin</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => refetch()}
                className="border-white/20"
              >
                <RefreshCw className="w-4 h-4" />
              </Button>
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
        <GlassCard padding="md">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
              <Input
                placeholder="Dönem ara..."
                value={filters.search}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                className="pl-10"
              />
            </div>
            <Select
              value={filters.status}
              onChange={(val) => setFilters({ ...filters, status: val as SemesterFilters['status'] })}
              options={STATUS_OPTIONS}
              className="w-full sm:w-40"
            />
            {(filters.search || filters.status !== 'all') && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setFilters({ search: '', status: 'all' })}
              >
                <X className="w-4 h-4" />
              </Button>
            )}
          </div>
        </GlassCard>
      </motion.div>

      {/* Content */}
      <motion.div variants={itemVariants}>
        <GlassCard padding="lg">
          {isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner size="lg" />
            </div>
          ) : error ? (
            <div className="text-center py-12 text-red-500">
              Dönemler yüklenirken hata oluştu
            </div>
          ) : semesters.length === 0 ? (
            <div className="text-center py-12 text-mtu-gray-400">
              {filters.search || filters.status !== 'all' || filters.academicYear
                ? 'Filtrelere uygun dönem bulunamadı'
                : 'Henüz dönem eklenmemiş'}
            </div>
          ) : (
            <div className="grid gap-4">
              {semesters.map((semester) => (
                <motion.div
                  key={semester.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className={cn(
                    'p-4 rounded-xl border transition-all',
                    semester.isCurrent
                      ? 'bg-mtu-turquoise-500/10 border-mtu-turquoise-500/30'
                      : 'bg-white/5 border-white/10 hover:border-white/20'
                  )}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div
                        className={cn(
                          'p-3 rounded-lg',
                          semester.isCurrent
                            ? 'bg-mtu-turquoise-500/20'
                            : 'bg-white/5'
                        )}
                      >
                        <Calendar
                          className={cn(
                            'w-6 h-6',
                            semester.isCurrent
                              ? 'text-mtu-turquoise-400'
                              : 'text-mtu-gray-400'
                          )}
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-semibold text-white">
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
                        <p className="text-sm text-mtu-gray-400 mt-1">
                          {new Date(semester.startDate).toLocaleDateString('tr-TR')} -{' '}
                          {new Date(semester.endDate).toLocaleDateString('tr-TR')}
                          <span className="ml-2">({semester.totalWeeks} hafta)</span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge variant="info" size="sm">
                        {semester.courseCount} ders
                      </Badge>

                      {!semester.isCurrent && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSettingCurrentId(semester.id)}
                          title="Aktif dönem yap"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleOpenForm(semester)}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeletingSemester(semester)}
                        disabled={semester.isCurrent}
                        className={semester.isCurrent ? 'opacity-50 cursor-not-allowed' : ''}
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
        size="md"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <FormField label="Dönem Adı" error={errors.name?.message} required>
            <Input {...register('name')} placeholder="2024-2025 Güz Dönemi" />
          </FormField>

          <div className="grid grid-cols-2 gap-4">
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
                    variant="glass"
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
                  variant="glass"
                  size="md"
                />
              )}
            />
          )}

          <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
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
