'use client';

import { useTranslation } from '@/hooks/useTranslation';

// ═══════════════════════════════════════════════════════════════════════════════
// DEPARTMENT DETAIL MODAL (Drawer)
// Shows department detail when clicking a department card in FacultyOverview
// Uses GET /api/superadmin/departments/{id} — no 404 route needed
// ═══════════════════════════════════════════════════════════════════════════════

import { useEffect, useState } from 'react';
import { Building2, Users, BookOpen, UserCheck, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';
import { Drawer } from '@/components/organisms/Drawer';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { CircularProgress } from '@/components/atoms/ProgressBar';
import { Spinner } from '@/components/atoms/Spinner';
import { superAdminApi } from '@/services/api/superAdminApi';
import type { DepartmentDetail } from '@/types/faculty.types';
import type { DepartmentAttendanceSummary } from '@/types/admin.types';

interface DepartmentDetailModalProps {
  departmentId: number | null;
  onClose: () => void;
}

export default function DepartmentDetailModal({ departmentId, onClose }: DepartmentDetailModalProps) {
  const { t } = useTranslation();
  const [detail, setDetail] = useState<DepartmentDetail | null>(null);
  const [report, setReport] = useState<DepartmentAttendanceSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
  
    if (!departmentId) {
      setDetail(null);
      setReport(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    Promise.all([
      superAdminApi.getDepartmentById(departmentId),
      superAdminApi.getDepartmentReport(departmentId).catch(() => null),
    ])
      .then(([dept, rep]) => {
  
        if (!cancelled) {
          setDetail(dept);
          setReport(rep);
        }
      })
      .catch((err) => {
  
        if (!cancelled) {
          setError(err?.message || 'Bölüm bilgileri yüklenemedi');
        }
      })
      .finally(() => {
  
        if (!cancelled) setIsLoading(false);
      });

    return () => {
   cancelled = true; };
  }, [departmentId]);

  const getProgressColor = (rate: number): 'success' | 'warning' | 'error' => {
  
    if (rate >= 70) return 'success';
    if (rate >= 50) return 'warning';
    return 'error';
  };

  return (
    <Drawer
      isOpen={!!departmentId}
      onClose={onClose}
      title={detail?.name || 'Bölüm Detayı'}
      description={detail?.code ? `Kod: ${detail.code}` : undefined}
      size="md"
      position="right"
    >
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <Spinner size="lg" className="mx-auto mb-3" />
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('common.loading')}</p>
          </div>
        </div>
      ) : error ? (
        <div className="flex items-center justify-center py-16">
          <div className="text-center">
            <AlertTriangle className="w-10 h-10 text-mtu-orange-500 mx-auto mb-3" />
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">{error}</p>
          </div>
        </div>
      ) : detail ? (
        <div className="p-4 space-y-4">
          {/* Status badge */}
          <div className="flex items-center gap-2">
            {detail.isActive ? (
              <Badge variant="success" size="sm">
                <CheckCircle className="w-3 h-3 mr-1" />
                Aktif
              </Badge>
            ) : (
              <Badge variant="error" size="sm">
                <XCircle className="w-3 h-3 mr-1" />
                Pasif
              </Badge>
            )}
            {detail.code && (
              <Badge variant="outline" size="sm">{detail.code}</Badge>
            )}
          </div>

          {/* Advisor */}
          <GlassCard variant="light" padding="md">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
                <UserCheck className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
              <div>
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Bölüm Danışmanı</p>
                <p className="font-semibold text-mtu-navy-900 dark:text-white text-sm">
                  {detail.adminName || 'Atanmamış'}
                </p>
              </div>
            </div>
          </GlassCard>

          {/* Stats grid */}
          <div className="grid grid-cols-2 gap-3">
            <GlassCard variant="light" padding="sm">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-mtu-navy-50 dark:bg-mtu-navy-500/20">
                  <Users className="w-4 h-4 text-mtu-navy-600 dark:text-mtu-navy-400" />
                </div>
                <div>
                  <p className="text-lg font-bold text-mtu-navy-900 dark:text-white">{detail.studentCount}</p>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.students')}</p>
                </div>
              </div>
            </GlassCard>

            <GlassCard variant="light" padding="sm">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/20">
                  <BookOpen className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                </div>
                <div>
                  <p className="text-lg font-bold text-mtu-navy-900 dark:text-white">{detail.courseCount}</p>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.title')}</p>
                </div>
              </div>
            </GlassCard>

            <GlassCard variant="light" padding="sm">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-mtu-gold-50 dark:bg-mtu-gold-500/20">
                  <Building2 className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" />
                </div>
                <div>
                  <p className="text-lg font-bold text-mtu-navy-900 dark:text-white">{detail.teacherCount}</p>
                  <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">{t('courses.teacher')}</p>
                </div>
              </div>
            </GlassCard>

            {report && (
              <GlassCard variant="light" padding="sm">
                <div className="flex items-center gap-2">
                  <CircularProgress
                    value={report.attendanceRate}
                    size={44}
                    strokeWidth={4}
                    color={getProgressColor(report.attendanceRate)}
                    showPercentage
                    textClassName="text-[10px] font-bold text-mtu-navy-900 dark:text-white"
                  />
                  <div>
                    <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Katılım</p>
                  </div>
                </div>
              </GlassCard>
            )}
          </div>

          {/* Risk info */}
          {report && report.studentsAtRisk > 0 && (
            <GlassCard
              variant="colored"
              padding="md"
              className="bg-mtu-orange-50/60 dark:bg-mtu-orange-500/10 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20"
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-mtu-orange-600 dark:text-mtu-orange-400 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-mtu-orange-700 dark:text-mtu-orange-300 text-sm">
                    {report.studentsAtRisk} risk altındaki öğrenci
                  </p>
                  <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400">
                    Devamsızlık limitine yaklaşıyor veya aştı
                  </p>
                </div>
              </div>
            </GlassCard>
          )}
        </div>
      ) : null}
    </Drawer>
  );
}
