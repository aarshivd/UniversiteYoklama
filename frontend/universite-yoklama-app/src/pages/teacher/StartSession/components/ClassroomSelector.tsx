'use client';

import { useMemo } from 'react';
import { Building, MapPin, Check } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { Label } from '@/components/atoms/Label';
import { Select, type SelectOption } from '@/components/atoms/Select';
import type { Classroom } from '@/types/classroom.types';

interface ClassroomSelectorProps {
  readonly classrooms: readonly Classroom[];
  readonly selectedClassroomId: number;
  readonly onClassroomChange: (classroomId: number) => void;
  readonly isLoading: boolean;
  readonly error?: string;
  readonly autoFilled?: boolean;
}

export default function ClassroomSelector({
  classrooms,
  selectedClassroomId,
  onClassroomChange,
  isLoading,
  error,
  autoFilled,
}: Readonly<ClassroomSelectorProps>) {
  const selectedClassroom = classrooms.find(c => c.id === selectedClassroomId);

  // Convert classrooms to SelectOption format with building grouping
  const classroomOptions: SelectOption[] = useMemo(() => {
    return classrooms.map(classroom => ({
      value: classroom.id,
      label: classroom.name,
      group: classroom.buildingName || 'Diğer',
      icon: Building,
    }));
  }, [classrooms]);

  const handleChange = (value: string | number) => {
    onClassroomChange(Number(value));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label htmlFor="classroom-selector" required className="text-mtu-gray-300">
          Derslik Seçimi
        </Label>
        {autoFilled && (
          <Badge variant="success" size="xs">
            <Check className="w-3 h-3 mr-1" aria-hidden="true" />
            Otomatik
          </Badge>
        )}
      </div>

      {isLoading ? (
        <div className="h-14 rounded-xl bg-white/5 border border-white/10 animate-pulse" aria-busy="true" />
      ) : (
        <Select
          id="classroom-selector"
          options={classroomOptions}
          value={selectedClassroomId || undefined}
          onChange={handleChange}
          placeholder="Derslik seçiniz..."
          variant="glass"
          size="xl"
          error={error}
          searchable={classrooms.length > 5}
        />
      )}

      {/* Selected classroom info */}
      {selectedClassroom && (
        <div className="p-4 rounded-xl bg-white/5 border border-white/10">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
              <Building className="w-5 h-5 text-mtu-gray-400" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-white">
                {selectedClassroom.name}
              </h4>

              <div className="flex items-center gap-4 mt-2 text-sm text-mtu-gray-400 flex-wrap">
                {selectedClassroom.buildingName && (
                  <div className="flex items-center gap-1">
                    <Building className="w-4 h-4" aria-hidden="true" />
                    <span>{selectedClassroom.buildingName}</span>
                  </div>
                )}

                {selectedClassroom.tolerance && (
                  <div className="flex items-center gap-1">
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                    <span>{selectedClassroom.tolerance}m tolerans</span>
                  </div>
                )}

                {selectedClassroom.latitude && selectedClassroom.longitude && (
                  <div className="flex items-center gap-1 text-emerald-400">
                    <MapPin className="w-4 h-4" aria-hidden="true" />
                    <span>Konum mevcut</span>
                  </div>
                )}
              </div>

              {(!selectedClassroom.latitude || !selectedClassroom.longitude) && (
                <p className="mt-2 text-xs text-amber-400">
                  ⚠ Bu dersliğin konum bilgisi tanımlı değil
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {classrooms.length === 0 && !isLoading && (
        <p className="text-sm text-mtu-gray-500 text-center py-4">
          Derslik bulunamadı
        </p>
      )}
    </div>
  );
}
