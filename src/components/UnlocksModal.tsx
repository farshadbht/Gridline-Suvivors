import { Award, Check, ListChecks, Lock } from 'lucide-react';
import { CHARACTERS } from '../config/characters';
import { MilestoneConfig, MilestoneId, MILESTONES } from '../config/milestones';
import { THEMES } from '../config/themes';
import {
  getClaimedMilestoneCount,
  getMilestoneProgress,
  getUnclaimedMilestoneCount,
  UnlocksState,
} from '../game/unlocks';
import { DEFAULT_LANGUAGE, getTranslations, LanguageCode } from '../i18n/translations';
import { CharacterIcon } from './CharacterIcon';

interface UnlocksModalProps {
  unlocksState: UnlocksState;
  language?: LanguageCode;
  compactDescriptions?: boolean;
  embedded?: boolean;
  onClaim: (id: MilestoneId) => void;
  onClose: () => void;
}

function RewardPreview({
  milestone,
  language,
}: {
  milestone: MilestoneConfig;
  language: LanguageCode;
}) {
  const tr = getTranslations(language);
  const { reward } = milestone;

  if (reward.type === 'medals') {
    return (
      <div className="flex items-center gap-1.5 text-xs font-mono font-bold tabular-nums text-amber-300 whitespace-nowrap">
        <Award className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
        <span>
          +{reward.amount} {tr.common.medalsShort}
        </span>
      </div>
    );
  }

  if (reward.type === 'character') {
    const char = CHARACTERS[reward.characterId];
    const charName = tr.characters[reward.characterId]?.name ?? char.name;
    return (
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-100 whitespace-nowrap">
        <CharacterIcon id={reward.characterId} className="w-7 h-7 shrink-0" />
        <div className="text-start leading-tight">
          <div className="text-[10px] font-mono uppercase tracking-wider text-sky-400">
            {language === 'fa' ? 'سرباز' : 'Operative'}
          </div>
          <div style={{ color: char.accentColor }}>{charName}</div>
        </div>
      </div>
    );
  }

  const theme = THEMES[reward.themeId];
  const themeName = tr.themes[reward.themeId]?.name ?? theme.name;
  return (
    <div className="flex items-center gap-2 text-xs font-semibold text-slate-100 whitespace-nowrap">
      <span
        className="flex items-center justify-center w-6 h-6 rounded-md border border-slate-950 shrink-0 shadow-sm"
        style={{ backgroundColor: theme.swatchPrimary }}
        aria-hidden="true"
      >
        <span
          className="w-2.5 h-2.5 rounded-xs"
          style={{ backgroundColor: theme.swatchSecondary }}
        />
      </span>
      <div className="text-start leading-tight">
        <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
          {language === 'fa' ? 'منطقه نبرد' : 'Map Theme'}
        </div>
        <div className="text-slate-100">{themeName}</div>
      </div>
    </div>
  );
}

