import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'sidebar';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'header' }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  // Native Chromium / Android / Desktop install prompt available
  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={
          variant === 'sidebar'
            ? 'w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-blue-100 bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/25 transition-colors whitespace-nowrap cursor-pointer min-h-[40px]'
            : 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>Насб кардан</span>
      </button>
    );
  }

  // Guided install fallback for iOS Safari or Android browser before prompt fires
  if (isIOS || isAndroid || variant === 'sidebar') {
    const label = isIOS ? 'Насб дар iPhone' : isAndroid ? 'Насб дар Android' : 'Насб ҳамчун барнома';
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={
            variant === 'sidebar'
              ? 'w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-blue-200 bg-[#121936] hover:bg-[#172044] border border-indigo-400/20 transition-colors whitespace-nowrap cursor-pointer min-h-[40px]'
              : 'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-blue-200 bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px]'
          }
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span className={variant === 'header' ? 'hidden sm:inline' : ''}>{label}</span>
        </button>

        {showGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-4"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-[#0F152A] border border-indigo-400/25 p-5 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-semibold text-white">
                  {isIOS ? 'Насб дар iPhone / iPad' : 'Насб кардани Дониш AI'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-indigo-500/15 cursor-pointer"
                  aria-label="Пӯшидан"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {isIOS ? (
                <ol className="mt-3 space-y-2 text-sm text-slate-300 leading-relaxed list-decimal pl-5">
                  <li>
                    Дар поёни Safari тугмаи <strong className="text-white">Share (Мубодила)</strong>-ро пахш кунед.
                  </li>
                  <li>
                    Поён фаромада, <strong className="text-white">Add to Home Screen</strong>-ро интихоб намоед.
                  </li>
                </ol>
              ) : (
                <ol className="mt-3 space-y-2 text-sm text-slate-300 leading-relaxed list-decimal pl-5">
                  <li>
                    Барномаро мустақиман дар браузери <strong className="text-white">Chrome</strong> дар Android ё компютер кушоед.
                  </li>
                  <li>
                    Менюи браузер (<strong className="text-white">⋮</strong>)-ро пахш карда, <strong className="text-white">Install app / Ба экрани асосӣ илова кунед</strong>-ро интихоб намоед.
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 transition-colors cursor-pointer"
              >
                Фаҳмо
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
