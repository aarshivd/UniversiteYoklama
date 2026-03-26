'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// DEPARTMENT DETAIL DRAWER COMPONENT
// Glassmorphism side drawer with colorful stat cards and gradient icons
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
import { formatDateLong } from '@/utils/formatters';
import type { Department } from '@/types/faculty.types';
import { useTranslation } from '@/hooks/useTranslation';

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
  const { t } = useTranslation();
  const { data: detail, isLoading } = useQuery({
    queryKey: ['superadmin', 'department', department?.id],
    queryFn: () => superAdminApi.getDepartmentById(department!.id),
    enabled: !!department?.id,
    staleTime: 30000,
  });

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
            className="fixed right-0 top-0 h-full w-full max-w-md bg-white/95 dark:bg-mtu-navy-900/95 backdrop-blur-xl border-l border-mtu-gray-200 dark:border-white/10 z-50 overflow-y-auto"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 bg-white/95 dark:bg-mtu-navy-900/95 backdrop-blur-xl border-b border-mtu-gray-100 dark:border-white/10 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
                    <Building2 className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-400" />
                  </div>
                  <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white">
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
                        <h3 className="text-xl font-bold text-mtu-navy-900 dark:text-white">
                          {department.name}
                        </h3>
                        {department.code && (
                          <Badge variant="secondary" size="md" className="mt-2">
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
                    <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-4">{t('common.details')}</h4>
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <div className="p-1.5 rounded-md bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
                          <Hash className="w-3.5 h-3.5 text-mtu-navy-600 dark:text-mtu-navy-400" />
                        </div>
                        <div>
                          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Bölüm ID</p>
                          <p className="text-mtu-navy-900 dark:text-white">{department.id}</p>
                        </div>
                      </div>

                      {detail?.createdDate && (
                        <div className="flex items-center gap-3">
                          <div className="p-1.5 rounded-md bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
                            <Calendar className="w-3.5 h-3.5 text-mtu-gold-600 dark:text-mtu-gold-400" />
                          </div>
                          <div>
                            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                              Oluşturulma Tarihi
                            </p>
                            <p className="text-mtu-navy-900 dark:text-white">
                              {formatDateLong(detail.createdDate)}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </GlassCard>

                  {/* Statistics (if available from detail) */}
                  {detail && (
                    <GlassCard variant="light" padding="md">
                      <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-4">İstatistikler</h4>
                      <div className="grid grid-cols-3 gap-3">
                        {/* Students - Turquoise */}
                        <div className="text-center p-3 rounded-lg glass-inner bg-mtu-turquoise-50/50! dark:bg-mtu-turquoise-500/10! border-mtu-turquoise-200/30! dark:border-mtu-turquoise-500/15!">
                          <Users className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 mx-auto mb-1" />
                          <p className="text-lg font-bold text-mtu-navy-900 dark:text-white">
                            {detail.studentCount || 0}
                          </p>
                          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.students')}</p>
                        </div>
                        {/* Courses - Navy */}
                        <div className="text-center p-3 rounded-lg glass-inner bg-mtu-navy-50/50! dark:bg-mtu-navy-500/10! border-mtu-navy-200/30! dark:border-mtu-navy-500/15!">
                          <BookOpen className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-400 mx-auto mb-1" />
                          <p className="text-lg font-bold text-mtu-navy-900 dark:text-white">
                            {detail.courseCount || 0}
                          </p>
                          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.title')}</p>
                        </div>
                        {/* Teachers - Gold */}
                        <div className="text-center p-3 rounded-lg glass-inner bg-mtu-gold-50/50! dark:bg-mtu-gold-500/10! border-mtu-gold-200/30! dark:border-mtu-gold-500/15!">
                          <UserCheck className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400 mx-auto mb-1" />
                          <p className="text-lg font-bold text-mtu-navy-900 dark:text-white">
                            {detail.teacherCount || 0}
                          </p>
                          <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.teacher')}</p>
                        </div>
                      </div>
                    </GlassCard>
                  )}

                  {/* Advisor Info */}
                  {detail?.adminName && (
                    <GlassCard variant="light" padding="md">
                      <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-4">Bölüm Danışmanı</h4>
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-linear-to-br from-purple-100 to-purple-50 dark:from-purple-500/20 dark:to-purple-400/10 border border-purple-200/50 dark:border-purple-500/20">
                          <Shield className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                        </div>
                        <div>
                          <p className="text-mtu-navy-900 dark:text-white font-medium">{detail.adminName}</p>
                          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Bölüm Danışmanı</p>
                        </div>
                      </div>
                    </GlassCard>
                  )}

                  {/* Actions */}
                  <div className="flex gap-3 pt-4">
                    <Button
                      variant="outline-turquoise"
                      className="flex-1"
                      onClick={() => onEdit(department)}
                    >
                      <Edit className="w-4 h-4 mr-2" />
                      Düzenle
                    </Button>
                    <Button
                      variant="danger"
                      className="flex-1"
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
