'use client';


import { motion } from 'framer-motion';
import { FileText, ChevronRight, Clock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { Skeleton } from '@/components/atoms/Skeleton';
import { cn } from '@/utils/cn';
import type { PendingExcuseItem } from '../types';
import { getCurrentDateFnsLocale } from '@/utils/date';

interface PendingExcusesProps {
  readonly excuses: readonly PendingExcuseItem[];
  readonly totalCount: number;
  readonly isLoading?: boolean;
  readonly reducedMotion?: boolean;
}

export default function PendingExcuses({
  excuses,
  totalCount,
  isLoading,
  reducedMotion = false,
}: Readonly<PendingExcusesProps>) {
  const navigate = useNavigate();

  // Keyboard handler for clickable cards
  const handleKeyDown = (e: React.KeyboardEvent, action: () => void) => {
  
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      action();
    }
  };

  if (isLoading) {
    return (
      <GlassCard variant="default" padding="md">
        <div aria-busy="true">
          <Skeleton variant="glass" height="20px" width="128px" className="mb-4 rounded" />
          <div className="space-y-2">
            {[...Array(2)].map((_, i) => (
              <Skeleton key={i} variant="glass" height="64px" className="rounded-lg" />
            ))}
          </div>
        </div>
      </GlassCard>
    );
  }

  return (
    <GlassCard variant="default" padding="md">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <FileText className="w-5 h-5 text-mtu-orange-500" aria-hidden="true" />
          <h3 className="font-semibold text-white">
            Bekleyen Mazeretler
          </h3>
          {totalCount > 0 && (
            <Badge variant="warning" size="xs">
              {totalCount}
            </Badge>
          )}
        </div>
        {totalCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/teacher/excuse-approvals')}
            className="text-mtu-gray-400 hover:text-white"
          >
            Tümü
            <ChevronRight className="w-4 h-4 ml-1" aria-hidden="true" />
          </Button>
        )}
      </div>

      {excuses.length === 0 ? (
        <div className="py-6 text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-emerald-500/10 flex items-center justify-center">
            <FileText className="w-6 h-6 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="text-sm text-mtu-gray-400">
            Bekleyen mazeret yok
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {excuses.slice(0, 3).map((excuse, index) => (
            <motion.div
              key={excuse.excuseId}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -10 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, x: 0 }}
              transition={reducedMotion ? { duration: 0 } : { delay: index * 0.05 }}
              onClick={() => navigate('/teacher/excuse-approvals')}
              onKeyDown={(e) => handleKeyDown(e, () => navigate('/teacher/excuse-approvals'))}
              role="button"
              tabIndex={0}
              className={cn(
                'p-3 rounded-lg bg-white/5 border border-white/10',
                'hover:border-mtu-orange-500/30 cursor-pointer transition-all duration-200',
                'focus:outline-none focus:ring-2 focus:ring-mtu-orange-500/50'
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-white truncate">
                      {excuse.studentName}
                    </span>
                    <Badge variant="outline" size="xs">
                      {excuse.courseCode}
                    </Badge>
                  </div>
                  <p className="text-xs text-mtu-gray-400 truncate">
                    {excuse.reason}
                  </p>
                  <div className="flex items-center gap-2 mt-1 text-xs text-mtu-gray-500">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    <span>
                      {format(parseISO(excuse.submittedAt), 'd MMM', { locale: getCurrentDateFnsLocale() })}
                    </span>
                    {excuse.hasDocument && (
                      <Badge variant="default" size="xs">
                        Belge var
                      </Badge>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-mtu-gray-500 shrink-0" aria-hidden="true" />
              </div>
            </motion.div>
          ))}

          {totalCount > 3 && (
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-mtu-gray-400 hover:text-white"
              onClick={() => navigate('/teacher/excuse-approvals')}
            >
              +{totalCount - 3} mazeret daha
            </Button>
          )}
        </div>
      )}
    </GlassCard>
  );
}
