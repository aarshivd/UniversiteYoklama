'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// USER TABLE COMPONENT
// Glassmorphism unified table for admins + teachers with row numbering
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import {
  Users,
  Mail,
  Building2,
  BookOpen,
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
import { Spinner } from '@/components/atoms/Spinner';
import { getInitials } from '@/utils/formatters';
import type { UnifiedUser } from '../types';
import { STATUS_CONFIG } from '../types';

interface UserTableProps {
  users: UnifiedUser[];
  isLoading: boolean;
  onPromote: (user: UnifiedUser) => void;
  onRemove: (user: UnifiedUser) => void;
}

export default function UserTable({
  users,
  isLoading,
  onPromote,
  onRemove,
}: UserTableProps) {
  if (isLoading) {
    return (
      <GlassCard variant="light" padding="none">
        <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse" />
            <div className="space-y-1">
              <div className="h-5 w-40 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
              <div className="h-3 w-20 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
            </div>
          </div>
        </div>
        <div className="p-4 space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4">
              <div className="w-7 h-7 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse flex-shrink-0" />
              <div className="w-10 h-10 rounded-full bg-mtu-navy-100/50 dark:bg-white/10 animate-pulse flex-shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="w-3/4 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
                <div className="w-1/2 h-3 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
              </div>
              <div className="w-20 h-8 bg-mtu-navy-100/50 dark:bg-white/10 rounded-lg animate-pulse" />
            </div>
          ))}
        </div>
      </GlassCard>
    );
  }

  if (users.length === 0) {
    return (
      <GlassCard variant="light" padding="lg">
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Users className="w-12 h-12 text-mtu-gray-400 dark:text-mtu-gray-500 mb-4" />
          <h3 className="text-lg font-medium text-mtu-navy-900 dark:text-white mb-2">
            Kullanıcı Bulunamadı
          </h3>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            Arama kriterlerinize uygun kullanıcı bulunamadı.
          </p>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="light" padding="none" className="overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <Shield className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">
              Danışman & Öğretmenler
            </h3>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
              {users.length} kullanıcı
            </p>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-mtu-gray-100 dark:border-white/10 bg-mtu-navy-50/30 dark:bg-white/5">
              <th className="text-center py-3 px-3 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400 w-12">
                #
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
                Kullanıcı
              </th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
                Rol
              </th>
              <th className="text-left py-3 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
                Bölüm
              </th>
              <th className="text-center py-3 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400 hidden md:table-cell">
                Durum
              </th>
              <th className="text-right py-3 px-4 text-sm font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
                İşlemler
              </th>
            </tr>
          </thead>
          <tbody>
            {users.map((user, index) => {
              const statusConfig = user.isActive
                ? STATUS_CONFIG.active
                : STATUS_CONFIG.inactive;

              return (
                <motion.tr
                  key={`${user.role}-${user.id}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.02 }}
                  className="border-b border-mtu-gray-100/50 dark:border-white/5 hover:bg-mtu-turquoise-50/30 dark:hover:bg-white/5 transition-colors"
                >
                  {/* Row Number */}
                  <td className="py-4 px-3 text-center">
                    <span className="w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center mx-auto bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-700 dark:text-mtu-turquoise-300">
                      {index + 1}
                    </span>
                  </td>

                  {/* User Info */}
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-linear-to-br from-mtu-navy-500 to-mtu-navy-700 flex items-center justify-center flex-shrink-0">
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
                        {/* Mobile role + status */}
                        <div className="flex items-center gap-2 mt-1 md:hidden">
                          {user.role === 'Admin' ? (
                            <Badge variant="info" size="xs">Danışman</Badge>
                          ) : (
                            <Badge variant="warning" size="xs">Öğretmen</Badge>
                          )}
                          <Badge variant={statusConfig.variant} size="xs">
                            {statusConfig.label}
                          </Badge>
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Role */}
                  <td className="py-4 px-4 text-center hidden md:table-cell">
                    {user.role === 'Admin' ? (
                      <Badge variant="info" size="sm">
                        <UserCog className="w-3 h-3 mr-1" />
                        Danışman
                      </Badge>
                    ) : (
                      <Badge variant="warning" size="sm">
                        <BookOpen className="w-3 h-3 mr-1" />
                        Öğretmen
                      </Badge>
                    )}
                  </td>

                  {/* Department */}
                  <td className="py-4 px-4">
                    {user.departmentName ? (
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400 flex-shrink-0" />
                        <span className="text-mtu-navy-800 dark:text-mtu-gray-200 text-sm truncate max-w-[160px]">
                          {user.departmentName}
                        </span>
                      </div>
                    ) : (
                      <span className="text-mtu-gray-400 dark:text-mtu-gray-500 italic text-sm">
                        Atanmamış
                      </span>
                    )}
                    {user.courseCount !== undefined && user.courseCount > 0 && (
                      <div className="flex items-center gap-1 mt-1 text-mtu-gray-500 dark:text-mtu-gray-400 text-xs">
                        <BookOpen className="w-3 h-3" />
                        <span>{user.courseCount} ders</span>
                      </div>
                    )}
                  </td>

                  {/* Status - hidden on mobile */}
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
                    <div className="flex items-center justify-end gap-2">
                      {user.role === 'Teacher' && user.canPromoteToAdmin && (
                        <Button
                          variant="turquoise"
                          size="sm"
                          onClick={() => onPromote(user)}
                          title="Danışman Olarak Ata"
                        >
                          <UserPlus className="w-4 h-4 mr-1" />
                          <span className="hidden lg:inline">Yükselt</span>
                        </Button>
                      )}
                      {user.role === 'Admin' && user.departmentId && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => onRemove(user)}
                          title="Danışmanlığı Kaldır"
                        >
                          <UserMinus className="w-4 h-4 mr-1" />
                          <span className="hidden lg:inline">Düşür</span>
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
