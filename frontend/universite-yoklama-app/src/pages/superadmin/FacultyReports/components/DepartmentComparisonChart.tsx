'use client';

import { motion } from 'framer-motion';
import { BarChart3 } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Spinner } from '@/components/atoms/Spinner';
import type { DepartmentChartData } from '../types';
import { DEPARTMENT_COLORS } from '../types';

interface DepartmentComparisonChartProps {
  data: DepartmentChartData[];
  isLoading: boolean;
}

export default function DepartmentComparisonChart({
  data,
  isLoading,
}: DepartmentComparisonChartProps) {
  if (isLoading) {
    return (
      <GlassCard variant="strong" padding="md">
        <div className="flex items-center justify-center py-12">
          <Spinner size="lg" />
        </div>
      </GlassCard>
    );
  }

  if (data.length === 0) {
    return (
      <GlassCard variant="strong" padding="md">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
            <BarChart3 className="w-5 h-5 text-mtu-turquoise-400" />
          </div>
          <h3 className="text-white font-semibold">Bölüm Karşılaştırması</h3>
        </div>
        <div className="flex items-center justify-center py-12">
          <p className="text-mtu-gray-400">Görüntülenecek veri bulunamadı</p>
        </div>
      </GlassCard>
    );
  }

  const maxValue = Math.max(...data.map((d) => d.attendanceRate));

  return (
    <GlassCard variant="strong" padding="md">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-mtu-turquoise-500/20">
          <BarChart3 className="w-5 h-5 text-mtu-turquoise-400" />
        </div>
        <div>
          <h3 className="text-white font-semibold">Bölüm Karşılaştırması</h3>
          <p className="text-sm text-mtu-gray-400">Katılım oranlarına göre</p>
        </div>
      </div>

      {/* Horizontal Bar Chart */}
      <div className="space-y-4">
        {data.map((item, index) => {
          // Normalize width relative to max value for better visualization
          const normalizedWidth = maxValue > 0 ? (item.attendanceRate / maxValue) * 100 : 0;
          const color = DEPARTMENT_COLORS[index % DEPARTMENT_COLORS.length];

          return (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="group"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm text-white font-medium truncate max-w-[200px]">
                  {item.name}
                </span>
                <div className="flex items-center gap-3 text-xs text-mtu-gray-400">
                  <span>{item.studentCount} öğrenci</span>
                  <span className="font-medium text-white">
                    %{item.attendanceRate.toFixed(1)}
                  </span>
                </div>
              </div>
              <div className="relative h-8 bg-white/5 rounded-lg overflow-hidden">
                <motion.div
                  className="absolute inset-y-0 left-0 rounded-lg"
                  style={{ backgroundColor: color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${normalizedWidth}%` }}
                  transition={{ duration: 0.5, delay: index * 0.05 }}
                />
                {/* Risk indicator */}
                {item.studentsAtRisk > 0 && (
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    <span className="text-xs text-red-400 font-medium">
                      {item.studentsAtRisk} riskli
                    </span>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-6 pt-4 border-t border-white/10">
        <div className="flex items-center justify-between text-xs text-mtu-gray-400">
          <span>Düşük Katılım</span>
          <div className="flex-1 mx-4 h-2 rounded-full bg-gradient-to-r from-red-500 via-yellow-500 to-green-500" />
          <span>Yüksek Katılım</span>
        </div>
      </div>
    </GlassCard>
  );
}
