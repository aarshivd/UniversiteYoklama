'use client';

import { motion } from 'framer-motion';
import {
  Activity,
  Plus,
  Edit,
  Trash2,
  LogIn,
  LogOut,
  CheckCircle,
  XCircle,
  Play,
  Square,
  Clock,
} from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';
import type { ActivityLog } from '../types';
import { activityTypeColors } from '../types';

interface RecentActivitiesProps {
  activities: ActivityLog[];
}

const activityIcons: Record<string, React.ElementType> = {
  Create: Plus,
  Update: Edit,
  Delete: Trash2,
  Login: LogIn,
  Logout: LogOut,
  Approve: CheckCircle,
  Reject: XCircle,
  Start: Play,
  End: Square,
};

export default function RecentActivities({ activities }: RecentActivitiesProps) {
  return (
    <GlassCard variant="default" padding="lg" className="h-full">
      <div className="flex items-center gap-3 mb-6">
        <Activity className="w-5 h-5 text-mtu-turquoise-400" />
        <h3 className="text-lg font-semibold text-white">Son Aktiviteler</h3>
      </div>

      {activities.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-mtu-gray-400">
          <Activity className="w-12 h-12 mb-4 opacity-50" />
          <p>Henüz aktivite yok</p>
        </div>
      ) : (
        <div className="space-y-4 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
          {activities.slice(0, 8).map((activity, index) => {
            const IconComponent = activityIcons[activity.activityType] || Activity;
            const colorClass =
              activityTypeColors[activity.activityType] || 'text-mtu-gray-400';

            return (
              <motion.div
                key={activity.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-start gap-3"
              >
                <div
                  className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-white/5`}
                >
                  <IconComponent className={`w-4 h-4 ${colorClass}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white truncate">{activity.activity}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-mtu-gray-500">
                      {activity.entityName}
                    </span>
                    <span className="text-xs text-mtu-gray-600">•</span>
                    <span className="text-xs text-mtu-gray-500 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDistanceToNow(new Date(activity.timestamp), {
                        addSuffix: true,
                        locale: tr,
                      })}
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}
