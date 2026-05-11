
export { default as apiClient } from './apiClient';

export { authApi } from './authApi';

export { attendanceApi } from './attendanceApi';
export { coursesApi } from './coursesApi';
export { dashboardApi } from './dashboardApi';
export { excusesApi } from './excusesApi';
export { reportsApi } from './reportsApi';
export { scheduleApi } from './scheduleApi';
export { usersApi } from './usersApi';

export { classroomsApi } from './classroomsApi';
export { departmentsApi } from './departmentsApi';
export { facultiesApi } from './facultiesApi';
export { fileUploadApi } from './fileUploadApi';

export { devicesApi } from './devicesApi';

export { absenceLimitsApi } from './absenceLimitsApi';
export { roleManagementApi } from './roleManagementApi';
export { superAdminApi } from './superAdminApi';
export { alfaAdminApi } from './alfaAdminApi';

export { semestersApi } from './semestersApi';

export { examApi } from './examApi';

export { sessionOverridesApi } from './sessionOverridesApi';

export { systemSettingsApi } from './systemSettingsApi';

export { auditLogsApi } from './auditLogsApi';

export { webAuthnApi } from './webAuthnApi';


import { authApi } from './authApi';
import { attendanceApi } from './attendanceApi';
import { coursesApi } from './coursesApi';
import { dashboardApi } from './dashboardApi';
import { excusesApi } from './excusesApi';
import { reportsApi } from './reportsApi';
import { scheduleApi } from './scheduleApi';
import { usersApi } from './usersApi';
import { classroomsApi } from './classroomsApi';
import { departmentsApi } from './departmentsApi';
import { facultiesApi } from './facultiesApi';
import { fileUploadApi } from './fileUploadApi';
import { devicesApi } from './devicesApi';
import { absenceLimitsApi } from './absenceLimitsApi';
import { roleManagementApi } from './roleManagementApi';
import { superAdminApi } from './superAdminApi';
import { alfaAdminApi } from './alfaAdminApi';
import { semestersApi } from './semestersApi';
import { examApi } from './examApi';
import { sessionOverridesApi } from './sessionOverridesApi';
import { auditLogsApi } from './auditLogsApi';
import { webAuthnApi } from './webAuthnApi';

const api = {
  auth: authApi,
  attendance: attendanceApi,
  courses: coursesApi,
  dashboard: dashboardApi,
  excuses: excusesApi,
  reports: reportsApi,
  schedule: scheduleApi,
  users: usersApi,
  classrooms: classroomsApi,
  departments: departmentsApi,
  faculties: facultiesApi,
  fileUpload: fileUploadApi,
  devices: devicesApi,
  absenceLimits: absenceLimitsApi,
  roleManagement: roleManagementApi,
  superAdmin: superAdminApi,
  alfaAdmin: alfaAdminApi,
  semesters: semestersApi,
  exams: examApi,
  sessionOverrides: sessionOverridesApi,
  auditLogs: auditLogsApi,
  webAuthn: webAuthnApi,
};

export default api;

