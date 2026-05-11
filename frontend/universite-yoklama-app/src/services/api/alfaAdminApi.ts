import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  UniversityAttendanceOverview,
  FacultyAttendanceSummary,
  FacultyCourseAttendance,
  UserRoleDistribution,
  SuperAdminListItem,
  FacultyAdmin,
  FacultyTeacher,
  SystemStatistics,
} from '@/types/admin.types';
import type {
  Faculty,
  FacultyDetail,
  CreateFacultyDto,
  UpdateFacultyDto,
} from '@/types/faculty.types';
import type { UserListItem, UserFilter } from '@/types/user.types';
import type { StudentAtRiskDetail } from '@/types/report.types';


export const alfaAdminApi = {

  
  async getOverviewReport(): Promise<UniversityAttendanceOverview> {
    const { data } = await apiClient.get<ApiResponse<UniversityAttendanceOverview>>(
      '/alfaadmin/reports/overview'
    );
    return data.data!;
  },

  
  async getFacultiesReport(): Promise<FacultyAttendanceSummary[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyAttendanceSummary[]>>(
      '/alfaadmin/reports/faculties'
    );
    return data.data || [];
  },

  
  async getFacultyDetailedReport(facultyId: number): Promise<FacultyAttendanceSummary> {
    const { data } = await apiClient.get<ApiResponse<FacultyAttendanceSummary>>(
      `/alfaadmin/reports/faculties/${facultyId}`
    );
    return data.data!;
  },

  
  async getStudentsAtRisk(
    facultyId?: number,
    departmentId?: number
  ): Promise<StudentAtRiskDetail[]> {
    const params = new URLSearchParams();
    if (facultyId) params.append('facultyId', facultyId.toString());
    if (departmentId) params.append('departmentId', departmentId.toString());

    const url = params.toString()
      ? `/alfaadmin/reports/students-at-risk?${params.toString()}`
      : '/alfaadmin/reports/students-at-risk';

    const { data } = await apiClient.get<ApiResponse<StudentAtRiskDetail[]>>(url);
    return data.data || [];
  },

  
  async getCoursesReport(
    facultyId?: number,
    departmentId?: number
  ): Promise<FacultyCourseAttendance[]> {
    const params = new URLSearchParams();
    if (facultyId) params.append('facultyId', facultyId.toString());
    if (departmentId) params.append('departmentId', departmentId.toString());

    const url = params.toString()
      ? `/alfaadmin/reports/courses?${params.toString()}`
      : '/alfaadmin/reports/courses';

    const { data } = await apiClient.get<ApiResponse<FacultyCourseAttendance[]>>(url);
    return data.data || [];
  },


  
  async getStatistics(): Promise<SystemStatistics> {
    const { data } = await apiClient.get<ApiResponse<SystemStatistics>>(
      '/alfaadmin/statistics'
    );
    return data.data!;
  },

  
  async getRoleDistribution(): Promise<UserRoleDistribution> {
    const { data } = await apiClient.get<ApiResponse<UserRoleDistribution>>(
      '/alfaadmin/users/role-distribution'
    );
    return data.data!;
  },


  
  async getSuperAdmins(): Promise<SuperAdminListItem[]> {
    const { data } = await apiClient.get<ApiResponse<SuperAdminListItem[]>>(
      '/alfaadmin/superadmins'
    );
    return data.data || [];
  },

  
  async getAdmins(facultyId?: number): Promise<FacultyAdmin[]> {
    const url = facultyId
      ? `/alfaadmin/admins?facultyId=${facultyId}`
      : '/alfaadmin/admins';

    const { data } = await apiClient.get<ApiResponse<FacultyAdmin[]>>(url);
    return data.data || [];
  },

  
  async getTeachers(
    facultyId?: number,
    departmentId?: number
  ): Promise<FacultyTeacher[]> {
    const params = new URLSearchParams();
    if (facultyId) params.append('facultyId', facultyId.toString());
    if (departmentId) params.append('departmentId', departmentId.toString());

    const url = params.toString()
      ? `/alfaadmin/teachers?${params.toString()}`
      : '/alfaadmin/teachers';

    const { data } = await apiClient.get<ApiResponse<FacultyTeacher[]>>(url);
    return data.data || [];
  },

  
  async getPromotableAdmins(): Promise<FacultyAdmin[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyAdmin[]>>(
      '/alfaadmin/admins/promotable'
    );
    return data.data || [];
  },

  
  async getUsers(filter?: UserFilter): Promise<UserListItem[]> {
    const params = new URLSearchParams();
    if (filter?.userType) params.append('userType', filter.userType);
    if (filter?.facultyId) params.append('facultyId', filter.facultyId.toString());
    if (filter?.departmentId) params.append('departmentId', filter.departmentId.toString());
    if (filter?.isActive !== undefined) params.append('isActive', filter.isActive.toString());

    const url = params.toString()
      ? `/alfaadmin/users?${params.toString()}`
      : '/alfaadmin/users';

    const { data } = await apiClient.get<ApiResponse<UserListItem[]>>(url);
    return data.data || [];
  },


  
  async getFaculties(): Promise<FacultyDetail[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyDetail[]>>(
      '/alfaadmin/faculties'
    );
    return data.data || [];
  },

  
  async getFacultyById(facultyId: number): Promise<FacultyDetail> {
    const { data } = await apiClient.get<ApiResponse<FacultyDetail>>(
      `/alfaadmin/faculties/${facultyId}`
    );
    return data.data!;
  },

  
  async createFaculty(dto: CreateFacultyDto): Promise<Faculty> {
    const { data } = await apiClient.post<ApiResponse<Faculty>>(
      '/alfaadmin/faculties',
      dto
    );
    return data.data!;
  },

  
  async updateFaculty(facultyId: number, dto: UpdateFacultyDto): Promise<Faculty> {
    const { data } = await apiClient.put<ApiResponse<Faculty>>(
      `/alfaadmin/faculties/${facultyId}`,
      dto
    );
    return data.data!;
  },

  
  async deleteFaculty(facultyId: number): Promise<void> {
    await apiClient.delete(`/alfaadmin/faculties/${facultyId}`);
  },


  
  async assignDean(facultyId: number, adminId: number): Promise<void> {
    await apiClient.post(`/alfaadmin/faculties/${facultyId}/assign-dean`, adminId);
  },

  
  async removeDean(superAdminId: number): Promise<void> {
    await apiClient.post(`/alfaadmin/superadmins/${superAdminId}/remove-dean`);
  },

  
  async reassignDean(superAdminId: number, newFacultyId: number): Promise<void> {
    await apiClient.post(`/alfaadmin/superadmins/${superAdminId}/reassign-faculty`, newFacultyId);
  },

  
  async fixDeanAssignments(): Promise<number> {
    const { data } = await apiClient.post<ApiResponse<number>>('/alfaadmin/fix-dean-assignments');
    return data.data ?? 0;
  },


  
  async promoteTeacherToAdmin(teacherId: number, departmentId: number): Promise<void> {
    await apiClient.post(`/alfaadmin/teachers/${teacherId}/promote-to-admin`, departmentId);
  },

  
  async demoteAdminToTeacher(adminId: number): Promise<void> {
    await apiClient.post(`/alfaadmin/admins/${adminId}/demote-to-teacher`);
  },
};

export default alfaAdminApi;

