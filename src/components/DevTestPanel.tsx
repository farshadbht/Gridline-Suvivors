import { Activity, ArrowUpCircle, Award, Heart, Plane, SquareDashed, X } from 'lucide-react';
import { getArcticMaskSource, getArcticSpawnAnchorCount } from '../game/arcticArena';
import { getDesertMaskSource, getDesertSpawnAnchorCount } from '../game/desertArena';
import { getJungleMaskSource, getJungleSpawnAnchorCount } from '../game/jungleArena';
import { getNavalMaskSource, getNavalSpawnAnchorCount } from '../game/navalArena';
import { getUrbanMaskSource, getUrbanSpawnAnchorCount } from '../game/urbanArena';
import { getVolcanicMaskSource, getVolcanicSpawnAnchorCount } from '../game/volcanicArena';
import { DEFAULT_LANGUAGE, getTranslations, LanguageCode } from '../i18n/translations';

interface DevTestPanelProps {
  inRun: boolean;
  language?: LanguageCode;
  debugDesertColliders?: boolean;
  onToggleDesertColliders?: () => void;
  debugArcticColliders?: boolean;
  onToggleArcticColliders?: () => void;
  debugJungleColliders?: boolean;
  onToggleJungleColliders?: () => void;
  debugNavalColliders?: boolean;
  onToggleNavalColliders?: () => void;
  debugUrbanColliders?: boolean;
  onToggleUrbanColliders?: () => void;
  debugVolcanicColliders?: boolean;
  onToggleVolcanicColliders?: () => void;
  devTelemetryEnabled?: boolean;
  onToggleDevTelemetry?: () => void;
  onLevelUp: () => void;
  onSpawnBoss: () => void;
  onHealFull: () => void;
  onAddMedals: () => void;
  onClose: () => void;
}

