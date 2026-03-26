'use client';


import { useState } from 'react';
import { motion } from 'framer-motion';
import { ClipboardList } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { SemesterSelector } from '@/components/molecules/SemesterSelector';
import { Spinner } from '@/components/atoms/Spinner';
import { toast } from '@/components/molecules/Toast';
import { useSemesters } from '@/hooks/useSemesters';
import { reportsApi } from '@/services/api';

// Components
import CourseAttendanceTable from './components/CourseAttendanceTable';
import SessionListModal from './components/SessionListModal';
import SessionAttendanceModal from './components/SessionAttendanceModal';
import ExamCourseAttendanceTable from './components/ExamCourseAttendanceTable';
import ExamTypeListModal from './components/ExamTypeListModal';

// Hook
import { useAttendanceManagement } from './hooks/useAttendanceManagement';

// Types
import type { CourseInfo } from './types';
import type { ExamAttendanceReport } from '@/types/report.types';

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

export default function AttendanceManagement() {
  // Detail modal states
  const [selectedCourse, setSelectedCourse] = useState<CourseInfo | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<number | null>(null);

  // Exam modal states
  const [selectedExamCourse, setSelectedExamCourse] = useState<{
    courseCode: string;
    courseName: string;
    exams: ExamAttendanceReport[];
  } | null>(null);
  const [selectedExamSessionId, setSelectedExamSessionId] = useState<number | null>(null);

  // Fetch data
  const {
    coursesOverview,
    coursesLoading,
    selectedSemesterId,
    setSelectedSemesterId,
    bulkUpdate,
    isUpdating,
  } = useAttendanceManagement();

  // Fetch exam data for the selected semester
  const { data: examData = [], isLoading: isLoadingExams } = useQuery({
    queryKey: ['admin-exam-attendance', selectedSemesterId],
    queryFn: () => reportsApi.getExamAttendanceReport(selectedSemesterId!),
    enabled: !!selectedSemesterId,
    staleTime: 60 * 1000,
  });

  // Check if selected semester is current
  const { semesters } = useSemesters();
  const isCurrentSemester = selectedSemesterId
    ? semesters.find(s => s.id === selectedSemesterId)?.isCurrent ?? false
    : true; // default: assume current if no semester selected

  const handleCourseSelect = (courseId: number) => {
  
    const course = coursesOverview.find(c => c.courseId === courseId);
    if (course) {
      setSelectedCourse({
        courseId: course.courseId,
        courseName: course.courseName,
        courseCode: course.courseCode,
      });
    }
  };

  const handleCloseSessionList = () => {
  
    setSelectedCourse(null);
    setSelectedSessionId(null);
  };

  const handleCloseSessionAttendance = () => {
  
    setSelectedSessionId(null);
  };

  // Loading state
  if (coursesLoading && coursesOverview.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Yoklama verileri yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div
        variants={itemVariants}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-linear-to-br from-mtu-turquoise-500 to-mtu-turquoise-600 shadow-md shadow-mtu-turquoise-500/20">
              <ClipboardList className="w-7 h-7 text-white" />
            </div>
            Yoklama Yönetimi
          </h1>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mt-1">
            Ders yoklamalarını görüntüleyin ve düzenleyin
          </p>
        </div>
        <div className="flex items-center gap-3">
          <SemesterSelector
            value={selectedSemesterId ?? null}
            onChange={(val) => setSelectedSemesterId(val ?? undefined)}
            showCurrentBadge
          />
        </div>
      </motion.div>

      {/* Course Table */}
      <motion.div variants={itemVariants}>
        <CourseAttendanceTable
          courses={coursesOverview}
          isLoading={coursesLoading}
          onCourseSelect={handleCourseSelect}
        />
      </motion.div>

      {/* Exam Course Attendance Table */}
      <motion.div variants={itemVariants}>
        <ExamCourseAttendanceTable
          exams={examData}
          isLoading={isLoadingExams}
          onCourseSelect={(courseCode, courseName, exams) =>
            setSelectedExamCourse({ courseCode, courseName, exams })
          }
        />
      </motion.div>

      {/* Session List Modal (Modal 1) */}
      {selectedCourse !== null && (
        <SessionListModal
          courseId={selectedCourse.courseId}
          courseName={selectedCourse.courseName}
          courseCode={selectedCourse.courseCode}
          onClose={handleCloseSessionList}
          onSessionSelect={(sessionId) => setSelectedSessionId(sessionId)}
        />
      )}

      {/* Session Attendance Modal (Modal 2 - Editable) */}
      {selectedSessionId !== null && (
        <SessionAttendanceModal
          sessionId={selectedSessionId}
          isCurrentSemester={isCurrentSemester}
          onClose={handleCloseSessionAttendance}
          onBulkUpdate={bulkUpdate}
          isUpdating={isUpdating}
        />
      )}

      {/* Exam — Level 2: Exam type list modal */}
      {selectedExamCourse !== null && (
        <ExamTypeListModal
          courseCode={selectedExamCourse.courseCode}
          courseName={selectedExamCourse.courseName}
          exams={selectedExamCourse.exams}
          onClose={() => setSelectedExamCourse(null)}
          onExamSelect={(exam) => {
  
            if (exam.attendanceSessionId) {
              setSelectedExamSessionId(exam.attendanceSessionId);
            } else {
              toast.warning('Bu sınav için henüz yoklama oturumu oluşturulmamış.');
            }
          }}
        />
      )}

      {/* Exam — Level 3: Student attendance (reuse SessionAttendanceModal) */}
      {selectedExamSessionId !== null && (
        <SessionAttendanceModal
          sessionId={selectedExamSessionId}
          isCurrentSemester={isCurrentSemester}
          onClose={() => setSelectedExamSessionId(null)}
          onBulkUpdate={bulkUpdate}
          isUpdating={isUpdating}
        />
      )}
    </motion.div>
  );
}
