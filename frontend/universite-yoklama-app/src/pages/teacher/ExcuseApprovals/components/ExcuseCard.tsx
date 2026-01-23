'use client';

import { motion } from 'framer-motion';
import {
  User, Calendar, Clock, BookOpen, Beaker,
  FileText, Eye, Check, X
} from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import type { ExcuseRequest } from '../types';
import { statusConfig, sessionTypeConfig } from '../types';

interface ExcuseCardProps {
  excuse: ExcuseRequest;
  onReview: (excuse: ExcuseRequest) => void;
  index: number;
}

export default function ExcuseCard({
  excuse,
  onReview,
  index,
}: ExcuseCardProps) {
  // Default config for safety
  const defaultStatusConfig = {
    label: 'Bilinmiyor',
    color: 'text-mtu-gray-400',
    bgColor: 'bg-mtu-gray-500/20',
    borderColor: 'border-mtu-gray-500/30',
  };

  const defaultTypeConfig = {
    label: 'Bilinmiyor',
    color: 'text-mtu-gray-400',
    bgColor: 'bg-mtu-gray-500/20',
  };

  const sConfig = statusConfig[excuse.status] ?? defaultStatusConfig;
  const typeConfig = sessionTypeConfig[excuse.sessionType] ?? defaultTypeConfig;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('tr-TR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const isPending = excuse.status === 'Pending';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={`
        p-4 rounded-xl border transition-colors
        ${isPending
          ? 'bg-amber-500/5 border-amber-500/30 hover:bg-amber-500/10'
          : 'bg-white/5 border-white/10 hover:bg-white/10'
        }
      `}
    >
      <div className="flex flex-col lg:flex-row lg:items-start gap-4">
        {/* Student Info */}
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className={`
            w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0
            ${sConfig.bgColor}
          `}>
            <User className={`w-5 h-5 ${sConfig.color}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h4 className="font-semibold text-white truncate">
                {excuse.studentName}
              </h4>
              <Badge
                variant="default"
                size="xs"
                className={`${sConfig.bgColor} ${sConfig.borderColor}`}
              >
                <span className={`flex items-center gap-1 ${sConfig.color}`}>
                  {excuse.status === 'Approved' && <Check className="w-3 h-3" />}
                  {excuse.status === 'Rejected' && <X className="w-3 h-3" />}
                  {sConfig.label}
                </span>
              </Badge>
            </div>
            <p className="text-sm text-mtu-gray-400 mb-2">
              {excuse.studentNumber}
            </p>

            {/* Course & Session Info */}
            <div className="flex items-center gap-3 flex-wrap text-sm">
              <div className="flex items-center gap-1 text-mtu-gray-400">
                <BookOpen className="w-4 h-4" />
                <span>{excuse.courseCode}</span>
              </div>
              <Badge
                variant="default"
                size="xs"
                className={typeConfig.bgColor}
              >
                <span className={typeConfig.color}>
                  {excuse.sessionType === 'Theoretical' ? (
                    <BookOpen className="w-3 h-3 inline mr-1" />
                  ) : (
                    <Beaker className="w-3 h-3 inline mr-1" />
                  )}
                  {typeConfig.label}
                </span>
              </Badge>
              <div className="flex items-center gap-1 text-mtu-gray-500">
                <Calendar className="w-4 h-4" />
                <span>{formatDate(excuse.sessionDate)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Reason */}
        <div className="flex-1 min-w-0 lg:max-w-md">
          <p className="text-sm text-mtu-gray-300 line-clamp-2">
            {excuse.reason}
          </p>
          {excuse.documentPath && (
            <div className="flex items-center gap-1 mt-2 text-xs text-mtu-turquoise-400">
              <FileText className="w-3 h-3" />
              <span>Belge mevcut</span>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <div className="text-right mr-2 hidden sm:block">
            <p className="text-xs text-mtu-gray-500">Talep</p>
            <p className="text-sm text-mtu-gray-400">
              {formatDate(excuse.createdAt)}
            </p>
            <div className="flex items-center justify-end gap-1 text-xs text-mtu-gray-500 mt-0.5">
              <Clock className="w-3 h-3" />
              <span>{formatTime(excuse.createdAt)}</span>
            </div>
          </div>

          {isPending ? (
            <>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onReview(excuse)}
                className="text-mtu-turquoise-400 hover:bg-mtu-turquoise-500/10"
              >
                <Eye className="w-4 h-4 mr-1" />
                İncele
              </Button>
            </>
          ) : (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onReview(excuse)}
              className="text-mtu-gray-400 hover:bg-white/10"
            >
              <Eye className="w-4 h-4 mr-1" />
              Detay
            </Button>
          )}
        </div>
      </div>

      {/* Rejection Reason */}
      {excuse.status === 'Rejected' && excuse.rejectionReason && (
        <div className="mt-3 p-3 rounded-lg bg-red-500/10 border border-red-500/30">
          <p className="text-xs text-red-400 font-medium mb-1">Red Nedeni:</p>
          <p className="text-sm text-red-300">{excuse.rejectionReason}</p>
        </div>
      )}
    </motion.div>
  );
}
