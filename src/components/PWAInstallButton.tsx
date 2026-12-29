import { useState } from 'react';
import { Download, Share, Wifi, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, isOnline, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  return (
    <div className="flex items-center gap-1">
      {!isOnline && (
        <div
          data-testid="offline-badge"
          className="px-2 py-1 rounded bg-amber-950/90 border border-amber-400/50 text-amber-200 font-mono-num text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap"
          title="Offline Mode: Playing locally with offline guest save"
        >
          <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="hidden md:inline">Offline Mode</span>
        </div>
      )}
      {isOnline && (
        <div
          className="hidden xl:flex px-2 py-1 rounded bg-slate-950/70 border border-emerald-400/25 text-emerald-300 font-mono-num text-[11px] font-semibold items-center gap-1 whitespace-nowrap"
          title="Online & Offline Ready (PWA cached)"
        >
          <Wifi className="w-3 h-3 shrink-0" />
          <span>Offline Ready</span>
        </div>
      )}
      {!isInstalled && (isInstallable || isIOS) && (
        <>
          <button
            type="button"
            data-testid="pwa-install-btn"
            onClick={() => {
              if (isInstallable) {
                void promptInstall();
              } else {
                setShowIOSGuide(true);
              }
            }}
            className="flex items-center gap-1 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded bg-emerald-600/90 hover:bg-emerald-500 border border-emerald-300/60 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Install Blade Arena 3D for offline play"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden lg:inline">Install App</span>
          </button>

          {showIOSGuide && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4">
              <div className="w-full max-w-sm rounded-xl bg-slate-900 border border-emerald-400/40 p-5 text-white shadow-2xl">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                  <h3 className="font-display text-lg font-bold text-emerald-300">
                    Install Blade Arena 3D
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowIOSGuide(false)}
                    className="p-1 rounded hover:bg-white/10 text-slate-300 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <ol className="mt-3 space-y-2 text-xs text-slate-200 leading-relaxed">
                  <li className="flex items-center gap-2">
                    <span className="font-bold text-amber-300">1.</span>
                    <span>
                      Tap the <Share className="w-3.5 h-3.5 inline text-sky-300" /> <strong>Share</strong> button in Safari.
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="font-bold text-amber-300">2.</span>
                    <span>
                      Select <strong>Add to Home Screen</strong> to launch fullscreen & play offline anytime.
                    </span>
                  </li>
                </ol>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
