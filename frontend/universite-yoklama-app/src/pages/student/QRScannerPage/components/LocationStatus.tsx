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
      >
        <Badge variant="info" size="md" className="backdrop-blur-sm">
          <Loader2 className="w-3 h-3 mr-1.5 animate-spin" />
          Konum alınıyor...
        </Badge>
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
      >
        <Badge variant="error" size="md" className="backdrop-blur-sm">
          <AlertCircle className="w-3 h-3 mr-1.5" />
          Konum hatası
        </Badge>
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
      >
        <Badge variant="success" size="md" className="backdrop-blur-sm">
          <CheckCircle className="w-3 h-3 mr-1.5" />
          Konum hazır
        </Badge>
      </motion.div>
    );
  }

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
    >
      <Badge variant="default" size="md" className="backdrop-blur-sm">
        <MapPin className="w-3 h-3 mr-1.5" />
        Konum bekleniyor
      </Badge>
    </motion.div>
  );
}

