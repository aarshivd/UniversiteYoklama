'use client';


import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Settings, LogOut, ChevronDown, Shield, ArrowLeftRight } from 'lucide-react';
import { cn } from '@/utils/cn';
import { useAuth } from '@/contexts/AuthContext';
import { useClickOutside } from '@/hooks/useClickOutside';
import { Avatar } from '@/components/atoms/Avatar';
import { getRoleLabel, getRoleBgColor, getRoleColor, getDashboardPath } from '@/utils/formatters';
import { isDualRole } from '@/utils/constants';

export function HeaderProfile() {
  const navigate = useNavigate();
  const { user, logout, activeInterface, setActiveInterface } = useAuth();
  const [isOpen, setIsOpen] = useState(false);

  const handleSwitchInterface = () => {
  
    setIsOpen(false);
    // Arayüz değiştirildiğinde otomatik tercih sıfırlanır
    localStorage.removeItem('mtu_auto_interface');
    const newMode = activeInterface === 'teacher' ? 'primary' : 'teacher';
    setActiveInterface(newMode);
    navigate(newMode === 'teacher' ? '/teacher/dashboard' : getDashboardPath(user!.userType));
  };

  const containerRef = useClickOutside<HTMLDivElement>(() => setIsOpen(false));

  if (!user) return null;

  const fullName = `${user.firstName} ${user.lastName}`;

  return (
    <div ref={containerRef} className="relative">
      {/* Profile Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'flex items-center gap-3 p-2 rounded-xl transition-colors',
          'hover:bg-mtu-navy-100/60 dark:hover:bg-white/10',
          isOpen && 'bg-mtu-navy-100/60 dark:bg-white/10'
        )}
        aria-label="Profil menüsü"
      >
        <Avatar name={fullName} size="sm" />

        <div className="hidden md:block text-left">
          <p className="text-sm font-medium text-mtu-navy-900 dark:text-white">
            {fullName}
          </p>
          <p className="text-xs text-mtu-turquoise-600 dark:text-mtu-gray-400">
            {getRoleLabel(user.userType)}
          </p>
        </div>

        <ChevronDown
          className={cn(
            'h-4 w-4 text-mtu-navy-400 dark:text-mtu-gray-400 transition-transform hidden md:block',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className={cn(
              'absolute right-0 top-full mt-2 w-64 z-60',
              'bg-white/95 backdrop-blur-xl dark:bg-mtu-navy-800/95 dark:backdrop-blur-xl',
              'border border-mtu-navy-100/60 dark:border-white/10',
              'rounded-2xl shadow-[0_20px_40px_rgba(38,47,89,0.12)] dark:shadow-[0_20px_40px_rgba(0,0,0,0.3)] overflow-hidden'
            )}
          >
            {/* User Info Header */}
            <div className="p-4 border-b border-mtu-navy-100/50 dark:border-white/10">
              <div className="flex items-center gap-3">
                <Avatar name={fullName} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-mtu-navy-900 dark:text-white truncate">
                    {fullName}
                  </p>
                  <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400 truncate">
                    {user.email}
                  </p>
                </div>
              </div>

              {/* Role Badge */}
              <div
                className={cn(
                  'mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium',
                  getRoleBgColor(user.userType),
                  getRoleColor(user.userType)
                )}
              >
                <Shield className="h-3 w-3" />
                {getRoleLabel(user.userType)}
              </div>

              {/* Department Info */}
              {user.departmentName && (
                <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400 mt-2">
                  {user.facultyName && `${user.facultyName} / `}
                  {user.departmentName}
                </p>
              )}
            </div>

            {/* Menu Items */}
            <div className="p-2">
              <Link
                to="/settings"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-mtu-navy-600 dark:text-mtu-gray-300 hover:bg-mtu-turquoise-50 hover:text-mtu-turquoise-700 dark:hover:bg-white/10 transition-colors"
              >
                <Settings className="h-4 w-4" />
                <span className="text-sm font-medium">Ayarlar</span>
              </Link>

              {user && isDualRole(user.userType) && (
                <button
                  type="button"
                  onClick={handleSwitchInterface}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-mtu-navy-600 dark:text-mtu-gray-300 hover:bg-mtu-turquoise-50 hover:text-mtu-turquoise-700 dark:hover:bg-white/10 transition-colors"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                  <span className="text-sm font-medium">
                    {activeInterface === 'teacher'
                      ? 'Yönetim Arayüzüne Geç'
                      : 'Öğretmen Arayüzüne Geç'}
                  </span>
                </button>
              )}

              <hr className="my-2 border-mtu-navy-100/50 dark:border-white/10" />

              <button
                type="button"
                onClick={() => {
  
                  setIsOpen(false);
                  logout();
                }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span className="text-sm font-medium">Çıkış Yap</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
