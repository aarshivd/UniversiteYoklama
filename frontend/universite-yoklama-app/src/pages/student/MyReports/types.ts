// MyReports Page Types

import type { StudentCourseReport } from '@/types/report.types';

// Re-export for convenience
export type { StudentCourseReport };

// Summary statistics for display
export interface ReportSummary {
  totalCourses: number;
  overallAttendanceRate: number;
  riskCourses: number;
  healthyCourses: number;
  failedCourses: number;
}

// Chart data types
export interface AttendanceChartData {
  name: string;
  value: number;
  color: string;
}

export interface CourseComparisonData {
  courseCode: string;
  courseName: string;
  theoretical: number;
  practical: number;
}

export interface MonthlyTrendData {
  month: string;
  attendanceRate: number;
  present: number;
  absent: number;
}

// Status configuration for course report cards
export interface StatusConfig {
  label: string;
  description: string;
  color: string;
  bgColor: string;
  borderColor: string;
  cardBorderColor: string;
}

export function getStatusConfig(status: string): StatusConfig {
  switch (status) {
    case 'Güvenli':
      return {
        label: 'Başarılı',
        description: 'Devam durumunuz iyi.',
        color: 'text-mtu-turquoise-700 dark:text-mtu-turquoise-400',
        bgColor: 'bg-mtu-turquoise-100/60 dark:bg-mtu-turquoise-500/15',
        borderColor: 'border-mtu-turquoise-300 dark:border-mtu-turquoise-500/30',
        cardBorderColor: 'border-l-mtu-turquoise-400',
      };
    case 'Risk':
      return {
        label: 'Dikkat!',
        description: 'Devamsızlık sınırına yaklaşıyorsunuz!',
        color: 'text-mtu-gold-700 dark:text-mtu-gold-400',
        bgColor: 'bg-mtu-gold-200/60 dark:bg-mtu-gold-500/15',
        borderColor: 'border-mtu-gold-400 dark:border-mtu-gold-500/40',
        cardBorderColor: 'border-l-mtu-gold-400',
      };
    case 'Devamsız':
      return {
        label: 'Başarısız',
        description: 'Devamsızlık limitini aştınız! Bu dersten kaldınız.',
        color: 'text-mtu-orange-700 dark:text-mtu-orange-400',
        bgColor: 'bg-mtu-orange-100/60 dark:bg-mtu-orange-500/15',
        borderColor: 'border-mtu-orange-400 dark:border-mtu-orange-500/40',
        cardBorderColor: 'border-l-mtu-orange-500',
      };
    default:
      return {
        label: status || 'Bilinmiyor',
        description: '',
        color: 'text-mtu-gray-600 dark:text-mtu-gray-400',
        bgColor: 'bg-mtu-gray-100 dark:bg-mtu-gray-500/20',
        borderColor: 'border-mtu-gray-300 dark:border-mtu-gray-500/30',
        cardBorderColor: 'border-l-mtu-gray-300',
      };
  }
}
