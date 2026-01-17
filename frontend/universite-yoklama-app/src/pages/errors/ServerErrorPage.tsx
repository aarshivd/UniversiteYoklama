import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ServerCrash, Home, ArrowLeft, RefreshCw } from 'lucide-react';
import { Button, buttonVariants } from '@/components/atoms/Button';
import { cn } from '@/utils/cn';

export default function ServerErrorPage() {
  const handleRefresh = () => {
    window.location.reload();
  };

  return (
    <div className="text-center py-12">
      {/* Icon */}
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', duration: 0.5 }}
        className="mb-8"
      >
        <div className="relative inline-block">
          <span className="text-[150px] font-black text-mtu-gray-200 dark:text-mtu-navy-800">
            500
          </span>
          <ServerCrash className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-20 w-20 text-red-500" />
        </div>
      </motion.div>

      {/* Message */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
      >
        <h1 className="text-2xl font-bold text-mtu-navy-900 dark:text-white mb-2">
          Sunucu Hatası
        </h1>
        <p className="text-mtu-gray-500 dark:text-mtu-gray-400 mb-8 max-w-md mx-auto">
          Bir şeyler yanlış gitti. Sunucumuzda beklenmeyen bir hata oluştu.
          Lütfen daha sonra tekrar deneyin veya yöneticiyle iletişime geçin.
        </p>
      </motion.div>

      {/* Actions */}
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="flex items-center justify-center gap-4"
      >
        <Button variant="ghost" onClick={() => window.history.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Geri Dön
        </Button>
        <Button variant="outline" onClick={handleRefresh}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Yenile
        </Button>
        <Link to="/" className={cn(buttonVariants({ variant: 'primary' }))}>
          <Home className="h-4 w-4 mr-2" />
          Ana Sayfa
        </Link>
      </motion.div>
    </div>
  );
}
