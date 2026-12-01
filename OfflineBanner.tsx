import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="px-4 py-2 bg-amber-950/75 border-b border-amber-500/30 text-amber-100 text-xs font-medium flex items-center justify-center gap-2 shrink-0"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span>Ҳолати офлайн — Таърихи суҳбатҳо дастрас аст; барои посухи нави AI интернет лозим аст.</span>
    </div>
  );
};
