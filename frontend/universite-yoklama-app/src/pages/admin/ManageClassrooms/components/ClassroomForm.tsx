'use client';

import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Building2, MapPin, Navigation, Check } from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { FormField } from '@/components/molecules/FormField';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select } from '@/components/atoms/Select';
import { Spinner } from '@/components/atoms/Spinner';
import { classroomsApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';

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

  // Display current location coordinates for debugging
  const locationDisplay = `${currentLocation[0]?.toFixed(4) || '-'}, ${currentLocation[1]?.toFixed(4) || '-'}`;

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
      toast.error(error.response?.data?.message || 'Derslik oluşturulamadı');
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
      toast.error(error.response?.data?.message || 'Derslik güncellenemedi');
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

  const toleranceOptions = TOLERANCE_PRESETS.map((t) => ({
    value: t.value.toString(),
    label: t.label,
  }));

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isEditing ? 'Derslik Düzenle' : 'Yeni Derslik Ekle'}
      size="xl"
    >
      <form onSubmit={onSubmit} className="space-y-6">
        {/* Basic Info */}
        <GlassCard variant="light" padding="lg">
          <div className="flex items-center gap-3 mb-6">
            <Building2 className="w-5 h-5 text-mtu-turquoise-400" />
            <h3 className="text-lg font-semibold text-white">Derslik Bilgileri</h3>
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
        <GlassCard variant="light" padding="lg">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <MapPin className="w-5 h-5 text-mtu-turquoise-400" />
              <h3 className="text-lg font-semibold text-white">Konum</h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-mtu-gray-400">{locationDisplay}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetToDefaultLocation}
                className="text-mtu-gray-400 hover:text-white"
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
        <GlassCard variant="light" padding="lg">
          <div className="flex items-center gap-3 mb-6">
            <Navigation className="w-5 h-5 text-mtu-turquoise-400" />
            <h3 className="text-lg font-semibold text-white">Konum Toleransı</h3>
          </div>

          <FormField
            label="Tolerans Mesafesi"
            error={errors.tolerance?.message}
            helperText="Öğrencilerin yoklama verebilmesi için dersliğe maksimum uzaklığı"
            required
          >
            <Controller
              name="tolerance"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value.toString()}
                  onChange={(val) => {
                    const parsed = typeof val === 'number' ? val : parseInt(val, 10);
                    if (!Number.isNaN(parsed)) {
                      field.onChange(parsed);
                    }
                  }}
                  options={toleranceOptions}
                />
              )}
            />
          </FormField>
        </GlassCard>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            className="border-white/20"
          >
            İptal
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={isPending}
          >
            {isPending ? (
              <>
                <Spinner size="sm" className="mr-2" />
                {isEditing ? 'Güncelleniyor...' : 'Oluşturuluyor...'}
              </>
            ) : (
              <>
                <Check className="w-4 h-4 mr-2" />
                {isEditing ? 'Güncelle' : 'Oluştur'}
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
