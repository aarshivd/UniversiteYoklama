'use client';

import { motion } from 'framer-motion';
import {
  Building,
  Building2,
  BookOpen,
  Users,
  GraduationCap,
  UserCog,
  Shield,
  TrendingUp,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import type { UniversityAttendanceOverview } from '@/types/admin.types';

interface SystemStatsGridProps {
  overview: UniversityAttendanceOverview | undefined;
  studentsAtRiskCount: number;
  isLoading: boolean;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function SystemStatsGrid({
  overview,
  studentsAtRiskCount,
  isLoading,
}: SystemStatsGridProps) {
  const stats = [
    {
      title: 'Fakülteler',
      value: overview?.totalFaculties || 0,
      icon: <Building className="w-5 h-5" />,
      iconBgColor: 'bg-mtu-turquoise-500/20',
      iconColor: 'text-mtu-turquoise-400',
      subtitle: 'Toplam fakülte',
    },
    {
      title: 'Bölümler',
      value: overview?.totalDepartments || 0,
      icon: <Building2 className="w-5 h-5" />,
      iconBgColor: 'bg-blue-500/20',
      iconColor: 'text-blue-400',
      subtitle: 'Toplam bölüm',
    },
    {
      title: 'Dersler',
      value: overview?.totalCourses || 0,
      icon: <BookOpen className="w-5 h-5" />,
      iconBgColor: 'bg-purple-500/20',
      iconColor: 'text-purple-400',
      subtitle: 'Aktif ders',
    },
    {
      title: 'Öğrenciler',
      value: overview?.totalStudents || 0,
      icon: <GraduationCap className="w-5 h-5" />,
      iconBgColor: 'bg-green-500/20',
      iconColor: 'text-green-400',
      subtitle: 'Kayıtlı öğrenci',
    },
    {
      title: 'Öğretmenler',
      value: overview?.totalTeachers || 0,
      icon: <Users className="w-5 h-5" />,
      iconBgColor: 'bg-indigo-500/20',
      iconColor: 'text-indigo-400',
      subtitle: 'Aktif öğretmen',
    },
    {
      title: 'Danışmanlar',
      value: overview?.totalAdmins || 0,
      icon: <UserCog className="w-5 h-5" />,
      iconBgColor: 'bg-cyan-500/20',
      iconColor: 'text-cyan-400',
      subtitle: 'Bölüm danışmanı',
    },
    {
      title: 'Dekanlar',
      value: overview?.totalSuperAdmins || 0,
      icon: <Shield className="w-5 h-5" />,
      iconBgColor: 'bg-yellow-500/20',
      iconColor: 'text-yellow-400',
      subtitle: 'Fakülte dekanı',
    },
    {
      title: 'Katılım',
      value: `%${(overview?.overallAttendanceRate || 0).toFixed(1)}`,
      icon: <TrendingUp className="w-5 h-5" />,
      iconBgColor: 'bg-emerald-500/20',
      iconColor: 'text-emerald-400',
      subtitle: 'Genel oran',
    },
    {
      title: 'Oturumlar',
      value: overview?.totalSessions || 0,
      icon: <Calendar className="w-5 h-5" />,
      iconBgColor: 'bg-pink-500/20',
      iconColor: 'text-pink-400',
      subtitle: 'Toplam oturum',
    },
    {
      title: 'Riskli Öğrenci',
      value: studentsAtRiskCount,
      icon: <AlertTriangle className="w-5 h-5" />,
      iconBgColor: 'bg-red-500/20',
      iconColor: 'text-red-400',
      subtitle: 'Dikkat gerektiren',
    },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4"
    >
      {stats.map((stat, index) => (
        <motion.div key={stat.title} variants={itemVariants}>
          <StatCard
            title={stat.title}
            value={stat.value}
            icon={stat.icon}
            iconBgColor={stat.iconBgColor}
            iconColor={stat.iconColor}
            subtitle={stat.subtitle}
          />
        </motion.div>
      ))}
    </motion.div>
  );
}
