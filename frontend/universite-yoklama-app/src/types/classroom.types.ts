

export interface Classroom {
  id: number;
  name: string;
  buildingName: string;
  latitude: number;
  longitude: number;
  tolerance: number;
  isActive: boolean;
  createdDate: string;
  createdBy: string;
}


export interface CreateClassroomDto {
  name: string;
  buildingName: string;
  latitude: number;
  longitude: number;
  tolerance: number;
}


export interface UpdateClassroomDto {
  name: string;
  buildingName: string;
  latitude: number;
  longitude: number;
  tolerance: number;
}


export interface ClassroomUsage {
  classroomId: number;
  classroomName: string;
  buildingName: string;
  sessionCount: number;
  theoreticalCount: number;
  practicalCount: number;
  averageAttendanceRate: number;
}

