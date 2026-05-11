
import { QueryClient, QueryCache, MutationCache } from '@tanstack/react-query';
import { handleApiError } from '@/utils/errorHandler';


export const queryKeys = {
  auth: {
    all: ['auth'] as const,
    me: () => ['auth', 'me'] as const,
  },

  dashboard: {
    all: ['dashboard'] as const,
    student: (id: number) => ['dashboard', 'student', id] as const,
    teacher: (id: number) => ['dashboard', 'teacher', id] as const,
    admin: (id: number) => ['dashboard', 'admin', id] as const,
    superAdmin: (id: number) => ['dashboard', 'superAdmin', id] as const,
    alfaAdmin: () => ['dashboard', 'alfaAdmin'] as const,
  },

  courses: {
    all: ['courses'] as const,
    list: () => ['courses', 'list'] as const,
    detail: (id: number) => ['courses', 'detail', id] as const,
    students: (courseId: number) => ['courses', courseId, 'students'] as const,
    byTeacher: (teacherId: number) => ['courses', 'byTeacher', teacherId] as const,
    byStudent: (studentId: number) => ['courses', 'byStudent', studentId] as const,
  },

  attendance: {
    all: ['attendance'] as const,
    session: (sessionId: number) => ['attendance', 'session', sessionId] as const,
    records: (courseId: number) => ['attendance', 'records', courseId] as const,
    studentRecords: (studentId: number) => ['attendance', 'student', studentId] as const,
    active: () => ['attendance', 'active'] as const,
  },

  users: {
    all: ['users'] as const,
    list: (role?: string) => ['users', 'list', role] as const,
    detail: (id: number) => ['users', 'detail', id] as const,
    students: () => ['users', 'students'] as const,
    teachers: () => ['users', 'teachers'] as const,
    admins: () => ['users', 'admins'] as const,
  },

  faculties: {
    all: ['faculties'] as const,
    list: () => ['faculties', 'list'] as const,
    detail: (id: number) => ['faculties', 'detail', id] as const,
  },

  departments: {
    all: ['departments'] as const,
    list: () => ['departments', 'list'] as const,
    detail: (id: number) => ['departments', 'detail', id] as const,
    byFaculty: (facultyId: number) => ['departments', 'byFaculty', facultyId] as const,
  },

  excuses: {
    all: ['excuses'] as const,
    list: () => ['excuses', 'list'] as const,
    detail: (id: number) => ['excuses', 'detail', id] as const,
    pending: () => ['excuses', 'pending'] as const,
    byStudent: (studentId: number) => ['excuses', 'byStudent', studentId] as const,
    byTeacher: (teacherId: number) => ['excuses', 'byTeacher', teacherId] as const,
  },

  deviceRequests: {
    all: ['deviceRequests'] as const,
    list: () => ['deviceRequests', 'list'] as const,
    pending: () => ['deviceRequests', 'pending'] as const,
  },

  reports: {
    all: ['reports'] as const,
    attendance: (params?: object) => ['reports', 'attendance', params] as const,
    absences: (params?: object) => ['reports', 'absences', params] as const,
  },

  schedules: {
    all: ['schedules'] as const,
    today: () => ['schedules', 'today'] as const,
    week: () => ['schedules', 'week'] as const,
    byCourse: (courseId: number) => ['schedules', 'course', courseId] as const,
  },

  notifications: {
    all: ['notifications'] as const,
    unread: () => ['notifications', 'unread'] as const,
  },
} as const;



export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 5 * 60 * 1000,

        gcTime: 30 * 60 * 1000,

        retry: (failureCount, error: any) => {
          const status = error?.response?.status;
          if (status && status >= 400 && status < 500) {
            return false;
          }
          return failureCount < 3;
        },
        retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),

        refetchOnWindowFocus: import.meta.env.PROD,
        refetchOnReconnect: true,

        networkMode: 'offlineFirst',
      },
      mutations: {
        retry: false,
        networkMode: 'offlineFirst',
      },
    },
    queryCache: new QueryCache({
      onError: (error) => {
        handleApiError(error, { showToast: true });
      },
    }),
    mutationCache: new MutationCache({
      onError: (error) => {
        handleApiError(error, { showToast: true });
      },
    }),
  });
}

export const queryClient = createQueryClient();

export default queryClient;

