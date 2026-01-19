'use client';

import { Building, User, Building2, Users, BookOpen, Edit, Trash2, UserPlus } from 'lucide-react';
import { Drawer } from '@/components/organisms/Drawer';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import type { FacultyDetail } from '@/types/faculty.types';

interface FacultyDetailDrawerProps {
  faculty: FacultyDetail | null;
  onClose: () => void;
  onEdit: (faculty: FacultyDetail) => void;
  onDelete: (faculty: FacultyDetail) => void;
  onAssignDean: (faculty: FacultyDetail) => void;
}

export default function FacultyDetailDrawer({ faculty, onClose, onEdit, onDelete, onAssignDean }: FacultyDetailDrawerProps) {
  if (!faculty) return null;

  return (
    <Drawer isOpen={true} onClose={onClose} title="Fakülte Detayları" position="right">
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-mtu-turquoise-500/20 flex items-center justify-center">
            <Building className="w-8 h-8 text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white">{faculty.name}</h3>
            {faculty.code && <Badge variant="default" size="md">{faculty.code}</Badge>}
          </div>
        </div>

        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">Dekan Bilgisi</h4>
          {faculty.deanName ? (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
                <User className="w-5 h-5 text-yellow-400" />
              </div>
              <div>
                <p className="text-white font-medium">{faculty.deanName}</p>
                <Badge variant="warning" size="sm">Dekan</Badge>
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-mtu-gray-400 mb-3">Henüz dekan atanmamış</p>
              <Button variant="outline" size="sm" onClick={() => onAssignDean(faculty)}>
                <UserPlus className="w-4 h-4 mr-2" />
                Dekan Ata
              </Button>
            </div>
          )}
        </GlassCard>

        <GlassCard variant="light" padding="md">
          <h4 className="text-white font-medium mb-4">İstatistikler</h4>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 rounded-lg bg-white/5 text-center">
              <Building2 className="w-5 h-5 text-blue-400 mx-auto mb-2" />
              <p className="text-xl font-bold text-white">{faculty.departmentCount || 0}</p>
              <p className="text-xs text-mtu-gray-400">Bölüm</p>
            </div>
            <div className="p-3 rounded-lg bg-white/5 text-center">
              <Users className="w-5 h-5 text-green-400 mx-auto mb-2" />
              <p className="text-xl font-bold text-white">{faculty.studentCount || 0}</p>
              <p className="text-xs text-mtu-gray-400">Öğrenci</p>
            </div>
            <div className="p-3 rounded-lg bg-white/5 text-center">
              <User className="w-5 h-5 text-purple-400 mx-auto mb-2" />
              <p className="text-xl font-bold text-white">{faculty.teacherCount || 0}</p>
              <p className="text-xs text-mtu-gray-400">Öğretmen</p>
            </div>
            <div className="p-3 rounded-lg bg-white/5 text-center">
              <BookOpen className="w-5 h-5 text-yellow-400 mx-auto mb-2" />
              <p className="text-xl font-bold text-white">{faculty.courseCount || 0}</p>
              <p className="text-xs text-mtu-gray-400">Ders</p>
            </div>
          </div>
        </GlassCard>

        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => onEdit(faculty)}>
            <Edit className="w-4 h-4 mr-2" />
            Düzenle
          </Button>
          <Button variant="danger" className="flex-1" onClick={() => onDelete(faculty)}>
            <Trash2 className="w-4 h-4 mr-2" />
            Sil
          </Button>
        </div>
      </div>
    </Drawer>
  );
}
