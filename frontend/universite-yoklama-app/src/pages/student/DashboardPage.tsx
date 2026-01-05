'use client';

import { Link } from 'react-router-dom';
import {
  BookOpen,
  QrCode,
  Clock,
  TrendingUp,
  Calendar,
  AlertTriangle,
} from 'lucide-react';
import { PageHeader } from '@/components/molecules/PageHeader';
import { GlassCard } from '@/components/molecules/GlassCard';
import { StatCard } from '@/components/molecules/StatCard';
import { buttonVariants } from '@/components/atoms/Button';
import { cn } from '@/utils/cn';

export default function StudentDashboard() {
  // Mock data - will be replaced with API calls
  const stats = {
    totalCourses: 6,
    todaySessions: 3,
    attendanceRate: 85.5,
    pendingExcuses: 1,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hoş Geldiniz"
        description="Günlük yoklama durumunuzu ve derslerinizi takip edin"
        icon={BookOpen}
      />

      {/* Quick Actions */}
      <GlassCard className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/student/qr-scanner" className={cn(buttonVariants({ variant: 'primary' }))}>
            <QrCode className="h-4 w-4 mr-2" />
            QR Kod Tara
          </Link>
          <Link to="/student/courses" className={cn(buttonVariants({ variant: 'secondary' }))}>
            <BookOpen className="h-4 w-4 mr-2" />
            Derslerim
          </Link>
          <Link to="/student/attendance" className={cn(buttonVariants({ variant: 'ghost' }))}>
            <Clock className="h-4 w-4 mr-2" />
            Yoklama Geçmişi
          </Link>
        </div>
      </GlassCard>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Toplam Ders"
          value={stats.totalCourses}
          icon={BookOpen}
          trend={{ value: 0 }}
        />
        <StatCard
          title="Bugünkü Dersler"
          value={stats.todaySessions}
          icon={Calendar}
        />
        <StatCard
          title="Katılım Oranı"
          value={`%${stats.attendanceRate}`}
          icon={TrendingUp}
          trend={{ value: 2.5 }}
          variant="turquoise"
        />
        <StatCard
          title="Bekleyen Mazeretler"
          value={stats.pendingExcuses}
          icon={AlertTriangle}
          variant={stats.pendingExcuses > 0 ? 'orange' : 'default'}
        />
      </div>

      {/* Today's Schedule */}
      <GlassCard>
        <div className="p-6">
          <h2 className="text-lg font-semibold text-mtu-navy-900 dark:text-white mb-4">
            Bugünkü Ders Programı
          </h2>

          {/* Schedule items will be rendered here */}
          <div className="text-center py-8 text-mtu-gray-500 dark:text-mtu-gray-400">
            <Calendar className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>Bugün dersiniz bulunmuyor</p>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
