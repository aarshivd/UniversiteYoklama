'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// DEPARTMENT DETAIL DRAWER COMPONENT
// ═══════════════════════════════════════════════════════════════════════════════

import { motion, AnimatePresence } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  X,
  Building2,
  Hash,
  Calendar,
  Users,
  BookOpen,
  UserCheck,
  Edit,
  Trash2,
  Shield,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { superAdminApi } from '@/services/api';
import type { Department } from '@/types/faculty.types';

interface DepartmentDetailDrawerProps {
  department: Department | null;
  onClose: () => void;
  onEdit: (department: Department) => void;
  onDelete: (department: Department) => void;
}

export default function DepartmentDetailDrawer({
  department,
  onClose,
  onEdit,
  onDelete,
}: DepartmentDetailDrawerProps) {
  // Fetch detailed department info
  const { data: detail, isLoading } = useQuery({
    queryKey: ['superadmin', 'department', department?.id],
    queryFn: () => superAdminApi.getDepartmentById(department!.id),
    enabled: !!department?.id,
    staleTime: 30000,
  });

  const formatDate = (dateStr: string | undefined) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  };

  return (
    <AnimatePresence>
      {department && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            onClick={onClose}
          />

          {/* Drawer */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed right-0 top-0 h-full w-full max-w-md bg-mtu-navy-900/95 backdrop-blur-xl border-l border-white/10 z-50 overflow-y-auto"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 bg-mtu-navy-900/95 backdrop-blur-xl border-b border-white/10 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-mtu-navy-500/20">
                    <Building2 className="w-5 h-5 text-mtu-navy-400" />
                  </div>
                  <h2 className="text-lg font-semibold text-white">
                    Bölüm Detayları
                  </h2>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={onClose}
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Content */}
            <div className="p-4 space-y-4">
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Spinner size="lg" />
                </div>
              ) : (
                <>
                  {/* Department Info Card */}
                  <GlassCard variant="light" padding="md">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-xl font-bold text-white">
                          {department.name}
                        </h3>
                        {department.code && (
                          <Badge variant="outline" size="md" className="mt-2">
                            {department.code}
                          </Badge>
                        )}
                      </div>
                      <Badge
                        variant={department.isActive ? 'success' : 'error'}
                        size="md"
                      >
                        {department.isActive ? 'Aktif' : 'Pasif'}
                      </Badge>
                    </div>
                  </GlassCard>

                  {/* Details */}
                  <GlassCard variant="light" padding="md">
                    <h4 className="text-white font-medium mb-4">Detaylar</h4>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <Hash className="w-4 h-4 text-mtu-gray-500" />
                        <div>
                          <p className="text-sm text-mtu-gray-400">Bölüm ID</p>
                          <p className="text-white">{department.id}</p>
                        </div>
                      </div>

                      {detail?.createdDate && (
                        <div className="flex items-center gap-3">
                          <Calendar className="w-4 h-4 text-mtu-gray-500" />
                          <div>
                            <p className="text-sm text-mtu-gray-400">
                              Oluşturulma Tarihi
                            </p>
                            <p className="text-white">
                              {formatDate(detail.createdDate)}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </GlassCard>

                  {/* Statistics (if available from detail) */}
                  {detail && (
                    <GlassCard variant="light" padding="md">
                      <h4 className="text-white font-medium mb-4">İstatistikler</h4>
                      <div className="grid grid-cols-3 gap-4">
                        <div className="text-center p-3 rounded-lg bg-white/5">
                          <Users className="w-5 h-5 text-mtu-turquoise-400 mx-auto mb-1" />
                          <p className="text-lg font-bold text-white">
                            {detail.studentCount || 0}
                          </p>
                          <p className="text-xs text-mtu-gray-400">Öğrenci</p>
                        </div>
                        <div className="text-center p-3 rounded-lg bg-white/5">
                          <BookOpen className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
                          <p className="text-lg font-bold text-white">
                            {detail.courseCount || 0}
                          </p>
                          <p className="text-xs text-mtu-gray-400">Ders</p>
                        </div>
                        <div className="text-center p-3 rounded-lg bg-white/5">
                          <UserCheck className="w-5 h-5 text-amber-400 mx-auto mb-1" />
                          <p className="text-lg font-bold text-white">
                            {detail.teacherCount || 0}
                          </p>
                          <p className="text-xs text-mtu-gray-400">Öğretmen</p>
                        </div>
                      </div>
                    </GlassCard>
                  )}

                  {/* Advisor Info */}
                  {detail?.adminName && (
                    <GlassCard variant="light" padding="md">
                      <h4 className="text-white font-medium mb-4">Bölüm Danışmanı</h4>
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-purple-500/20">
                          <Shield className="w-5 h-5 text-purple-400" />
                        </div>
                        <div>
                          <p className="text-white font-medium">{detail.adminName}</p>
                          <p className="text-sm text-mtu-gray-400">Bölüm Danışmanı</p>
                        </div>
                      </div>
                    </GlassCard>
                  )}

                  {/* Actions */}
                  <div className="flex gap-3 pt-4">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => onEdit(department)}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Düzenle
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1 border-red-500/50 text-red-400 hover:bg-red-500/10"
                      onClick={() => onDelete(department)}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Sil
                    </Button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
