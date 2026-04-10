'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useEffect, useMemo } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2, MapPin, Navigation, AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Spinner } from '@/components/atoms/Spinner';
import { classroomsApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import { cn } from '@/utils/cn';

import LocationPicker from './LocationPicker';
import type { Classroom, ClassroomFormData } from '../types';
import { classroomSchema, TOLERANCE_PRESETS, DEFAULT_CENTER } from '../types';

interface ClassroomFormProps {
  classroom?: Classroom | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ClassroomForm({
  classroom,
  isOpen,
  onClose,
  onSuccess,
}: ClassroomFormProps) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const isEditing = !!classroom;

  const {
    control,
    register,
    handleSubmit,
    watch,
    reset,
    setValue,
    formState: { errors },
  } = useForm<ClassroomFormData>({
    resolver: zodResolver(classroomSchema),
    defaultValues: {
      name: '',
      buildingName: '',
      latitude: DEFAULT_CENTER.latitude,
      longitude: DEFAULT_CENTER.longitude,
      tolerance: 50,
    },
  });

  useEffect(() => {
  
    if (classroom) {
      reset({
        name: classroom.name,
        buildingName: classroom.buildingName,
        latitude: classroom.latitude,
        longitude: classroom.longitude,
        tolerance: classroom.tolerance,
      });
    } else {
      reset({
        name: '',
        buildingName: '',
        latitude: DEFAULT_CENTER.latitude,
        longitude: DEFAULT_CENTER.longitude,
        tolerance: 50,
      });
    }
  }, [classroom, reset]);

  const currentLocation = watch(['latitude', 'longitude']);
  const currentTolerance = watch('tolerance');

  // Reset to default center if location is invalid
  const resetToDefaultLocation = () => {
  
    setValue('latitude', DEFAULT_CENTER.latitude);
    setValue('longitude', DEFAULT_CENTER.longitude);
  };

  // Display current location coordinates (6 decimal places for consistency)
  const locationDisplay = `${currentLocation[0]?.toFixed(6) || '-'}, ${currentLocation[1]?.toFixed(6) || '-'}`;

  // Create mutation
  const createMutation = useMutation({
    mutationFn: (data: ClassroomFormData) => classroomsApi.create(data),
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['admin-classrooms'] });
      toast.success('Derslik başarıyla oluşturuldu');
      handleClose();
      onSuccess();
    },
    onError: (error: any) => {
  
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Derslik oluşturulamadı');
    },
  });

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data: ClassroomFormData) =>
      classroomsApi.update(classroom!.id, data),
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['admin-classrooms'] });
      toast.success('Derslik başarıyla güncellendi');
      handleClose();
      onSuccess();
    },
    onError: (error: any) => {
  
      toast.error(error.response?.data?.error || error.response?.data?.message || 'Derslik güncellenemedi');
    },
  });

  const handleClose = () => {
  
    reset();
    onClose();
  };

  const onSubmit = handleSubmit((data) => {
  
    if (isEditing) {
      updateMutation.mutate(data);
    } else {
      createMutation.mutate(data);
    }
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  // Tolerance warning message (shown but doesn't block)
  const toleranceWarning = useMemo(() => {
  
    if (currentTolerance < 10) {
      return 'Minimum tolerans değeri 10 metredir';
    }
    if (currentTolerance > 1000) {
      return 'Maksimum tolerans değeri 1000 metredir';
    }
    return null;
  }, [currentTolerance]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isEditing ? 'Derslik Düzenle' : 'Yeni Derslik Ekle'}
      size="3xl"
    >
      <form onSubmit={onSubmit} className="space-y-6">
        {/* Basic Info */}
        <GlassCard variant="light" padding="lg" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10">
              <Building2 className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            <h3 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">Derslik Bilgileri</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField
              label="Derslik Adı"
              error={errors.name?.message}
              required
            >
              <Input {...register('name')} placeholder="D101" />
            </FormField>

            <FormField
              label="Bina Adı"
              error={errors.buildingName?.message}
              required
            >
              <Input {...register('buildingName')} placeholder="Mühendislik Fakültesi" />
            </FormField>
          </div>
        </GlassCard>

        {/* Location */}
        <GlassCard variant="light" padding="lg" className="border border-mtu-navy-200/30 dark:border-mtu-navy-500/20">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10">
                <MapPin className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-300" />
              </div>
              <h3 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">{t('admin.location')}</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{locationDisplay}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetToDefaultLocation}
                className="text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white"
              >
                Varsayılana Dön
              </Button>
            </div>
          </div>

          <Controller
            name="latitude"
            control={control}
            render={({ field: latField }) => (
              <Controller
                name="longitude"
                control={control}
                render={({ field: lngField }) => (
                  <LocationPicker
                    value={{
                      latitude: latField.value,
                      longitude: lngField.value,
                    }}
                    onChange={(loc) => {
  
                      latField.onChange(loc.latitude);
                      lngField.onChange(loc.longitude);
                    }}
                    tolerance={currentTolerance}
                  />
                )}
              />
            )}
          />

          {(errors.latitude || errors.longitude) && (
            <p className="mt-2 text-sm text-red-400">
              {errors.latitude?.message || errors.longitude?.message}
            </p>
          )}
        </GlassCard>

        {/* Tolerance */}
        <GlassCard variant="light" padding="lg" className="border border-mtu-gold-200/30 dark:border-mtu-gold-500/20">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-xl bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10">
              <Navigation className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400" />
            </div>
            <h3 className="text-lg font-semibold text-mtu-navy-800 dark:text-white">Konum Toleransı</h3>
          </div>

          <Controller
            name="tolerance"
            control={control}
            render={({ field }) => (
              <div className="space-y-4">
                {/* Main Input */}
                <div className="flex items-center gap-3">
                  <div className="relative flex-1">
                    <Input
                      type="number"
                      value={field.value}
                      onChange={(e) => {
  
                        const val = parseInt(e.target.value, 10);
                        if (!Number.isNaN(val)) {
                          field.onChange(val);
                        }
                      }}
                      placeholder="Tolerans değeri"
                      className={cn(
                        'text-lg font-medium pr-16',
                        toleranceWarning && 'border-yellow-500/50 focus:border-yellow-500'
                      )}
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-mtu-gray-400 font-medium">
                      metre
                    </span>
                  </div>
                </div>

                {/* Warning Message */}
                {toleranceWarning && (
                  <div className="flex items-center gap-2 text-yellow-400 text-sm">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{toleranceWarning}</span>
                  </div>
                )}

                {/* Zod validation error */}
                {errors.tolerance?.message && (
                  <p className="text-sm text-red-400">{errors.tolerance.message}</p>
                )}

                {/* Preset Buttons */}
                <div className="space-y-2">
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Hızlı Seçim</p>
                  <div className="flex flex-wrap gap-2">
                    {TOLERANCE_PRESETS.map((preset) => (
                      <Button
                        key={preset.value}
                        type="button"
                        size="xs"
                        variant={field.value === preset.value ? 'secondary' : 'outline'}
                        onClick={() => field.onChange(preset.value)}
                      >
                        {preset.value}m
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Helper Text */}
                <p className="text-xs text-mtu-gray-500">
                  Öğrencilerin yoklama verebilmesi için dersliğe maksimum uzaklığı (10-1000 metre)
                </p>
              </div>
            )}
          />
        </GlassCard>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          <Button
            type="button"
            variant="ghost"
            onClick={handleClose}
          >
            İptal
          </Button>
          <Button
            type="submit"
            variant={isEditing ? 'success' : 'primary'}
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Spinner size="sm" className="mr-2" />
                {isEditing ? 'Güncelleniyor...' : 'Oluşturuluyor...'}
              </>
            ) : (
              <>
                {isEditing ? 'Güncelle' : 'Oluştur'}
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
