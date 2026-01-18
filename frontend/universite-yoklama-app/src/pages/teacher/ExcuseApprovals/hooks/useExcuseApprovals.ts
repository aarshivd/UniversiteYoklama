import { useState, useEffect, useCallback, useMemo } from 'react';
import { excusesApi, coursesApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import type { Course } from '@/types/course.types';
import type { ReviewExcuseDto } from '@/types/excuse.types';
import type {
  ExcuseRequest,
  ExcuseFilters,
  ExcuseStatsSummary,
  ExcuseStatus,
  ExcuseReviewRequest,
} from '../types';
import { defaultFilters } from '../types';

interface UseExcuseApprovalsResult {
  // Data
  excuses: ExcuseRequest[];
  courses: Course[];
  stats: ExcuseStatsSummary;

  // Filters
  filters: ExcuseFilters;
  setFilters: (filters: ExcuseFilters) => void;
  setStatusFilter: (status: ExcuseStatus | 'all') => void;
  setSearchQuery: (query: string) => void;
  resetFilters: () => void;

  // Loading states
  isLoading: boolean;
  isReviewing: boolean;
  error: string | null;

  // Actions
  refetch: () => Promise<void>;
  reviewExcuse: (excuseId: number, request: ExcuseReviewRequest) => Promise<void>;

  // Modal states
  selectedExcuse: ExcuseRequest | null;
  isReviewModalOpen: boolean;
  openReviewModal: (excuse: ExcuseRequest) => void;
  closeReviewModal: () => void;
}

export function useExcuseApprovals(teacherId: number | undefined): UseExcuseApprovalsResult {
  // State
  const [excuses, setExcuses] = useState<ExcuseRequest[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [filters, setFilters] = useState<ExcuseFilters>(defaultFilters);
  const [isLoading, setIsLoading] = useState(true);
  const [isReviewing, setIsReviewing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [selectedExcuse, setSelectedExcuse] = useState<ExcuseRequest | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  // Fetch excuses
  const fetchExcuses = useCallback(async () => {
    if (!teacherId) return;

    try {
      setIsLoading(true);
      setError(null);

      // Fetch all excuses for the teacher
      const data = await excusesApi.getByTeacher();

      // Transform to ExcuseRequest format
      const transformed: ExcuseRequest[] = (data || []).map((excuse: any) => ({
        id: excuse.id,
        studentId: excuse.studentId,
        studentNumber: excuse.studentNumber || '',
        studentName: excuse.studentName || '',
        courseId: excuse.courseId || excuse.sessionId,
        courseName: excuse.courseName || '',
        courseCode: excuse.courseCode || '',
        sessionId: excuse.sessionId,
        sessionDate: excuse.sessionDate,
        sessionType: excuse.sessionType || 'Theoretical',
        reason: excuse.reason || '',
        documentPath: excuse.filePath,  // Backend: filePath
        documentName: excuse.fileName,
        status: excuse.status,
        createdAt: excuse.submittedAt,  // Backend: submittedAt
        reviewedAt: excuse.reviewedAt,
        reviewedBy: excuse.reviewerName,  // Backend: reviewerName (string)
        rejectionReason: excuse.adminResponse,  // Backend: adminResponse
      }));

      setExcuses(transformed);
    } catch (err) {
      console.error('Error fetching excuses:', err);
      setError('Mazeretler yüklenemedi');
    } finally {
      setIsLoading(false);
    }
  }, [teacherId]);

  // Fetch courses
  const fetchCourses = useCallback(async () => {
    if (!teacherId) return;

    try {
      const data = await coursesApi.getByTeacher(teacherId);
      setCourses(data);
    } catch (err) {
      console.error('Error fetching courses:', err);
    }
  }, [teacherId]);

  // Initial fetch
  useEffect(() => {
    fetchExcuses();
    fetchCourses();
  }, [fetchExcuses, fetchCourses]);

  // Filter excuses
  const filteredExcuses = useMemo(() => {
    let result = [...excuses];

    // Status filter
    if (filters.status !== 'all') {
      result = result.filter(e => e.status === filters.status);
    }

    // Course filter
    if (filters.courseId !== null) {
      result = result.filter(e => e.courseId === filters.courseId);
    }

    // Search filter
    if (filters.search) {
      const query = filters.search.toLowerCase();
      result = result.filter(e =>
        e.studentName.toLowerCase().includes(query) ||
        e.studentNumber.includes(query) ||
        e.reason.toLowerCase().includes(query)
      );
    }

    // Date filters
    if (filters.dateFrom) {
      const from = new Date(filters.dateFrom);
      result = result.filter(e => new Date(e.sessionDate) >= from);
    }
    if (filters.dateTo) {
      const to = new Date(filters.dateTo);
      result = result.filter(e => new Date(e.sessionDate) <= to);
    }

    // Sort by date (newest first), pending first
    result.sort((a, b) => {
      if (a.status === 'Pending' && b.status !== 'Pending') return -1;
      if (a.status !== 'Pending' && b.status === 'Pending') return 1;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    return result;
  }, [excuses, filters]);

  // Calculate stats
  const stats = useMemo<ExcuseStatsSummary>(() => ({
    totalExcuses: excuses.length,
    pending: excuses.filter(e => e.status === 'Pending').length,
    approved: excuses.filter(e => e.status === 'Approved').length,
    rejected: excuses.filter(e => e.status === 'Rejected').length,
  }), [excuses]);

  // Filter setters
  const setStatusFilter = useCallback((status: ExcuseStatus | 'all') => {
    setFilters(prev => ({ ...prev, status }));
  }, []);

  const setSearchQuery = useCallback((query: string) => {
    setFilters(prev => ({ ...prev, search: query }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(defaultFilters);
  }, []);

  // Review excuse
  const reviewExcuse = useCallback(async (excuseId: number, request: ExcuseReviewRequest) => {
    try {
      setIsReviewing(true);

      // Convert ExcuseReviewRequest to ReviewExcuseDto (backend format)
      const reviewDto: ReviewExcuseDto = {
        isApproved: request.status === 'Approved',
        adminResponse: request.rejectionReason,
      };

      await excusesApi.review(excuseId, reviewDto);

      // Update local state
      setExcuses(prev => prev.map(e =>
        e.id === excuseId
          ? { ...e, status: request.status, rejectionReason: request.rejectionReason }
          : e
      ));

      toast.success(request.status === 'Approved' ? 'Mazeret onaylandı' : 'Mazeret reddedildi');
      setIsReviewModalOpen(false);
      setSelectedExcuse(null);
    } catch (err: any) {
      console.error('Error reviewing excuse:', err);
      toast.error('İşlem gerçekleştirilemedi');
    } finally {
      setIsReviewing(false);
    }
  }, []);

  // Modal handlers
  const openReviewModal = useCallback((excuse: ExcuseRequest) => {
    setSelectedExcuse(excuse);
    setIsReviewModalOpen(true);
  }, []);

  const closeReviewModal = useCallback(() => {
    setIsReviewModalOpen(false);
    setSelectedExcuse(null);
  }, []);

  return {
    excuses: filteredExcuses,
    courses,
    stats,
    filters,
    setFilters,
    setStatusFilter,
    setSearchQuery,
    resetFilters,
    isLoading,
    isReviewing,
    error,
    refetch: fetchExcuses,
    reviewExcuse,
    selectedExcuse,
    isReviewModalOpen,
    openReviewModal,
    closeReviewModal,
  };
}
