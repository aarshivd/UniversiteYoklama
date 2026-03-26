'use client';

import { useTranslation } from '@/hooks/useTranslation';

// ═══════════════════════════════════════════════════════════════════════════════
// USER DETAIL DRAWER — Rich drawer with role-based info & action buttons
// ═══════════════════════════════════════════════════════════════════════════════

import { useQuery } from '@tanstack/react-query';
import {
  Shield,
  UserCog,
  BookOpen,
  Mail,
  Building,
  Building2,
  Calendar,
  User,
  CheckCircle,
  XCircle,
  UserPlus,
  UserMinus,
  ArrowRightLeft,
  Users,
} from 'lucide-react';
import { Drawer } from '@/components/organisms/Drawer';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { getInitials } from '@/utils/formatters';
import { alfaAdminApi } from '@/services/api';
import type { AlfaUnifiedUser } from '../types';
import { ROLE_CONFIG, STATUS_CONFIG } from '../types';

interface UserDetailDrawerProps {
  user: AlfaUnifiedUser | null;
  onClose: () => void;
  onPromote?: (user: AlfaUnifiedUser) => void;
  onRemoveDean?: (user: AlfaUnifiedUser) => void;
  onReassign?: (user: AlfaUnifiedUser) => void;
  onPromoteToAdmin?: (user: AlfaUnifiedUser) => void;
  onDemoteToTeacher?: (user: AlfaUnifiedUser) => void;
}

const getRoleIcon = (role: AlfaUnifiedUser['role']) => {
  switch (role) {
    case 'SuperAdmin':
      return <Shield className="w-6 h-6 text-mtu-gold-400" />;
    case 'Admin':
      return <UserCog className="w-6 h-6 text-mtu-navy-400" />;
    default:
      return <BookOpen className="w-6 h-6 text-mtu-turquoise-400" />;
  }
};

const getAvatarClass = (role: AlfaUnifiedUser['role']): string => {
  switch (role) {
    case 'SuperAdmin':
      return 'from-mtu-gold-500 to-mtu-gold-700';
    case 'Admin':
      return 'from-mtu-navy-500 to-mtu-navy-700';
    default:
      return 'from-mtu-turquoise-500 to-mtu-turquoise-700';
  }
};

