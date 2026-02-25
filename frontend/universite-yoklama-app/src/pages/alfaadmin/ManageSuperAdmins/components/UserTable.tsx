'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// USER TABLE — Dual-theme glassmorphism with row numbering, role-colored badges
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import {
  Users,
  Mail,
  Building,
  Building2,
  BookOpen,
  Eye,
  UserPlus,
  UserMinus,
  CheckCircle,
  XCircle,
  UserCog,
  Shield,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { getInitials } from '@/utils/formatters';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { AlfaUnifiedUser } from '../types';
import { ROLE_CONFIG, STATUS_CONFIG } from '../types';

interface UserTableProps {
  users: AlfaUnifiedUser[];
  isLoading: boolean;
  onView: (user: AlfaUnifiedUser) => void;
  onPromote: (user: AlfaUnifiedUser) => void;
  onRemoveDean: (user: AlfaUnifiedUser) => void;
  onPromoteToAdmin: (user: AlfaUnifiedUser) => void;
  onDemoteToTeacher: (user: AlfaUnifiedUser) => void;
}

const getRowNumberClass = (role: AlfaUnifiedUser['role']): string => {
  switch (role) {
    case 'SuperAdmin':
      return 'bg-mtu-gold-100 dark:bg-mtu-gold-500/20 text-mtu-gold-700 dark:text-mtu-gold-400 border border-mtu-gold-200/50 dark:border-mtu-gold-500/20';
    case 'Admin':
      return 'bg-mtu-navy-100 dark:bg-mtu-navy-500/20 text-mtu-navy-700 dark:text-mtu-navy-300 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20';
    default:
      return 'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-700 dark:text-mtu-turquoise-300 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20';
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

const getRoleIcon = (role: AlfaUnifiedUser['role']) => {
  switch (role) {
    case 'SuperAdmin':
      return <Shield className="w-3 h-3 mr-1" />;
    case 'Admin':
      return <UserCog className="w-3 h-3 mr-1" />;
    default:
      return <BookOpen className="w-3 h-3 mr-1" />;
  }
};

export default function UserTable({
  users,
  isLoading,
  onView,
  onPromote,
  onRemoveDean,
  onPromoteToAdmin,
  onDemoteToTeacher,
}: Readonly<UserTableProps>) {
  const reducedMotion = usePrefersReducedMotion();

  if (isLoading) return <TableSkeleton />;

  if (users.length === 0) {
    return (
      <GlassCard variant="light" padding="lg">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="p-4 rounded-full bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/20 w-16 h-16 mx-auto mb-4 flex items-center justify-center border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <Users className="w-8 h-8 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
          </div>
          <h3 className="text-lg font-medium text-mtu-navy-900 dark:text-white mb-2">Kullanıcı Bulunamadı</h3>
          <p className="text-mtu-gray-600 dark:text-mtu-gray-400">
            Arama kriterlerinize uygun kullanıcı bulunamadı.
          </p>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="light" padding="none" className="overflow-hidden border-l-4 border-l-mtu-navy-500">
      {/* Header */}
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 border border-mtu-navy-200/50 dark:border-mtu-navy-500/20">
            <Users className="w-5 h-5 text-mtu-navy-600 dark:text-mtu-navy-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Kullanıcılar</h3>
            <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-400">{users.length} kullanıcı</p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-mtu-gray-200/50 dark:border-white/10 bg-mtu-gray-50/50 dark:bg-white/5">
              <th className="text-center py-3 px-3 text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-400 uppercase tracking-wider w-12">#</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-400 uppercase tracking-wider">Kullanıcı</th>
              <th className="text-center py-3 px-4 text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-400 uppercase tracking-wider hidden md:table-cell">Rol</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-400 uppercase tracking-wider hidden lg:table-cell">Fakülte / Bölüm</th>
              <th className="text-center py-3 px-4 text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-400 uppercase tracking-wider hidden md:table-cell">Durum</th>
              <th className="text-right py-3 px-4 text-xs font-semibold text-mtu-navy-600 dark:text-mtu-gray-400 uppercase tracking-wider">İşlemler</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user, index) => {
              const roleConfig = ROLE_CONFIG[user.role];
              const statusConfig = user.isActive ? STATUS_CONFIG.active : STATUS_CONFIG.inactive;

              return (
                <motion.tr
                  key={`${user.role}-${user.id}`}
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: reducedMotion ? 0 : 0.2,
                    delay: reducedMotion ? 0 : index * 0.02,
                  }}
                  className="border-b border-mtu-gray-100/50 dark:border-white/5 hover:bg-mtu-navy-50/50 dark:hover:bg-white/5 transition-colors"
                >
                  {/* Row Number */}
                  <td className="py-4 px-3 text-center">
                    <span className={`w-7 h-7 rounded-full text-[10px] font-bold flex items-center justify-center mx-auto ${getRowNumberClass(user.role)}`}>
                      {index + 1}
                    </span>
                  </td>

                  {/* User Info */}
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full bg-linear-to-br ${getAvatarClass(user.role)} flex items-center justify-center flex-shrink-0`}>
                        <span className="text-white font-medium text-sm">
                          {getInitials(`${user.firstName} ${user.lastName}`)}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-mtu-navy-900 dark:text-white font-medium truncate">
                          {user.firstName} {user.lastName}
                        </p>
                        <div className="flex items-center gap-1 text-mtu-gray-500 dark:text-mtu-gray-400 text-sm">
                          <Mail className="w-3 h-3 flex-shrink-0" />
                          <span className="truncate">{user.email}</span>
                        </div>
                        {/* Mobile: role + status inline */}
                        <div className="flex items-center gap-2 mt-1 md:hidden">
                          <Badge variant={roleConfig.variant} size="xs">
                            {roleConfig.label}
                          </Badge>
                          <Badge variant={statusConfig.variant} size="xs">
                            {statusConfig.label}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Role */}
                  <td className="py-4 px-4 text-center hidden md:table-cell">
                    <Badge variant={roleConfig.variant} size="sm">
                      {getRoleIcon(user.role)}
                      {roleConfig.label}
                    </Badge>
                  </td>

                  {/* Faculty / Department */}
                  <td className="py-4 px-4 hidden lg:table-cell">
                    {user.role === 'SuperAdmin' && user.facultyName ? (
                      <div className="flex items-center gap-2">
                        <div className="p-1 rounded-md bg-mtu-gold-50 dark:bg-mtu-gold-500/15 border border-mtu-gold-200/30 dark:border-mtu-gold-500/15">
                          <Building className="w-3.5 h-3.5 text-mtu-gold-600 dark:text-mtu-gold-400" />
                        </div>
                        <span className="text-mtu-navy-800 dark:text-mtu-gray-200 text-sm font-medium truncate max-w-[180px]">{user.facultyName}</span>
                      </div>
                    ) : user.departmentName ? (
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="p-1 rounded-md bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/15 border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/15">
                            <Building2 className="w-3.5 h-3.5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                          </div>
                          <span className="text-mtu-navy-800 dark:text-mtu-gray-200 text-sm truncate max-w-[180px]">{user.departmentName}</span>
                        </div>
                        {user.courseCount !== undefined && user.courseCount > 0 && (
                          <div className="flex items-center gap-1 mt-1 text-mtu-gray-500 dark:text-mtu-gray-400 text-xs ml-7">
                            <BookOpen className="w-3 h-3" />
                            <span>{user.courseCount} ders</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-mtu-gray-400 dark:text-mtu-gray-500 italic text-sm">Atanmamış</span>
                    )}
                  </td>

                  {/* Status */}
                  <td className="py-4 px-4 text-center hidden md:table-cell">
                    <div className="flex items-center justify-center gap-1.5">
                      {user.isActive ? (
                        <CheckCircle className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-500" />
                      )}
                      <Badge variant={statusConfig.variant} size="sm">
                        {statusConfig.label}
                      </Badge>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="py-4 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() => onView(user)}
                        title="Detay"
                        aria-label={`${user.firstName} ${user.lastName} detaylarını görüntüle`}
                        className="text-mtu-turquoise-600 dark:text-mtu-turquoise-400 hover:bg-mtu-turquoise-50 dark:hover:bg-mtu-turquoise-500/15"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      {/* Teacher → Admin */}
                      {user.role === 'Teacher' && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onPromoteToAdmin(user)}
                          title="Danışman Yap"
                          aria-label={`${user.firstName} ${user.lastName} danışman olarak ata`}
                          className="text-mtu-navy-600 dark:text-mtu-navy-400 hover:bg-mtu-navy-50 dark:hover:bg-mtu-navy-500/15"
                        >
                          <UserCog className="w-4 h-4" />
                        </Button>
                      )}
                      {/* Admin → SuperAdmin (Dean) */}
                      {user.role === 'Admin' && user.canPromoteToSuperAdmin && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onPromote(user)}
                          title="Dekan Olarak Ata"
                          aria-label={`${user.firstName} ${user.lastName} dekanlığa yükselt`}
                          className="text-mtu-gold-600 dark:text-mtu-gold-400 hover:bg-mtu-gold-50 dark:hover:bg-mtu-gold-500/15"
                        >
                          <UserPlus className="w-4 h-4" />
                        </Button>
                      )}
                      {/* Admin → Teacher (Demote) */}
                      {user.role === 'Admin' && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onDemoteToTeacher(user)}
                          title="Öğretmene Düşür"
                          aria-label={`${user.firstName} ${user.lastName} öğretmene düşür`}
                          className="text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15"
                        >
                          <UserMinus className="w-4 h-4" />
                        </Button>
                      )}
                      {/* SuperAdmin → Remove Dean */}
                      {user.role === 'SuperAdmin' && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => onRemoveDean(user)}
                          title="Dekanlığı Kaldır"
                          aria-label={`${user.firstName} ${user.lastName} dekanlığını kaldır`}
                          className="text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/15"
                        >
                          <UserMinus className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              );
            })}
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
        {[...Array(6)].map((_, i) => (
          <div key={i} className="flex items-center gap-4 p-3 rounded-xl bg-mtu-navy-50/30 dark:bg-white/5 animate-pulse">
            <div className="w-7 h-7 rounded-full bg-mtu-navy-100/50 dark:bg-white/10" />
            <div className="w-10 h-10 rounded-full bg-mtu-navy-100/50 dark:bg-white/10" />
            <div className="flex-1 space-y-1">
              <div className="w-32 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded" />
              <div className="w-24 h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded" />
            </div>
            <div className="w-20 h-6 bg-mtu-navy-100/50 dark:bg-white/10 rounded-lg" />
            <div className="w-16 h-6 bg-mtu-navy-100/50 dark:bg-white/10 rounded-lg" />
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
