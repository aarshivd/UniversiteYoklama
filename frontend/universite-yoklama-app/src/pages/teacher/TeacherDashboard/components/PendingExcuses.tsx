'use client';

import { motion } from 'framer-motion';
import { FileText, ChevronRight, Clock, User, BookOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { format, parseISO } from 'date-fns';
import { tr } from 'date-fns/locale';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Badge } from '@/components/atoms/Badge';
import { Button } from '@/components/atoms/Button';
import { EmptyState } from '@/components/molecules/EmptyState';
import type { PendingExcuseItem } from '../types';

interface PendingExcusesProps {
  excuses: PendingExcuseItem[];
  totalCount: number;
  isLoading?: boolean;
}

export default function PendingExcuses({ excuses, totalCount, isLoading }: PendingExcusesProps) {
  const navigate = useNavigate();

  if (isLoading) {
    return (
      <GlassCard variant="default" padding="md">
        <div className="animate-pulse">
          <div className="h-5 w-32 bg-white/10 rounded mb-4" />
          <div className="space-y-2">
            {[...Array(2)].map((_, i) => (
              <div key={i} className="h-16 bg-white/10 rounded-lg" />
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
          <FileText className="w-5 h-5 text-mtu-orange-500" />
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
            <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        )}
      </div>

      {excuses.length === 0 ? (
        <div className="py-6 text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-emerald-500/10 flex items-center justify-center">
            <FileText className="w-6 h-6 text-emerald-400" />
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
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => navigate('/teacher/excuse-approvals')}
              className="p-3 rounded-lg bg-white/5 border border-white/10 hover:border-mtu-orange-500/30
                         cursor-pointer transition-all duration-200"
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
                    <Clock className="w-3 h-3" />
                    <span>
                      {format(parseISO(excuse.submittedAt), 'd MMM', { locale: tr })}
                    </span>
                    {excuse.hasDocument && (
                      <Badge variant="soft" size="xs">
                        Belge var
                      </Badge>
                    )}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-mtu-gray-500 shrink-0" />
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