export default function UserDetailDrawer({
  user,
  onClose,
  onPromote,
  onRemoveDean,
  onReassign,
  onPromoteToAdmin,
  onDemoteToTeacher,
}: UserDetailDrawerProps) {
  const { t } = useTranslation();
  // Fetch faculty details for SuperAdmin to show stats

  const { data: facultyDetail } = useQuery({
    queryKey: ['alfaadmin', 'faculty-detail', user?.facultyId],
    queryFn: () => alfaAdminApi.getFacultyById(user!.facultyId!),
    enabled: !!user && user.role === 'SuperAdmin' && !!user.facultyId,
  });

  if (!user) return null;

  const roleConfig = ROLE_CONFIG[user.role];
  const statusConfig = user.isActive ? STATUS_CONFIG.active : STATUS_CONFIG.inactive;

  return (
    <Drawer isOpen={true} onClose={onClose} title="Kullanıcı Detayları" position="right">
      <div className="space-y-6">
        {/* User Header */}
        <div className="flex items-center gap-4">
          <div className={`w-16 h-16 rounded-xl bg-linear-to-br ${getAvatarClass(user.role)} flex items-center justify-center`}>
            <span className="text-white text-xl font-bold">
              {getInitials(`${user.firstName} ${user.lastName}`)}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-xl font-bold text-mtu-navy-900 dark:text-white">{user.firstName} {user.lastName}</h3>
            <div className="flex items-center gap-1 text-mtu-gray-500 dark:text-mtu-gray-400 text-sm mt-0.5">
              <Mail className="w-3.5 h-3.5" />
              <span className="truncate">{user.email}</span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant={roleConfig.variant} size="sm">
                {getRoleIcon(user.role)}
                <span className="ml-1">{roleConfig.label}</span>
              </Badge>
              <Badge variant={statusConfig.variant} size="sm">
                {user.isActive ? <CheckCircle className="w-3 h-3 mr-1" /> : <XCircle className="w-3 h-3 mr-1" />}
                {statusConfig.label}
              </Badge>
            </div>
          </div>
        </div>

        {/* Faculty Info (SuperAdmin) */}
        {user.role === 'SuperAdmin' && (
          <GlassCard variant="light" padding="md">
            <div className="flex items-center gap-2 mb-4">
              <Building className="w-4 h-4 text-mtu-gold-600 dark:text-mtu-gold-400" />
              <h4 className="text-mtu-navy-900 dark:text-white font-medium">Fakülte Bilgisi</h4>
            </div>
            {user.facultyName ? (
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20">
                  <Building className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400" />
                </div>
                <p className="text-mtu-navy-900 dark:text-white font-medium">{user.facultyName}</p>
              </div>
            ) : (
              <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-sm italic">Fakülte atanmamış</p>
            )}
          </GlassCard>
        )}

        {/* Faculty Stats (SuperAdmin) */}
        {user.role === 'SuperAdmin' && facultyDetail && (
          <GlassCard variant="light" padding="md">
            <h4 className="text-mtu-navy-900 dark:text-white font-medium mb-4">Fakülte İstatistikleri</h4>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-mtu-navy-50/80 dark:bg-mtu-navy-500/10 border border-mtu-navy-100/50 dark:border-mtu-navy-500/15 text-center">
                <div className="flex items-center justify-center mb-1.5">
                  <Building2 className="w-5 h-5 text-mtu-navy-500 dark:text-mtu-navy-400" />
                </div>
                <p className="text-xl font-bold text-mtu-navy-900 dark:text-white">{facultyDetail.departmentCount || 0}</p>
                <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">Bölüm</p>
              </div>
              <div className="p-3 rounded-xl bg-mtu-turquoise-50/80 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-100/50 dark:border-mtu-turquoise-500/15 text-center">
                <div className="flex items-center justify-center mb-1.5">
                  <Users className="w-5 h-5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                </div>
                <p className="text-xl font-bold text-mtu-navy-900 dark:text-white">{facultyDetail.studentCount || 0}</p>
                <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">{t('courses.students')}</p>
              </div>
              <div className="p-3 rounded-xl bg-mtu-orange-50/80 dark:bg-mtu-orange-500/10 border border-mtu-orange-100/50 dark:border-mtu-orange-500/15 text-center">
                <div className="flex items-center justify-center mb-1.5">
                  <User className="w-5 h-5 text-mtu-orange-500 dark:text-mtu-orange-400" />
                </div>
                <p className="text-xl font-bold text-mtu-navy-900 dark:text-white">{facultyDetail.teacherCount || 0}</p>
                <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">{t('courses.teacher')}</p>
              </div>
              <div className="p-3 rounded-xl bg-mtu-gold-50/80 dark:bg-mtu-gold-500/10 border border-mtu-gold-100/50 dark:border-mtu-gold-500/15 text-center">
                <div className="flex items-center justify-center mb-1.5">
                  <BookOpen className="w-5 h-5 text-mtu-gold-500 dark:text-mtu-gold-400" />
                </div>
                <p className="text-xl font-bold text-mtu-navy-900 dark:text-white">{facultyDetail.courseCount || 0}</p>
                <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">{t('courses.title')}</p>
              </div>
            </div>
          </GlassCard>
        )}

        {/* Department Info (Admin/Teacher) */}
        {(user.role === 'Admin' || user.role === 'Teacher') && (
          <GlassCard variant="light" padding="md">
            <div className="flex items-center gap-2 mb-3">
              <Building2 className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              <h4 className="text-mtu-navy-900 dark:text-white font-medium text-sm">Bölüm Bilgisi</h4>
            </div>
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
                <Building2 className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
              <p className="text-mtu-navy-900 dark:text-white font-medium">
                {user.departmentName || 'Atanmamış'}
              </p>
            </div>
          </GlassCard>
        )}

        {/* Additional Info Grid */}
        <div className="grid grid-cols-2 gap-3">
          {/* Promoted Date */}
          {user.promotedDate && (
            <div className="p-3 rounded-xl bg-mtu-navy-50/80 dark:bg-mtu-navy-500/10 border border-mtu-navy-100/50 dark:border-mtu-navy-500/15">
              <div className="flex items-center gap-1.5 mb-1">
                <Calendar className="w-3.5 h-3.5 text-mtu-navy-500 dark:text-mtu-navy-400" />
                <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">Atanma Tarihi</p>
              </div>
              <p className="text-sm text-mtu-navy-900 dark:text-white font-medium">
                {new Date(user.promotedDate).toLocaleDateString('tr-TR')}
              </p>
            </div>
          )}

          {/* Promoted By */}
          {user.promotedByName && (
            <div className="p-3 rounded-xl bg-mtu-turquoise-50/80 dark:bg-mtu-turquoise-500/10 border border-mtu-turquoise-100/50 dark:border-mtu-turquoise-500/15">
              <div className="flex items-center gap-1.5 mb-1">
                <User className="w-3.5 h-3.5 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
                <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">Atayan</p>
              </div>
              <p className="text-sm text-mtu-navy-900 dark:text-white font-medium">
                {user.promotedByName}
              </p>
            </div>
          )}

          {/* Course Count (Teachers) */}
          {user.courseCount !== undefined && user.courseCount > 0 && (
            <div className="p-3 rounded-xl bg-mtu-orange-50/80 dark:bg-mtu-orange-500/10 border border-mtu-orange-100/50 dark:border-mtu-orange-500/15">
              <div className="flex items-center gap-1.5 mb-1">
                <BookOpen className="w-3.5 h-3.5 text-mtu-orange-500 dark:text-mtu-orange-400" />
                <p className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 font-medium">Ders Sayısı</p>
              </div>
              <p className="text-sm text-mtu-navy-900 dark:text-white font-medium">
                {user.courseCount}
              </p>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="space-y-3 pt-4 border-t border-mtu-gray-200/50 dark:border-white/10">
          {/* SuperAdmin actions */}
          {user.role === 'SuperAdmin' && (
            <>
              {onReassign && (
                <Button variant="outline" className="w-full" onClick={() => onReassign(user)}>
                  <ArrowRightLeft className="w-4 h-4 mr-2" />
                  Fakülte Değiştir
                </Button>
              )}
              {onRemoveDean && (
                <Button variant="danger" className="w-full" onClick={() => onRemoveDean(user)}>
                  <UserMinus className="w-4 h-4 mr-2" />
                  Dekanlığı Kaldır
                </Button>
              )}
            </>
          )}
          {/* Admin actions */}
          {user.role === 'Admin' && (
            <>
              {user.canPromoteToSuperAdmin && onPromote && (
                <Button variant="primary" className="w-full" onClick={() => onPromote(user)}>
                  <UserPlus className="w-4 h-4 mr-2" />
                  Dekan Olarak Ata
                </Button>
              )}
              {onDemoteToTeacher && (
                <Button variant="danger" className="w-full" onClick={() => onDemoteToTeacher(user)}>
                  <UserMinus className="w-4 h-4 mr-2" />
                  Öğretmene Düşür
                </Button>
              )}
            </>
          )}
          {/* Teacher actions */}
          {user.role === 'Teacher' && onPromoteToAdmin && (
            <Button variant="primary" className="w-full" onClick={() => onPromoteToAdmin(user)}>
              <UserCog className="w-4 h-4 mr-2" />
              Danışman Olarak Ata
            </Button>
          )}
        </div>
      </div>
    </Drawer>
  );
}
