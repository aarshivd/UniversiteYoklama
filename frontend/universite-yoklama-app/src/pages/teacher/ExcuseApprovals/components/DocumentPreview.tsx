'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, ExternalLink, FileText, Image, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/atoms/Button';
import { toast } from '@/components/molecules/Toast';

interface DocumentPreviewProps {
  isOpen: boolean;
  onClose: () => void;
  documentPath: string;
  documentName?: string;
}

export default function DocumentPreview({
  isOpen,
  onClose,
  documentPath,
  documentName,
}: DocumentPreviewProps) {
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState(false);

  // Determine file type
  const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(documentPath);
  const isPdf = /\.pdf$/i.test(documentPath);

  // Get full URL
  const fullUrl = documentPath.startsWith('http')
    ? documentPath
    : `${import.meta.env.VITE_API_URL || ''}/uploads/${documentPath}`;

  const handleDownload = async () => {
    try {
      const response = await fetch(fullUrl);
      if (!response.ok) throw new Error('Download failed');

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = documentName || 'document';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Dosya indirilemedi, yeni sekmede açılıyor');
      window.open(fullUrl, '_blank');
    }
  };

  const handleZoomIn = () => {
    setZoom(prev => Math.min(prev + 0.25, 3));
  };

  const handleZoomOut = () => {
    setZoom(prev => Math.max(prev - 0.25, 0.5));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[60]"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-4 lg:inset-20 bg-mtu-navy-800 rounded-2xl shadow-xl z-[60] flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/10">
              <div className="flex items-center gap-3">
                {isImage ? (
                  <Image className="w-5 h-5 text-mtu-turquoise-400" />
                ) : (
                  <FileText className="w-5 h-5 text-mtu-turquoise-400" />
                )}
                <span className="font-medium text-white truncate">
                  {documentName || 'Belge'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {isImage && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleZoomOut}
                      disabled={zoom <= 0.5}
                      className="text-mtu-gray-400 hover:text-white"
                    >
                      <ZoomOut className="w-4 h-4" />
                    </Button>
                    <span className="text-sm text-mtu-gray-400 min-w-[50px] text-center">
                      {(zoom * 100).toFixed(0)}%
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleZoomIn}
                      disabled={zoom >= 3}
                      className="text-mtu-gray-400 hover:text-white"
                    >
                      <ZoomIn className="w-4 h-4" />
                    </Button>
                  </>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownload}
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  <Download className="w-4 h-4 mr-1" />
                  İndir
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(fullUrl, '_blank')}
                  className="border-white/20 text-white hover:bg-white/10"
                >
                  <ExternalLink className="w-4 h-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClose}
                  className="text-mtu-gray-400 hover:text-white"
                  aria-label="Kapat"
                  title="Kapat"
                >
                  <X className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-black/20">
              {error ? (
                <div className="text-center">
                  <FileText className="w-16 h-16 text-mtu-gray-500 mx-auto mb-4" />
                  <p className="text-mtu-gray-400 mb-4">Belge yüklenemedi</p>
                  <Button
                    variant="turquoise"
                    onClick={handleDownload}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Dosyayı İndir
                  </Button>
                </div>
              ) : isImage ? (
                <img
                  src={fullUrl}
                  alt={documentName || 'Document'}
                  className="max-w-full max-h-full object-contain transition-transform duration-200"
                  style={{ transform: `scale(${zoom})` }}
                  onError={() => setError(true)}
                />
              ) : isPdf ? (
                <iframe
                  src={fullUrl}
                  className="w-full h-full rounded-lg"
                  title={documentName || 'PDF Document'}
                  sandbox="allow-same-origin allow-scripts allow-popups"
                  onError={() => setError(true)}
                />
              ) : (
                <div className="text-center">
                  <FileText className="w-16 h-16 text-mtu-gray-500 mx-auto mb-4" />
                  <p className="text-mtu-gray-400 mb-4">
                    Bu dosya türü önizlenemez
                  </p>
                  <Button
                    variant="turquoise"
                    onClick={handleDownload}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Dosyayı İndir
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
