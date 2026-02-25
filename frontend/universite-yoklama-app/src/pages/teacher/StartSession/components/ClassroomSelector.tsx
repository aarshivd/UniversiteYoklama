'use client';

import { useMemo } from 'react';
import { Building, MapPin, Check, AlertTriangle } from 'lucide-react';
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
        <Label htmlFor="classroom-selector" required className="text-mtu-navy-700 dark:text-mtu-gray-300">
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
        <div className="h-14 rounded-xl bg-mtu-navy-50/30 dark:bg-white/5 border border-mtu-navy-200/30 dark:border-white/10 animate-pulse" aria-busy="true" />
      ) : (
        <Select
          id="classroom-selector"
          options={classroomOptions}
          value={selectedClassroomId || undefined}
          onChange={handleChange}
          placeholder="Derslik seçiniz..."
          variant="default"
          size="xl"
          error={error}
          searchable={classrooms.length > 5}
        />
      )}

      {/* Selected classroom info — Navy tinted */}
      {selectedClassroom && (
        <div className="p-4 rounded-xl glass-inner bg-mtu-navy-50/30 dark:bg-mtu-navy-500/10 border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20 flex items-center justify-center flex-shrink-0">
              <Building className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-300" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-mtu-navy-900 dark:text-white">
                {selectedClassroom.name}
              </h4>

              <div className="flex items-center gap-4 mt-2 text-sm flex-wrap">
                {selectedClassroom.buildingName && (
                  <div className="flex items-center gap-1.5">
                    <span className="p-0.5 rounded bg-mtu-navy-100/60 dark:bg-mtu-navy-500/10">
                      <Building className="w-3.5 h-3.5 text-mtu-navy-500 dark:text-mtu-navy-300" aria-hidden="true" />
                    </span>
                    <span className="text-mtu-gray-600 dark:text-mtu-gray-400">{selectedClassroom.buildingName}</span>
                  </div>
                )}

                {selectedClassroom.tolerance && (
                  <div className="flex items-center gap-1.5">
                    <span className="p-0.5 rounded bg-mtu-turquoise-100/60 dark:bg-mtu-turquoise-500/10">
                      <MapPin className="w-3.5 h-3.5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" aria-hidden="true" />
                    </span>
                    <span className="text-mtu-gray-600 dark:text-mtu-gray-400">{selectedClassroom.tolerance}m tolerans</span>
                  </div>
                )}

                {selectedClassroom.latitude && selectedClassroom.longitude && (
                  <div className="flex items-center gap-1.5">
                    <span className="p-0.5 rounded bg-emerald-100/60 dark:bg-emerald-500/10">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400">Konum mevcut</span>
                  </div>
                )}
              </div>

              {(!selectedClassroom.latitude || !selectedClassroom.longitude) && (
                <div className="mt-2 p-2 rounded-lg bg-mtu-orange-50/30 dark:bg-mtu-orange-500/5 border border-mtu-orange-200/40 dark:border-mtu-orange-500/20">
                  <p className="text-xs text-mtu-orange-600 dark:text-mtu-orange-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" aria-hidden="true" />
                    Bu dersliğin konum bilgisi tanımlı değil
                  </p>
                </div>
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
