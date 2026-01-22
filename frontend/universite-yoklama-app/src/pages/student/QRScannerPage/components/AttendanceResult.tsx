'use client';

import { motion } from 'framer-motion';
import { CheckCircle, XCircle, MapPin, ArrowRight } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { Badge } from '@/components/atoms/Badge';
import type { AttendanceResponse } from '../types';

interface AttendanceResultProps {
  result: AttendanceResponse;
  onClose: () => void;
  onGoToDashboard: () => void;
}

export default function AttendanceResult({ result, onClose, onGoToDashboard }: Readonly<AttendanceResultProps>) {
  const isSuccess = result.success && (result.isLocationValid !== false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-heading"
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className={`w-full max-w-sm rounded-3xl p-8 text-center ${
          isSuccess
            ? 'bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 border border-emerald-500/30'
            : 'bg-gradient-to-br from-red-500/20 to-red-600/10 border border-red-500/30'
        }`}
      >
        {/* Icon */}
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', delay: 0.2 }}
          className={`w-24 h-24 mx-auto mb-6 rounded-full flex items-center justify-center ${
            isSuccess ? 'bg-emerald-500/20' : 'bg-red-500/20'
          }`}
        >
          {isSuccess ? (
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', delay: 0.3, stiffness: 200 }}
            >
              <CheckCircle className="w-12 h-12 text-emerald-500" />
            </motion.div>
          ) : (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', delay: 0.3 }}
            >
              <XCircle className="w-12 h-12 text-red-500" />
            </motion.div>
          )}
        </motion.div>

        {/* Title */}
        <motion.h2
          id="result-heading"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className={`text-2xl font-bold mb-2 ${isSuccess ? 'text-emerald-400' : 'text-red-400'}`}
        >
          {isSuccess ? 'Yoklama Kaydedildi!' : 'Yoklama Ba\u015Far\u0131s\u0131z'}
        </motion.h2>

        {/* Message */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="text-mtu-gray-300 mb-6"
        >
          {result.message}
        </motion.p>

        {/* Distance info */}
        {result.distanceFromClassroom !== null && result.distanceFromClassroom !== undefined && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="flex items-center justify-center gap-2 mb-6"
          >
            <MapPin className="w-4 h-4 text-mtu-gray-400" />
            <span className="text-sm text-mtu-gray-400">
              S\u0131n\u0131ftan uzakl\u0131k: <strong>{result.distanceFromClassroom.toFixed(0)}m</strong>
            </span>
            <Badge
              variant={result.isLocationValid ? 'success' : 'error'}
              size="sm"
            >
              {result.isLocationValid ? 'Ge\u00e7erli' : 'Ge\u00e7ersiz'}
            </Badge>
          </motion.div>
        )}

        {/* Actions */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="flex flex-col gap-3"
        >
          {isSuccess ? (
            <Button
              variant="primary"
              size="lg"
              onClick={onGoToDashboard}
              className="w-full bg-emerald-600 hover:bg-emerald-700"
            >
              Dashboard'a D\u00f6n
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          ) : (
            <>
              <Button
                variant="turquoise"
                size="lg"
                onClick={onClose}
                className="w-full"
              >
                Tekrar Dene
              </Button>
              <Button
                variant="ghost"
                size="md"
                onClick={onGoToDashboard}
                className="w-full text-mtu-gray-400"
              >
                Dashboard'a D\u00f6n
              </Button>
            </>
          )}
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