export function DevTestPanel({
  inRun,
  language = DEFAULT_LANGUAGE,
  debugDesertColliders = false,
  onToggleDesertColliders,
  debugArcticColliders = false,
  onToggleArcticColliders,
  debugJungleColliders = false,
  onToggleJungleColliders,
  debugNavalColliders = false,
  onToggleNavalColliders,
  debugUrbanColliders = false,
  onToggleUrbanColliders,
  debugVolcanicColliders = false,
  onToggleVolcanicColliders,
  devTelemetryEnabled = false,
  onToggleDevTelemetry,
  onLevelUp,
  onSpawnBoss,
  onHealFull,
  onAddMedals,
  onClose,
}: DevTestPanelProps) {
  const tr = getTranslations(language);
  const dTr = tr.dev;

  return (
    <aside
      role="dialog"
      aria-label={dTr.title}
      className="fixed bottom-8 left-2.5 z-50 w-64 rounded-xl bg-slate-900/95 border-2 border-amber-400/80 p-3 shadow-2xl"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
        <span
          className="text-xs font-bold uppercase tracking-wider text-amber-300"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {dTr.title}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={dTr.close}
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
          <span>{dTr.grantLevel}</span>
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
          <span>{dTr.forceBoss}</span>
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
          <span>{language === 'fa' ? 'شفای کامل' : 'Heal Full'}</span>
        </button>

        <button
          type="button"
          onClick={onAddMedals}
          className="min-h-[38px] flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border-amber-400/70 active:scale-95 transition-all duration-150 whitespace-nowrap"
        >
          <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{dTr.addMedals}</span>
        </button>

        {onToggleDesertColliders && (
          <>
            <button
              type="button"
              onClick={onToggleDesertColliders}
              className={`col-span-2 min-h-[34px] flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border active:scale-95 transition-all duration-150 whitespace-nowrap ${
                debugDesertColliders
                  ? 'bg-cyan-500/25 text-cyan-200 border-cyan-400'
                  : 'bg-slate-950/75 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              <SquareDashed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {language === 'fa'
                  ? `ماسک برخورد صحرا: ${debugDesertColliders ? 'روشن' : 'خاموش'}`
                  : `Desert Mask Overlay: ${debugDesertColliders ? 'ON' : 'OFF'}`}
              </span>
            </button>
            {debugDesertColliders && (
              <p className="col-span-2 text-[9px] font-mono text-cyan-200/85 text-center leading-tight">
                {getDesertMaskSource() === 'png'
                  ? `Mask: PNG · Anchors: ${getDesertSpawnAnchorCount()}`
                  : 'Mask: Fallback (loading layout PNG)'}
              </p>
            )}
          </>
        )}

        {onToggleArcticColliders && (
          <>
            <button
              type="button"
              onClick={onToggleArcticColliders}
              className={`col-span-2 min-h-[34px] flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border active:scale-95 transition-all duration-150 whitespace-nowrap ${
                debugArcticColliders
                  ? 'bg-sky-500/25 text-sky-200 border-sky-400'
                  : 'bg-slate-950/75 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              <SquareDashed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {language === 'fa'
                  ? `ماسک برخورد قطب: ${debugArcticColliders ? 'روشن' : 'خاموش'}`
                  : `Arctic Mask Overlay: ${debugArcticColliders ? 'ON' : 'OFF'}`}
              </span>
            </button>
            {debugArcticColliders && (
              <p className="col-span-2 text-[9px] font-mono text-sky-200/85 text-center leading-tight">
                {getArcticMaskSource() === 'png'
                  ? `Mask: PNG · Anchors: ${getArcticSpawnAnchorCount()}`
                  : 'Mask: Fallback (loading layout PNG)'}
              </p>
            )}
          </>
        )}

        {onToggleJungleColliders && (
          <>
            <button
              type="button"
              onClick={onToggleJungleColliders}
              className={`col-span-2 min-h-[34px] flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border active:scale-95 transition-all duration-150 whitespace-nowrap ${
                debugJungleColliders
                  ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400'
                  : 'bg-slate-950/75 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              <SquareDashed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {language === 'fa'
                  ? `ماسک برخورد جنگل: ${debugJungleColliders ? 'روشن' : 'خاموش'}`
                  : `Jungle Mask Overlay: ${debugJungleColliders ? 'ON' : 'OFF'}`}
              </span>
            </button>
            {debugJungleColliders && (
              <p className="col-span-2 text-[9px] font-mono text-emerald-200/85 text-center leading-tight">
                {getJungleMaskSource() === 'png'
                  ? `Mask: PNG · Anchors: ${getJungleSpawnAnchorCount()}`
                  : 'Mask: Fallback (loading layout PNG)'}
              </p>
            )}
          </>
        )}

        {onToggleNavalColliders && (
          <>
            <button
              type="button"
              onClick={onToggleNavalColliders}
              className={`col-span-2 min-h-[34px] flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border active:scale-95 transition-all duration-150 whitespace-nowrap ${
                debugNavalColliders
                  ? 'bg-blue-500/25 text-blue-200 border-blue-400'
                  : 'bg-slate-950/75 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              <SquareDashed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {language === 'fa'
                  ? `ماسک برخورد ناو: ${debugNavalColliders ? 'روشن' : 'خاموش'}`
                  : `Naval Mask Overlay: ${debugNavalColliders ? 'ON' : 'OFF'}`}
              </span>
            </button>
            {debugNavalColliders && (
              <p className="col-span-2 text-[9px] font-mono text-blue-200/85 text-center leading-tight">
                {getNavalMaskSource() === 'png'
                  ? `Mask: PNG · Anchors: ${getNavalSpawnAnchorCount()}`
                  : 'Mask: Fallback (loading layout PNG)'}
              </p>
            )}
          </>
        )}

        {onToggleUrbanColliders && (
          <>
            <button
              type="button"
              onClick={onToggleUrbanColliders}
              className={`col-span-2 min-h-[34px] flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border active:scale-95 transition-all duration-150 whitespace-nowrap ${
                debugUrbanColliders
                  ? 'bg-amber-500/25 text-amber-200 border-amber-400'
                  : 'bg-slate-950/75 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              <SquareDashed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {language === 'fa'
                  ? `ماسک برخورد شهری: ${debugUrbanColliders ? 'روشن' : 'خاموش'}`
                  : `Urban Mask Overlay: ${debugUrbanColliders ? 'ON' : 'OFF'}`}
              </span>
            </button>
            {debugUrbanColliders && (
              <p className="col-span-2 text-[9px] font-mono text-amber-200/85 text-center leading-tight">
                {getUrbanMaskSource() === 'png'
                  ? `Mask: PNG · Anchors: ${getUrbanSpawnAnchorCount()}`
                  : 'Mask: Fallback (loading layout PNG)'}
              </p>
            )}
          </>
        )}

        {onToggleVolcanicColliders && (
          <>
            <button
              type="button"
              onClick={onToggleVolcanicColliders}
              className={`col-span-2 min-h-[34px] flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border active:scale-95 transition-all duration-150 whitespace-nowrap ${
                debugVolcanicColliders
                  ? 'bg-orange-500/25 text-orange-200 border-orange-400'
                  : 'bg-slate-950/75 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              <SquareDashed className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {language === 'fa'
                  ? `ماسک برخورد آتشفشان: ${debugVolcanicColliders ? 'روشن' : 'خاموش'}`
                  : `Volcanic Mask Overlay: ${debugVolcanicColliders ? 'ON' : 'OFF'}`}
              </span>
            </button>
            {debugVolcanicColliders && (
              <p className="col-span-2 text-[9px] font-mono text-orange-200/85 text-center leading-tight">
                {getVolcanicMaskSource() === 'png'
                  ? `Mask: PNG · Anchors: ${getVolcanicSpawnAnchorCount()}`
                  : 'Mask: Fallback (loading layout PNG)'}
              </p>
            )}
          </>
        )}

        {onToggleDevTelemetry && (
          <button
            type="button"
            onClick={onToggleDevTelemetry}
            className={`col-span-2 min-h-[34px] flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border active:scale-95 transition-all duration-150 whitespace-nowrap ${
              devTelemetryEnabled
                ? 'bg-lime-500/25 text-lime-200 border-lime-400'
                : 'bg-slate-950/75 text-slate-300 border-slate-700 hover:border-slate-500'
            }`}
          >
            <Activity className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {language === 'fa'
                ? `اطلاعات صفحه و FPS: ${devTelemetryEnabled ? 'روشن' : 'خاموش'}`
                : `Viewport Telemetry: ${devTelemetryEnabled ? 'ON' : 'OFF'}`}
            </span>
          </button>
        )}
      </div>

      {!inRun && (
        <p className="mt-2 text-[10px] text-slate-400 leading-tight">{dTr.statusReady}</p>
      )}
    </aside>
  );
}
