import { useEffect, useCallback } from 'react';
import { useApi } from './useApi';
import { useAuth } from '../contexts/AuthContext';
import { coursesAPI } from '../Services/api';
import type { Course } from '../types';

export const useCourses = () => {
  const { user } = useAuth();
  
  // API çağrısını kullanıcı türüne göre belirle
  const getCoursesByRole = useCallback(() => {
    if (!user) return Promise.resolve([]);
    
    switch (user.userType) {
      case 'Admin':
        // Admin tüm dersleri görebilir
        return coursesAPI.getAll();
      case 'Teacher':
        // Öğretmen sadece kendi derslerini görebilir
        return coursesAPI.getTeacherCourses(user.id);
      case 'Student':
        // Öğrenci sadece kayıtlı olduğu dersleri görebilir
        return coursesAPI.getStudentCourses(user.id);
      default:
        return Promise.resolve([]);
    }
  }, [user]);

  const {
    data: courses,
    loading,
    error,
    execute: fetchCourses,
  } = useApi<Course[]>(getCoursesByRole);

  useEffect(() => {
    if (user && ['Admin', 'Teacher', 'Student'].includes(user.userType)) {
      fetchCourses();
    }
  }, [user, fetchCourses]);

  return {
    courses: courses || [],
    loading,
    error,
    refetch: fetchCourses,
  };
};
