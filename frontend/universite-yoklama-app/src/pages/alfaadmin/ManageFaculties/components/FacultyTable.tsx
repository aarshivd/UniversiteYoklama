'use client';

import { useTranslation } from '@/hooks/useTranslation';


import { motion } from 'framer-motion';
import { Building, Eye, Edit, Trash2, UserPlus, Shield } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { AcademicUnitType, type FacultyDetail } from '@/types/faculty.types';

interface FacultyTableProps {
  faculties: FacultyDetail[];
  isLoading: boolean;
  onView: (faculty: FacultyDetail) => void;
  onEdit: (faculty: FacultyDetail) => void;
  onDelete: (faculty: FacultyDetail) => void;
  onAssignDean: (faculty: FacultyDetail) => void;
}

const getRowNumberClass = (hasDean: boolean): string => {

  if (hasDean) return 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20';
  return 'bg-mtu-orange-100 dark:bg-mtu-orange-500/20 text-mtu-orange-600 dark:text-mtu-orange-400 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20';
};

const UNIT_TYPE_META: Record<AcademicUnitType, { key: string; variant: 'primary' | 'secondary' | 'warning' | 'success' }> = {
  [AcademicUnitType.Fakulte]: { key: 'unitTypeFakulte', variant: 'primary' },
  [AcademicUnitType.Yuksekokul]: { key: 'unitTypeYuksekokul', variant: 'secondary' },
  [AcademicUnitType.MeslekYuksekokulu]: { key: 'unitTypeMeslekYuksekokulu', variant: 'warning' },
  [AcademicUnitType.Enstitu]: { key: 'unitTypeEnstitu', variant: 'success' },
};

