// MyCourses Page Types

export type CourseStatus = 'Excellent' | 'Good' | 'Warning' | 'Critical';
export type FilterStatus = 'all' | 'active' | 'at-risk';

export interface StudentCourse {
  courseId: number;
  courseCode: string;
  courseName: string;
  courseType: string;
  teacherId: number;
  teacherName: string;
  departmentName?: string;
  totalSessions: number;
  attendedSessions: number;
  missedSessions: number;
  attendanceRate: number;
  status: CourseStatus;
  theoreticalAbsenceLimit: number | null;
  practicalAbsenceLimit: number | null;
  theoreticalAbsences: number;
  practicalAbsences: number;
  schedule?: CourseScheduleItem[];
}

export interface CourseScheduleItem {
  dayOfWeek: number;
  dayName: string;
  startTime: string;
  endTime: string;
  classroomName: string;
  sessionType: string;
}

export interface CourseDetailData extends StudentCourse {
  enrollmentDate?: string;
  lastAttendance?: string;
  upcomingSessions?: number;
}
