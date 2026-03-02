'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { FileText, ArrowLeft, CheckCircle, XCircle, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';

// Local components
import ExcuseForm from './components/ExcuseForm';

// Local hook
import { useSubmitExcuse } from './hooks/useSubmitExcuse';
import type { ExcuseFormData } from './types';

const getContainerVariants = (reducedMotion: boolean) => ({
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: reducedMotion ? { duration: 0 } : { staggerChildren: 0.1 },
  },
});

const getItemVariants = (reducedMotion: boolean) => ({
  hidden: reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
});

export default function SubmitExcuse() {
  const navigate = useNavigate();
  const reducedMotion = usePrefersReducedMotion();
  const [showSuccess, setShowSuccess] = useState(false);

  const containerVariants = getContainerVariants(reducedMotion);
  const itemVariants = getItemVariants(reducedMotion);

  const {
    excusableSessions,
    isLoadingSessions,
    sessionsError,
    uploadedFile,
    uploadFile,
    removeFile,
    submitExcuse,
    submitState,
    resetSubmitState,
    resetForm,
    refetchSessions,
  } = useSubmitExcuse();

  // Handle form submission
  const handleSubmit = async (data: ExcuseFormData) => {
    const success = await submitExcuse({
      attendanceRecordId: data.attendanceRecordId,
      reason: data.reason,
      filePath: data.filePath,
    });

    if (success) {
      setShowSuccess(true);
    }
  };

  // Handle going back or continuing after success
  const handleGoBack = () => {
    navigate('/student/excuses');
  };

  const handleNewExcuse = () => {
    setShowSuccess(false);
    resetForm();
    refetchSessions();
  };

  // Success State
  if (showSuccess && submitState.status === 'success') {
    return (
      <main role="main" aria-label="Mazeret başarıyla gönderildi">
        <motion.div
          initial={reducedMotion ? undefined : { opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center justify-center min-h-[60vh]"
        >
          <div className="max-w-md w-full text-center bg-white dark:bg-mtu-navy-900 border border-mtu-navy-100/50 dark:border-white/10 rounded-2xl shadow-lg p-8">
            <motion.div
              initial={reducedMotion ? undefined : { scale: 0 }}
              animate={{ scale: 1 }}
              transition={reducedMotion ? undefined : { type: 'spring', stiffness: 200, damping: 15 }}
              className="w-20 h-20 mx-auto mb-6 rounded-full bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 flex items-center justify-center"
              aria-hidden="true"
            >
              <CheckCircle className="w-10 h-10 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </motion.div>

            <div role="status" aria-live="polite">
              <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white mb-3">{'Mazeret Gönderildi!'}</h1>
              <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-6">
                {'Mazeret başvurunuz başarıyla oluşturuldu. Durumunu "Mazeretlerim" sayfasından takip edebilirsiniz.'}
              </p>
            </div>

            <div className="space-y-3">
              <Button variant="turquoise" onClick={handleGoBack} className="w-full">
                <FileText className="w-4 h-4 mr-2" aria-hidden="true" />
                {'Mazeretlerime Git'}
              </Button>
              <Button
                variant="outline"
                onClick={handleNewExcuse}
                className="w-full border-mtu-navy-200 dark:border-white/20 text-mtu-navy-700 dark:text-white hover:bg-mtu-navy-50 dark:hover:bg-white/10"
              >
                {'Yeni Mazeret Oluştur'}
              </Button>
            </div>
          </div>
        </motion.div>
      </main>
    );
  }

  // Error State (critical error)
  if (submitState.status === 'error' && !showSuccess) {
    return (
      <main role="main" aria-label="Mazeret gönderme hatası">
        <motion.div
          initial={reducedMotion ? undefined : { opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex items-center justify-center min-h-[60vh]"
        >
          <div className="max-w-md w-full text-center bg-white dark:bg-mtu-navy-900 border border-mtu-navy-100/50 dark:border-white/10 rounded-2xl shadow-lg p-8">
            <div
              className="w-16 h-16 mx-auto mb-4 rounded-full bg-mtu-orange-100 dark:bg-mtu-orange-500/20 flex items-center justify-center"
              aria-hidden="true"
            >
              <XCircle className="w-8 h-8 text-mtu-orange-600 dark:text-mtu-orange-400" />
            </div>

            <div role="alert" aria-live="assertive">
              <h1 className="text-xl font-bold text-mtu-navy-900 dark:text-white mb-2">{'Bir Hata Oluştu'}</h1>
              <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-4">
                {submitState.error || 'Mazeret gönderilirken beklenmeyen bir hata oluştu.'}
              </p>
            </div>

            <Button variant="turquoise" onClick={() => resetSubmitState()} className="w-full">
              <RefreshCw className="w-4 h-4 mr-2" aria-hidden="true" />
              {'Tekrar Dene'}
            </Button>
          </div>
        </motion.div>
      </main>
    );
  }

  return (
    <main role="main" aria-label="Mazeret bildir sayfası">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-6 max-w-2xl mx-auto"
      >
        {/* Header */}
        <motion.header variants={itemVariants} className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(-1)}
            aria-label="Geri dön"
            className="text-mtu-gray-500 dark:text-mtu-gray-400 hover:text-mtu-navy-900 dark:hover:text-white"
          >
            <ArrowLeft className="w-5 h-5" aria-hidden="true" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white">{'Mazeret Bildir'}</h1>
            <p className="text-mtu-gray-500 dark:text-mtu-gray-400 text-sm">{'Devamsızlığınız için mazeret bildirin'}</p>
          </div>
        </motion.header>

        {/* Info Alert */}
        <motion.section variants={itemVariants} aria-labelledby="info-heading">
          <div className="p-4 rounded-xl bg-mtu-gold-50 dark:bg-mtu-gold-500/10 border border-mtu-gold-300 dark:border-mtu-gold-500/30" role="note">
            <div className="flex gap-3">
              <AlertTriangle className="w-5 h-5 text-mtu-gold-600 dark:text-mtu-gold-400 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 id="info-heading" className="text-sm font-medium text-mtu-gold-700 dark:text-mtu-gold-400 mb-1">
                  {'Mazeret Bildirimi Hakkında'}
                </h2>
                <ul className="text-xs text-mtu-gray-600 dark:text-mtu-gray-400 space-y-1" aria-label="Bilgilendirme listesi">
                  <li>{'• Mazeret bildirimi, devamsızlığınızın ardından belirli bir süre içinde yapılmalıdır.'}</li>
                  <li>{'• Sağlık raporu veya resmi belge eklemek başvurunuzun onaylanma ihtimalini artırır.'}</li>
                  <li>{'• Yöneticiniz mazeret başvurunuzu değerlendirdikten sonra bilgilendirileceksiniz.'}</li>
                </ul>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Form */}
        <motion.section variants={itemVariants} aria-label="Mazeret formu">
          <ExcuseForm
            sessions={excusableSessions}
            isLoadingSessions={isLoadingSessions}
            sessionsError={sessionsError}
            uploadedFile={uploadedFile}
            onUploadFile={uploadFile}
            onRemoveFile={removeFile}
            onSubmit={handleSubmit}
            isSubmitting={submitState.status === 'submitting'}
          />
        </motion.section>
      </motion.div>
    </main>
  );
}
