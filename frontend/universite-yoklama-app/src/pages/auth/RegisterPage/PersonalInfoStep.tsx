'use client';

import { useState, useEffect } from 'react';
import { User, Mail, Hash, ArrowRight } from 'lucide-react';

// Components
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Select, type SelectOption } from '@/components/atoms/Select';

// Services
import { authApi } from '@/services/api/authApi';

// Types
import type { StepProps } from './index';

// ============================================================================
// TYPES
// ============================================================================
interface PersonalInfoStepProps extends StepProps {
  isLoading?: boolean;
}

// ============================================================================
// COMPONENT
// ============================================================================
export default function PersonalInfoStep({
  data,
  onChange,
  onNext,
  errors,
  isLoading = false,
}: PersonalInfoStepProps) {
  // State for faculties and departments
  const [faculties, setFaculties] = useState<SelectOption[]>([]);
  const [departments, setDepartments] = useState<SelectOption[]>([]);
  const [loadingFaculties, setLoadingFaculties] = useState(true);
  const [loadingDepartments, setLoadingDepartments] = useState(false);

  // Load faculties on mount
  useEffect(() => {
    const loadFaculties = async () => {
      setLoadingFaculties(true);
      try {
        const facultyData = await authApi.getFaculties();
        setFaculties(
          facultyData.map((f) => ({
            value: f.id,
            label: f.name,
          }))
        );
      } catch (error) {
        console.error('Failed to load faculties:', error);
      } finally {
        setLoadingFaculties(false);
      }
    };

    loadFaculties();
  }, []);

  // Load departments when faculty changes
  useEffect(() => {
    if (data.facultyId) {
      const loadDepartments = async () => {
        setLoadingDepartments(true);
        try {
          const departmentData = await authApi.getDepartments(data.facultyId!);
          setDepartments(
            departmentData.map((d) => ({
              value: d.id,
              label: d.name,
            }))
          );
        } catch (error) {
          console.error('Failed to load departments:', error);
        } finally {
          setLoadingDepartments(false);
        }
      };

      loadDepartments();
    } else {
      setDepartments([]);
    }
  }, [data.facultyId]);

  // Handle faculty change - clear department when faculty changes
  const handleFacultyChange = (value: string | number) => {
    onChange('facultyId', value as number);
    onChange('departmentId', null);
  };

  return (
    <div className="space-y-4">
      {/* First Name */}
      <Input
        variant="glass-light"
        label="Ad"
        leftIcon={User}
        placeholder="Adınız"
        value={data.firstName}
        onChange={(e) => onChange('firstName', e.target.value)}
        error={errors.firstName}
      />

      {/* Last Name */}
      <Input
        variant="glass-light"
        label="Soyad"
        leftIcon={User}
        placeholder="Soyadınız"
        value={data.lastName}
        onChange={(e) => onChange('lastName', e.target.value)}
        error={errors.lastName}
      />

      {/* Email */}
      <Input
        variant="glass-light"
        label="E-posta"
        type="email"
        leftIcon={Mail}
        placeholder="ornek@ozal.edu.tr"
        value={data.email}
        onChange={(e) => onChange('email', e.target.value)}
        error={errors.email}
      />

      {/* Student Number - Only for Students */}
      {data.userType === 'Student' && (
        <Input
          variant="glass-light"
          label="Öğrenci Numarası"
          leftIcon={Hash}
          placeholder="Öğrenci numaranız"
          value={data.studentNumber}
          onChange={(e) => onChange('studentNumber', e.target.value)}
          error={errors.studentNumber}
        />
      )}

      {/* Faculty Select */}
      <Select
        variant="glass-light"
        label="Fakülte"
        options={faculties}
        value={data.facultyId || undefined}
        onChange={handleFacultyChange}
        placeholder={loadingFaculties ? 'Yükleniyor...' : 'Fakülte seçin...'}
        searchable
        disabled={loadingFaculties}
        error={errors.facultyId}
        aria-label="Fakülte seçimi"
      />

      {/* Department Select */}
      <Select
        variant="glass-light"
        label="Bölüm"
        options={departments}
        value={data.departmentId || undefined}
        onChange={(value) => onChange('departmentId', value as number)}
        placeholder={
          loadingDepartments
            ? 'Yükleniyor...'
            : !data.facultyId
            ? 'Önce fakülte seçin'
            : 'Bölüm seçin...'
        }
        searchable
        disabled={!data.facultyId || loadingDepartments}
        error={errors.departmentId}
        aria-label="Bölüm seçimi"
      />

      {/* Continue Button */}
      <Button
        type="button"
        variant="secondary"
        fullWidth
        size="lg"
        rightIcon={ArrowRight}
        onClick={onNext}
        isLoading={isLoading}
        disabled={loadingFaculties || loadingDepartments}
      >
        Devam Et
      </Button>
    </div>
  );
}
