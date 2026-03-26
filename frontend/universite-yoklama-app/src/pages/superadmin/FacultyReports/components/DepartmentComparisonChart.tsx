'use client';


// ═══════════════════════════════════════════════════════════════════════════════
// DEPARTMENT COMPARISON CHART COMPONENT
// Glassmorphism horizontal bar chart with row numbering, dual-theme
// ═══════════════════════════════════════════════════════════════════════════════

import { motion } from 'framer-motion';
import { BarChart3 } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { cn } from '@/utils/cn';
import type { DepartmentChartData } from '../types';

// Attendance-based bar gradient using MTU corporate colors
const getBarGradient = (rate: number): string => {
  
  if (rate >= 80) return 'linear-gradient(to right, #12A7CD, #0e86a4)';   // turquoise
  if (rate >= 60) return 'linear-gradient(to right, #B99C71, #9a7d52)';   // gold
  if (rate >= 40) return 'linear-gradient(to right, #EF7F1A, #c66514)';   // orange
  return 'linear-gradient(to right, #ef4444, #dc2626)';                    // red
};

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
      <GlassCard variant="light" padding="md">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <BarChart3 className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <div>
            <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Bölüm Karşılaştırması</h3>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Katılım oranlarına göre</p>
          </div>
        </div>
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="flex justify-between">
                <div className="w-32 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
                <div className="w-16 h-4 bg-mtu-navy-100/50 dark:bg-white/10 rounded animate-pulse" />
              </div>
              <div className="h-8 bg-mtu-navy-100/30 dark:bg-white/5 rounded-lg animate-pulse" />
            </div>
          ))}
        </div>
      </GlassCard>
    );
  }

  if (data.length === 0) {
    return (
      <GlassCard variant="light" padding="md">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
            <BarChart3 className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
          </div>
          <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Bölüm Karşılaştırması</h3>
        </div>
        <div className="flex items-center justify-center py-12">
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Görüntülenecek veri bulunamadı</p>
        </div>
      </GlassCard>
    );
  }

  const maxValue = Math.max(...data.map((d) => d.attendanceRate));

  return (
    <GlassCard variant="light" padding="md">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 border border-mtu-turquoise-200/50 dark:border-mtu-turquoise-500/20">
          <BarChart3 className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
        </div>
        <div>
          <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Bölüm Karşılaştırması</h3>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Katılım oranlarına göre</p>
        </div>
      </div>

      {/* Horizontal Bar Chart */}
      <div className="space-y-4">
        {data.map((item, index) => {
  
          // Normalize width relative to max value for better visualization
          const normalizedWidth = maxValue > 0 ? (item.attendanceRate / maxValue) * 100 : 0;
          const gradient = getBarGradient(item.attendanceRate);

          return (
            <motion.div
              key={item.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="group"
            >
              <div className="flex items-center gap-2 mb-1">
                {/* Row number */}
                <span className={cn(
                  'w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center flex-shrink-0',
                  'bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-700 dark:text-mtu-turquoise-300'
                )}>
                  {index + 1}
                </span>
                <span className="text-sm text-mtu-navy-900 dark:text-white font-medium truncate max-w-[200px]">
                  {item.name}
                </span>
                <div className="flex items-center gap-3 text-xs text-mtu-gray-500 dark:text-mtu-gray-400 ml-auto">
                  <span>{item.studentCount} öğrenci</span>
                  <span className="font-medium text-mtu-navy-900 dark:text-white">
                    %{item.attendanceRate.toFixed(1)}
                  </span>
                </div>
              </div>
              <div className="relative h-8 bg-mtu-navy-100/30 dark:bg-white/5 rounded-lg overflow-hidden ml-8">
                <motion.div
                  className="absolute inset-y-0 left-0 rounded-lg"
                  style={{ background: gradient }}
                  initial={{ width: 0 }}
                  animate={{ width: `${normalizedWidth}%` }}
                  transition={{ duration: 0.5, delay: index * 0.05 }}
                />
                {/* Risk indicator */}
                {item.studentsAtRisk > 0 && (
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    <span className="text-xs text-red-500 dark:text-red-400 font-medium">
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
      <div className="mt-6 pt-4 border-t border-mtu-gray-100 dark:border-white/10">
        <div className="flex items-center justify-between text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
          <span>Düşük Katılım</span>
          <div className="flex-1 mx-4 h-2 rounded-full bg-gradient-to-r from-[#ef4444] via-[#EF7F1A] via-40% via-[#B99C71] via-70% to-[#12A7CD]" />
          <span>Yüksek Katılım</span>
        </div>
      </div>
    </GlassCard>
  );
}
