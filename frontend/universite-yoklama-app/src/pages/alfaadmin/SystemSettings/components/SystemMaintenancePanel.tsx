'use client';

import { Wrench, Database, Trash2, RefreshCw, AlertTriangle } from 'lucide-react';
import { GlassCard } from '@/components/molecules/GlassCard';
import { Button } from '@/components/atoms/Button';
import { useSystemSettings } from '../hooks/useSystemSettings';

export default function SystemMaintenancePanel() {
  const { clearCache, backupDatabase, isClearingCache, isBackingUp } = useSystemSettings();

  return (
    <GlassCard variant="light" padding="lg">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-2 rounded-lg bg-red-500/20">
          <Wrench className="w-5 h-5 text-red-400" />
        </div>
        <div>
          <h3 className="text-white font-semibold">Sistem Bakımı</h3>
          <p className="text-sm text-mtu-gray-400">Bakım ve yönetim işlemleri</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 rounded-lg bg-white/5">
          <div className="flex items-center gap-3">
            <RefreshCw className="w-5 h-5 text-blue-400" />
            <div>
              <p className="text-white font-medium">Önbellek Temizle</p>
              <p className="text-sm text-mtu-gray-400">Sistem önbelleğini temizle</p>
            </div>
          </div>
          <Button
            variant="outline"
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

        <div className="flex items-center justify-between p-4 rounded-lg bg-white/5">
          <div className="flex items-center gap-3">
            <Database className="w-5 h-5 text-green-400" />
            <div>
              <p className="text-white font-medium">Veritabanı Yedekle</p>
              <p className="text-sm text-mtu-gray-400">Manuel yedekleme başlat</p>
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

        <div className="p-4 rounded-lg bg-red-500/10 border border-red-500/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-red-400 font-medium text-sm mb-2">Tehlikeli Bölge</p>
              <p className="text-mtu-gray-300 text-sm mb-3">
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
