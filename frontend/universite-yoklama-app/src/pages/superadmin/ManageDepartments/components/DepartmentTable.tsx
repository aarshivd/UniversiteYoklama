'use client';



import { motion } from 'framer-motion';
import {
  Building2,
  Users,
  BookOpen,
  UserCheck,
  Eye,
  Edit,
  Trash2,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { cn } from '@/utils/cn';
import { useTranslation } from '@/hooks/useTranslation';
import type { DepartmentDetail } from '@/types/faculty.types';

interface DepartmentTableProps {
  departments: DepartmentDetail[];
  isLoading: boolean;
  onView: (department: DepartmentDetail) => void;
  onEdit: (department: DepartmentDetail) => void;
  onDelete: (department: DepartmentDetail) => void;
}

export default function DepartmentTable({
  departments,
  isLoading,
  onView,
  onEdit,
  onDelete,
}: DepartmentTableProps) {
  const { t } = useTranslation();

  if (isLoading) {

    return <DepartmentTableSkeleton />;
  }

  if (departments.length === 0) {

    return (
      <GlassCard variant="light" padding="lg">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Building2 className="w-12 h-12 text-mtu-gray-400 dark:text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-mtu-navy-900 dark:text-white mb-2">{t('superAdmin.departmentMgmt.noDepartmentFound')}</h3>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            {t('superAdmin.departmentMgmt.noDepartmentFoundDesc')}
          </p>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="light" padding="none" className="overflow-hidden">
      {}
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
            <Building2 className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">{t('superAdmin.departmentMgmt.departmentsHeader')}</h3>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">{t('superAdmin.departmentMgmt.departmentCount', { count: departments.length })}</p>
          </div>
        </div>
      </div>

      {}
      <div className="divide-y divide-mtu-gray-100 dark:divide-white/5 max-h-[600px] overflow-y-auto">
        {departments.map((dept, index) => (
          <motion.div
            key={dept.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.03 }}
            onClick={() => onView(dept)}
            className={cn(
              'p-4 mx-3 my-2 rounded-xl transition-all duration-200 glass-inner cursor-pointer',
              dept.isActive
                ? 'bg-mtu-navy-50/20! dark:bg-mtu-navy-800/20! hover:shadow-[0_4px_20px_rgba(38,47,89,0.12)] hover:bg-mtu-turquoise-50/40! dark:hover:bg-mtu-turquoise-500/10! hover:border-mtu-turquoise-400/40 hover:-translate-y-0.5'
                : 'bg-mtu-gray-50/30! dark:bg-mtu-gray-800/20! opacity-75 hover:opacity-100'
            )}
          >
            <div className="flex items-start gap-3">
              {}
              <span
                className={cn(
                  'w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0 mt-0.5',
                  dept.isActive
                    ? 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-700 dark:text-mtu-turquoise-300'
                    : 'bg-mtu-gray-200 dark:bg-mtu-gray-600/20 text-mtu-gray-600 dark:text-mtu-gray-400'
                )}
              >
                {index + 1}
              </span>

              {}
              <div
                className={cn(
                  'p-2 rounded-lg flex-shrink-0',
                  dept.isActive
                    ? 'bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20'
                    : 'bg-linear-to-br from-mtu-gray-100 to-mtu-gray-50 dark:from-mtu-gray-500/20 dark:to-mtu-gray-400/10 border border-mtu-gray-200/50 dark:border-mtu-gray-500/20'
                )}
              >
                <Building2
                  className={cn(
                    'w-4 h-4',
                    dept.isActive
                      ? 'text-mtu-turquoise-600 dark:text-mtu-turquoise-400'
                      : 'text-mtu-gray-500 dark:text-mtu-gray-400'
                  )}
                />
              </div>

              {}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-mtu-navy-900 dark:text-white font-medium truncate">
                        {dept.name}
                      </h4>
                      {dept.code && (
                        <Badge variant="secondary" size="sm">
                          {dept.code}
                        </Badge>
                      )}
                      <Badge
                        variant={dept.isActive ? 'success' : 'error'}
                        size="sm"
                      >
                        {dept.isActive ? t('superAdmin.departmentMgmt.statusActive') : t('superAdmin.departmentMgmt.statusInactive')}
                      </Badge>
                    </div>
                  </div>

                  {}
                  <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onView(dept)}
                      title={t('superAdmin.departmentMgmt.actionView')}
                      className="hover:text-mtu-turquoise-600 hover:bg-mtu-turquoise-50/50 dark:hover:text-mtu-turquoise-300 dark:hover:bg-mtu-turquoise-500/20"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onEdit(dept)}
                      title={t('superAdmin.departmentMgmt.actionEdit')}
                      className="hover:text-mtu-navy-600 hover:bg-mtu-navy-50/50 dark:hover:text-mtu-navy-300 dark:hover:bg-mtu-navy-500/20"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDelete(dept)}
                      className="text-red-400 hover:text-red-500 hover:bg-red-50/50 dark:hover:text-red-400 dark:hover:bg-red-500/10"
                      title={t('superAdmin.departmentMgmt.actionDelete')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {}
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <Badge variant="info" size="sm">
                    <Users className="w-3 h-3 mr-1" />
                    {t('superAdmin.departmentMgmt.studentsCount', { count: dept.studentCount ?? 0 })}
                  </Badge>
                  <Badge variant="primary" size="sm">
                    <BookOpen className="w-3 h-3 mr-1" />
                    {t('superAdmin.departmentMgmt.coursesCount', { count: dept.courseCount ?? 0 })}
                  </Badge>
                  <Badge variant="warning" size="sm">
                    <UserCheck className="w-3 h-3 mr-1" />
                    {t('superAdmin.departmentMgmt.teachersCount', { count: dept.teacherCount ?? 0 })}
                  </Badge>
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </GlassCard>
  );
}

function DepartmentTableSkeleton() {
  return (
    <GlassCard variant="light" padding="none">
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
          <div className="space-y-1">
            <div className="w-24 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
            <div className="w-16 h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      </div>
      <div className="divide-y divide-mtu-gray-100 dark:divide-white/5">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="p-4 mx-3 my-2">
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
              <div className="w-8 h-8 rounded-lg bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
              <div className="flex-1 space-y-2">
                <div className="w-3/4 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
                <div className="flex gap-2">
                  <div className="w-20 h-5 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
                  <div className="w-16 h-5 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
                  <div className="w-24 h-5 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
