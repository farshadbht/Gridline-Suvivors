import { Trophy } from 'lucide-react';
import { MilestoneConfig } from '../config/milestones';
import { DEFAULT_LANGUAGE, getTranslations, LanguageCode } from '../i18n/translations';

interface AchievementBannerProps {
  milestone: MilestoneConfig | null;
  visible: boolean;
  language?: LanguageCode;
}

export function AchievementBanner({
  milestone,
  visible,
  language = DEFAULT_LANGUAGE,
}: AchievementBannerProps) {
  if (!milestone) return null;
  const tr = getTranslations(language);
  const mLoc = tr.milestones[milestone.id];

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 top-12 sm:top-14 z-40 flex justify-center pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(1.75rem,calc(env(safe-area-inset-right,0px)+0.75rem))] transition-all duration-300 ease-out ${
        visible ? 'translate-y-0 opacity-100' : '-translate-y-6 opacity-0'
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-2.5 max-w-md rounded-xl bg-slate-900/95 border-2 border-amber-400 px-3.5 py-2 shadow-2xl">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-amber-400 text-slate-950 border border-slate-950 shrink-0">
          <Trophy className="w-4 h-4" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300 leading-none">
            {tr.banner.unlockedTitle}
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 text-xs sm:text-sm leading-tight">
            <span
              className="font-bold text-slate-50"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {mLoc?.title ?? milestone.title}
            </span>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-[11px] sm:text-xs font-semibold text-emerald-300">
              {mLoc?.rewardLabel ?? milestone.reward.label}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
