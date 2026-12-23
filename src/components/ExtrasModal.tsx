import { Award, BookOpen, ListChecks, Shield, Trophy, X } from 'lucide-react';
import { MilestoneId } from '../config/milestones';
import {
  ARMORY_UPGRADES,
  ArmoryUpgradeId,
  getArmoryActiveLabel,
  getArmoryUpgradeCost,
  hasAffordableArmoryUpgrade,
  isCharacterUnlocked,
  MetaProgression,
} from '../game/meta';
import { BattleRecord } from '../game/records';
import type { BossDefeatRecords } from '../game/bosses';
import { getUnclaimedMilestoneCount, UnlocksState } from '../game/unlocks';
import { getTranslations, LanguageCode } from '../i18n/translations';
import { ArsenalCodexModal } from './ArsenalCodexModal';
import { BattleRecordsModal } from './BattleRecordsModal';
import { UnlocksModal } from './UnlocksModal';

export type ExtrasTabId = 'armory' | 'unlocks' | 'records' | 'codex';

interface ExtrasModalProps {
  activeTab: ExtrasTabId;
  onChangeTab: (tab: ExtrasTabId) => void;
  meta: MetaProgression;
  unlocks: UnlocksState;
  records: BattleRecord[];
  endlessBestSec: number;
  bossRecords?: BossDefeatRecords;
  language: LanguageCode;
  compactDescriptions: boolean;
  onBuyArmoryUpgrade: (id: ArmoryUpgradeId) => void;
  onClaimMilestone: (id: MilestoneId) => void;
  onClose: () => void;
}

