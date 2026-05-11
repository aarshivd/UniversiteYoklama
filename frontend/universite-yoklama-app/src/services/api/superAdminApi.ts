import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  FacultyAttendanceOverview,
  DepartmentAttendanceSummary,
  FacultyCourseAttendance,
  FacultyTeacher,
} from '@/types/admin.types';
import type {
  Department,
  DepartmentDetail,
  CreateDepartmentDto,
  UpdateDepartmentDto,
} from '@/types/faculty.types';
import type { UserListItem, UserFilter } from '@/types/user.types';
import type { StudentAtRiskDetail, FacultyCompleteReport } from '@/types/report.types';


export const superAdminApi = {

  
  async createDepartment(dto: CreateDepartmentDto): Promise<Department> {
    const { data } = await apiClient.post<ApiResponse<Department>>(
      '/superadmin/departments',
      dto
    );
    return data.data!;
  },

  
  async getDepartments(): Promise<DepartmentDetail[]> {
    const { data } = await apiClient.get<ApiResponse<DepartmentDetail[]>>(
      '/superadmin/departments'
    );
    return data.data || [];
  },

  
  async getDepartmentById(departmentId: number): Promise<DepartmentDetail> {
    const { data } = await apiClient.get<ApiResponse<DepartmentDetail>>(
      `/superadmin/departments/${departmentId}`
    );
    return data.data!;
  },

  
  async updateDepartment(departmentId: number, dto: UpdateDepartmentDto): Promise<Department> {
    const { data } = await apiClient.put<ApiResponse<Department>>(
      `/superadmin/departments/${departmentId}`,
      dto
    );
    return data.data!;
  },

  
  async deleteDepartment(departmentId: number): Promise<void> {
    await apiClient.delete(`/superadmin/departments/${departmentId}`);
  },


  
  async getOverviewReport(): Promise<FacultyAttendanceOverview> {
    const { data } = await apiClient.get<ApiResponse<FacultyAttendanceOverview>>(
      '/superadmin/reports/overview'
    );
    return data.data!;
  },

  
  async getCoursesReport(): Promise<FacultyCourseAttendance[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyCourseAttendance[]>>(
      '/superadmin/reports/courses'
    );
    return data.data || [];
  },

  
  async getDepartmentReport(departmentId: number): Promise<DepartmentAttendanceSummary> {
    const { data } = await apiClient.get<ApiResponse<DepartmentAttendanceSummary>>(
      `/superadmin/reports/departments/${departmentId}`
    );
    return data.data!;
  },

  
  async getCompleteReport(): Promise<FacultyCompleteReport> {
    const { data } = await apiClient.get<ApiResponse<FacultyCompleteReport>>(
      '/superadmin/reports/complete'
    );
    return data.data!;
  },

  
  async getStudentsAtRisk(): Promise<StudentAtRiskDetail[]> {
    const { data } = await apiClient.get<ApiResponse<StudentAtRiskDetail[]>>(
      '/superadmin/reports/students-at-risk'
    );
    return data.data || [];
  },


  
  async getUsers(filter?: UserFilter): Promise<UserListItem[]> {
    const params = new URLSearchParams();
    if (filter?.userType) params.append('userType', filter.userType);
    if (filter?.departmentId) params.append('departmentId', filter.departmentId.toString());
    if (filter?.isActive !== undefined) params.append('isActive', filter.isActive.toString());

    const url = params.toString()
      ? `/superadmin/users?${params.toString()}`
      : '/superadmin/users';

    const { data } = await apiClient.get<ApiResponse<UserListItem[]>>(url);
    return data.data || [];
  },

  
  async getPromotableTeachers(): Promise<FacultyTeacher[]> {
    const { data } = await apiClient.get<ApiResponse<FacultyTeacher[]>>(
      '/superadmin/teachers/promotable'
    );
    return data.data || [];
  },


  
  async assignDepartmentAdvisor(departmentId: number, adminId: number): Promise<void> {
    await apiClient.post(`/superadmin/departments/${departmentId}/assign-advisor`, { adminId });
  },

  
  async removeAdvisor(adminId: number): Promise<void> {
    await apiClient.post(`/superadmin/admins/${adminId}/remove-advisor`);
  },
};

export default superAdminApi;

