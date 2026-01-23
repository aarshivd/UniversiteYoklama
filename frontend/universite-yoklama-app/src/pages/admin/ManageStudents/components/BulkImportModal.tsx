'use client';

import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle,
  XCircle,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { authApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';

import type { ImportRow, ImportResult } from '../types';
import { EXCEL_TEMPLATE_COLUMNS } from '../types';

interface BulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  faculties: { id: number; name: string }[];
  departments: { id: number; name: string; facultyId: number }[];
}

export default function BulkImportModal({
  isOpen,
  onClose,
  onSuccess,
  faculties,
  departments,
}: BulkImportModalProps) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewData, setPreviewData] = useState<ImportRow[]>([]);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Validate row
  const toStringValue = useCallback((value: unknown): string => {
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return value.toString();
    return '';
  }, []);

  const validateRow = useCallback((row: Record<string, unknown>, rowNumber: number): ImportRow => {
    const errors: string[] = [];

    const email = toStringValue(row['E-posta']) || toStringValue(row['email']);
    const firstName = toStringValue(row['Ad']) || toStringValue(row['firstName']);
    const lastName = toStringValue(row['Soyad']) || toStringValue(row['lastName']);
    const studentNumber = toStringValue(row['Öğrenci No']) || toStringValue(row['studentNumber']);
    const departmentName = toStringValue(row['Bölüm Adı']) || toStringValue(row['departmentName']);

    if (!email) errors.push('E-posta gerekli');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Geçersiz e-posta');

    if (!firstName) errors.push('Ad gerekli');
    if (!lastName) errors.push('Soyad gerekli');
    if (!studentNumber) errors.push('Öğrenci numarası gerekli');

    // Find department by name
    let departmentId: number | undefined;
    let facultyId: number | undefined;

    if (departmentName) {
      const department = departments.find(
        (d) => d.name.toLowerCase() === departmentName.toLowerCase()
      );
      if (department) {
        departmentId = department.id;
        facultyId = department.facultyId;
      }
    }

    return {
      rowNumber,
      email,
      firstName,
      lastName,
      studentNumber,
      departmentName,
      departmentId,
      facultyId,
      isValid: errors.length === 0,
      errors,
    };
  }, [toStringValue, departments]);

  // Handle file upload
  const handleFileUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });

        const firstSheetName = workbook.SheetNames[0];
        if (!firstSheetName) {
          toast.error('Excel dosyasında sayfa bulunamadı.');
          return;
        }

        const worksheet = workbook.Sheets[firstSheetName];
        if (!worksheet) {
          toast.error('Excel sayfası okunamadı.');
          return;
        }

        const jsonData = XLSX.utils.sheet_to_json(worksheet) as Record<string, unknown>[];

        const validatedData = jsonData.map((row, index) =>
          validateRow(row, index + 2) // +2 for header row and 1-based index
        );

        setPreviewData(validatedData);
        setImportResult(null);
      } catch (error) {
        toast.error('Dosya okunamadı. Lütfen geçerli bir Excel dosyası seçin.');
      }
    };
    reader.readAsArrayBuffer(file);
  }, [validateRow]);

  // Handle drag & drop
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const file = e.dataTransfer.files[0];
      if (file && (file.name.endsWith('.xlsx') || file.name.endsWith('.xls'))) {
        handleFileUpload(file);
      } else {
        toast.error('Lütfen bir Excel dosyası (.xlsx veya .xls) seçin');
      }
    },
    [handleFileUpload]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Handle file input
  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
    // Reset input value so same file can be selected again
    e.target.value = '';
  };

  // Handle click to open file dialog
  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  // Download template
  const downloadTemplate = () => {
    const ws = XLSX.utils.aoa_to_sheet([EXCEL_TEMPLATE_COLUMNS]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Öğrenciler');
    XLSX.writeFile(wb, 'ogrenci_import_sablonu.xlsx');
  };

  // Import mutation
  const importMutation = useMutation({
    mutationFn: async () => {
      const validRows = previewData.filter((row) => row.isValid);
      const results: { success: boolean; row: number; message?: string }[] = [];

      for (const row of validRows) {
        try {
          // facultyId ve departmentId yoksa hata ver
          if (!row.facultyId || !row.departmentId) {
            results.push({
              success: false,
              row: row.rowNumber,
              message: 'Bölüm bilgisi bulunamadı',
            });
            continue;
          }

          await authApi.register({
            email: row.email,
            password: 'Student123!', // Default password
            firstName: row.firstName,
            lastName: row.lastName,
            studentNumber: row.studentNumber,
            userType: 'Student',
            facultyId: row.facultyId,
            departmentId: row.departmentId,
          });
          results.push({ success: true, row: row.rowNumber });
        } catch (error: unknown) {
          const axiosError = error as { response?: { data?: { message?: string } } };
          results.push({
            success: false,
            row: row.rowNumber,
            message: axiosError.response?.data?.message || 'Kayıt oluşturulamadı',
          });
        }
      }

      return {
        totalRows: previewData.length,
        successCount: results.filter((r) => r.success).length,
        errorCount: results.filter((r) => !r.success).length,
        errors: results
          .filter((r) => !r.success)
          .map((r) => ({ row: r.row, message: r.message || '' })),
      };
    },
    onSuccess: (result) => {
      setImportResult(result);
      queryClient.invalidateQueries({ queryKey: ['admin-students'] });

      if (result.errorCount === 0) {
        toast.success(`${result.successCount} öğrenci başarıyla eklendi`);
      } else {
        toast.error(`${result.errorCount} kayıt eklenemedi`);
      }
    },
    onError: () => {
      toast.error('İçe aktarma sırasında bir hata oluştu');
    },
  });

  // Reset
  const handleReset = () => {
    setPreviewData([]);
    setImportResult(null);
  };

  const handleClose = () => {
    handleReset();
    onClose();
    if (importResult && importResult.successCount > 0) {
      onSuccess();
    }
  };

  const validCount = previewData.filter((r) => r.isValid).length;
  const errorCount = previewData.filter((r) => !r.isValid).length;

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Toplu Öğrenci İçe Aktarma"
      size="xl"
    >
      <div className="space-y-6">
        {/* Template Download */}
        <GlassCard variant="light" padding="md">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-white font-medium">Excel Şablonu</h4>
              <p className="text-sm text-mtu-gray-400">
                Öğrenci bilgilerini bu şablona göre doldurun
              </p>
            </div>
            <Button variant="outline" onClick={downloadTemplate} className="border-white/20">
              <Download className="w-4 h-4 mr-2" />
              Şablonu İndir
            </Button>
          </div>
        </GlassCard>

        {/* File Upload Area */}
        {previewData.length === 0 && !importResult && (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={handleUploadClick}
            className={`
              border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer
              ${
                isDragging
                  ? 'border-mtu-turquoise-500 bg-mtu-turquoise-500/10'
                  : 'border-white/20 hover:border-white/40'
              }
            `}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileInput}
              className="hidden"
              aria-label="Excel dosyası seçin"
            />
            <FileSpreadsheet className="w-12 h-12 text-mtu-gray-400 mx-auto mb-4" />
            <p className="text-white font-medium mb-2">
              Excel dosyasını sürükleyip bırakın
            </p>
            <p className="text-sm text-mtu-gray-400">veya tıklayarak seçin</p>
            <p className="text-xs text-mtu-gray-500 mt-2">.xlsx veya .xls formatında</p>
          </div>
        )}

        {/* Faculty Info Badge */}
        {faculties.length > 0 && (
          <div className="flex items-center gap-2 text-sm text-mtu-gray-400">
            <Badge variant="outline" size="sm">
              {faculties.length} Fakülte Mevcut
            </Badge>
          </div>
        )}

        {/* Preview Table */}
        <AnimatePresence mode="wait">
        {previewData.length > 0 && !importResult && (
          <motion.div
            key="preview"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <GlassCard variant="light" padding="none">
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <h4 className="text-white font-medium">Önizleme</h4>
                  <Badge variant="info" size="sm">
                    {previewData.length} satır
                  </Badge>
                  {validCount > 0 && (
                    <Badge variant="success" size="sm">
                      <CheckCircle className="w-3 h-3 mr-1" />
                      {validCount} geçerli
                    </Badge>
                  )}
                  {errorCount > 0 && (
                    <Badge variant="error" size="sm">
                      <XCircle className="w-3 h-3 mr-1" />
                      {errorCount} hatalı
                    </Badge>
                  )}
                </div>
                <Button variant="ghost" size="sm" onClick={handleReset}>
                  <Trash2 className="w-4 h-4 mr-1" />
                  Temizle
                </Button>
              </div>

              <div className="max-h-80 overflow-y-auto">
                <table className="w-full">
                  <thead className="sticky top-0 bg-mtu-navy-600">
                    <tr className="border-b border-white/10">
                      <th className="text-left py-3 px-4 text-xs font-medium text-mtu-gray-400">
                        Satır
                      </th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-mtu-gray-400">
                        Durum
                      </th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-mtu-gray-400">
                        Ad Soyad
                      </th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-mtu-gray-400">
                        E-posta
                      </th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-mtu-gray-400">
                        Öğrenci No
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.map((row) => (
                      <tr
                        key={row.rowNumber}
                        className={`border-b border-white/5 ${
                          row.isValid ? '' : 'bg-red-500/10'
                        }`}
                      >
                        <td className="py-3 px-4 text-sm text-mtu-gray-400">
                          {row.rowNumber}
                        </td>
                        <td className="py-3 px-4">
                          {row.isValid ? (
                            <CheckCircle className="w-4 h-4 text-green-400" />
                          ) : (
                            <div className="flex items-center gap-1">
                              <XCircle className="w-4 h-4 text-red-400" />
                              <span className="text-xs text-red-400">
                                {row.errors.join(', ')}
                              </span>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-sm text-white">
                          {row.firstName} {row.lastName}
                        </td>
                        <td className="py-3 px-4 text-sm text-mtu-gray-300">
                          {row.email}
                        </td>
                        <td className="py-3 px-4 text-sm text-mtu-gray-300">
                          {row.studentNumber}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </GlassCard>
          </motion.div>
        )}

        {/* Import Result */}
        {importResult && (
          <motion.div
            key="result"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <GlassCard variant="light" padding="lg">
              <div className="text-center">
                {importResult.errorCount === 0 ? (
                  <CheckCircle className="w-16 h-16 text-green-400 mx-auto mb-4" />
                ) : (
                  <AlertCircle className="w-16 h-16 text-yellow-400 mx-auto mb-4" />
                )}

                <h3 className="text-xl font-bold text-white mb-2">
                  İçe Aktarma Tamamlandı
                </h3>

                <div className="flex items-center justify-center gap-6 mb-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-400">
                      {importResult.successCount}
                    </p>
                    <p className="text-sm text-mtu-gray-400">Başarılı</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-red-400">
                      {importResult.errorCount}
                    </p>
                    <p className="text-sm text-mtu-gray-400">Hatalı</p>
                  </div>
                </div>

                {importResult.errors.length > 0 && (
                  <div className="mt-4 p-4 rounded-lg bg-red-500/10 text-left">
                    <p className="text-sm font-medium text-red-400 mb-2">Hatalar:</p>
                    <ul className="text-sm text-red-300 space-y-1">
                      {importResult.errors.slice(0, 5).map((err, i) => (
                        <li key={i}>
                          Satır {err.row}: {err.message}
                        </li>
                      ))}
                      {importResult.errors.length > 5 && (
                        <li>...ve {importResult.errors.length - 5} hata daha</li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            </GlassCard>
          </motion.div>
        )}
        </AnimatePresence>

        {/* Actions */}
        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <Button
            variant="outline"
            onClick={handleClose}
            className="border-white/20"
          >
            {importResult ? 'Kapat' : 'İptal'}
          </Button>
          {previewData.length > 0 && !importResult && (
            <Button
              variant="primary"
              onClick={() => importMutation.mutate()}
              disabled={validCount === 0 || importMutation.isPending}
            >
              {importMutation.isPending ? (
                <>
                  <Spinner size="sm" className="mr-2" />
                  İçe Aktarılıyor...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 mr-2" />
                  {validCount} Öğrenciyi İçe Aktar
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
