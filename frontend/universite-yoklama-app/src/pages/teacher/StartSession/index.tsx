'use client';

import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Play, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Spinner } from '@/components/atoms/Spinner';

// Components
import CourseSelector from './components/CourseSelector';
import ClassroomSelector from './components/ClassroomSelector';
import SessionTypeRadio from './components/SessionTypeRadio';
import DurationSlider from './components/DurationSlider';
import AdvancedOptions from './components/AdvancedOptions';
import StartConfirmModal from './components/StartConfirmModal';

// Hook
import { useStartSession } from './hooks/useStartSession';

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

export default function StartSession() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const {
    form,
    courses,
    classrooms,
    selectedCourse,
    selectedClassroom,
    isLoadingCourses,
    isLoadingClassrooms,
    isSubmitting,
    error,
    handleSubmit,
    handleCourseChange,
    handleClassroomChange,
    isConfirmModalOpen,
    setIsConfirmModalOpen,
    pendingFormData,
    confirmAndSubmit,
  } = useStartSession(user?.id);

  const {
    formState: { errors },
    watch,
    setValue,
  } = form;

  const watchedValues = watch();

  // Loading state
  if (isLoadingCourses && isLoadingClassrooms) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Spinner size="lg" className="mx-auto mb-4" />
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
            Veriler yükleniyor...
          </p>
        </div>
      </div>
    );
  }

  // Error state
  if (error && courses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <RefreshCw className="w-8 h-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">
            Bir Hata Oluştu
          </h2>
          <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">{error}</p>
          <Button variant="turquoise" onClick={() => window.location.reload()}>
            <RefreshCw className="w-4 h-4 mr-2" />
            Tekrar Dene
          </Button>
        </div>
      </div>
    );
  }

  const onSubmit = form.handleSubmit(handleSubmit);

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="space-y-6 max-w-2xl mx-auto"
    >
      {/* Header */}
      <motion.div variants={itemVariants} className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="p-2 rounded-lg hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-mtu-gray-400" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-white">
            Yoklama Başlat
          </h1>
          <p className="text-mtu-gray-400">
            Yeni bir yoklama oturumu başlatın
          </p>
        </div>
      </motion.div>

      {/* Form */}
      <form onSubmit={onSubmit} className="space-y-6">
        {/* Course Selection */}
        <motion.div variants={itemVariants}>
          <GlassCard variant="light" padding="lg">
            <CourseSelector
              courses={courses}
              selectedCourseId={watchedValues.courseId}
              onCourseChange={handleCourseChange}
              isLoading={isLoadingCourses}
              error={errors.courseId?.message}
            />
          </GlassCard>
        </motion.div>

        {/* Classroom Selection */}
        <motion.div variants={itemVariants}>
          <GlassCard variant="light" padding="lg">
            <ClassroomSelector
              classrooms={classrooms}
              selectedClassroomId={watchedValues.classroomId}
              onClassroomChange={handleClassroomChange}
              isLoading={isLoadingClassrooms}
              error={errors.classroomId?.message}
              autoFilled={!!selectedCourse?.todaySession?.classroomId}
            />
          </GlassCard>
        </motion.div>

        {/* Session Type */}
        <motion.div variants={itemVariants}>
          <GlassCard variant="light" padding="lg">
            <SessionTypeRadio
              value={watchedValues.sessionType}
              onChange={(value) => setValue('sessionType', value)}
              error={errors.sessionType?.message}
            />
          </GlassCard>
        </motion.div>

        {/* Duration */}
        <motion.div variants={itemVariants}>
          <GlassCard variant="light" padding="lg">
            <DurationSlider
              value={watchedValues.validityDuration}
              onChange={(value) => setValue('validityDuration', value)}
              error={errors.validityDuration?.message}
            />
          </GlassCard>
        </motion.div>

        {/* Advanced Options */}
        <motion.div variants={itemVariants}>
          <AdvancedOptions
            locationRequired={watchedValues.locationRequired}
            onLocationRequiredChange={(value) => setValue('locationRequired', value)}
            maxDistance={watchedValues.maxDistance}
            onMaxDistanceChange={(value) => setValue('maxDistance', value)}
            qrRefreshInterval={watchedValues.qrRefreshInterval}
            onQrRefreshIntervalChange={(value) => setValue('qrRefreshInterval', value)}
          />
        </motion.div>

        {/* Submit Button */}
        <motion.div variants={itemVariants}>
          <Button
            type="submit"
            variant="turquoise"
            size="lg"
            className="w-full"
            disabled={isSubmitting || !watchedValues.courseId || !watchedValues.classroomId}
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
                Başlatılıyor...
              </>
            ) : (
              <>
                <Play className="w-5 h-5 mr-2" />
                Yoklama Başlat
              </>
            )}
          </Button>
        </motion.div>

        {/* Error message */}
        {error && (
          <motion.div
            variants={itemVariants}
            className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-center"
          >
            {error}
          </motion.div>
        )}
      </form>

      {/* Confirm Modal */}
      <StartConfirmModal
        isOpen={isConfirmModalOpen}
        onClose={() => setIsConfirmModalOpen(false)}
        onConfirm={confirmAndSubmit}
        formData={pendingFormData}
        course={selectedCourse}
        classroom={selectedClassroom}
        isSubmitting={isSubmitting}
      />
    </motion.div>
  );
}
