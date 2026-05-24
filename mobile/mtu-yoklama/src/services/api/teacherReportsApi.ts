import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  TeacherCourseReport,
  TeacherRiskSummary,
  TeacherRiskStudent,
  TeacherCourseOverview,
  TeacherCourseSessionReport,
  SessionReport,
  ReportFilter,
} from '@/types/teacher.types';

// Backend RiskSummaryDto şekli mobile beklediğinden farklı.
// criticalRiskCount/highRiskCount + courseRisks[].riskStudents[] olarak gelir.
// Burada normalize ediyoruz.
interface BackendRiskStudent {
  studentId: number;
  studentName?: string;
  studentNumber?: string;
  theoreticalAbsences?: number;
  practicalAbsences?: number;
  theoreticalRiskLevel?: string;
  practicalRiskLevel?: string;
  overallRiskLevel?: string;
  attendanceRate?: number;
}
interface BackendCourseRisk {
  courseId: number;
  courseCode?: string;
  courseName?: string;
  theoreticalAbsenceLimit?: number | null;
  practicalAbsenceLimit?: number | null;
  riskStudents?: BackendRiskStudent[];
}
interface BackendRiskSummary {
  teacherId?: number;
  totalCourses?: number;
  totalStudents?: number;
  totalRiskStudents?: number;
  criticalRiskCount?: number;
  highRiskCount?: number;
  courseRisks?: BackendCourseRisk[];
  // Mobile-side aliases (backwards-compat fallbacks)
  criticalCount?: number;
  warningCount?: number;
  totalAtRisk?: number;
  riskyStudents?: TeacherRiskStudent[];
}

function normalizeRiskSummary(raw: BackendRiskSummary | null | undefined): TeacherRiskSummary {
  if (!raw) {
    return { totalAtRisk: 0, criticalCount: 0, warningCount: 0, riskyStudents: [], riskyCoursesCount: 0 };
  }

  // Backend yeni şema: courseRisks[] altında riskStudents var.
  const flat: TeacherRiskStudent[] = [];
  let criticalCount = raw.criticalRiskCount ?? raw.criticalCount ?? 0;
  let warningCount = raw.highRiskCount ?? raw.warningCount ?? 0;

  if (raw.courseRisks && raw.courseRisks.length > 0) {
    let computedCritical = 0;
    let computedWarning = 0;
    for (const cr of raw.courseRisks) {
      const limit =
        (cr.theoreticalAbsenceLimit ?? 0) > 0
          ? cr.theoreticalAbsenceLimit ?? 0
          : (cr.practicalAbsenceLimit ?? 0);
      for (const rs of cr.riskStudents ?? []) {
        const overall = rs.overallRiskLevel ?? rs.theoreticalRiskLevel ?? rs.practicalRiskLevel ?? 'Güvenli';
        const level: 'Critical' | 'Warning' | null =
          overall === 'Kritik' || overall === 'Aştı' || overall === 'Critical' || overall === 'Exceeded' ? 'Critical'
          : overall === 'Warning' ? 'Warning'
          : null;
        if (!level) continue;
        if (level === 'Critical') computedCritical++;
        else computedWarning++;
        const absences = Math.max(rs.theoreticalAbsences ?? 0, rs.practicalAbsences ?? 0);
        flat.push({
          studentId: rs.studentId,
          studentNumber: rs.studentNumber ?? '',
          fullName: rs.studentName ?? '',
          courseId: cr.courseId,
          courseCode: cr.courseCode ?? '',
          courseName: cr.courseName ?? '',
          riskLevel: level,
          attendanceRate: rs.attendanceRate ?? 0,
          currentAbsences: absences,
          absenceLimit: limit,
          remainingAbsences: Math.max(0, limit - absences),
        });
      }
    }
    // Backend sayıları yoksa veya 0 ise hesapladığımızı kullan.
    if (criticalCount === 0) criticalCount = computedCritical;
    if (warningCount === 0) warningCount = computedWarning;
  } else if (raw.riskyStudents) {
    flat.push(...raw.riskyStudents);
  }

  const totalAtRisk = raw.totalAtRisk ?? raw.totalRiskStudents ?? (criticalCount + warningCount);
  return {
    totalAtRisk,
    criticalCount,
    warningCount,
    riskyStudents: flat,
    riskyCoursesCount: raw.courseRisks?.length ?? 0,
  };
}