export function UnlocksModal({
  unlocksState,
  language = DEFAULT_LANGUAGE,
  compactDescriptions = false,
  embedded = false,
  onClaim,
  onClose,
}: UnlocksModalProps) {
  const tr = getTranslations(language);
  const uTr = tr.unlocks;
  const claimedCount = getClaimedMilestoneCount(unlocksState);
  const unclaimedCount = getUnclaimedMilestoneCount(unlocksState);
  const pctSign = language === 'fa' ? '٪' : '%';

  const content = (
    <>
      {embedded ? (
        <div className="mb-2 flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-400">
          <span>
            {claimedCount}/{MILESTONES.length} {uTr.claimedBadge}
          </span>
          {unclaimedCount > 0 && (
            <span className="font-bold text-amber-300">
              {unclaimedCount} {tr.hub.unlocksTagClaim}
            </span>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <ListChecks className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="unlocks-heading"
                className="text-xl sm:text-2xl font-bold text-slate-50 leading-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {uTr.title}
              </h2>
              {!compactDescriptions && (
                <p className="text-[11px] sm:text-xs text-slate-400">{uTr.subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-end leading-tight">
              <div className="font-mono text-xs sm:text-sm font-bold tabular-nums text-slate-100">
                {claimedCount}/{MILESTONES.length} {uTr.claimedBadge}
              </div>
              {unclaimedCount > 0 && (
                <div className="font-mono text-[10px] font-bold tabular-nums text-amber-300">
                  {unclaimedCount} {tr.hub.unlocksTagClaim}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm border border-slate-600 active:scale-95 transition-transform duration-150 whitespace-nowrap"
            >
              {tr.common.close}
            </button>
          </div>
        </div>
      )}

        <ol className="mt-3 flex flex-col gap-2">
          {MILESTONES.map((milestone, index) => {
            const prog = getMilestoneProgress(milestone, unlocksState);
            const isReadyToClaim = prog.unlocked && !prog.claimed;
            const mLoc = tr.milestones[milestone.id];
            const formatMetric = (val: number): string => {
              if (milestone.unitLabel === 'h') {
                const hrs = Math.floor(val / 3600);
                const mins = Math.floor((val % 3600) / 60);
                return language === 'fa'
                  ? mins > 0 && hrs < 10
                    ? `${hrs}س ${mins}د`
                    : `${hrs}س`
                  : mins > 0 && hrs < 10
                    ? `${hrs}h ${mins}m`
                    : `${hrs}h`;
              }
              if (milestone.unitLabel === 's') {
                return `${val.toLocaleString(language === 'fa' ? 'fa-IR' : 'en-US')}${tr.common.secondsShort}`;
              }
              return val.toLocaleString(language === 'fa' ? 'fa-IR' : 'en-US');
            };
            const isCareer = milestone.category === 'career';

            const stepBadgeClass = prog.claimed
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60'
              : isReadyToClaim
                ? 'bg-amber-400 text-slate-950 border-slate-950'
                : 'bg-slate-800 text-slate-400 border-slate-700';

            return (
              <li
                key={milestone.id}
                className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border px-3 py-2.5 transition-colors duration-150 ${
                  isReadyToClaim
                    ? 'bg-amber-950/25 border-amber-400/80'
                    : prog.claimed
                      ? 'bg-slate-950/55 border-emerald-500/35'
                      : 'bg-slate-950/75 border-slate-800'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <span
                    className={`flex items-center justify-center w-7 h-7 rounded-lg font-mono text-xs font-bold border shrink-0 mt-0.5 ${stepBadgeClass}`}
                  >
                    {prog.claimed ? (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      String(index + 1).padStart(2, '0')
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span
                        className="text-xs sm:text-sm font-bold text-slate-50"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {mLoc?.title ?? milestone.title}
                      </span>
                      {isCareer && (
                        <span className="font-mono text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30">
                          {language === 'fa' ? 'بلندمدت' : 'Career'}
                        </span>
                      )}
                      {isReadyToClaim && (
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          {uTr.completedCount}
                        </span>
                      )}
                    </div>

                    <p className="mt-0.5 text-[11px] sm:text-xs text-slate-400 leading-snug">
                      {compactDescriptions
                        ? (mLoc?.shortDescription ?? mLoc?.description ?? milestone.description)
                        : (mLoc?.description ?? milestone.description)}
                    </p>

                    <div className="mt-1.5 flex items-center gap-2 max-w-sm">
                      <div
                        className="flex-1 h-1.5 bg-slate-800 rounded-sm overflow-hidden"
                        role="progressbar"
                        aria-label={mLoc?.title ?? milestone.title}
                        aria-valuenow={prog.current}
                        aria-valuemin={0}
                        aria-valuemax={prog.target}
                      >
                        <div
                          className={`h-full transition-[width] duration-200 ease-out ${
                            prog.unlocked ? 'bg-emerald-400' : 'bg-sky-400'
                          }`}
                          style={{ width: `${prog.pct}%` }}
                        />
                      </div>
                      <span
                        dir="ltr"
                        className={`font-mono text-[11px] font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                          prog.unlocked ? 'text-emerald-300' : 'text-slate-300'
                        }`}
                      >
                        {formatMetric(prog.current)} / {formatMetric(prog.target)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 ps-9 sm:ps-0 shrink-0">
                  <RewardPreview milestone={milestone} language={language} />

                  {isReadyToClaim ? (
                    <button
                      type="button"
                      onClick={() => onClaim(milestone.id)}
                      className="min-h-[40px] min-w-[92px] px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-mono text-xs font-bold tracking-wider border-2 border-slate-950 shadow-[0_2px_0_#090D16] active:translate-y-0.5 active:shadow-none transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      {uTr.claimBtn}
                    </button>
                  ) : prog.claimed ? (
                    <div className="min-w-[92px] flex items-center justify-end gap-1 font-mono text-xs font-bold text-emerald-400 whitespace-nowrap">
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{uTr.claimedBadge}</span>
                    </div>
                  ) : (
                    <div
                      dir="ltr"
                      className="min-w-[92px] flex items-center justify-end gap-1 font-mono text-xs font-semibold tabular-nums text-slate-500 whitespace-nowrap"
                    >
                      <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>
                        {prog.pct}
                        {pctSign}
                      </span>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
    </>
  );

  if (embedded) return content;

  return (
    <div
      className="safe-inset-overlay absolute inset-0 z-30 flex items-center justify-center p-2 sm:p-3.5 bg-slate-950/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlocks-heading"
    >
      <section className="w-full max-w-3xl max-h-[94dvh] overflow-y-auto rounded-xl bg-slate-900 border-2 border-slate-700 p-2.5 sm:p-3.5 shadow-2xl">
        {content}
      </section>
    </div>
  );
}
