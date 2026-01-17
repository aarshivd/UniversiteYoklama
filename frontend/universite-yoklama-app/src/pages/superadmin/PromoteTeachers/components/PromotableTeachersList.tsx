'use client';

import { motion } from 'framer-motion';
import {
  Users,
  Mail,
  Building2,
  BookOpen,
  UserPlus,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import type { FacultyTeacher } from '@/types/admin.types';

interface PromotableTeachersListProps {
  teachers: FacultyTeacher[];
  isLoading: boolean;
  onPromote: (teacher: FacultyTeacher) => void;
}

export default function PromotableTeachersList({
  teachers,
  isLoading,
  onPromote,
}: PromotableTeachersListProps) {
  if (isLoading) {
    return (
      <GlassCard variant="solid" padding="none">
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      </GlassCard>
    );
  }

  if (teachers.length === 0) {
    return (
      <GlassCard variant="solid" padding="lg">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Users className="w-12 h-12 text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">
            Yükseltilebilir Öğretmen Bulunamadı
          </h3>
          <p className="text-mtu-gray-400">
            Arama kriterlerinize uygun veya yükseltilebilir öğretmen bulunamadı.
          </p>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="solid" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-green-500/20">
            <UserPlus className="w-5 h-5 text-green-400" />
          </div>
          <div>
            <h3 className="text-white font-semibold">Yükseltilebilir Öğretmenler</h3>
            <p className="text-sm text-mtu-gray-400">{teachers.length} öğretmen</p>
          </div>
        </div>
      </div>

      {/* List */}
      <div className="divide-y divide-white/5">
        {teachers.map((teacher, index) => (
          <motion.div
            key={teacher.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.02 }}
            className="p-4 hover:bg-white/5 transition-colors"
          >
            <div className="flex items-center justify-between gap-4">
              {/* Teacher Info */}
              <div className="flex items-center gap-4 flex-1">
                <div className="w-12 h-12 rounded-full bg-mtu-navy-500 flex items-center justify-center flex-shrink-0">
                  <span className="text-white font-medium">
                    {teacher.firstName[0]}
                    {teacher.lastName[0]}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-white font-medium">
                      {teacher.firstName} {teacher.lastName}
                    </h4>
                    {teacher.isActive ? (
                      <Badge variant="success" size="sm">Aktif</Badge>
                    ) : (
                      <Badge variant="error" size="sm">Pasif</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-mtu-gray-400 text-sm mt-1">
                    <Mail className="w-3 h-3" />
                    <span className="truncate">{teacher.email}</span>
                  </div>
                </div>
              </div>

              {/* Stats */}
              <div className="hidden md:flex items-center gap-6">
                {/* Department */}
                <div className="text-center">
                  <div className="flex items-center gap-1 text-mtu-gray-400 text-xs mb-1">
                    <Building2 className="w-3 h-3" />
                    <span>Bölüm</span>
                  </div>
                  <p className="text-white text-sm font-medium">
                    {teacher.departmentName || '-'}
                  </p>
                </div>

                {/* Course Count */}
                <div className="text-center">
                  <div className="flex items-center gap-1 text-mtu-gray-400 text-xs mb-1">
                    <BookOpen className="w-3 h-3" />
                    <span>Ders</span>
                  </div>
                  <p className="text-white text-sm font-medium">
                    {teacher.courseCount}
                  </p>
                </div>

                {/* Promotable Status */}
                <div className="text-center">
                  <div className="flex items-center gap-1 text-mtu-gray-400 text-xs mb-1">
                    <CheckCircle className="w-3 h-3" />
                    <span>Durum</span>
                  </div>
                  {teacher.canPromoteToAdmin ? (
                    <Badge variant="success" size="sm">Yükseltilebilir</Badge>
                  ) : (
                    <Badge variant="error" size="sm">Yükseltilemez</Badge>
                  )}
                </div>
              </div>

              {/* Action */}
              <div className="flex-shrink-0">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => onPromote(teacher)}
                  disabled={!teacher.canPromoteToAdmin}
                >
                  <UserPlus className="w-4 h-4 mr-2" />
                  Yükselt
                </Button>
              </div>
            </div>

            {/* Mobile Stats */}
            <div className="flex md:hidden items-center gap-4 mt-3 pt-3 border-t border-white/5">
              <div className="flex items-center gap-1 text-mtu-gray-400 text-xs">
                <Building2 className="w-3 h-3" />
                <span>{teacher.departmentName || 'Atanmamış'}</span>
              </div>
              <div className="flex items-center gap-1 text-mtu-gray-400 text-xs">
                <BookOpen className="w-3 h-3" />
                <span>{teacher.courseCount} ders</span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </GlassCard>
  );
}
