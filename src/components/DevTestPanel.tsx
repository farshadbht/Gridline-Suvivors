import { ArrowUpCircle, Award, Heart, Plane, X } from 'lucide-react';

interface DevTestPanelProps {
  inRun: boolean;
  onLevelUp: () => void;
  onSpawnBoss: () => void;
  onHealFull: () => void;
  onAddMedals: () => void;
  onClose: () => void;
}

export function DevTestPanel({
  inRun,
  onLevelUp,
  onSpawnBoss,
  onHealFull,
  onAddMedals,
  onClose,
}: DevTestPanelProps) {
  return (
    <aside
      role="dialog"
      aria-label="Dev Test Panel"
      className="fixed bottom-8 left-2.5 z-50 w-64 rounded-xl bg-slate-900/95 border-2 border-amber-400/80 p-3 shadow-2xl"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
        <span
          className="text-xs font-bold uppercase tracking-wider text-amber-300"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Dev Test Panel
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Dev Test Panel"
          className="p-1 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-800"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={!inRun}
          onClick={onLevelUp}
          className={`min-h-[38px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all duration-150 whitespace-nowrap ${
            inRun
              ? 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border-sky-400/60 active:scale-95'
              : 'bg-slate-950/60 text-slate-500 border-slate-800 cursor-not-allowed'
          }`}
        >
          <ArrowUpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>+1 Level</span>
        </button>

        <button
          type="button"
          disabled={!inRun}
          onClick={onSpawnBoss}
          className={`min-h-[38px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all duration-150 whitespace-nowrap ${
            inRun
              ? 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border-rose-400/60 active:scale-95'
              : 'bg-slate-950/60 text-slate-500 border-slate-800 cursor-not-allowed'
          }`}
        >
          <Plane className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Spawn Boss</span>
        </button>

        <button
          type="button"
          disabled={!inRun}
          onClick={onHealFull}
          className={`min-h-[38px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-all duration-150 whitespace-nowrap ${
            inRun
              ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border-emerald-400/60 active:scale-95'
              : 'bg-slate-950/60 text-slate-500 border-slate-800 cursor-not-allowed'
          }`}
        >
          <Heart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Heal Full</span>
        </button>

        <button
          type="button"
          onClick={onAddMedals}
          className="min-h-[38px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border-amber-400/70 active:scale-95 transition-all duration-150 whitespace-nowrap"
        >
          <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>+500 Medals</span>
        </button>
      </div>

      {!inRun && (
        <p className="mt-2 text-[10px] text-slate-400 leading-tight">
          Start a run to enable +1 Level, Spawn Boss, and Heal Full.
        </p>
      )}
    </aside>
  );
}
