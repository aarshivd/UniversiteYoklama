'use client';

import { motion } from 'framer-motion';
import {
  Smartphone,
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
  ActionMenuTrigger,
  ActionMenuContent,
  ActionMenuItem,
} from '@/components/atoms/ActionMenu';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import type { DeviceChangeRequest } from '../types';
import { STATUS_LABELS } from '../types';

interface RequestTableProps {
  requests: DeviceChangeRequest[];
  isLoading: boolean;
  onView: (request: DeviceChangeRequest) => void;
  onApprove: (request: DeviceChangeRequest) => void;
  onReject: (request: DeviceChangeRequest) => void;
}

export default function RequestTable({
  requests,
  isLoading,
  onView,
  onApprove,
  onReject,
}: Readonly<RequestTableProps>) {
  // Accessibility: Reduced motion support
  const reducedMotion = usePrefersReducedMotion();
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <Smartphone className="w-12 h-12 text-mtu-gray-500 mb-4" />
        <h3 className="text-lg font-medium text-white mb-2">Talep Bulunamadı</h3>
        <p className="text-mtu-gray-400">
          Arama kriterlerinize uygun talep bulunamadı.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-white/10">
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-400">
              Öğrenci
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-400">
              Cihaz Bilgisi
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-400">
              Talep Tarihi
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-400">
              Durum
            </th>
            <th className="text-right py-4 px-6 text-sm font-medium text-mtu-gray-400">
              İşlemler
            </th>
          </tr>
        </thead>
        <tbody>
          {requests.map((request, index) => {
            return (
              <motion.tr
                key={request.id}
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={reducedMotion ? { duration: 0 } : { delay: index * 0.02 }}
                className="border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer"
                onClick={() => onView(request)}
              >
                {/* Student Info */}
                <td className="py-4 px-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-mtu-turquoise-500/20 flex items-center justify-center text-mtu-turquoise-400 font-medium">
                      {request.studentName?.charAt(0) || 'Ö'}
                    </div>
                    <div>
                      <p className="text-white font-medium">
                        {request.studentName || 'Bilinmiyor'}
                      </p>
                      <p className="text-sm text-mtu-gray-400">
                        {request.studentNumber}
                      </p>
                    </div>
                  </div>
                </td>

                {/* Device Info */}
                <td className="py-4 px-6">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-mtu-gray-500">Eski:</span>
                      <code className="text-mtu-gray-400 bg-white/5 px-2 py-0.5 rounded">
                        ...{request.oldDeviceHashSuffix || 'yok'}
                      </code>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <span className="text-mtu-gray-500">Yeni:</span>
                      <code className="text-mtu-turquoise-400 bg-mtu-turquoise-500/10 px-2 py-0.5 rounded">
                        ...{request.newDeviceHashSuffix}
                      </code>
                    </div>
                  </div>
                </td>

                {/* Date */}
                <td className="py-4 px-6">
                  <div className="flex items-center gap-2 text-sm text-mtu-gray-400">
                    <Clock className="w-4 h-4" />
                    {formatDate(request.requestedAt)}
                  </div>
                </td>

                {/* Status */}
                <td className="py-4 px-6">
                  <Badge
                    variant={
                      request.status === 'Approved'
                        ? 'success'
                        : request.status === 'Rejected'
                        ? 'error'
                        : 'warning'
                    }
                    size="sm"
                  >
                    {STATUS_LABELS[request.status]}
                  </Badge>
                </td>

                {/* Actions */}
                <td className="py-4 px-6 text-right">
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
                      <ActionMenuItem onClick={() => onView(request)}>
                        <Eye className="w-4 h-4 mr-2" />
                        Detay Görüntüle
                      </ActionMenuItem>
                      {request.status === 'Pending' && (
                        <>
                          <ActionMenuItem onClick={() => onApprove(request)}>
                            <CheckCircle className="w-4 h-4 mr-2 text-green-400" />
                            Onayla
                          </ActionMenuItem>
                          <ActionMenuItem
                            onClick={() => onReject(request)}
                            variant="danger"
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
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