export function ExtrasModal({
  activeTab,
  onChangeTab,
  meta,
  unlocks,
  records,
  endlessBestSec,
  bossRecords,
  language,
  compactDescriptions,
  onBuyArmoryUpgrade,
  onClaimMilestone,
  onClose,
}: ExtrasModalProps) {
  const tr = getTranslations(language);
  const canAffordAnyArmory = hasAffordableArmoryUpgrade(meta);
  const unclaimedCount = getUnclaimedMilestoneCount(unlocks);

  const tabs: Array<{
    id: ExtrasTabId;
    label: string;
    icon: typeof Shield;
    accent: string;
    badge?: string | number;
    badgeDot?: boolean;
  }> = [
    {
      id: 'armory',
      label: tr.hub.armory,
      icon: Shield,
      accent: 'text-amber-400',
      badgeDot: canAffordAnyArmory,
    },
    {
      id: 'unlocks',
      label: tr.hub.unlocks,
      icon: ListChecks,
      accent: 'text-emerald-400',
      badge: unclaimedCount > 0 ? unclaimedCount : undefined,
    },
    {
      id: 'records',
      label: tr.hub.records,
      icon: Trophy,
      accent: 'text-amber-400',
    },
    {
      id: 'codex',
      label: tr.hub.codex,
      icon: BookOpen,
      accent: 'text-sky-400',
    },
  ];

  return (
    <div
      className="safe-inset-overlay absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="extras-heading"
    >
      <section className="w-full max-w-4xl max-h-[92dvh] flex flex-col rounded-2xl bg-slate-900/95 border-2 border-slate-700 shadow-2xl overflow-hidden">
        {/* Header with single-row tab strip, Medal balance & Close */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h2
              id="extras-heading"
              className="text-base sm:text-lg font-bold text-slate-50 leading-none whitespace-nowrap"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {tr.hub.extrasBtn}
            </h2>
            <span className="h-4 w-px bg-slate-800" aria-hidden="true" />
            <div
              className="flex items-center gap-1 text-xs font-mono font-bold tabular-nums text-amber-400 whitespace-nowrap"
              aria-label={tr.common.medals}
            >
              <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{meta.medals}</span>
              <span className="hidden sm:inline text-[11px] font-sans font-medium text-slate-400">
                {tr.common.medalsShort}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={tr.common.close}
            className="min-h-[38px] flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-600 active:scale-95 transition-transform duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            <X className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{tr.common.close}</span>
          </button>
        </div>

        {/* Tab Bar */}
        <div
          className="flex items-center gap-1.5 px-3 py-2 bg-slate-950/60 border-b border-slate-800 overflow-x-auto no-scrollbar shrink-0"
          role="tablist"
          aria-label={tr.hub.extrasBtn}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onChangeTab(tab.id)}
                className={`relative min-h-[38px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  active
                    ? 'bg-sky-400 text-slate-950 border-slate-950 shadow-sm'
                    : 'bg-slate-900/80 text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-slate-950' : tab.accent}`}
                  aria-hidden="true"
                />
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`min-w-[18px] h-[18px] px-1 rounded-md font-mono text-[10px] font-bold tabular-nums flex items-center justify-center leading-none ${
                      active
                        ? 'bg-slate-950/20 text-slate-950'
                        : 'bg-emerald-400 text-slate-950'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
                {tab.badgeDot && !active && (
                  <span
                    className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Panel Body */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4">
          {activeTab === 'armory' && (
            <>
              <div className="grid grid-cols-2 min-[680px]:grid-cols-3 gap-2">
                {ARMORY_UPGRADES.map((upg, index) => {
                  const rank = meta.armoryRanks[upg.id];
                  const cost = getArmoryUpgradeCost(upg.id, rank);
                  const isMax = rank >= upg.maxRank || cost === null;
                  const canBuy = !isMax && cost !== null && meta.medals >= cost;
                  const activeStatusLabel = getArmoryActiveLabel(upg, rank, language);
                  const upgLoc = tr.armoryItems[upg.id];
                  const isFullRowTrailing = index === ARMORY_UPGRADES.length - 1;

                  return (
                    <div
                      key={upg.id}
                      className={`flex flex-col justify-between rounded-xl bg-slate-950/75 border border-slate-800 p-2.5 ${
                        isFullRowTrailing
                          ? 'col-span-2 min-[680px]:col-span-3 min-[560px]:flex-row min-[560px]:items-center min-[560px]:justify-between min-[560px]:gap-3'
                          : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2 min-w-0">
                        <div className="min-w-0">
                          <div
                            className="text-xs sm:text-sm font-bold text-slate-50 leading-tight truncate"
                            style={{ fontFamily: 'var(--font-display)' }}
                          >
                            {upgLoc?.title ?? upg.title}
                          </div>
                          <div className="mt-0.5 text-[10px] sm:text-[11px] font-medium text-slate-400 leading-tight">
                            <span style={{ color: upg.accentColor }}>
                              {compactDescriptions
                                ? (upgLoc?.shortPerRankLabel ?? upgLoc?.perRankLabel ?? upg.perRankLabel)
                                : (upgLoc?.perRankLabel ?? upg.perRankLabel)}
                            </span>
                            <span className="mx-1 text-slate-600" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono tabular-nums text-slate-300">
                              {activeStatusLabel}
                            </span>
                          </div>
                        </div>

                        <span
                          dir="ltr"
                          className="font-mono text-[10px] font-bold tabular-nums text-slate-300 whitespace-nowrap shrink-0"
                        >
                          {rank}/{upg.maxRank}
                        </span>
                      </div>

                      <div
                        className={`flex items-center justify-between gap-2 ${
                          isFullRowTrailing ? 'mt-2 min-[560px]:mt-0 shrink-0' : 'mt-2'
                        }`}
                      >
                        <div
                          className="flex items-center gap-1"
                          aria-label={`${tr.common.rank} ${rank}/${upg.maxRank}`}
                        >
                          {Array.from({ length: upg.maxRank }, (_, pip) => (
                            <span
                              key={pip}
                              className="w-3 sm:w-3.5 h-1.5 rounded-sm border border-slate-950"
                              style={{
                                backgroundColor: pip < rank ? upg.accentColor : '#1E293B',
                              }}
                            />
                          ))}
                        </div>

                        <button
                          type="button"
                          disabled={!canBuy}
                          onClick={() => onBuyArmoryUpgrade(upg.id)}
                          aria-label={upgLoc?.title ?? upg.title}
                          className={`min-h-[38px] px-3 py-1 rounded-lg font-mono text-[11px] font-bold tabular-nums border transition-all duration-150 whitespace-nowrap shrink-0 ${
                            isMax
                              ? 'bg-slate-800/80 text-emerald-400 border-slate-700 cursor-default'
                              : canBuy
                                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-slate-950 shadow-[0_2px_0_#090D16] active:translate-y-0.5'
                                : 'bg-slate-900 text-slate-500 border-slate-800 cursor-not-allowed'
                          }`}
                        >
                          {isMax ? tr.armory.maxedBtn : `${cost} ${tr.common.medalsShort}`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-2.5 pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] text-slate-400">
                <span className="font-mono tabular-nums">
                  {tr.armory.availableMedals}:{' '}
                  <strong className="text-slate-200">
                    {meta.totalMedalsEarned} {tr.common.medalsShort}
                  </strong>
                </span>
                {!compactDescriptions && (
                  <span>
                    {!isCharacterUnlocked('field_marshal', meta.totalMedalsEarned, unlocks.claimed)
                      ? `${tr.characters.field_marshal.name}: ${meta.totalMedalsEarned}/100`
                      : !isCharacterUnlocked(
                            'nuclear_scientist',
                            meta.totalMedalsEarned,
                            unlocks.claimed
                          )
                        ? `${tr.characters.nuclear_scientist.name}: ${meta.totalMedalsEarned}/250`
                        : tr.armory.footerNote}
                  </span>
                )}
              </div>
            </>
          )}

          {activeTab === 'unlocks' && (
            <UnlocksModal
              unlocksState={unlocks}
              language={language}
              compactDescriptions={compactDescriptions}
              embedded
              onClaim={onClaimMilestone}
              onClose={onClose}
            />
          )}

          {activeTab === 'records' && (
            <BattleRecordsModal
              records={records}
              endlessBestSec={endlessBestSec}
              bossRecords={bossRecords}
              unlocksState={unlocks}
              language={language}
              embedded
              onClose={onClose}
            />
          )}

          {activeTab === 'codex' && (
            <ArsenalCodexModal
              bossRecords={bossRecords}
              language={language}
              compactDescriptions={compactDescriptions}
              embedded
              onClose={onClose}
            />
          )}
        </div>

        {/* Subtle Creator Credit */}
        <footer className="px-3 py-1.5 bg-slate-950/50 border-t border-slate-800/80 text-center text-[10px] text-slate-400/80 shrink-0">
          {tr.common.createdByLine}
        </footer>
      </section>
    </div>
  );
}
