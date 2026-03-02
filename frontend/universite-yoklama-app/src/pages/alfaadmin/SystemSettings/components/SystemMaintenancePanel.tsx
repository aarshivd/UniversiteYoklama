'use client';

import { Wrench, Database, Trash2, RefreshCw, AlertTriangle } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { useSystemSettings } from '../hooks/useSystemSettings';

export default function SystemMaintenancePanel() {
  const { clearCache, backupDatabase, isClearingCache, isBackingUp } = useSystemSettings();

  return (
    <GlassCard variant="default" padding="lg">
      {/* Section Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2.5 rounded-xl bg-mtu-orange-100 dark:bg-mtu-orange-500/20 border border-mtu-orange-200/50 dark:border-mtu-orange-500/20">
          <Wrench className="w-5 h-5 text-mtu-orange-600 dark:text-mtu-orange-400" />
        </div>
        <div>
          <h3 className="text-mtu-navy-900 dark:text-white font-semibold">Sistem Bakımı</h3>
          <p className="text-sm text-mtu-gray-500 dark:text-mtu-gray-400">Bakım ve yönetim işlemleri</p>
        </div>
      </div>

      {/* Orange divider */}
      <div className="h-px bg-linear-to-r from-mtu-orange-200 via-mtu-orange-100 to-transparent dark:from-mtu-orange-500/30 dark:via-mtu-orange-500/10 dark:to-transparent mb-6" />

      <div className="space-y-4">
        {/* Önbellek Temizle */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-mtu-turquoise-50/50 dark:bg-white/5 border border-mtu-turquoise-100 dark:border-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-mtu-turquoise-100 dark:bg-mtu-turquoise-500/20">
              <RefreshCw className="w-4 h-4 text-mtu-turquoise-600 dark:text-mtu-turquoise-400" />
            </div>
            <div>
              <p className="text-mtu-navy-900 dark:text-white font-medium text-sm">Önbellek Temizle</p>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Sistem önbelleğini temizle</p>
            </div>
          </div>
          <Button
            variant="outline-turquoise"
            size="sm"
            onClick={() => clearCache()}
            disabled={isClearingCache}
            aria-label="Önbellek temizle"
          >
            {isClearingCache ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                Temizleniyor...
              </>
            ) : (
              'Temizle'
            )}
          </Button>
        </div>

        {/* Veritabanı Yedekle */}
        <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-50/50 dark:bg-white/5 border border-emerald-100 dark:border-white/5">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-500/20">
              <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <p className="text-mtu-navy-900 dark:text-white font-medium text-sm">Veritabanı Yedekle</p>
              <p className="text-xs text-mtu-gray-500 dark:text-mtu-gray-400">Manuel yedekleme başlat</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => backupDatabase()}
            disabled={isBackingUp}
            aria-label="Veritabanı yedekle"
          >
            {isBackingUp ? (
              <>
                <Database className="w-4 h-4 mr-2 animate-pulse" />
                Yedekleniyor...
              </>
            ) : (
              'Yedekle'
            )}
          </Button>
        </div>

        {/* Tehlikeli Bölge */}
        <div className="p-4 rounded-xl bg-mtu-orange-50 dark:bg-mtu-orange-500/10 border border-mtu-orange-200 dark:border-mtu-orange-500/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-mtu-orange-600 dark:text-mtu-orange-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-mtu-orange-700 dark:text-mtu-orange-400 font-medium text-sm mb-2">Tehlikeli Bölge</p>
              <p className="text-mtu-gray-600 dark:text-mtu-gray-300 text-sm mb-3">
                Aşağıdaki işlemler geri alınamaz.
              </p>
              <Button
                variant="danger"
                size="sm"
                disabled
                aria-label="Verileri sıfırla (devre dışı)"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Tüm Verileri Sıfırla (Devre Dışı)
              </Button>
            </div>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