export default function FacultyTable({
  faculties,
  isLoading,
  onView,
  onEdit,
  onDelete,
  onAssignDean,
}: Readonly<FacultyTableProps>) {
  const { t } = useTranslation();
  const reducedMotion = usePrefersReducedMotion();


  const getFacultyDisplayName = (faculty: FacultyDetail): string => {
    if (faculty.code) {
      const translated = t(`alfaAdmin.faculties.${faculty.code}`);
      if (translated && !translated.startsWith('alfaAdmin.faculties.')) {
        return translated;
      }
    }
    return faculty.name || faculty.code || t('alfaAdmin.facultyMgmt.unnamedFaculty');
  };

  if (isLoading) {
    return <TableSkeleton />;
  }

  if (faculties.length === 0) {
    return (
      <GlassCard variant="light" padding="lg">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="p-4 rounded-full bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/20 w-16 h-16 mx-auto mb-4 flex items-center justify-center border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <Building className="w-8 h-8 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
          </div>
          <h3 className="text-lg font-medium text-mtu-navy-900 dark:text-white mb-2">{t('alfaAdmin.facultyMgmt.noFacultyFound')}</h3>
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">
            {t('alfaAdmin.facultyMgmt.noFacultyFoundDesc')}
          </p>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="light" padding="none" className="overflow-hidden border-l-4 border-l-mtu-navy-500">
      {}
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
            <Building className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">{t('alfaAdmin.facultyMgmt.facultiesHeader')}</h3>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">{t('alfaAdmin.facultyMgmt.facultyCount', { count: faculties.length })}</p>
          </div>
        </div>
      </div>

      {}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-mtu-gray-200/50 dark:border-white/10 bg-mtu-gray-50/50 dark:bg-white/5">
              <th className="text-left py-3 px-4 text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-400 uppercase tracking-wider">{t('alfaAdmin.facultyMgmt.columnFaculty')}</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-400 uppercase tracking-wider">{t('alfaAdmin.facultyMgmt.columnDean')}</th>
              <th className="text-center py-3 px-4 text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-400 uppercase tracking-wider">{t('alfaAdmin.facultyMgmt.columnDepartment')}</th>
              <th className="text-center py-3 px-4 text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-400 uppercase tracking-wider">{t('courses.students')}</th>
              <th className="text-right py-3 px-4 text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-400 uppercase tracking-wider">{t('alfaAdmin.facultyMgmt.columnActions')}</th>
            </tr>
          </thead>
          <tbody>
            {faculties.map((faculty, index) => (
              <motion.tr
                key={faculty.id}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reducedMotion ? 0 : 0.2,
                  delay: reducedMotion ? 0 : index * 0.02,
                }}
                className="border-b border-mtu-gray-100/50 dark:border-white/5 hover:bg-mtu-navy-50/50 dark:hover:bg-white/5 transition-colors"
              >
                {}
                <td className="py-4 px-4">
                  <div className="flex items-center gap-3">
                    {}
                    <span className={`w-6 h-6 rounded-full text-[10px] font-bold flex items-center justify-center flex-shrink-0 ${getRowNumberClass(!!faculty.deanId)}`}>
                      {index + 1}
                    </span>
                    <div className="w-10 h-10 rounded-lg bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/15 flex items-center justify-center border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/15 flex-shrink-0">
                      <Building className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-mtu-navy-900 dark:text-white font-medium truncate">{getFacultyDisplayName(faculty)}</p>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        <Badge variant={UNIT_TYPE_META[faculty.type]?.variant ?? 'secondary'} size="sm">
                          {t(`alfaAdmin.facultyMgmt.${UNIT_TYPE_META[faculty.type]?.key ?? 'unitTypeFakulte'}`)}
                        </Badge>
                        {faculty.code && (
                          <Badge variant="secondary" size="sm">{faculty.code}</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </td>

                {}
                <td className="py-4 px-4">
                  {faculty.deanName ? (
                    <div className="flex items-center gap-2">
                      <div className="p-1 rounded-md bg-mtu-gold-50 dark:bg-mtu-gold-500/15 border border-mtu-gold-200/30 dark:border-mtu-gold-500/15">
                        <Shield className="w-3.5 h-3.5 text-mtu-gold-600 dark:text-mtu-gold-400" />
                      </div>
                      <span className="text-mtu-navy-800 dark:text-mtu-gray-200 text-sm font-medium">{faculty.deanName}</span>
                    </div>
                  ) : (
                    <Badge variant="warning" size="sm">{t('alfaAdmin.facultyMgmt.notAssigned')}</Badge>
                  )}
                </td>

                {}
                <td className="py-4 px-4 text-center">
                  <span className="inline-flex items-center justify-center min-w-[2rem] px-2 py-0.5 rounded-md bg-mtu-navy-50/80 dark:bg-mtu-navy-500/10 text-mtu-navy-700 dark:text-mtu-navy-300 text-sm font-semibold border border-mtu-navy-100/50 dark:border-mtu-navy-500/15">
                    {faculty.departmentCount || 0}
                  </span>
                </td>

                {}
                <td className="py-4 px-4 text-center">
                  <span className="inline-flex items-center justify-center min-w-[2rem] px-2 py-0.5 rounded-md bg-mtu-turquoise-50/80 dark:bg-mtu-turquoise-500/10 text-mtu-turquoise-700 dark:text-mtu-turquoise-300 text-sm font-semibold border border-mtu-turquoise-100/50 dark:border-mtu-turquoise-500/15">
                    {faculty.studentCount || 0}
                  </span>
                </td>

                {}
                <td className="py-4 px-4">
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onView(faculty)}
                      title={t('alfaAdmin.facultyMgmt.viewDetail')}
                      aria-label={t('alfaAdmin.facultyMgmt.viewDetailAria', { name: faculty.name })}
                      className="text-mtu-turquoise-600 dark:text-mtu-turquoise-400 hover:bg-mtu-turquoise-50 dark:hover:bg-mtu-turquoise-500/15"
                    >
                      <Eye className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onEdit(faculty)}
                      title={t('common.edit')}
                      aria-label={t('alfaAdmin.facultyMgmt.editAria', { name: faculty.name })}
                      className="text-mtu-navy-600 dark:text-mtu-navy-400 hover:bg-mtu-navy-50 dark:hover:bg-mtu-navy-500/15"
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                    {!faculty.deanId && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onAssignDean(faculty)}
                        title={t('alfaAdmin.assignDean')}
                        aria-label={t('alfaAdmin.facultyMgmt.assignDeanAria', { name: faculty.name })}
                        className="text-mtu-gold-600 dark:text-mtu-gold-400 hover:bg-mtu-gold-50 dark:hover:bg-mtu-gold-500/15"
                      >
                        <UserPlus className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => onDelete(faculty)}
                      title={t('common.delete')}
                      aria-label={t('alfaAdmin.facultyMgmt.deleteAria', { name: faculty.name })}
                      className="text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
      </div>
    </GlassCard>
  );
}

function TableSkeleton() {
  return (
    <GlassCard variant="light" padding="none" className="overflow-hidden border-l-4 border-l-mtu-navy-500">
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
          <div className="space-y-1">
            <div className="w-24 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
            <div className="w-16 h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
          </div>
        </div>
      </div>
      <div className="p-4 space-y-3">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex items-center gap-4 p-3 rounded-xl bg-mtu-navy-50/30 dark:bg-white/5 animate-pulse">
            <div className="w-6 h-6 rounded-full bg-mtu-navy-100/50 dark:bg-white/10" />
            <div className="w-10 h-10 rounded-lg bg-mtu-navy-100/50 dark:bg-white/10" />
            <div className="flex-1 space-y-1">
              <div className="w-32 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded" />
              <div className="w-16 h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded" />
            </div>
            <div className="w-20 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded" />
            <div className="w-8 h-5 bg-mtu-navy-100/50 dark:bg-white/10 rounded" />
            <div className="w-8 h-5 bg-mtu-navy-100/50 dark:bg-white/10 rounded" />
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

