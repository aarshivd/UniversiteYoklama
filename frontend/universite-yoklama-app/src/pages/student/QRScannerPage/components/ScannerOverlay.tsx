'use client';

import { motion } from 'framer-motion';

interface ScannerOverlayProps {
  isScanning: boolean;
}

export default function ScannerOverlay({ isScanning }: Readonly<ScannerOverlayProps>) {
  return (
    <div
      role="presentation"
      aria-hidden="true"
      className="absolute inset-0 z-10 pointer-events-none"
    >
      {/* Dark overlay with cutout */}
      <div className="absolute inset-0 flex items-center justify-center">
        {/* Top overlay */}
        <div className="absolute top-0 left-0 right-0 h-[calc(50%-8rem)] bg-black/60" />
        {/* Bottom overlay */}
        <div className="absolute bottom-0 left-0 right-0 h-[calc(50%-8rem)] bg-black/60" />
        {/* Left overlay */}
        <div className="absolute left-0 top-[calc(50%-8rem)] bottom-[calc(50%-8rem)] w-[calc(50%-8rem)] bg-black/60" />
        {/* Right overlay */}
        <div className="absolute right-0 top-[calc(50%-8rem)] bottom-[calc(50%-8rem)] w-[calc(50%-8rem)] bg-black/60" />
      </div>

      {/* Scanner frame */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64">
        {/* Corner borders */}
        {[
          'top-0 left-0',
          'top-0 right-0 rotate-90',
          'bottom-0 right-0 rotate-180',
          'bottom-0 left-0 -rotate-90'
        ].map((position, i) => (
          <motion.div
            key={i}
            className={`absolute ${position} w-12 h-12`}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1, type: 'spring', stiffness: 300 }}
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-mtu-turquoise-500 rounded-full shadow-lg shadow-mtu-turquoise-500/50" />
            <div className="absolute top-0 left-0 w-1 h-full bg-mtu-turquoise-500 rounded-full shadow-lg shadow-mtu-turquoise-500/50" />
          </motion.div>
        ))}

        {/* Scanning line animation */}
        {isScanning && (
          <motion.div
            className="absolute left-2 right-2 h-0.5 bg-gradient-to-r from-transparent via-mtu-turquoise-400 to-transparent"
            initial={{ top: '10%' }}
            animate={{ top: ['10%', '90%', '10%'] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          />
        )}

        {/* Pulse effect */}
        {isScanning && (
          <motion.div
            className="absolute inset-0 border-2 border-mtu-turquoise-500/30 rounded-lg"
            animate={{
              scale: [1, 1.02, 1],
              opacity: [0.5, 0.3, 0.5],
            }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        )}
      </div>

      {/* Instruction text */}
      <div className="absolute top-[calc(50%+10rem)] left-1/2 -translate-x-1/2 text-center">
        <p className="text-white/80 text-sm font-medium">
          QR kodu kutunun i\u00e7ine hizalay\u0131n
        </p>
      </div>
    </div>
  );
}
