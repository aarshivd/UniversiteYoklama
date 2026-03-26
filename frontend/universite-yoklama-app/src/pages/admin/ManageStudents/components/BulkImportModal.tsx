'use client';

import { useTranslation } from '@/hooks/useTranslation';

import { useState, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import * as XLSX from 'xlsx-js-style';
import { Modal } from '@/components/organisms/Modal';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { usersApi } from '@/services/api';
import { toast } from '@/components/molecules/Toast';

import type { ImportRow, ImportResult } from '../types';
import { EXCEL_TEMPLATE_COLUMNS } from '../types';

interface BulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function BulkImportModal({
  isOpen,
  onClose,
  onSuccess,
}: BulkImportModalProps) {
  const { t } = useTranslation();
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

    const email = toStringValue(row[t('auth.email')]) || toStringValue(row['email']);
    const firstName = toStringValue(row['Ad']) || toStringValue(row['firstName']);
    const lastName = toStringValue(row['Soyad']) || toStringValue(row['lastName']);
    const studentNumber = toStringValue(row['Öğrenci No']) || toStringValue(row['studentNumber']);

    if (!email) errors.push('E-posta gerekli');
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Geçersiz e-posta');

    if (!firstName) errors.push('Ad gerekli');
    if (!lastName) errors.push('Soyad gerekli');
    if (!studentNumber) errors.push('Öğrenci numarası gerekli');

    return {
      rowNumber,
      email,
      firstName,
      lastName,
      studentNumber,
      isValid: errors.length === 0,
      errors,
    };
  }, [toStringValue]);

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
          await usersApi.create({
            email: row.email,
            password: 'Student123!', // Default password
            firstName: row.firstName,
            lastName: row.lastName,
            studentNumber: row.studentNumber,
            userType: 'Student',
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
        <GlassCard variant="light" padding="md" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10">
                <FileSpreadsheet className="w-5 h-5 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
              </div>
              <div>
                <h4 className="text-mtu-navy-800 dark:text-white font-medium">Excel Şablonu</h4>
                <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
                  Öğrenci bilgilerini bu şablona göre doldurun
                </p>
              </div>
            </div>
            <Button variant="secondary" onClick={downloadTemplate}>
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
                  : 'border-mtu-navy-200/40 dark:border-white/20 hover:border-mtu-turquoise-400 dark:hover:border-mtu-turquoise-500/40 hover:bg-mtu-turquoise-50/20 dark:hover:bg-mtu-turquoise-500/5'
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
            <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-mtu-navy-100 to-mtu-navy-50 dark:from-mtu-navy-500/20 dark:to-mtu-navy-400/10 flex items-center justify-center mx-auto mb-4">
              <Upload className="w-8 h-8 text-mtu-navy-500 dark:text-mtu-navy-300" />
            </div>
            <p className="text-mtu-navy-800 dark:text-white font-medium mb-2">
              Excel dosyasını sürükleyip bırakın
            </p>
            <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">veya tıklayarak seçin</p>
            <p className="text-xs text-mtu-gray-500 mt-2">.xlsx veya .xls formatında</p>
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
            <GlassCard variant="light" padding="none" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
              <div className="p-4 border-b border-mtu-navy-100/50 dark:border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <h4 className="text-mtu-navy-800 dark:text-white font-medium">Önizleme</h4>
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
                  Temizle
                </Button>
              </div>

              <div className="max-h-80 overflow-y-auto">
                <table className="w-full">
                  <thead className="sticky top-0 bg-mtu-turquoise-50/50 dark:bg-mtu-turquoise-900/20">
                    <tr className="border-b border-mtu-navy-100/30 dark:border-white/10">
                      <th className="text-left py-3 px-4 text-xs font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
                        Satır
                      </th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
                        Durum
                      </th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
                        Ad Soyad
                      </th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
                        E-posta
                      </th>
                      <th className="text-left py-3 px-4 text-xs font-medium text-mtu-gray-500 dark:text-mtu-gray-400">
                        Öğrenci No
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.map((row) => (
                      <tr
                        key={row.rowNumber}
                        className={`border-b border-mtu-navy-100/20 dark:border-white/5 ${
                          row.isValid ? '' : 'bg-red-500/10'
                        }`}
                      >
                        <td className="py-3 px-4 text-sm text-mtu-gray-500 dark:text-mtu-gray-400">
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
                        <td className="py-3 px-4 text-sm text-mtu-navy-800 dark:text-white">
                          {row.firstName} {row.lastName}
                        </td>
                        <td className="py-3 px-4 text-sm text-mtu-gray-600 dark:text-mtu-gray-300">
                          {row.email}
                        </td>
                        <td className="py-3 px-4 text-sm text-mtu-gray-600 dark:text-mtu-gray-300">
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
            <GlassCard variant="light" padding="lg" className="border border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/20">
              <div className="text-center">
                {importResult.errorCount === 0 ? (
                  <div className="w-20 h-20 rounded-2xl bg-linear-to-br from-green-100 to-green-50 dark:from-green-500/20 dark:to-green-400/10 flex items-center justify-center mx-auto mb-4">
                    <CheckCircle className="w-10 h-10 text-green-500 dark:text-green-400" />
                  </div>
                ) : (
                  <div className="w-20 h-20 rounded-2xl bg-linear-to-br from-mtu-gold-100 to-mtu-gold-50 dark:from-mtu-gold-500/20 dark:to-mtu-gold-400/10 flex items-center justify-center mx-auto mb-4">
                    <AlertCircle className="w-10 h-10 text-mtu-gold-500 dark:text-mtu-gold-400" />
                  </div>
                )}

                <h3 className="text-xl font-bold text-mtu-navy-800 dark:text-white mb-2">
                  İçe Aktarma Tamamlandı
                </h3>

                <div className="flex items-center justify-center gap-6 mb-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-green-400">
                      {importResult.successCount}
                    </p>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">{t('common.success')}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-red-400">
                      {importResult.errorCount}
                    </p>
                    <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Hatalı</p>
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
        <div className="flex justify-end gap-3 pt-4 border-t border-mtu-navy-100/50 dark:border-white/10">
          <Button
            variant="ghost"
            onClick={handleClose}
          >
            {importResult ? 'Kapat' : 'İptal'}
          </Button>
          {previewData.length > 0 && !importResult && (
            <Button
              variant="action"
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
