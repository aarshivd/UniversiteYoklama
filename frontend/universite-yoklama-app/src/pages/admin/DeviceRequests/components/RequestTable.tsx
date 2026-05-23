'use client';


import { motion } from 'framer-motion';
import { Smartphone, Clock } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import { Spinner } from '@/components/atoms/Spinner';
import { usePrefersReducedMotion } from '@/hooks/useMediaQuery';
import { useTranslation } from '@/hooks/useTranslation';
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
  const reducedMotion = usePrefersReducedMotion();
  const { t } = useTranslation();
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
        <div className="w-16 h-16 rounded-2xl bg-linear-to-br from-mtu-turquoise-100 to-mtu-turquoise-50 dark:from-mtu-turquoise-500/20 dark:to-mtu-turquoise-400/10 flex items-center justify-center mb-4">
          <Smartphone className="w-8 h-8 text-mtu-turquoise-500 dark:text-mtu-turquoise-400" />
        </div>
        <h3 className="text-lg font-medium text-mtu-navy-900 dark:text-white mb-2">{t('admin.noRequestFound')}</h3>
        <p className="text-mtu-gray-500 dark:text-mtu-gray-400">
          {t('admin.noRequestDesc')}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-mtu-turquoise-200/30 dark:border-mtu-turquoise-500/10 bg-mtu-turquoise-50/30 dark:bg-mtu-turquoise-900/10">
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-400">
              {t('admin.student')}
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-400">
              {t('admin.deviceInfo')}
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-400">
              {t('admin.requestDate')}
            </th>
            <th className="text-left py-4 px-6 text-sm font-medium text-mtu-gray-400">
              {t('admin.statusT')}
            </th>
            <th className="text-right py-4 px-6 text-sm font-medium text-mtu-gray-400">
              {t('admin.actions')}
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
                className="border-b border-mtu-navy-100/30 dark:border-white/5 hover:bg-mtu-turquoise-50/40 dark:hover:bg-mtu-turquoise-500/5 transition-all duration-300 cursor-pointer border-l-2 border-l-transparent hover:border-l-mtu-turquoise-400/50"
                onClick={() => onView(request)}
              >
                {}
                <td className="py-4 px-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-mtu-turquoise-400 to-mtu-turquoise-600 flex items-center justify-center text-white font-medium shadow-sm">
                      {request.studentName?.charAt(0) || 'Ö'}
                    </div>
                    <div>
                      <p className="text-mtu-navy-900 dark:text-white font-medium">
                        {request.studentName || t('admin.unknown')}
                      </p>
                      <p className="text-sm text-mtu-gray-400">
                        {request.studentNumber}
                      </p>
                    </div>
                  </div>
                </td>

                {}
                <td className="py-4 px-6">
                  <div className="flex items-center gap-2 text-sm">
                    <Smartphone className="w-4 h-4 text-mtu-navy-500 dark:text-mtu-navy-300" />
                    <span className="text-mtu-navy-900 dark:text-white font-medium">
                      {request.oldDeviceName ?? (
                        request.oldDeviceHashSuffix
                          ? `…${request.oldDeviceHashSuffix}`
                          : t('admin.deviceUnknown')
                      )}
                    </span>
                  </div>
                </td>

                {}
                <td className="py-4 px-6">
                  <div className="flex items-center gap-2 text-sm text-mtu-gray-400">
                    <Clock className="w-4 h-4 text-mtu-turquoise-500" />
                    {formatDate(request.requestedAt)}
                  </div>
                </td>

                {}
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
                    {t(STATUS_LABELS[request.status])}
                  </Badge>
                </td>

                {}
                <td className="py-4 px-6 text-right">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => { e.stopPropagation(); onView(request); }}
                    >
                      {t('admin.viewDetails')}
                    </Button>
                    {request.status === 'Pending' && (
                      <>
                        <Button
                          variant="success"
                          size="sm"
                          onClick={(e) => { e.stopPropagation(); onApprove(request); }}
                        >
                          {t('admin.approve')}
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={(e) => { e.stopPropagation(); onReject(request); }}
                        >
                          {t('admin.reject')}
                        </Button>
                      </>
                    )}
                  </div>
                </td>
              </motion.tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