// Backend ReportFilterDto sadece startDate/endDate/semesterId destekler.
// Mobile `period` send ederse backend yok sayar → tarih filtresiz tüm
// zamanın oturumları → küçük gerçek katılım / büyük payda → ~%0.
// Web'in yaptığı gibi client-side period → tarih dönüşümü yapıyoruz.
function periodToRange(period?: string): { startDate?: string; endDate?: string } {
  if (!period) return {};
  const now = new Date();
  const fmt = (d: Date) => d.toISOString().split('T')[0];
  switch (period) {
    case 'week': {
      const weekAgo = new Date(now);
      weekAgo.setDate(weekAgo.getDate() - 7);
      return { startDate: fmt(weekAgo), endDate: fmt(now) };
    }
    case 'month': {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      return { startDate: fmt(monthStart), endDate: fmt(now) };
    }
    // 'semester' → tarih gönderme; backend semesterId'ye veya semester defaults'una göre filtreler
    default:
      return {};
  }
}

function filterToQuery(filter?: ReportFilter): string {
  if (!filter) return '';
  const qs = new URLSearchParams();
  // 'semester' için semesterId zorunlu değilse de önemli — gönder.
  if (filter.semesterId) qs.append('semesterId', String(filter.semesterId));
  if (filter.courseId) qs.append('courseId', String(filter.courseId));
  // period -> startDate/endDate
  const range = periodToRange(filter.period);
  if (range.startDate) qs.append('startDate', range.startDate);
  if (range.endDate) qs.append('endDate', range.endDate);
  const s = qs.toString();
  return s ? `?${s}` : '';
}

export const teacherReportsApi = {
  async getAllCoursesReport(
    teacherId: number,
    filter?: ReportFilter,
  ): Promise<TeacherCourseReport[]> {
    // Backend CourseAttendanceReportDto field adları mobile'dan farklı:
    //   totalStudents          → enrolledStudents
    //   averageAttendanceRate  → attendanceRate
    //   studentsAtRisk         → atRiskCount
    //   theoreticalRiskCount + practicalRiskCount → criticalCount (toplam)
    const { data } = await apiClient.get<ApiResponse<any[]>>(
      `/reports/teacher/${teacherId}/all-courses${filterToQuery(filter)}`,
    );
    const raw = data.data ?? [];
    return raw.map((r) => ({
      courseId: r.courseId,
      courseCode: r.courseCode ?? '',
      courseName: r.courseName ?? '',
      totalSessions: r.totalSessions ?? 0,
      enrolledStudents: r.enrolledStudents ?? r.totalStudents ?? 0,
      presentAvg: r.presentAvg ?? 0,
      absentAvg: r.absentAvg ?? 0,
      attendanceRate: r.attendanceRate ?? r.averageAttendanceRate ?? 0,
      atRiskCount: r.atRiskCount ?? r.studentsAtRisk ?? 0,
      criticalCount: r.criticalCount
        ?? ((r.theoreticalRiskCount ?? 0) + (r.practicalRiskCount ?? 0)),
      monthlyTrend: r.monthlyTrend ?? [],
    })) as TeacherCourseReport[];
  },

  async getRiskSummary(
    teacherId: number,
    filter?: ReportFilter,
  ): Promise<TeacherRiskSummary> {
    const { data } = await apiClient.get<ApiResponse<BackendRiskSummary>>(
      `/reports/teacher/${teacherId}/risk-summary${filterToQuery(filter)}`,
    );
    return normalizeRiskSummary(data.data);
  },

  async getCoursesOverview(teacherId: number): Promise<TeacherCourseOverview[]> {
    const { data } = await apiClient.get<ApiResponse<TeacherCourseOverview[]>>(
      `/reports/teacher/${teacherId}/courses-overview`,
    );
    return data.data ?? [];
  },

  async getCourseSessions(
    teacherId: number,
    courseId: number,
  ): Promise<TeacherCourseSessionReport[]> {
    const { data } = await apiClient.get<ApiResponse<TeacherCourseSessionReport[]>>(
      `/reports/teacher/${teacherId}/course/${courseId}/sessions`,
    );
    return data.data ?? [];
  },

  async getSessionReport(sessionId: number): Promise<SessionReport> {
    const { data } = await apiClient.get<ApiResponse<SessionReport>>(
      `/reports/session/${sessionId}/detailed`,
    );
    return data.data!;
  },
};

export default teacherReportsApi;
