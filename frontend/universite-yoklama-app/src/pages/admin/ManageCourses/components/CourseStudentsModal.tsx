'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  Search,
  UserPlus,
  Trash2,
  Upload,
  Download,
  CheckCircle,
  XCircle,
  CheckSquare,
  AlertTriangle,
  FileSpreadsheet,
  Info,
} from 'lucide-react';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Input } from '@/components/atoms/Input';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { Checkbox } from '@/components/atoms/Checkbox';
import { coursesApi, usersApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';
import * as XLSX from 'xlsx-js-style';
import { createStyledSheet } from '@/utils/excelExport';
import type { Course } from '../types';
import type { BulkAssignResult } from '@/types/course.types';

interface CourseStudentsModalProps {
  course: Course;
  onClose: () => void;
}

export default function CourseStudentsModal({
  course,
  onClose,
}: CourseStudentsModalProps) {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [selectedStudents, setSelectedStudents] = useState<Set<number>>(new Set());
  const [bulkResult, setBulkResult] = useState<BulkAssignResult | null>(null);
  const [importResult, setImportResult] = useState<BulkAssignResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  // Clear selection when switching panels
  useEffect(() => {
  
    setSelectedStudents(new Set());
  }, [showAddPanel]);

  // Fetch enrolled students
  const { data: enrolledStudents = [], isLoading: loadingEnrolled } = useQuery({
    queryKey: ['course-students', course.id],
    queryFn: () => coursesApi.getStudents(course.id),
  });

  // Fetch all students for adding
  const { data: allStudentsPage, isLoading: loadingAll } = useQuery({
    queryKey: ['all-students', { pageSize: 1000 }],
    queryFn: () => usersApi.getStudents({ pageSize: 1000 }),
    enabled: showAddPanel,
  });
  const allStudents = allStudentsPage?.items ?? [];

  // Available students (not enrolled)
  const availableStudents = allStudents.filter(
    (s) => !enrolledStudents.find((e) => e.id === s.id)
  );

  // Filtered students
  const filteredEnrolled = enrolledStudents.filter((s) =>
    searchQuery
      ? `${s.firstName} ${s.lastName} ${s.studentNumber}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      : true
  );

  const filteredAvailable = availableStudents.filter((s) =>
    searchQuery
      ? `${s.firstName} ${s.lastName} ${s.studentNumber}`
          .toLowerCase()
          .includes(searchQuery.toLowerCase())
      : true
  );

  // Assign student mutation (single)
  const assignMutation = useMutation({
    mutationFn: (studentId: number) =>
      coursesApi.assignStudent(course.id, studentId),
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['course-students', course.id] });
      toast.success('Öğrenci eklendi');
    },
    onError: () => toast.error('Öğrenci eklenemedi'),
  });

  // Bulk assign students mutation
  const bulkAssignMutation = useMutation({
    mutationFn: (studentIds: number[]) =>
      coursesApi.bulkAssignStudents({ courseId: course.id, studentIds }),
    onSuccess: (result) => {
  
      queryClient.invalidateQueries({ queryKey: ['course-students', course.id] });
      setBulkResult(result);
      setSelectedStudents(new Set());
      const message = `${result.assigned} öğrenci eklendi${result.reactivated > 0 ? `, ${result.reactivated} yeniden aktifleştirildi` : ''}`;
      toast.success(message);
    },
    onError: () => toast.error('Toplu kayıt başarısız'),
  });

  // Remove student mutation
  const removeStudentMutation = useMutation({
    mutationFn: (studentId: number) =>
      coursesApi.removeStudent(course.id, studentId),
    onSuccess: () => {
  
      queryClient.invalidateQueries({ queryKey: ['course-students', course.id] });
      toast.success('Öğrenci dersten çıkarıldı');
    },
    onError: () => toast.error('Öğrenci çıkarılamadı'),
  });

  // Excel import mutation
  const importMutation = useMutation({
    mutationFn: (file: File) =>
      coursesApi.importStudentsFromExcel(course.id, file),
    onSuccess: (result) => {
  
      queryClient.invalidateQueries({ queryKey: ['course-students', course.id] });
      setImportResult(result);
      const successCount = result.successCount || (result.assigned + result.reactivated);
      const failCount = result.failCount || result.failedRows?.length || 0;
      const message = `${successCount} öğrenci başarıyla eklendi${failCount > 0 ? `, ${failCount} başarısız` : ''}`;
      if (failCount > 0) {
        toast.warning(message);
      } else {
        toast.success(message);
      }
    },
    onError: (error: any) => {
  
      const msg = error.response?.data?.error || error.response?.data?.message || 'Excel içe aktarma başarısız';
      toast.error(msg);
    },
  });

  // Handle Excel file selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
  
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
    ];
    if (!validTypes.includes(file.type) && !file.name.match(/\.(xlsx|xls)$/i)) {
      toast.error('Lütfen geçerli bir Excel dosyası seçin (.xlsx veya .xls)');
      return;
    }

    importMutation.mutate(file);
    // Reset file input so same file can be selected again
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Excel Template Download — MTÜ kurumsal stil
  const handleTemplateDownload = () => {
  
    const wb = XLSX.utils.book_new();
    const ws = createStyledSheet({
      title: 'Toplu Öğrenci Kayıt Şablonu — Malatya Turgut Özal Üniversitesi',
      subtitle: `${course.courseCode} — ${course.courseName}`,
      headers: ['OgrenciNo', 'Ad', 'Soyad', 'Email'],
      data: [
        ['20210001', 'Ahmet', 'Yılmaz', 'ornek@ogrenci.edu.tr'],
        ['20210002', 'Ayşe', 'Kaya', 'ornek2@ogrenci.edu.tr'],
      ],
      percentCols: [],
      colWidths: [18, 18, 18, 35],
    });
    XLSX.utils.book_append_sheet(wb, ws, 'Şablon');
    XLSX.writeFile(wb, 'toplu_kayit_sablon.xlsx');
    toast.success('Şablon dosyası indirildi');
  };

  // XLSX Export handler — kayıtlı öğrenciler
  const handleExportCSV = () => {
  
    if (enrolledStudents.length === 0) {
      toast.warning('Dışa aktarılacak öğrenci yok');
      return;
    }

    const wb = XLSX.utils.book_new();
    const ws = createStyledSheet({
      title: `${course.courseName} — Kayıtlı Öğrenciler`,
      subtitle: `Ders Kodu: ${course.courseCode}`,
      headers: ['#', 'Öğrenci No', 'Ad', 'Soyad', t('auth.email')],
      data: enrolledStudents.map((s, i) => [
        i + 1,
        s.studentNumber || '-',
        s.firstName,
        s.lastName,
        s.email || '-',
      ]),
      percentCols: [],
      colWidths: [5, 18, 18, 18, 32],
    });
    XLSX.utils.book_append_sheet(wb, ws, 'Öğrenciler');
    XLSX.writeFile(wb, `${course.courseCode}_ogrenciler.xlsx`);
    toast.success('Öğrenci listesi indirildi');
  };

  // Select all handler
  const handleSelectAll = () => {
  
    if (selectedStudents.size === filteredAvailable.length) {
      setSelectedStudents(new Set());
    } else {
      setSelectedStudents(new Set(filteredAvailable.map((s) => s.id)));
    }
  };

  // Toggle single student selection
  const handleToggleStudent = (studentId: number) => {
  
    const newSelected = new Set(selectedStudents);
    if (newSelected.has(studentId)) {
      newSelected.delete(studentId);
    } else {
      newSelected.add(studentId);
    }
    setSelectedStudents(newSelected);
  };

  // Handle bulk assign
  const handleBulkAssign = () => {
  
    if (selectedStudents.size > 0) {
      bulkAssignMutation.mutate([...selectedStudents]);
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title={`${course.courseName} - Öğrenci Yönetimi`}
      size="4xl"
    >
      <div className="space-y-4">
        {/* Header Stats */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-4">
            <Badge variant="secondary" size="md">
              <Users className="w-4 h-4 mr-1" />
              {enrolledStudents.length} öğrenci
            </Badge>
            {selectedStudents.size > 0 && (
              <Badge variant="warning" size="sm">
                {selectedStudents.size} seçili
              </Badge>
            )}
          </div>
          <div className="flex gap-2 flex-wrap">
            {/* Hidden file input for Excel import */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              className="hidden"
              onChange={handleFileSelect}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={handleExportCSV}
              title="Kayıtlı Öğrenci Listesini CSV Olarak İndir"
            >
              <Download className="w-4 h-4" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleTemplateDownload}
              title="Excel İçe Aktarma Şablonunu İndir"
            >
              <FileSpreadsheet className="w-4 h-4 mr-1" />
              Şablon
            </Button>
            <Button
              variant="action"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={importMutation.isPending}
              title="Excel dosyasından toplu öğrenci ekle (.xlsx veya .xls)"
            >
              {importMutation.isPending ? (
                <Spinner size="xs" />
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-1" />
                  Excel ile Kayıt
                </>
              )}
            </Button>
            <Button
              variant={showAddPanel ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setShowAddPanel(!showAddPanel)}
            >

              {showAddPanel ? 'Listeye Dön' : 'Öğrenci Ekle'}
            </Button>
          </div>
        </div>

        {/* Excel Format Info */}
        <div className="flex items-start gap-2 p-3 rounded-lg bg-mtu-turquoise-50 dark:bg-mtu-turquoise-500/5 border border-mtu-turquoise-200 dark:border-mtu-turquoise-500/20">
          <Info className="w-4 h-4 text-mtu-turquoise-500 mt-0.5 flex-shrink-0" />
          <p className="text-xs text-mtu-turquoise-700 dark:text-mtu-turquoise-300">
            <strong>Excel ile toplu kayıt:</strong> Şablon dosyasını indirip öğrenci bilgilerini doldurun.
            Sütunlar: <code className="px-1 py-0.5 rounded bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-800 dark:text-mtu-turquoise-200">StudentNumber</code>, <code className="px-1 py-0.5 rounded bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-800 dark:text-mtu-turquoise-200">Email</code>, <code className="px-1 py-0.5 rounded bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-800 dark:text-mtu-turquoise-200">Ad</code>, <code className="px-1 py-0.5 rounded bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20 text-mtu-turquoise-800 dark:text-mtu-turquoise-200">Soyad</code>.
            En az öğrenci numarası veya email zorunludur.
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-mtu-gray-400" />
          <Input
            variant="glass-light"
            glow
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Öğrenci ara..."
            className="pl-10"
          />
        </div>

        {/* Import Result Panel */}
        {importResult && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-4 rounded-xl glass-inner"
          >
            <div className="flex items-center justify-between mb-3">
              <p className="text-mtu-navy-800 dark:text-white font-medium flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-mtu-turquoise-400" />
                Excel İçe Aktarma Sonucu
              </p>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={() => setImportResult(null)}
              >
                <XCircle className="w-4 h-4 text-mtu-gray-400" />
              </Button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-3">
              <div className="text-center p-2 rounded-lg bg-white/5">
                <p className="text-lg font-bold text-mtu-navy-800 dark:text-white">{importResult.totalRows}</p>
                <p className="text-xs text-mtu-gray-400">{t('common.total')}</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-mtu-turquoise-500/10">
                <p className="text-lg font-bold text-mtu-turquoise-500 dark:text-mtu-turquoise-400">{importResult.assigned}</p>
                <p className="text-xs text-mtu-gray-400">Eklenen</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-mtu-gold-500/10">
                <p className="text-lg font-bold text-mtu-gold-500 dark:text-mtu-gold-400">{importResult.reactivated}</p>
                <p className="text-xs text-mtu-gray-400">Yeniden Aktif</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-blue-500/10">
                <p className="text-lg font-bold text-blue-500 dark:text-blue-400">{importResult.alreadyAssigned}</p>
                <p className="text-xs text-mtu-gray-400">Zaten Kayıtlı</p>
              </div>
              <div className="text-center p-2 rounded-lg bg-mtu-orange-500/10">
                <p className="text-lg font-bold text-mtu-orange-500 dark:text-mtu-orange-400">{importResult.failCount || importResult.failedRows?.length || 0}</p>
                <p className="text-xs text-mtu-gray-400">Başarısız</p>
              </div>
            </div>
            {/* Failed rows details */}
            {importResult.failedRows && importResult.failedRows.length > 0 && (
              <div className="mt-2">
                <p className="text-sm text-mtu-orange-500 dark:text-mtu-orange-400 font-medium mb-2 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Başarısız Satırlar
                </p>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {importResult.failedRows.map((row, i) => (
                    <div key={i} className="text-xs text-mtu-gray-600 dark:text-mtu-gray-300 flex gap-2 p-1.5 rounded bg-mtu-orange-500/5">
                      <span className="text-mtu-orange-500 dark:text-mtu-orange-400 font-medium">Satır {row.row}:</span>
                      <span>{row.studentNumber || row.email || '-'}</span>
                      <span className="text-mtu-gray-400">—</span>
                      <span className="text-mtu-orange-400 dark:text-mtu-orange-300">{row.reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {showAddPanel ? (
            /* Add Students Panel */
            <motion.div
              key="add"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <GlassCard variant="default" padding="md">
                {/* Header with Select All and Bulk Action */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    {filteredAvailable.length > 0 && (
                      <Checkbox
                        variant="glass"
                        size="sm"
                        checked={selectedStudents.size === filteredAvailable.length && filteredAvailable.length > 0}
                        indeterminate={selectedStudents.size > 0 && selectedStudents.size < filteredAvailable.length}
                        onChange={handleSelectAll}
                      />
                    )}
                    <h4 className="text-mtu-navy-800 dark:text-white font-medium">Eklenebilir Öğrenciler</h4>
                    {filteredAvailable.length > 0 && (
                      <span className="text-sm text-mtu-gray-400">({filteredAvailable.length})</span>
                    )}
                  </div>
                  {selectedStudents.size > 0 && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={handleBulkAssign}
                      disabled={bulkAssignMutation.isPending}
                    >
                      <CheckSquare className="w-4 h-4 mr-2" />
                      {selectedStudents.size} Öğrenci Ekle
                    </Button>
                  )}
                </div>

                {/* Bulk Result Display */}
                {bulkResult && (
                  <div className="mb-3 p-3 rounded-lg bg-mtu-turquoise-500/10 border border-mtu-turquoise-500/30">
                    <p className="text-mtu-navy-800 dark:text-white font-medium mb-2 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-mtu-turquoise-400" />
                      İşlem Sonucu
                    </p>
                    <div className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300 grid grid-cols-2 gap-1">
                      <span>Toplam: {bulkResult.totalRows}</span>
                      <span>Eklenen: {bulkResult.assigned}</span>
                      {bulkResult.reactivated > 0 && (
                        <span>Yeniden aktif: {bulkResult.reactivated}</span>
                      )}
                      {bulkResult.alreadyAssigned > 0 && (
                        <span>Zaten kayıtlı: {bulkResult.alreadyAssigned}</span>
                      )}
                    </div>
                  </div>
                )}

                {loadingAll ? (
                  <div className="flex justify-center py-8">
                    <Spinner />
                  </div>
                ) : filteredAvailable.length === 0 ? (
                  <div className="text-center py-8 text-mtu-gray-400">
                    <XCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
                    <p>Eklenebilir öğrenci bulunamadı</p>
                    <p className="text-xs mt-1">Tüm öğrenciler zaten kayıtlı veya Excel ile toplu ekleme yapabilirsiniz</p>
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto space-y-2">
                    {filteredAvailable.slice(0, 50).map((student) => (
                      <div
                        key={student.id}
                        role="button"
                        tabIndex={0}
                        className="flex items-center justify-between p-3 glass-inner hover:bg-white/10 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-mtu-turquoise-500/50"
                        onClick={() => handleToggleStudent(student.id)}
                        onKeyDown={(e) => {
  
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleToggleStudent(student.id);
                          }
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <Checkbox
                            variant="glass"
                            size="sm"
                            checked={selectedStudents.has(student.id)}
                            onChange={() => handleToggleStudent(student.id)}
                          />
                          <div>
                            <p className="text-mtu-navy-800 dark:text-white font-medium">
                              {student.firstName} {student.lastName}
                            </p>
                            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                              {student.studentNumber}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
  
                            e.stopPropagation();
                            assignMutation.mutate(student.id);
                          }}
                          disabled={assignMutation.isPending}
                          title="Tek öğrenci ekle"
                        >
                          <UserPlus className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            </motion.div>
          ) : (
            /* Enrolled Students List */
            <motion.div
              key="list"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <GlassCard variant="default" padding="md">
                <div className="flex items-center gap-3 mb-3">
                  <div className="p-2 rounded-lg bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10">
                    <Users className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
                  </div>
                  <h4 className="text-mtu-navy-800 dark:text-white font-medium">Kayıtlı Öğrenciler</h4>
                </div>
                {loadingEnrolled ? (
                  <div className="flex justify-center py-8">
                    <Spinner />
                  </div>
                ) : filteredEnrolled.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-mtu-turquoise-100/50 dark:bg-mtu-turquoise-500/10 flex items-center justify-center">
                      <Users className="w-8 h-8 text-mtu-turquoise-400" />
                    </div>
                    <p className="text-mtu-gray-500 dark:text-mtu-gray-400">Kayıtlı öğrenci yok</p>
                  </div>
                ) : (
                  <div className="max-h-80 overflow-y-auto space-y-2">
                    {filteredEnrolled.map((student, index) => (
                      <motion.div
                        key={student.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: index * 0.02 }}
                        className="flex items-center justify-between p-3 glass-inner hover:bg-white/10 transition-colors border-l-2 border-l-mtu-turquoise-400/50"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-mtu-turquoise-400 to-mtu-turquoise-600 flex items-center justify-center text-white text-sm font-bold shadow-sm">
                            {student.firstName[0]}
                            {student.lastName[0]}
                          </div>
                          <div>
                            <p className="text-mtu-navy-800 dark:text-white font-medium">
                              {student.firstName} {student.lastName}
                            </p>
                            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                              {student.studentNumber}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant="success" size="xs" className="flex items-center gap-1">
                            <CheckCircle className="w-3 h-3" />
                            Kayıtlı
                          </Badge>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-mtu-orange-500 hover:text-mtu-orange-400 hover:bg-mtu-orange-500/10"
                            onClick={() => removeStudentMutation.mutate(student.id)}
                            disabled={removeStudentMutation.isPending}
                            title="Dersten Çıkar"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </GlassCard>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </Modal>
  );
}
