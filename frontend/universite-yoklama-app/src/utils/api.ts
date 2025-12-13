import axios from 'axios';
import type { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import type {
  AuthResponse,
  LoginData,
  RegisterData,
  ForgotPasswordData,
  User,
  Faculty,
  Department,
  Course,
  Classroom,
  ClassroomFormData,
  AttendanceSession,
  AttendanceRecord,
  Excuse,
  CreateExcuseDTO,
  ExpandedSession,
  ApiResponse,
  BulkAssignResult,
  CreateCourseData,
  CreateSingleSessionData,
  FileUploadResponseDto,
  LocationData,
  SessionTemplate,
  SingleSession,
} from '@/types';

// =============================================
// API YAPILANDIRMASI
// =============================================

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5053/api';

// Axios instance oluştur
export const api: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor - Token ekle
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Response interceptor - Error handling
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('user');
      
      // Redirect to login if not already there
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// =============================================
// YARDIMCI FONKSİYONLAR
// =============================================

const handleApiError = (error: unknown): never => {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.message || error.message;
    throw new Error(message);
  }
  throw error;
};

// =============================================
// FAKÜLTELER API
// =============================================

export const facultiesAPI = {
  getAll: async (): Promise<Faculty[]> => {
    try {
      const response = await api.get<ApiResponse<Faculty[]>>('/faculties');
      return response.data.data || [];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: number): Promise<Faculty> => {
    try {
      const response = await api.get<ApiResponse<Faculty>>(`/faculties/${id}`);
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getFacultyWithDepartments: async (id: number): Promise<Faculty> => {
    try {
      const response = await api.get<ApiResponse<Faculty>>(`/faculties/${id}/with-departments`);
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getFacultyDepartments: async (facultyId: number): Promise<Department[]> => {
    try {
      const response = await api.get<ApiResponse<Department[]>>(`/faculties/${facultyId}/departments`);
      return response.data.data || [];
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (data: Partial<Faculty>): Promise<ApiResponse<Faculty>> => {
    try {
      const response = await api.post<ApiResponse<Faculty>>('/faculties', data);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: number, data: Partial<Faculty>): Promise<ApiResponse<Faculty>> => {
    try {
      const response = await api.put<ApiResponse<Faculty>>(`/faculties/${id}`, data);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: number): Promise<ApiResponse<void>> => {
    try {
      const response = await api.delete<ApiResponse<void>>(`/faculties/${id}`);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },
};

// =============================================
// BÖLÜMLER API
// =============================================

export const departmentsAPI = {
  getAll: async (): Promise<Department[]> => {
    try {
      const response = await api.get<ApiResponse<Department[]>>('/departments');
      return response.data.data || [];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: number): Promise<Department> => {
    try {
      const response = await api.get<ApiResponse<Department>>(`/departments/${id}`);
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (data: Partial<Department>): Promise<ApiResponse<Department>> => {
    try {
      const response = await api.post<ApiResponse<Department>>('/departments', data);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: number, data: Partial<Department>): Promise<ApiResponse<Department>> => {
    try {
      const response = await api.put<ApiResponse<Department>>(`/departments/${id}`, data);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: number): Promise<ApiResponse<void>> => {
    try {
      const response = await api.delete<ApiResponse<void>>(`/departments/${id}`);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },
};

// =============================================
// KİMLİK DOĞRULAMA API
// =============================================

export const authAPI = {
  login: async (data: LoginData): Promise<AuthResponse> => {
    try {
      const response = await api.post<ApiResponse<AuthResponse>>('/auth/login', data);
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  sendRegistrationCode: async (data: Partial<RegisterData>): Promise<ApiResponse<void>> => {
    try {
      const response = await api.post<ApiResponse<void>>('/auth/register/send-code', data);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  verifyEmailAndRegister: async (data: RegisterData & { code: string }): Promise<AuthResponse> => {
    try {
      const response = await api.post<ApiResponse<AuthResponse>>('/auth/register/verify', data);
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  forgotPassword: async (data: ForgotPasswordData): Promise<ApiResponse<void>> => {
    try {
      const response = await api.post<ApiResponse<void>>('/auth/password/forgot', data);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  verifyResetCode: async (data: { email: string; code: string }): Promise<ApiResponse<void>> => {
    try {
      const response = await api.post<ApiResponse<void>>('/auth/password/verify-code', data);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  resetPassword: async (data: { email: string; code: string; newPassword: string }): Promise<ApiResponse<void>> => {
    try {
      const response = await api.post<ApiResponse<void>>('/auth/password/reset', data);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },
};

// =============================================
// KULLANICILAR API
// =============================================

export const usersAPI = {
  getAll: async (): Promise<User[]> => {
    try {
      const response = await api.get<ApiResponse<User[]>>('/users');
      return response.data.data || [];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getTeachers: async (): Promise<User[]> => {
    try {
      const response = await api.get<ApiResponse<User[]>>('/users/teachers');
      return response.data.data || [];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getStudents: async (): Promise<User[]> => {
    try {
      const response = await api.get<ApiResponse<User[]>>('/users/students');
      return response.data.data || [];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getAdmins: async (): Promise<User[]> => {
    try {
      const response = await api.get<ApiResponse<User[]>>('/users/admins');
      return response.data.data || [];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getById: async (id: number): Promise<User> => {
    try {
      const response = await api.get<ApiResponse<User>>(`/users/${id}`);
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (data: Partial<User>): Promise<ApiResponse<User>> => {
    try {
      const response = await api.post<ApiResponse<User>>('/users', data);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: number, data: Partial<User>): Promise<ApiResponse<User>> => {
    try {
      const response = await api.put<ApiResponse<User>>(`/users/${id}`, data);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: number): Promise<ApiResponse<void>> => {
    try {
      const response = await api.delete<ApiResponse<void>>(`/users/${id}`);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getByDepartment: async (departmentId: number): Promise<User[]> => {
    try {
      const response = await api.get<ApiResponse<User[]>>(`/users/department/${departmentId}`);
      return response.data.data || [];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getTeachersByDepartment: async (departmentId: number): Promise<User[]> => {
    try {
      const response = await api.get<ApiResponse<User[]>>(`/users/teachers/department/${departmentId}`);
      return response.data.data || [];
    } catch (error) {
      return handleApiError(error);
    }
  },

  getStudentsByDepartment: async (departmentId: number): Promise<User[]> => {
    try {
      const response = await api.get<ApiResponse<User[]>>(`/users/students/department/${departmentId}`);
      return response.data.data || [];
    } catch (error) {
      return handleApiError(error);
    }
  },

  searchStudents: async (searchTerm?: string): Promise<User[]> => {
    try {
      const response = await api.get<ApiResponse<User[]>>(
        `/users/search-students?searchTerm=${searchTerm || ''}`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error searching students:', error);
      return [];
    }
  },
};

// =============================================
// DERSLER API
// =============================================

export const coursesAPI = {
  getAll: async (): Promise<Course[]> => {
    try {
      const response = await api.get<ApiResponse<Course[]>>('/courses');
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching courses:', error);
      return [];
    }
  },

  getById: async (id: number): Promise<Course> => {
    try {
      const response = await api.get<ApiResponse<Course>>(`/courses/${id}`);
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getTeacherCourses: async (teacherId: number): Promise<Course[]> => {
    try {
      const response = await api.get<ApiResponse<Course[]>>(`/courses/teacher/${teacherId}`);
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching teacher courses:', error);
      return [];
    }
  },

  getStudentCourses: async (studentId: number): Promise<Course[]> => {
    try {
      const response = await api.get<ApiResponse<Course[]>>(`/courses/student/${studentId}`);
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching student courses:', error);
      return [];
    }
  },

  create: async (courseData: CreateCourseData): Promise<Course> => {
    try {
      const response = await api.post<ApiResponse<Course>>('/courses', courseData);
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (courseId: number, courseData: Partial<CreateCourseData>): Promise<Course> => {
    try {
      const response = await api.put<ApiResponse<Course>>(`/courses/${courseId}`, courseData);
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: number): Promise<ApiResponse<void>> => {
    try {
      const response = await api.delete<ApiResponse<void>>(`/courses/${id}`);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  assignStudent: async (payload: { StudentId: number; CourseId: number }): Promise<ApiResponse<void>> => {
    try {
      const response = await api.post<ApiResponse<void>>('/courses/assign-student', payload);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  removeStudent: async (courseId: number, studentId: number): Promise<ApiResponse<void>> => {
    try {
      const response = await api.delete<ApiResponse<void>>(
        `/courses/${courseId}/students/${studentId}`
      );
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getCourseStudents: async (courseId: number): Promise<User[]> => {
    try {
      const response = await api.get<ApiResponse<User[]>>(`/courses/${courseId}/students`);
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching course students:', error);
      return [];
    }
  },

  bulkAssignStudents: async (
    courseId: number,
    file: File
  ): Promise<BulkAssignResult> => {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await api.post<ApiResponse<BulkAssignResult>>(
        `/courses/${courseId}/bulk-assign`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  addSingleSession: async (
    courseId: number,
    sessionData: CreateSingleSessionData
  ): Promise<SingleSession> => {
    try {
      const response = await api.post<ApiResponse<SingleSession>>(
        `/courses/${courseId}/single-sessions`,
        sessionData
      );
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  deleteSingleSession: async (courseId: number, sessionId: number): Promise<ApiResponse<void>> => {
    try {
      const response = await api.delete<ApiResponse<void>>(
        `/courses/${courseId}/single-sessions/${sessionId}`
      );
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getCourseSessions: async (courseId: number): Promise<{
    sessionTemplates: SessionTemplate[];
    singleSessions: SingleSession[];
  }> => {
    try {
      const response = await api.get<
        ApiResponse<{
          sessionTemplates: SessionTemplate[];
          singleSessions: SingleSession[];
        }>
      >(`/courses/${courseId}/sessions`);
      return response.data.data || { sessionTemplates: [], singleSessions: [] };
    } catch (error) {
      console.error('Error fetching course sessions:', error);
      return { sessionTemplates: [], singleSessions: [] };
    }
  },
};

// =============================================
// SINIFLAR API
// =============================================

export const classroomsAPI = {
  getAll: async (): Promise<Classroom[]> => {
    try {
      const response = await api.get<ApiResponse<Classroom[]>>('/classrooms');
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching classrooms:', error);
      return [];
    }
  },

  getById: async (id: number): Promise<Classroom> => {
    try {
      const response = await api.get<ApiResponse<Classroom>>(`/classrooms/${id}`);
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  create: async (data: ClassroomFormData): Promise<Classroom> => {
    try {
      const response = await api.post<ApiResponse<Classroom>>('/classrooms', data);
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  update: async (id: number, data: ClassroomFormData): Promise<Classroom> => {
    try {
      const response = await api.put<ApiResponse<Classroom>>(`/classrooms/${id}`, data);
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  delete: async (id: number): Promise<ApiResponse<void>> => {
    try {
      const response = await api.delete<ApiResponse<void>>(`/classrooms/${id}`);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },
};

// =============================================
// YOKLAMA API
// =============================================

export const attendanceAPI = {
  startSession: async (data: {
    courseId: number;
    classroomId: number;
    validityDurationMinutes: number;
  }): Promise<AttendanceSession> => {
    try {
      const response = await api.post<ApiResponse<AttendanceSession>>(
        '/attendance/start-session',
        data
      );
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  endSession: async (sessionId: number): Promise<ApiResponse<void>> => {
    try {
      const response = await api.post<ApiResponse<void>>(
        `/attendance/end-session/${sessionId}`
      );
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getActiveSession: async (courseId: number): Promise<AttendanceSession | null> => {
    try {
      const response = await api.get<ApiResponse<AttendanceSession>>(
        `/attendance/active-session/${courseId}`
      );
      return response.data.data || null;
    } catch (error) {
      console.error('Error fetching active session:', error);
      return null;
    }
  },

  getActiveSessions: async (): Promise<AttendanceSession[]> => {
    try {
      const response = await api.get<ApiResponse<AttendanceSession[]>>(
        '/attendance/active-sessions'
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching active sessions:', error);
      return [];
    }
  },

  checkIn: async (data: {
    sessionCode: string;
    studentId: number;
    location?: LocationData;
  }): Promise<ApiResponse<AttendanceRecord>> => {
    try {
      const response = await api.post<ApiResponse<AttendanceRecord>>(
        '/attendance/check-in',
        data
      );
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  checkInWithQR: async (data: {
    qrData: string;
    studentId: number;
    location?: LocationData;
  }): Promise<ApiResponse<AttendanceRecord>> => {
    try {
      const response = await api.post<ApiResponse<AttendanceRecord>>(
        '/attendance/check-in-qr',
        data
      );
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getSessionRecords: async (sessionId: number): Promise<AttendanceRecord[]> => {
    try {
      const response = await api.get<ApiResponse<AttendanceRecord[]>>(
        `/attendance/session/${sessionId}/records`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching session records:', error);
      return [];
    }
  },

  getStudentRecords: async (studentId: number): Promise<AttendanceRecord[]> => {
    try {
      const response = await api.get<ApiResponse<AttendanceRecord[]>>(
        `/attendance/student/${studentId}/records`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching student records:', error);
      return [];
    }
  },

  getTeacherSessions: async (teacherId: number): Promise<AttendanceSession[]> => {
    try {
      const response = await api.get<ApiResponse<AttendanceSession[]>>(
        `/attendance/teacher/${teacherId}/sessions`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching teacher sessions:', error);
      return [];
    }
  },

  updateAttendanceStatus: async (
    recordId: number,
    isPresent: boolean
  ): Promise<ApiResponse<AttendanceRecord>> => {
    try {
      const response = await api.put<ApiResponse<AttendanceRecord>>(
        `/attendance/records/${recordId}`,
        { isPresent }
      );
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  regenerateQR: async (sessionId: number): Promise<string> => {
    try {
      const response = await api.post<ApiResponse<{ qrCodeData: string }>>(
        `/attendance/session/${sessionId}/regenerate-qr`
      );
      return response.data.data?.qrCodeData || '';
    } catch (error) {
      return handleApiError(error);
    }
  },
};

// =============================================
// DASHBOARD API
// =============================================

interface DashboardStats {
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
  totalClassrooms: number;
  activeSessions: number;
  todayAttendance: number;
}

interface TodaySession {
  courseId: number;
  courseName: string;
  courseCode: string;
  classroomName: string;
  buildingName: string;
  startTime: string;
  endTime: string;
  sessionType: string;
  teacherName?: string;
  hasActiveSession: boolean;
}

export const dashboardAPI = {
  getAdminDashboard: async (): Promise<{
    statistics: DashboardStats;
    todaySessions: TodaySession[];
    recentActivities: { id: number; action: string; timestamp: string }[];
  }> => {
    try {
      const response = await api.get<
        ApiResponse<{
          statistics: DashboardStats;
          todaySessions: TodaySession[];
          recentActivities: { id: number; action: string; timestamp: string }[];
        }>
      >('/dashboard/admin');
      return (
        response.data.data || {
          statistics: {
            totalStudents: 0,
            totalTeachers: 0,
            totalCourses: 0,
            totalClassrooms: 0,
            activeSessions: 0,
            todayAttendance: 0,
          },
          todaySessions: [],
          recentActivities: [],
        }
      );
    } catch (error) {
      console.error('Error fetching admin dashboard:', error);
      throw error;
    }
  },

  getTeacherDashboard: async (
    teacherId: number
  ): Promise<{
    statistics: {
      totalCourses: number;
      totalStudents: number;
      activeSessions: number;
      todayClasses: number;
    };
    todaySessions: TodaySession[];
    recentAttendance: {
      sessionId: number;
      courseName: string;
      sessionDate: string;
      attendeeCount: number;
      totalStudents: number;
    }[];
  }> => {
    try {
      const response = await api.get(`/dashboard/teacher/${teacherId}`);
      return response.data.data;
    } catch (error) {
      console.error('Error fetching teacher dashboard:', error);
      throw error;
    }
  },

  getStudentDashboard: async (
    studentId: number
  ): Promise<{
    statistics: {
      totalCourses: number;
      attendanceRate: number;
      totalAttendance: number;
      upcomingClasses: number;
    };
    todaySchedule: TodaySession[];
    recentAttendance: {
      courseId: number;
      courseName: string;
      sessionDate: string;
      status: string;
    }[];
  }> => {
    try {
      const response = await api.get(`/dashboard/student/${studentId}`);
      return response.data.data;
    } catch (error) {
      console.error('Error fetching student dashboard:', error);
      throw error;
    }
  },

  getTodayTeacherSessions: async (teacherId: number): Promise<TodaySession[]> => {
    try {
      const response = await api.get<ApiResponse<TodaySession[]>>(
        `/dashboard/teacher/${teacherId}/today-sessions`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching today teacher sessions:', error);
      return [];
    }
  },

  getTodayStudentCourses: async (studentId: number): Promise<TodaySession[]> => {
    try {
      const response = await api.get<ApiResponse<TodaySession[]>>(
        `/dashboard/student/${studentId}/today-courses`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching today student courses:', error);
      return [];
    }
  },
};

// =============================================
// MAZERETLER API
// =============================================

interface ExcusableSession {
  attendanceRecordId: number;
  sessionId: number;
  sessionDate: string;
  courseId: number;
  courseName: string;
  courseCode: string;
  sessionType: string;
}

export const excusesAPI = {
  getExcusableSessions: async (studentId: number): Promise<ExcusableSession[]> => {
    try {
      const response = await api.get<ApiResponse<ExcusableSession[]>>(
        `/Excuses/excusable-sessions/${studentId}`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching excusable sessions:', error);
      throw error;
    }
  },

  createExcuse: async (excuseData: CreateExcuseDTO): Promise<ApiResponse<Excuse>> => {
    try {
      const response = await api.post<ApiResponse<Excuse>>('/Excuses', excuseData);
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getStudentExcuses: async (studentId: number): Promise<Excuse[]> => {
    try {
      const response = await api.get<ApiResponse<Excuse[]>>(
        `/Excuses/student/${studentId}`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching student excuses:', error);
      throw error;
    }
  },

  getAllExcuses: async (): Promise<Excuse[]> => {
    try {
      const response = await api.get<ApiResponse<Excuse[]>>('/Excuses');
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching all excuses:', error);
      throw error;
    }
  },

  getPendingExcuses: async (): Promise<Excuse[]> => {
    try {
      const response = await api.get<ApiResponse<Excuse[]>>('/Excuses/pending');
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching pending excuses:', error);
      throw error;
    }
  },

  reviewExcuse: async (
    excuseId: number,
    isApproved: boolean,
    adminResponse?: string
  ): Promise<ApiResponse<Excuse>> => {
    try {
      const response = await api.put<ApiResponse<Excuse>>(
        `/Excuses/${excuseId}/review`,
        {
          isApproved,
          adminResponse: adminResponse || null,
        }
      );
      return response.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  updateExcuseStatus: async (
    excuseId: number,
    status: 'Approved' | 'Rejected',
    adminResponse?: string
  ): Promise<ApiResponse<Excuse>> => {
    return excusesAPI.reviewExcuse(excuseId, status === 'Approved', adminResponse);
  },

  uploadExcuseFile: async (file: File): Promise<FileUploadResponseDto> => {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await api.post<ApiResponse<FileUploadResponseDto>>(
        '/FileUpload/excuse',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      return response.data.data!;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getFileDownloadUrl: (fileName: string): string => {
    const baseUrl = API_BASE_URL.replace('/api', '');
    return `${baseUrl}/${fileName}`;
  },
};

// =============================================
// PROGRAM API
// =============================================

export const scheduleAPI = {
  getTeacherSessions: async (
    teacherId: number,
    startDate?: string,
    endDate?: string
  ): Promise<ExpandedSession[]> => {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await api.get<ApiResponse<ExpandedSession[]>>(
        `/schedule/teacher/${teacherId}/sessions?${params.toString()}`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching teacher sessions:', error);
      return [];
    }
  },

  getStudentSessions: async (
    studentId: number,
    startDate?: string,
    endDate?: string
  ): Promise<ExpandedSession[]> => {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await api.get<ApiResponse<ExpandedSession[]>>(
        `/schedule/student/${studentId}/sessions?${params.toString()}`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching student sessions:', error);
      return [];
    }
  },

  getScheduleWithSessions: async (
    startDate?: string,
    endDate?: string
  ): Promise<ExpandedSession[]> => {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await api.get<ApiResponse<ExpandedSession[]>>(
        `/schedule/expanded?${params.toString()}`
      );
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching schedule with sessions:', error);
      return [];
    }
  },
};

// =============================================
// RAPORLAR API
// =============================================

interface ReportFilters {
  startDate?: string;
  endDate?: string;
  departmentId?: number;
  courseId?: number;
  studentId?: number;
}

export const reportsAPI = {
  getStudentReport: async (
    studentId: number,
    filters?: ReportFilters
  ): Promise<{
    student: User;
    courses: {
      courseId: number;
      courseName: string;
      courseCode: string;
      totalSessions: number;
      attendedSessions: number;
      attendanceRate: number;
      isAtRisk: boolean;
    }[];
    overallAttendance: number;
  }> => {
    try {
      const params = new URLSearchParams();
      if (filters?.startDate) params.append('startDate', filters.startDate);
      if (filters?.endDate) params.append('endDate', filters.endDate);

      const response = await api.get(
        `/reports/student/${studentId}?${params.toString()}`
      );
      return response.data.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getCourseReport: async (
    courseId: number,
    filters?: ReportFilters
  ): Promise<{
    course: Course;
    students: {
      studentId: number;
      studentName: string;
      studentNumber: string;
      totalSessions: number;
      attendedSessions: number;
      attendanceRate: number;
      isAtRisk: boolean;
    }[];
    averageAttendance: number;
    atRiskCount: number;
  }> => {
    try {
      const params = new URLSearchParams();
      if (filters?.startDate) params.append('startDate', filters.startDate);
      if (filters?.endDate) params.append('endDate', filters.endDate);

      const response = await api.get(
        `/reports/course/${courseId}?${params.toString()}`
      );
      return response.data.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getTeacherReport: async (
    teacherId: number,
    filters?: ReportFilters
  ): Promise<{
    teacher: User;
    courses: {
      courseId: number;
      courseName: string;
      courseCode: string;
      totalStudents: number;
      averageAttendance: number;
      atRiskStudents: number;
    }[];
    overallAverageAttendance: number;
    totalAtRiskStudents: number;
  }> => {
    try {
      const params = new URLSearchParams();
      if (filters?.startDate) params.append('startDate', filters.startDate);
      if (filters?.endDate) params.append('endDate', filters.endDate);

      const response = await api.get(
        `/reports/teacher/${teacherId}?${params.toString()}`
      );
      return response.data.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getDepartmentReport: async (
    departmentId: number,
    filters?: ReportFilters
  ): Promise<{
    department: Department;
    courses: {
      courseId: number;
      courseName: string;
      courseCode: string;
      teacherName: string;
      totalStudents: number;
      averageAttendance: number;
    }[];
    averageAttendance: number;
    totalAtRiskStudents: number;
  }> => {
    try {
      const params = new URLSearchParams();
      if (filters?.startDate) params.append('startDate', filters.startDate);
      if (filters?.endDate) params.append('endDate', filters.endDate);

      const response = await api.get(
        `/reports/department/${departmentId}?${params.toString()}`
      );
      return response.data.data;
    } catch (error) {
      return handleApiError(error);
    }
  },

  getAtRiskStudents: async (filters?: ReportFilters): Promise<
    {
      studentId: number;
      studentName: string;
      studentNumber: string;
      courseId: number;
      courseName: string;
      attendanceRate: number;
      remainingAbsences: number;
      riskLevel: 'low' | 'medium' | 'high';
    }[]
  > => {
    try {
      const params = new URLSearchParams();
      if (filters?.startDate) params.append('startDate', filters.startDate);
      if (filters?.endDate) params.append('endDate', filters.endDate);
      if (filters?.departmentId) params.append('departmentId', String(filters.departmentId));
      if (filters?.courseId) params.append('courseId', String(filters.courseId));

      const response = await api.get(`/reports/at-risk?${params.toString()}`);
      return response.data.data || [];
    } catch (error) {
      console.error('Error fetching at-risk students:', error);
      return [];
    }
  },
};

export default api;