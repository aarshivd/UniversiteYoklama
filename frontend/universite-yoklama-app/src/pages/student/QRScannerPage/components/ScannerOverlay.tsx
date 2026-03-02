'use client';

import { motion } from 'framer-motion';

interface ScannerOverlayProps {
  isScanning: boolean;
}

const corners = [
  { position: 'top-0 left-0', rotation: '' },
  { position: 'top-0 right-0', rotation: 'rotate-90' },
  { position: 'bottom-0 right-0', rotation: 'rotate-180' },
  { position: 'bottom-0 left-0', rotation: '-rotate-90' },
] as const;

export default function ScannerOverlay({ isScanning }: Readonly<ScannerOverlayProps>) {
  return (
    <div
      role="presentation"
      aria-hidden="true"
      className="absolute inset-0 z-10 pointer-events-none"
    >
      {/* Dark overlay with cutout */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="absolute top-0 left-0 right-0 h-[calc(50%-8rem)] bg-black/50" />
        <div className="absolute bottom-0 left-0 right-0 h-[calc(50%-8rem)] bg-black/50" />
        <div className="absolute left-0 top-[calc(50%-8rem)] bottom-[calc(50%-8rem)] w-[calc(50%-8rem)] bg-black/50" />
        <div className="absolute right-0 top-[calc(50%-8rem)] bottom-[calc(50%-8rem)] w-[calc(50%-8rem)] bg-black/50" />
      </div>

      {/* Scanner frame */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64">
        {/* Outer glow ring */}
        {isScanning && (
          <motion.div
            className="absolute -inset-3 rounded-2xl border border-mtu-turquoise-400/20"
            animate={{
              opacity: [0.3, 0.6, 0.3],
              scale: [1, 1.01, 1],
            }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}

        {/* Corner borders with gradient effect */}
        {corners.map((corner, i) => (
          <motion.div
            key={i}
            className={`absolute ${corner.position} ${corner.rotation} w-14 h-14`}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.08, type: 'spring', stiffness: 400, damping: 20 }}
          >
            {/* Horizontal bar */}
            <div className="absolute top-0 left-0 w-full h-[3px] rounded-full bg-gradient-to-r from-mtu-turquoise-400 to-mtu-turquoise-500/60 shadow-[0_0_8px_rgba(18,167,205,0.5)]" />
            {/* Vertical bar */}
            <div className="absolute top-0 left-0 w-[3px] h-full rounded-full bg-gradient-to-b from-mtu-turquoise-400 to-mtu-turquoise-500/60 shadow-[0_0_8px_rgba(18,167,205,0.5)]" />
            {/* Corner dot glow */}
            <div className="absolute top-0 left-0 w-2 h-2 rounded-full bg-mtu-turquoise-400 shadow-[0_0_12px_rgba(18,167,205,0.8)]" />
          </motion.div>
        ))}

        {/* Scanning line animation with glow */}
        {isScanning && (
          <motion.div
            className="absolute left-3 right-3"
            initial={{ top: '8%' }}
            animate={{ top: ['8%', '88%', '8%'] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          >
            <div className="h-[2px] bg-gradient-to-r from-transparent via-mtu-turquoise-400 to-transparent shadow-[0_0_12px_rgba(18,167,205,0.6)]" />
            {/* Glow below the line */}
            <div className="h-6 bg-gradient-to-b from-mtu-turquoise-400/15 to-transparent" />
          </motion.div>
        )}

        {/* Subtle inner pulse */}
        {isScanning && (
          <motion.div
            className="absolute inset-1 rounded-lg border border-mtu-turquoise-500/15"
            animate={{
              borderColor: [
                'rgba(18, 167, 205, 0.15)',
                'rgba(18, 167, 205, 0.3)',
                'rgba(18, 167, 205, 0.15)',
              ],
            }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        )}
      </div>

      {/* Instruction text with glass background */}
      <div className="absolute top-[calc(50%+10rem)] left-1/2 -translate-x-1/2">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="px-4 py-2 rounded-full bg-black/40 backdrop-blur-md border border-white/10"
        >
          <p className="text-white/90 text-xs font-medium whitespace-nowrap">
            QR kodu kutunun içine hizalayın
          </p>
        </motion.div>
      </div>
    </div>
  );
}
