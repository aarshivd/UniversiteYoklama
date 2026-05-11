import { Layers, Clock } from 'lucide-react';
import { Badge } from '@/components/atoms/Badge';
import { GlassCard } from '@/components/molecules/GlassCard';
import { useFormatters } from '@/hooks/useFormatters';
import type { BlockMember } from '@/types/attendance.types';

interface Props {
  blockSize: number;
  members: BlockMember[];
}

export default function BlockSessionBanner({ blockSize, members }: Props) {
  const { formatTime } = useFormatters();
  const sorted = [...members].sort((a, b) =>
    new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
  );
  const first = sorted[0];
  const last = sorted[sorted.length - 1];

  return (
    <GlassCard
      variant="light"
      padding="md"
      className="border-l-4 border-mtu-turquoise-500 dark:border-mtu-turquoise-400 bg-gradient-to-r from-mtu-turquoise-50/80 via-white/60 to-transparent dark:from-mtu-turquoise-500/10 dark:via-white/5 dark:to-transparent"
    >
      <div className="flex items-start gap-3">
        <div className="p-2 rounded-xl bg-gradient-to-br from-mtu-turquoise-500 to-mtu-navy-600 shadow-md shrink-0">
          <Layers className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <h3 className="font-bold text-mtu-navy-900 dark:text-white">
              Blok Yoklama
            </h3>
            <Badge variant="primary" size="xs" className="bg-mtu-turquoise-500 text-white border-0">
              {blockSize} oturum birleştirildi
            </Badge>
          </div>
          <p className="text-sm text-mtu-gray-600 dark:text-mtu-gray-300 mb-3">
            Tek QR kod ile tüm oturumların yoklaması alınacak. Sonuçlandırdığınızda
            <strong className="font-semibold text-mtu-navy-900 dark:text-white"> {blockSize} ayrı oturum </strong>
            için yoklama kaydedilecek.
          </p>
          <div className="flex flex-wrap gap-2">
            {sorted.map((m, idx) => (
              <div
                key={m.sessionId}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/60 dark:bg-white/5 border border-mtu-navy-100 dark:border-white/10"
              >
                <span className="text-[10px] font-bold text-mtu-turquoise-700 dark:text-mtu-turquoise-300">
                  {idx + 1}.
                </span>
                <Clock className="w-3 h-3 text-mtu-gold-600 dark:text-mtu-gold-400" />
                <span className="text-xs text-mtu-navy-800 dark:text-mtu-gray-200">
                  {formatTime(m.startTime)} – {formatTime(m.endTime)}
                </span>
                {m.isOwner && (
                  <Badge variant="success" size="xs" className="ml-1">
                    Aktif
                  </Badge>
                )}
              </div>
            ))}
          </div>
          {first && last && (
            <p className="mt-2 text-xs text-mtu-gray-500 dark:text-mtu-gray-400">
              Toplam: {formatTime(first.startTime)}–{formatTime(last.endTime)}
            </p>
          )}
        </div>
      </div>
    </GlassCard>
  );
}

