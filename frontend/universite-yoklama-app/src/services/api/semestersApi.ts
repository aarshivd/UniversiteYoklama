import apiClient from './apiClient';
import type { ApiResponse } from '@/types/api.types';
import type {
  Semester,
  CreateSemesterDto,
  UpdateSemesterDto,
  AssignCoursesToSemesterDto,
  SemesterCourse,
  SemesterAssignmentResult,
} from '@/types/semester.types';
import type { SemesterCourseTemplates } from '@/pages/admin/SchedulePlanner/types';


export const semestersApi = {

  
  async getAll(): Promise<Semester[]> {
    const { data } = await apiClient.get<ApiResponse<Semester[]>>('/semesters');
    return data.data || [];
  },

  
  async getCurrent(): Promise<Semester | null> {
    try {
      const { data } = await apiClient.get<ApiResponse<Semester>>('/semesters/current');
      return data.data || null;
    } catch {
      return null;
    }
  },

  
  async getById(id: number): Promise<Semester> {
    const { data } = await apiClient.get<ApiResponse<Semester>>(`/semesters/${id}`);
    return data.data!;
  },

  
  async create(dto: CreateSemesterDto): Promise<Semester> {
    const payload = {
      ...dto,
      startDate: dto.startDate,
      endDate: dto.endDate,
    };
    const { data } = await apiClient.post<ApiResponse<Semester>>('/semesters', payload);
    return data.data!;
  },

  
  async update(id: number, dto: UpdateSemesterDto): Promise<Semester> {
    const payload = {
      ...dto,
      startDate: dto.startDate,
      endDate: dto.endDate,
    };
    const { data } = await apiClient.put<ApiResponse<Semester>>(`/semesters/${id}`, payload);
    return data.data!;
  },

  
  async delete(id: number): Promise<void> {
    await apiClient.delete(`/semesters/${id}`);
  },

  
  async setCurrent(id: number): Promise<Semester> {
    const { data } = await apiClient.post<ApiResponse<Semester>>(`/semesters/${id}/set-current`);
    return data.data!;
  },


  
  async getCourses(semesterId: number): Promise<SemesterCourse[]> {
    const { data } = await apiClient.get<ApiResponse<SemesterCourse[]>>(
      `/semesters/${semesterId}/courses`
    );
    return data.data || [];
  },

  
  async assignCourses(dto: AssignCoursesToSemesterDto): Promise<SemesterAssignmentResult> {
    const { data } = await apiClient.post<ApiResponse<SemesterAssignmentResult>>(
      '/semesters/assign-courses',
      dto
    );
    return data.data!;
  },

  
  async removeCourse(semesterId: number, courseId: number): Promise<void> {
    await apiClient.delete(`/semesters/${semesterId}/courses/${courseId}`);
  },


  
  async getCourseTemplates(semesterId: number): Promise<SemesterCourseTemplates> {
    const { data } = await apiClient.get<ApiResponse<SemesterCourseTemplates>>(
      `/semesters/${semesterId}/course-templates`
    );
    return data.data!;
  },
};

export default semestersApi;

