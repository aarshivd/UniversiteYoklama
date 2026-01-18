'use client';

// ═══════════════════════════════════════════════════════════════════════════════
// GLOBAL REPORTS PAGE
// University-wide reports for AlfaAdmin
// ═══════════════════════════════════════════════════════════════════════════════

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { FileBarChart, RefreshCw, Download, Building, Users, BookOpen, AlertTriangle, TrendingUp, Filter, X } from 'lucide-react';
import { alfaAdminApi } from '@/services/api';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';
import { GlassCard } from '@/components/molecules/GlassCard';
import { StatCard } from '@/components/molecules/StatCard';
import { Select } from '@/components/atoms/Select';
import { ProgressRing } from '@/components/atoms/ProgressRing';
import { Badge } from '@/components/atoms/Badge';
import { toast } from '@/components/molecules/Toast';

import { useGlobalReports } from './hooks/useGlobalReports';
import { defaultFilters, type ReportFilters, CHART_COLORS } from './types';

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function GlobalReports() {
  const [filters, setFilters] = useState<ReportFilters>(defaultFilters);

  const { data: faculties } = useQuery({
    queryKey: ['alfaadmin', 'faculties'],
    queryFn: () => alfaAdminApi.getFaculties(),
    staleTime: 60000,
  });

  const { overview, faculties: facultiesReport, studentsAtRisk, courses, summaryStats, isLoading, refetch } = useGlobalReports({ filters });

  const facultyOptions = [
    { value: '', label: 'Tüm Fakülteler' },
    ...(faculties || []).map((f) => ({ value: f.id.toString(), label: f.name })),
  ];

  const handleExport = (format: string) => {
    toast.success(`${format.toUpperCase()} raporu hazırlanıyor...`);
  };

  const getAttendanceColor = (rate: number) => {
    if (rate >= 85) return '#22c55e';
    if (rate >= 70) return '#f59e0b';
    return '#ef4444';
  };

  if (isLoading && !overview) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-400">Raporlar yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="space-y-6">
      {/* Header */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <FileBarChart className="w-7 h-7 text-mtu-turquoise-400" />
            Üniversite Raporları
          </h1>
          <p className="text-mtu-gray-400 mt-1">Üniversite geneli performans analizi</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => refetch()} disabled={isLoading} className="border-white/20 text-white hover:bg-white/10">
            <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Yenile
          </Button>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard title="Fakülteler" value={summaryStats.totalFaculties} icon={<Building className="w-5 h-5" />} iconBgColor="bg-mtu-turquoise-500/20" iconColor="text-mtu-turquoise-400" />
        <StatCard title="Bölümler" value={summaryStats.totalDepartments} icon={<Building className="w-5 h-5" />} iconBgColor="bg-blue-500/20" iconColor="text-blue-400" />
        <StatCard title="Öğrenciler" value={summaryStats.totalStudents} icon={<Users className="w-5 h-5" />} iconBgColor="bg-green-500/20" iconColor="text-green-400" />
        <StatCard title="Dersler" value={summaryStats.totalCourses} icon={<BookOpen className="w-5 h-5" />} iconBgColor="bg-purple-500/20" iconColor="text-purple-400" />
        <StatCard title="Katılım" value={`%${summaryStats.overallAttendanceRate.toFixed(1)}`} icon={<TrendingUp className="w-5 h-5" />} iconBgColor="bg-yellow-500/20" iconColor="text-yellow-400" />
        <StatCard title="Riskli" value={summaryStats.totalStudentsAtRisk} icon={<AlertTriangle className="w-5 h-5" />} iconBgColor="bg-red-500/20" iconColor="text-red-400" />
      </motion.div>

      {/* Filters & Export */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard variant="light" padding="md" className="lg:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-mtu-turquoise-400" />
            <span className="text-sm font-medium text-white">Filtreler</span>
            {filters.facultyId && (
              <Button variant="ghost" size="sm" onClick={() => setFilters(defaultFilters)} className="ml-auto text-mtu-gray-400 hover:text-white">
                <X className="w-4 h-4 mr-1" />Temizle
              </Button>
            )}
          </div>
          <Select value={filters.facultyId?.toString() || ''} onChange={(val) => setFilters({ ...filters, facultyId: val ? parseInt(val, 10) : undefined })} options={facultyOptions} />
        </GlassCard>

        <GlassCard variant="light" padding="md">
          <div className="flex items-center gap-3 mb-4">
            <Download className="w-4 h-4 text-mtu-turquoise-400" />
            <span className="text-sm font-medium text-white">Dışa Aktar</span>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => handleExport('pdf')} className="flex-1">PDF</Button>
            <Button variant="outline" size="sm" onClick={() => handleExport('excel')} className="flex-1">Excel</Button>
            <Button variant="outline" size="sm" onClick={() => handleExport('csv')} className="flex-1">CSV</Button>
          </div>
        </GlassCard>
      </motion.div>

      {/* Faculty Comparison */}
      <motion.div variants={itemVariants}>
        <GlassCard variant="solid" padding="md">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-blue-500/20">
              <Building className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold">Fakülte Karşılaştırması</h3>
              <p className="text-sm text-mtu-gray-400">{facultiesReport.length} fakülte</p>
            </div>
          </div>
          <div className="space-y-4">
            {facultiesReport.map((faculty, index) => (
              <motion.div key={faculty.facultyId} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * 0.05 }}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-white font-medium truncate max-w-[200px]">{faculty.facultyName}</span>
                  <div className="flex items-center gap-3 text-xs text-mtu-gray-400">
                    <span>{faculty.studentCount} öğrenci</span>
                    <span className="font-medium text-white">%{faculty.attendanceRate.toFixed(1)}</span>
                  </div>
                </div>
                <div className="relative h-6 bg-white/5 rounded-lg overflow-hidden">
                  <motion.div className="absolute inset-y-0 left-0 rounded-lg" style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }} initial={{ width: 0 }} animate={{ width: `${faculty.attendanceRate}%` }} transition={{ duration: 0.5, delay: index * 0.05 }} />
                  {faculty.studentsAtRisk > 0 && <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-red-400">{faculty.studentsAtRisk} riskli</span>}
                </div>
              </motion.div>
            ))}
          </div>
        </GlassCard>
      </motion.div>

      {/* Risk Analysis */}
      {studentsAtRisk.length > 0 && (
        <motion.div variants={itemVariants}>
          <GlassCard variant="solid" padding="md">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-red-500/20">
                <AlertTriangle className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h3 className="text-white font-semibold">Riskli Öğrenciler</h3>
                <p className="text-sm text-mtu-gray-400">{studentsAtRisk.length} öğrenci dikkat gerektiriyor</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left py-2 px-3 text-sm text-mtu-gray-400">Öğrenci</th>
                    <th className="text-left py-2 px-3 text-sm text-mtu-gray-400">Ders</th>
                    <th className="text-left py-2 px-3 text-sm text-mtu-gray-400">Bölüm</th>
                    <th className="text-center py-2 px-3 text-sm text-mtu-gray-400">Katılım</th>
                  </tr>
                </thead>
                <tbody>
                  {studentsAtRisk.slice(0, 10).map((student) => (
                    <tr key={`${student.studentId}-${student.courseId}`} className="border-b border-white/5">
                      <td className="py-3 px-3">
                        <p className="text-white">{student.studentName}</p>
                        <p className="text-xs text-mtu-gray-500">{student.studentNumber}</p>
                      </td>
                      <td className="py-3 px-3">
                        <p className="text-white">{student.courseName}</p>
                        <Badge variant="default" size="sm">{student.courseCode}</Badge>
                      </td>
                      <td className="py-3 px-3 text-mtu-gray-300">{student.departmentName}</td>
                      <td className="py-3 px-3">
                        <div className="flex justify-center">
                          <ProgressRing value={student.attendanceRate} size={36} strokeWidth={3} color={getAttendanceColor(student.attendanceRate)} showLabel />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        </motion.div>
      )}
    </motion.div>
  );
}
