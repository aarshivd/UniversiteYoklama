import { Users, ShieldCheck, ShieldOff, Clock } from 'lucide-react';
import { StatCard } from '@/components/molecules/StatCard';
import type { DeviceStats } from '../types';

interface Props {
  stats?: DeviceStats;
  totalStudents: number;
}

export default function DeviceManagementStats({ stats, totalStudents }: Props) {
  const activeDevices = stats?.activeDevices ?? 0;
  const withoutDevice = totalStudents - activeDevices;
  const activePercent = totalStudents > 0 ? Math.round((activeDevices / totalStudents) * 100) : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      <StatCard
        title="Toplam Öğrenci"
        value={totalStudents}
        subtitle="Bölümdeki kayıtlı öğrenci"
        icon={Users}
        variant="default"
      />
      <StatCard
        title="Aktif Cihaz"
        value={activeDevices}
        subtitle={`Öğrencilerin %${activePercent}'i kayıtlı`}
        icon={ShieldCheck}
        variant="turquoise"
      />
      <StatCard
        title="Cihaz Kayıtsız"
        value={withoutDevice > 0 ? withoutDevice : 0}
        subtitle="Henüz cihaz kaydı yok"
        icon={ShieldOff}
        variant="orange"
      />
      <StatCard
        title="Bekleyen Talep"
        value={stats?.pendingRequests ?? 0}
        subtitle="Onay bekleyen değişiklik"
        icon={Clock}
        variant="gold"
      />
    </div>
  );
}

