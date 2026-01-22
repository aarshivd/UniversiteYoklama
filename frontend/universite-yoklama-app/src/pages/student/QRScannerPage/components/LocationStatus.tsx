'use client';

import { motion } from 'framer-motion';
import { MapPin, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';

interface LocationStatusProps {
  position: { latitude: number; longitude: number } | null;
  loading: boolean;
  error: string | null;
}

export default function LocationStatus({ position, loading, error }: Readonly<LocationStatusProps>) {
  if (loading) {
    return (
      <motion.div
        role="status"
        aria-live="polite"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/30 backdrop-blur-sm"
      >
        <Loader2 className="w-4 h-4 text-mtu-turquoise-400 animate-spin" />
        <span className="text-xs text-white/80">Konum al\u0131n\u0131yor...</span>
      </motion.div>
    );
  }

  if (error) {
    return (
      <motion.div
        role="alert"
        aria-live="assertive"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-red-500/20 backdrop-blur-sm border border-red-500/30"
      >
        <AlertCircle className="w-4 h-4 text-red-400" />
        <span className="text-xs text-red-300">Konum hatas\u0131</span>
      </motion.div>
    );
  }

  if (position) {
    return (
      <motion.div
        role="status"
        aria-live="polite"
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/20 backdrop-blur-sm border border-emerald-500/30"
      >
        <CheckCircle className="w-4 h-4 text-emerald-400" />
        <span className="text-xs text-emerald-300">Konum haz\u0131r</span>
      </motion.div>
    );
  }

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/30 backdrop-blur-sm"
    >
      <MapPin className="w-4 h-4 text-white/60" />
      <span className="text-xs text-white/60">Konum bekleniyor</span>
    </motion.div>
  );
}
