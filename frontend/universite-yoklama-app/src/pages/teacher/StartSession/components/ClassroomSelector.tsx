'use client';

import { Building, MapPin, Users, ChevronDown, Check } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import type { Classroom } from '@/types/classroom.types';

interface ClassroomSelectorProps {
  classrooms: Classroom[];
  selectedClassroomId: number;
  onClassroomChange: (classroomId: number) => void;
  isLoading: boolean;
  error?: string;
  autoFilled?: boolean;
}

export default function ClassroomSelector({
  classrooms,
  selectedClassroomId,
  onClassroomChange,
  isLoading,
  error,
  autoFilled,
}: ClassroomSelectorProps) {
  const selectedClassroom = classrooms.find(c => c.id === selectedClassroomId);

  // Group classrooms by building if available
  const groupedClassrooms = classrooms.reduce((acc, classroom) => {
    const building = classroom.building || 'Diğer';
    if (!acc[building]) {
      acc[building] = [];
    }
    acc[building].push(classroom);
    return acc;
  }, {} as Record<string, Classroom[]>);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="block text-sm font-medium text-mtu-gray-300">
          Derslik Seçimi <span className="text-red-400">*</span>
        </label>
        {autoFilled && (
          <Badge variant="success" size="xs">
            <Check className="w-3 h-3 mr-1" />
            Otomatik
          </Badge>
        )}
      </div>

      {isLoading ? (
        <div className="h-14 rounded-xl bg-white/5 border border-white/10 animate-pulse" />
      ) : (
        <div className="relative">
          <select
            value={selectedClassroomId || ''}
            onChange={(e) => onClassroomChange(parseInt(e.target.value, 10))}
            className={`
              w-full h-14 px-4 pr-10 rounded-xl
              bg-white/5 border text-white
              appearance-none cursor-pointer
              transition-all duration-200
              focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50
              ${error ? 'border-red-500/50' : 'border-white/10 hover:border-white/20'}
              ${!selectedClassroomId ? 'text-mtu-gray-500' : ''}
            `}
          >
            <option value="" disabled className="bg-mtu-navy-800">
              Derslik seçiniz...
            </option>

            {Object.entries(groupedClassrooms).map(([building, rooms]) => (
              <optgroup key={building} label={`🏢 ${building}`} className="bg-mtu-navy-800">
                {rooms.map(classroom => (
                  <option key={classroom.id} value={classroom.id} className="bg-mtu-navy-800 py-2">
                    {classroom.name}
                    {classroom.capacity && ` (${classroom.capacity} kişi)`}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-mtu-gray-400 pointer-events-none" />
        </div>
      )}

      {error && (
        <p className="text-sm text-red-400">{error}</p>
      )}

      {/* Selected classroom info */}
      {selectedClassroom && (
        <div className="p-4 rounded-xl bg-white/5 border border-white/10">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-white/10 flex items-center justify-center flex-shrink-0">
              <Building className="w-5 h-5 text-mtu-gray-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-white">
                {selectedClassroom.name}
              </h4>

              <div className="flex items-center gap-4 mt-2 text-sm text-mtu-gray-400 flex-wrap">
                {selectedClassroom.building && (
                  <div className="flex items-center gap-1">
                    <Building className="w-4 h-4" />
                    <span>{selectedClassroom.building}</span>
                  </div>
                )}

                {selectedClassroom.floor !== undefined && (
                  <span>Kat: {selectedClassroom.floor}</span>
                )}

                {selectedClassroom.capacity && (
                  <div className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    <span>{selectedClassroom.capacity} kişilik</span>
                  </div>
                )}

                {selectedClassroom.latitude && selectedClassroom.longitude && (
                  <div className="flex items-center gap-1 text-emerald-400">
                    <MapPin className="w-4 h-4" />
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
