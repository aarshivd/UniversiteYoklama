'use client';

import { motion } from 'framer-motion';
import {
  FileText,
  User,
  BookOpen,
  Clock,
  MoreVertical,
  Eye,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import {
  ActionMenu,
  ActionMenuContent,
  ActionMenuItem,
  ActionMenuTrigger,
} from '@/components/atoms/ActionMenu';
import type { Excuse } from '../types';
import { STATUS_LABELS } from '../types';

interface ExcuseTableProps {
  excuses: Excuse[];
  isLoading: boolean;
  selectedIds: number[];
  onSelectionChange: (ids: number[]) => void;
  onView: (excuse: Excuse) => void;
  onApprove: (excuse: Excuse) => void;
  onReject: (excuse: Excuse) => void;
}

export default function ExcuseTable({
  excuses,
  isLoading,
  selectedIds,
  onSelectionChange,
  onView,
  onApprove,
  onReject,
}: ExcuseTableProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  };

  const toggleSelection = (id: number) => {
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((i) => i !== id));
    } else {
      onSelectionChange([...selectedIds, id]);
    }
  };

  const toggleAll = () => {
    const pendingIds = excuses
      .filter((e) => e.status === 'Pending')
      .map((e) => e.id);

    if (selectedIds.length === pendingIds.length) {
      onSelectionChange([]);
    } else {
      onSelectionChange(pendingIds);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (excuses.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <FileText className="w-12 h-12 text-mtu-gray-500 mb-4" />
        <h3 className="text-lg font-medium text-white mb-2">Mazeret Bulunamadı</h3>
        <p className="text-mtu-gray-400">
          Arama kriterlerinize uygun mazeret bulunamadı.
        </p>
      </div>
    );
  }

  const pendingExcuses = excuses.filter((e) => e.status === 'Pending');

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-white/10">
            <th className="py-4 px-4 text-left">
              {pendingExcuses.length > 0 && (
                <input
                  type="checkbox"
                  checked={selectedIds.length === pendingExcuses.length && pendingExcuses.length > 0}
                  onChange={toggleAll}
                  className="rounded border-white/20 bg-white/5 text-mtu-turquoise-500 focus:ring-mtu-turquoise-500"
                  aria-label="Tüm bekleyen mazeretleri seç"
                />
              )}
            </th>
            <th className="text-left py-4 px-4 text-sm font-medium text-mtu-gray-400">
              Öğrenci
            </th>
            <th className="text-left py-4 px-4 text-sm font-medium text-mtu-gray-400">
              Ders / Oturum
            </th>
            <th className="text-left py-4 px-4 text-sm font-medium text-mtu-gray-400">
              Tarih
            </th>
            <th className="text-left py-4 px-4 text-sm font-medium text-mtu-gray-400">
              Durum
            </th>
            <th className="text-right py-4 px-4 text-sm font-medium text-mtu-gray-400">
              İşlemler
            </th>
          </tr>
        </thead>
        <tbody>
          {excuses.map((excuse, index) => (
            <motion.tr
              key={excuse.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.02 }}
              className={`border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer ${
                selectedIds.includes(excuse.id) ? 'bg-mtu-turquoise-500/10' : ''
              }`}
              onClick={() => onView(excuse)}
            >
              {/* Checkbox */}
              <td className="py-4 px-4" onClick={(e) => e.stopPropagation()}>
                {excuse.status === 'Pending' && (
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(excuse.id)}
                    onChange={() => toggleSelection(excuse.id)}
                    className="rounded border-white/20 bg-white/5 text-mtu-turquoise-500 focus:ring-mtu-turquoise-500"
                    aria-label={`${excuse.studentName || 'Öğrenci'} - ${excuse.courseName} mazeretini seç`}
                  />
                )}
              </td>

              {/* Student Info */}
              <td className="py-4 px-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-mtu-turquoise-500/20 flex items-center justify-center text-mtu-turquoise-400 font-medium">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-white font-medium">
                      {excuse.studentName || 'Bilinmiyor'}
                    </p>
                    <p className="text-sm text-mtu-gray-400">
                      {excuse.studentNumber}
                    </p>
                  </div>
                </div>
              </td>

              {/* Course Info */}
              <td className="py-4 px-4">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-mtu-turquoise-400 shrink-0" />
                  <div>
                    <p className="text-white font-medium">{excuse.courseName}</p>
                    <p className="text-sm text-mtu-gray-400">
                      {excuse.courseCode} • {excuse.sessionType}
                    </p>
                  </div>
                </div>
              </td>

              {/* Date */}
              <td className="py-4 px-4">
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="w-4 h-4 text-mtu-gray-500" />
                  <span className="text-mtu-gray-300">
                    {formatDate(excuse.sessionDate)}
                  </span>
                </div>
              </td>

              {/* Status */}
              <td className="py-4 px-4">
                <Badge
                  variant={
                    excuse.status === 'Approved'
                      ? 'success'
                      : excuse.status === 'Rejected'
                      ? 'error'
                      : 'warning'
                  }
                  size="sm"
                >
                  {STATUS_LABELS[excuse.status || 'Pending']}
                </Badge>
              </td>

              {/* Actions */}
              <td className="py-4 px-4 text-right">
                <ActionMenu>
                  <ActionMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreVertical className="w-4 h-4" />
                    </Button>
                  </ActionMenuTrigger>
                  <ActionMenuContent align="end">
                    <ActionMenuItem onClick={() => onView(excuse)}>
                      <Eye className="w-4 h-4 mr-2" />
                      Detay Görüntüle
                    </ActionMenuItem>
                    {excuse.status === 'Pending' && (
                      <>
                        <ActionMenuItem onClick={() => onApprove(excuse)}>
                          <CheckCircle className="w-4 h-4 mr-2 text-green-400" />
                          Onayla
                        </ActionMenuItem>
                        <ActionMenuItem
                          onClick={() => onReject(excuse)}
                          className="text-red-400 focus:text-red-400"
                        >
                          <XCircle className="w-4 h-4 mr-2" />
                          Reddet
                        </ActionMenuItem>
                      </>
                    )}
                  </ActionMenuContent>
                </ActionMenu>
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
