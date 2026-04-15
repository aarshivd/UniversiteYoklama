'use client';

import { useTranslation } from '@/hooks/useTranslation';

// ═══════════════════════════════════════════════════════════════════════════════
// FACULTY DETAIL DRAWER — Dual-theme with colorful stat boxes
// ═══════════════════════════════════════════════════════════════════════════════

import { Building, User, Building2, Users, BookOpen, Edit, Trash2, Shield } from 'lucide-react';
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
  const { t } = useTranslation();
  if (!faculty) return null;

  /** Translate faculty name via alfaAdmin.faculties.CODE, fallback to raw name */
  const displayName = faculty.code
    ? (() => {
        const translated = t(`alfaAdmin.faculties.${faculty.code}`);
        return translated && !translated.startsWith('alfaAdmin.faculties.') ? translated : faculty.name;
      })()
    : faculty.name;

  return (
    <Drawer isOpen={true} onClose={onClose} title={t('alfaAdmin.facultyMgmt.drawerTitle')} position="right">
      <div className="space-y-6">
        {/* Faculty Header */}
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20 flex items-center justify-center">
            <Building className="w-8 h-8 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-mtu-navy-900 dark:text-white">{displayName}</h3>
            {faculty.code && <Badge variant="secondary" size="md">{faculty.code}</Badge>}
          </div>
        </div>

        {/* Dean Info */}
        <GlassCard variant="light" padding="md">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" />
            <h4 className="text-mtu-navy-900 dark:text-white font-medium">{t('alfaAdmin.facultyMgmt.deanInfoTitle')}</h4>
          </div>
          {faculty.deanName ? (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20 flex items-center justify-center">
                <User className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400" />
              </div>
              <div>
                <p className="text-mtu-navy-900 dark:text-white font-medium">{faculty.deanName}</p>
                <Badge variant="warning" size="sm">{t('alfaAdmin.facultyMgmt.deanLabel')}</Badge>
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <p className="text-mtu-gray-600 dark:text-mtu-gray-400 mb-3">{t('alfaAdmin.facultyMgmt.noDeanAssigned')}</p>
              <Button variant="outline" size="sm" onClick={() => onAssignDean(faculty)}>
                {t('alfaAdmin.facultyMgmt.assignDeanBtnSmall')}
              </Button>
            </div>
          )}
        </GlassCard>

        {/* Statistics */}
        <GlassCard variant="light" padding="md">
          <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-4">{t('alfaAdmin.facultyMgmt.statisticsTitle')}</h4>
          <div className="grid grid-cols-2 gap-3">
            {/* Bölüm */}
            <div className="p-3 rounded-xl bg-mtu-navy-50/80 dark:bg-mtu-navy-500/10 border border-mtu-navy-100/50 dark:border-mtu-navy-500/15 text-center">
              <div className="flex items-center justify-center mb-1.5">
                <Building2 className="w-5 h-5 text-mtu-navy-500 dark:text-mtu-navy-400" />
              </div>
              <p className="text-xl font-bold text-mtu-navy-900 dark:text-white">{faculty.departmentCount || 0}</p>
              <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">{t('alfaAdmin.facultyMgmt.statDepartments')}</p>
            </div>
            {/* Öğrenci */}
            <div className="p-3 rounded-xl bg-mtu-turquoise-50/80 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-100/50 dark:border-mtu-turquoise-500/15 text-center">
              <div className="flex items-center justify-center mb-1.5">
                <Users className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
              </div>
              <p className="text-xl font-bold text-mtu-navy-900 dark:text-white">{faculty.studentCount || 0}</p>
              <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">{t('courses.students')}</p>
            </div>
            {/* Öğretmen */}
            <div className="p-3 rounded-xl bg-mtu-orange-50/80 dark:bg-mtu-orange-500/10 border border-mtu-orange-100/50 dark:border-mtu-orange-500/15 text-center">
              <div className="flex items-center justify-center mb-1.5">
                <User className="w-5 h-5 text-mtu-orange-500 dark:text-mtu-orange-400" />
              </div>
              <p className="text-xl font-bold text-mtu-navy-900 dark:text-white">{faculty.teacherCount || 0}</p>
              <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">{t('alfaAdmin.facultyMgmt.statInstructors')}</p>
            </div>
            {/* Ders */}
            <div className="p-3 rounded-xl bg-mtu-gold-50/80 dark:bg-mtu-gold-500/10 border border-mtu-gold-100/50 dark:border-mtu-gold-500/15 text-center">
              <div className="flex items-center justify-center mb-1.5">
                <BookOpen className="w-5 h-5 text-mtu-gold-500 dark:text-mtu-gold-400" />
              </div>
              <p className="text-xl font-bold text-mtu-navy-900 dark:text-white">{faculty.courseCount || 0}</p>
              <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">{t('alfaAdmin.facultyMgmt.statCourses')}</p>
            </div>
          </div>
        </GlassCard>

        {/* Actions */}
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => onEdit(faculty)}>
            {t('alfaAdmin.facultyMgmt.editBtn')}
          </Button>
          <Button variant="danger" className="flex-1" onClick={() => onDelete(faculty)}>
            {t('alfaAdmin.facultyMgmt.deleteBtn')}
          </Button>
        </div>
      </div>
    </Drawer>
  );
}
