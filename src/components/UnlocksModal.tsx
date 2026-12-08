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
import { CharacterIcon } from './CharacterIcon';

interface UnlocksModalProps {
  unlocksState: UnlocksState;
  onClaim: (id: MilestoneId) => void;
  onClose: () => void;
}

function RewardPreview({ milestone }: { milestone: MilestoneConfig }) {
  const { reward } = milestone;

  if (reward.type === 'medals') {
    return (
      <div className="flex items-center gap-1.5 text-xs font-mono font-bold tabular-nums text-amber-300 whitespace-nowrap">
        <Award className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
        <span>+{reward.amount} Medals</span>
      </div>
    );
  }

  if (reward.type === 'character') {
    const char = CHARACTERS[reward.characterId];
    return (
      <div className="flex items-center gap-2 text-xs font-semibold text-slate-100 whitespace-nowrap">
        <CharacterIcon id={reward.characterId} className="w-7 h-7 shrink-0" />
        <div className="text-left leading-tight">
          <div className="text-[10px] font-mono uppercase tracking-wider text-sky-400">
            Operative
          </div>
          <div style={{ color: char.accentColor }}>{char.name}</div>
        </div>
      </div>
    );
  }

  const theme = THEMES[reward.themeId];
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
      <div className="text-left leading-tight">
        <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-400">
          Map Theme
        </div>
        <div className="text-slate-100">{theme.name}</div>
      </div>
    </div>
  );
}

export function UnlocksModal({ unlocksState, onClaim, onClose }: UnlocksModalProps) {
  const claimedCount = getClaimedMilestoneCount(unlocksState);
  const unclaimedCount = getUnclaimedMilestoneCount(unlocksState);

  return (
    <div
      className="safe-inset-overlay absolute inset-0 z-30 flex items-center justify-center p-2 sm:p-3.5 bg-slate-950/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="unlocks-heading"
    >
      <section className="w-full max-w-3xl max-h-[94dvh] overflow-y-auto rounded-xl bg-slate-900 border-2 border-slate-700 p-2.5 sm:p-3.5 shadow-2xl">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <ListChecks className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="unlocks-heading"
                className="text-xl sm:text-2xl font-bold text-slate-50 leading-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Unlocks
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Complete field milestones to claim Tactical Medals, Operatives, and Map Themes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="text-right leading-tight">
              <div className="font-mono text-xs sm:text-sm font-bold tabular-nums text-slate-100">
                {claimedCount}/{MILESTONES.length} Claimed
              </div>
              {unclaimedCount > 0 && (
                <div className="font-mono text-[10px] font-bold tabular-nums text-amber-300">
                  {unclaimedCount} Ready to Claim
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm border border-slate-600 active:scale-95 transition-transform duration-150 whitespace-nowrap"
            >
              Done
            </button>
          </div>
        </div>

        <ol className="mt-3 flex flex-col gap-2">
          {MILESTONES.map((milestone, index) => {
            const prog = getMilestoneProgress(milestone, unlocksState);
            const isReadyToClaim = prog.unlocked && !prog.claimed;
            const unit = milestone.unitLabel ?? '';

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
                        {milestone.title}
                      </span>
                      {isReadyToClaim && (
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          Completed
                        </span>
                      )}
                    </div>

                    <p className="mt-0.5 text-[11px] sm:text-xs text-slate-400 leading-snug">
                      {milestone.description}
                    </p>

                    {!prog.unlocked && (
                      <div className="mt-1.5 flex items-center gap-2 max-w-sm">
                        <div
                          className="flex-1 h-1.5 bg-slate-800 rounded-sm overflow-hidden"
                          role="progressbar"
                          aria-label={`${milestone.title} progress`}
                          aria-valuenow={prog.current}
                          aria-valuemin={0}
                          aria-valuemax={prog.target}
                        >
                          <div
                            className="h-full bg-sky-400 transition-[width] duration-200 ease-out"
                            style={{ width: `${prog.pct}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] font-semibold tabular-nums text-slate-300 whitespace-nowrap shrink-0">
                          {prog.current}
                          {unit} / {prog.target}
                          {unit}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 pl-9 sm:pl-0 shrink-0">
                  <RewardPreview milestone={milestone} />

                  {isReadyToClaim ? (
                    <button
                      type="button"
                      onClick={() => onClaim(milestone.id)}
                      className="min-h-[40px] min-w-[82px] px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-mono text-xs font-bold tracking-wider border-2 border-slate-950 shadow-[0_2px_0_#090D16] active:translate-y-0.5 active:shadow-none transition-all duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      CLAIM
                    </button>
                  ) : prog.claimed ? (
                    <div className="min-w-[82px] flex items-center justify-end gap-1 font-mono text-xs font-bold text-emerald-400 whitespace-nowrap">
                      <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Claimed</span>
                    </div>
                  ) : (
                    <div className="min-w-[82px] flex items-center justify-end gap-1 font-mono text-xs font-semibold tabular-nums text-slate-500 whitespace-nowrap">
                      <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{prog.pct}%</span>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
