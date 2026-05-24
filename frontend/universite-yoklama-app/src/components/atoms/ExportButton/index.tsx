'use client';

import { useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { useTranslation } from '@/hooks/useTranslation';
import { STORAGE_KEYS } from '@/utils/constants';

interface ExportButtonProps {
  format: 'pdf' | 'xlsx';
  url?: string;
  onClick?: () => void | Promise<void>;
  label?: string;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'primary' | 'secondary' | 'ghost';
  filename?: string;
}

export function ExportButton({
  format,
  url,
  onClick,
  label,
  disabled,
  size = 'sm',
  variant = 'secondary',
  filename,
}: ExportButtonProps) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);

  const defaultLabel = format === 'pdf'
    ? t('report.exportPdf', 'PDF İndir')
    : t('report.exportExcel', 'Excel İndir');

  const Icon = format === 'pdf' ? FileText : FileSpreadsheet;

  const handleClick = async () => {
    if (loading) return;

    if (onClick) {
      setLoading(true);
      try {
        await onClick();
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!url) return;

    setLoading(true);
    try {
      const token = sessionStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN) ?? localStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
      const response = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!response.ok) throw new Error('Export failed');
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = filename ?? `export.${format === 'xlsx' ? 'xlsx' : 'pdf'}`;
      a.click();
      URL.revokeObjectURL(objectUrl);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={disabled || loading}
      onClick={handleClick}
      aria-label={label ?? defaultLabel}
    >
      {loading ? (
        <Download className="w-4 h-4 animate-pulse" />
      ) : (
        <Icon className="w-4 h-4" />
      )}
      {label ?? defaultLabel}
    </Button>
  );
}
