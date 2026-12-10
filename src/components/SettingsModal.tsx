import { useState } from 'react';
import {
  Check,
  Gauge,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  Volume2,
  VolumeX,
  ZoomOut,
} from 'lucide-react';
import {
  CAMERA_ZOOM_LEVELS,
  GameSettings,
  getCameraZoomLabel,
  PerformanceMode,
} from '../game/meta';
import { CameraZoomLevel } from '../game/types';

interface SettingsModalProps {
  settings: GameSettings;
  inActiveRun?: boolean;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onResetSaveData: () => void;
  onClose: () => void;
}

const PERFORMANCE_OPTIONS: Array<{
  id: PerformanceMode;
  label: string;
  detail: string;
}> = [
  {
    id: 'auto',
    label: 'Auto (<45 FPS)',
    detail: 'Dynamically throttles extra sparks & smoke below 45 FPS',
  },
  {
    id: 'quality',
    label: 'High FX',
    detail: 'Always render full particles, damage numbers & smoke trails',
  },
  {
    id: 'saver',
    label: 'Battery Saver',
    detail: 'Keep reduced FX active for maximum framerate & battery life',
  },
];

export function SettingsModal({
  settings,
  inActiveRun = false,
  onUpdateSettings,
  onResetSaveData,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetDone, setResetDone] = useState(false);

  const handleConfirmReset = () => {
    if (inActiveRun) return;
    onResetSaveData();
    setConfirmReset(false);
    setResetDone(true);
  };

  const activePerf = PERFORMANCE_OPTIONS.find((opt) => opt.id === settings.performanceMode);

  return (
    <div
      className="safe-inset-overlay absolute inset-0 z-30 flex items-center justify-center p-2 sm:p-3.5 bg-slate-950/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-heading"
    >
      <section className="w-full max-w-2xl max-h-[94dvh] overflow-y-auto rounded-xl bg-slate-900 border-2 border-slate-700 p-2.5 sm:p-4 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-sky-400 shrink-0" aria-hidden="true" />
            <div>
              <h2
                id="settings-heading"
                className="text-lg sm:text-xl font-bold text-slate-50 leading-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Settings
              </h2>
              <p className="text-[11px] text-slate-400">
                Audio, tactile feedback, camera framing & performance preferences
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs sm:text-sm border border-slate-600 active:scale-95 transition-transform duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            Done
          </button>
        </div>

        <div className="mt-2.5 grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {/* Audio & Haptics */}
          <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3
                className="text-xs font-bold uppercase tracking-wider text-slate-200"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Audio & Feedback
              </h3>
              <button
                type="button"
                onClick={() => onUpdateSettings({ muted: !settings.muted })}
                aria-pressed={!settings.muted}
                className={`min-h-[34px] flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors duration-150 whitespace-nowrap ${
                  !settings.muted
                    ? 'bg-slate-800 border-sky-400/70 text-slate-100 hover:bg-slate-700'
                    : 'bg-slate-900 border-rose-500/60 text-rose-300 hover:bg-slate-800'
                }`}
              >
                {settings.muted ? (
                  <VolumeX className="w-3.5 h-3.5 text-rose-400 shrink-0" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                )}
                <span>{settings.muted ? 'Muted' : 'Audio On'}</span>
              </button>
            </div>

            {/* Master Volume */}
            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Master Volume</span>
                <span className="font-mono font-bold tabular-nums text-sky-300">
                  {settings.muted ? '0%' : `${Math.round(settings.masterVolume * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(settings.masterVolume * 100)}
                disabled={settings.muted}
                onChange={(e) =>
                  onUpdateSettings({ masterVolume: Number(e.target.value) / 100 })
                }
                aria-label="Master Volume"
                className="w-full h-2 accent-sky-400 cursor-pointer disabled:opacity-45"
              />
            </label>

            {/* SFX Volume */}
            <label className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">SFX Volume</span>
                <span className="font-mono font-bold tabular-nums text-sky-300">
                  {settings.muted ? '0%' : `${Math.round(settings.sfxVolume * 100)}%`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(settings.sfxVolume * 100)}
                disabled={settings.muted}
                onChange={(e) => onUpdateSettings({ sfxVolume: Number(e.target.value) / 100 })}
                aria-label="SFX Volume"
                className="w-full h-2 accent-sky-400 cursor-pointer disabled:opacity-45"
              />
            </label>

            {/* Haptics Toggle */}
            <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Smartphone
                  className={`w-4 h-4 shrink-0 ${
                    settings.hapticsEnabled ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-200">Haptic Vibration</div>
                  <div className="text-[10px] text-slate-400 truncate">
                    Tactile pulses on hits, ultimates & crates
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onUpdateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
                aria-pressed={settings.hapticsEnabled}
                className={`min-h-[36px] px-3 py-1 rounded-lg border text-xs font-bold transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  settings.hapticsEnabled
                    ? 'bg-emerald-950/80 border-emerald-400/75 text-emerald-200 hover:bg-emerald-900/70'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                {settings.hapticsEnabled ? 'On' : 'Off'}
              </button>
            </div>
          </div>

          {/* Display & Performance */}
          <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 flex flex-col gap-2.5">
            {/* Camera Zoom */}
            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-1.5">
                  <ZoomOut className="w-3.5 h-3.5 text-sky-400 shrink-0" aria-hidden="true" />
                  <h3
                    className="text-xs font-bold uppercase tracking-wider text-slate-200"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Camera Zoom
                  </h3>
                </div>
                <span className="font-mono text-[11px] font-bold tabular-nums text-sky-400">
                  {settings.cameraZoom}x · {getCameraZoomLabel(settings.cameraZoom)}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5" role="radiogroup" aria-label="Camera Zoom">
                {CAMERA_ZOOM_LEVELS.map((z: CameraZoomLevel) => {
                  const active = settings.cameraZoom === z;
                  return (
                    <button
                      key={z}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onUpdateSettings({ cameraZoom: z })}
                      className={`min-h-[38px] px-2 py-1 rounded-lg font-mono text-xs font-bold tabular-nums border transition-colors duration-150 whitespace-nowrap ${
                        active
                          ? 'bg-sky-400 text-slate-950 border-slate-950 shadow-sm'
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {z}x {getCameraZoomLabel(z)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Performance / FPS Governor */}
            <div className="pt-2 border-t border-slate-800/80">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-hidden="true" />
                  <h3
                    className="text-xs font-bold uppercase tracking-wider text-slate-200"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    FPS Governor
                  </h3>
                </div>
                <span className="font-mono text-[10px] font-bold text-amber-300">
                  {activePerf?.label}
                </span>
              </div>

              <div
                className="grid grid-cols-3 gap-1.5"
                role="radiogroup"
                aria-label="FPS Governor Mode"
              >
                {PERFORMANCE_OPTIONS.map((opt) => {
                  const active = settings.performanceMode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onUpdateSettings({ performanceMode: opt.id })}
                      className={`min-h-[38px] px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors duration-150 whitespace-nowrap ${
                        active
                          ? 'bg-amber-400 text-slate-950 border-slate-950 shadow-sm'
                          : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      {opt.id === 'auto' ? 'Auto' : opt.id === 'quality' ? 'High FX' : 'Saver'}
                    </button>
                  );
                })}
              </div>

              <p className="mt-1.5 text-[10px] text-slate-400 leading-snug">
                {activePerf?.detail}
              </p>
            </div>
          </div>
        </div>

        {/* Save Data Management */}
        <div className="mt-2.5 rounded-xl bg-slate-950/75 border border-slate-800 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h3
                className="text-xs font-bold uppercase tracking-wider text-slate-200"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Save Data
              </h3>
              <p className="text-[11px] text-slate-400">
                {inActiveRun
                  ? 'Return to the Main Hub before erasing progression data.'
                  : resetDone
                    ? 'Progression save data cleared. Audio & display settings kept.'
                    : 'Clear Medals, Armory ranks, Battle Records, and Unlocks.'}
              </p>
            </div>

            {resetDone ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/80 border border-emerald-500/60 text-emerald-300 text-xs font-semibold whitespace-nowrap">
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Save Reset Complete</span>
              </span>
            ) : !confirmReset ? (
              <button
                type="button"
                disabled={inActiveRun}
                onClick={() => setConfirmReset(true)}
                className={`min-h-[40px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border text-xs font-bold transition-colors duration-150 whitespace-nowrap shrink-0 ${
                  inActiveRun
                    ? 'bg-slate-900 text-slate-500 border-slate-800 cursor-not-allowed'
                    : 'bg-rose-950/60 hover:bg-rose-900/70 text-rose-200 border-rose-500/60'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Reset Save Data</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-600 whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-rose-500 hover:bg-rose-400 text-slate-950 text-xs font-bold border border-slate-950 whitespace-nowrap"
                >
                  Confirm Reset
                </button>
              </div>
            )}
          </div>
        </div>

        {!inActiveRun && (
          <footer className="mt-2.5 pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-1.5 text-[10px] sm:text-[11px] text-slate-400">
            <span className="font-mono uppercase tracking-wider text-slate-500">Credits</span>
            <span>
              Created by{' '}
              <strong className="font-semibold text-slate-200">
                Mohammad Eskandari &amp; Farshad Beigi
              </strong>
            </span>
          </footer>
        )}
      </section>
    </div>
  );
}
