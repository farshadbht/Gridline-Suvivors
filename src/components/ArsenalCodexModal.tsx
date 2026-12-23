import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Plus } from 'lucide-react';
import { BOSS_LIST, ELITE_ARCHETYPES, THREAT_MODIFIERS } from '../config/threats';
import type { BossDefeatRecords } from '../game/bosses';
import {
  EVOLUTION_BY_PASSIVE,
  EVOLUTION_BY_WEAPON,
  EVOLUTION_POOL,
  MAX_UPGRADE_RANK,
  PassiveUpgradeId,
  UPGRADE_BY_ID,
  UPGRADE_POOL,
  WeaponUpgradeId,
} from '../config/weapons';
import {
  DEFAULT_LANGUAGE,
  formatLoc,
  getTranslations,
  LanguageCode,
} from '../i18n/translations';
import { EliteIcon, ThreatIcon } from './ThreatBadgeIcon';
import { UpgradeIcon } from './UpgradeIcon';

type CodexTab = 'all' | 'evolutions' | 'weapons' | 'passives' | 'threats';

interface ArsenalCodexModalProps {
  bossRecords?: BossDefeatRecords;
  language?: LanguageCode;
  compactDescriptions?: boolean;
  embedded?: boolean;
  onClose: () => void;
}

const WEAPONS = UPGRADE_POOL.filter((item) => item.category === 'Weapon');
const PASSIVES = UPGRADE_POOL.filter((item) => item.category === 'Passive');

export function ArsenalCodexModal({
  bossRecords,
  language = DEFAULT_LANGUAGE,
  compactDescriptions = false,
  embedded = false,
  onClose,
}: ArsenalCodexModalProps) {
  const [tab, setTab] = useState<CodexTab>('all');
  const tr = getTranslations(language);
  const cTr = tr.codex;
  const isRtl = language === 'fa';

  const showEvolutions = tab === 'all' || tab === 'evolutions';
  const showWeapons = tab === 'all' || tab === 'weapons';
  const showPassives = tab === 'all' || tab === 'passives';
  const showThreats = tab === 'all' || tab === 'threats';

  const content = (
    <>
      {!embedded && (
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
            <div>
              <h2
                id="arsenal-heading"
                className="text-base sm:text-lg font-bold text-slate-50 leading-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {cTr.title}
              </h2>
              {!compactDescriptions && (
                <p className="text-[10px] sm:text-[11px] text-slate-400">{cTr.subtitle}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-600 active:scale-95 transition-transform duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            {tr.common.close}
          </button>
        </div>
      )}

        {/* Segmented Filter Tabs */}
        <div
          className="mt-2 inline-flex flex-wrap items-center gap-0.5 p-0.5 rounded-lg bg-slate-950 border border-slate-800"
          role="tablist"
          aria-label={cTr.title}
        >
          {(
            [
              { id: 'all', label: language === 'fa' ? 'همه موارد' : 'All Gear' },
              { id: 'evolutions', label: `${cTr.tabEvolutions} (${EVOLUTION_POOL.length})` },
              { id: 'weapons', label: `${cTr.tabWeapons} (${WEAPONS.length})` },
              { id: 'passives', label: `${cTr.tabPassives} (${PASSIVES.length})` },
              {
                id: 'threats',
                label: `${cTr.tabThreats} (${THREAT_MODIFIERS.length + ELITE_ARCHETYPES.length + BOSS_LIST.length})`,
              },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={`min-h-[30px] px-2.5 py-0.5 rounded-md text-[11px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-sky-400 ${
                  active
                    ? 'bg-sky-400 text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Evolution Recipes */}
        {showEvolutions && (
          <div className="mt-2.5">
            <div className="flex items-baseline justify-between gap-2 mb-1.5">
              <h3
                className="text-xs sm:text-sm font-bold text-amber-300"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {cTr.tabEvolutions}
              </h3>
              <span className="text-[10px] font-mono tabular-nums text-slate-400">
                {cTr.maxRankReq}
              </span>
            </div>

            <div className="grid grid-cols-1 min-[520px]:grid-cols-2 min-[740px]:grid-cols-3 gap-2">
              {EVOLUTION_POOL.map((evo) => {
                const evoLoc = tr.upgrades[evo.id];
                const weaponLoc = tr.upgrades[evo.weaponKey];
                const passiveLoc = tr.upgrades[evo.passiveKey];
                return (
                  <div
                    key={evo.id}
                    className="flex flex-col justify-between rounded-lg bg-slate-950/80 border border-amber-500/40 p-2"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 pb-1.5 border-b border-slate-800/80">
                        <div className="flex items-center gap-1 min-w-0">
                          <UpgradeIcon id={evo.weaponKey} className="w-5 h-5 shrink-0" />
                          <Plus className="w-3 h-3 text-slate-500 shrink-0" aria-hidden="true" />
                          <UpgradeIcon id={evo.passiveKey} className="w-5 h-5 shrink-0" />
                          {isRtl ? (
                            <ArrowLeft
                              className="w-3 h-3 text-amber-400 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <ArrowRight
                              className="w-3 h-3 text-amber-400 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <UpgradeIcon id={evo.id} className="w-6 h-6 shrink-0" />
                        </div>
                        <span className="font-mono text-[9px] font-bold tracking-wider text-amber-300 whitespace-nowrap">
                          {tr.records.evolvedTag}
                        </span>
                      </div>

                      <div
                        className="mt-1.5 text-xs font-bold text-amber-100 leading-tight"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {evoLoc?.title ?? evo.title}
                      </div>

                      <div className="mt-0.5 text-[10px] text-slate-400 leading-tight">
                        <span>
                          {weaponLoc?.title ?? UPGRADE_BY_ID[evo.weaponKey].title} ({tr.common.lv}{' '}
                          {MAX_UPGRADE_RANK})
                        </span>
                        <span className="mx-1 text-slate-600" aria-hidden="true">
                          +
                        </span>
                        <span>{passiveLoc?.title ?? UPGRADE_BY_ID[evo.passiveKey].title}</span>
                      </div>
                    </div>

                    <p className="mt-1.5 text-[11px] text-slate-300 leading-snug">
                      {compactDescriptions
                        ? (evoLoc?.shortNewEffect ?? evoLoc?.newEffect ?? evo.effect)
                        : (evoLoc?.newEffect ?? evo.effect)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Weapons */}
        {showWeapons && (
          <div className="mt-2.5">
            <h3
              className="text-xs sm:text-sm font-bold text-slate-100 mb-1.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {cTr.tabWeapons}
            </h3>

            <div className="grid grid-cols-1 min-[520px]:grid-cols-2 min-[740px]:grid-cols-3 gap-2">
              {WEAPONS.map((weapon) => {
                const evo = EVOLUTION_BY_WEAPON[weapon.id as WeaponUpgradeId];
                const partner = evo ? UPGRADE_BY_ID[evo.passiveKey] : null;
                const wLoc = tr.upgrades[weapon.id];
                const pLoc = partner ? tr.upgrades[partner.id] : null;
                const eLoc = evo ? tr.upgrades[evo.id] : null;
                return (
                  <div
                    key={weapon.id}
                    className="flex flex-col justify-between rounded-lg bg-slate-950/75 border border-slate-800 p-2"
                  >
                    <div className="flex items-start gap-2">
                      <UpgradeIcon id={weapon.id} className="w-7 h-7 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <div
                            className="text-xs sm:text-sm font-bold text-slate-50 leading-tight"
                            style={{ fontFamily: 'var(--font-display)' }}
                          >
                            {wLoc?.title ?? weapon.title}
                          </div>
                          <span
                            className="font-mono text-[10px] font-semibold tabular-nums whitespace-nowrap shrink-0"
                            style={{ color: weapon.accentColor }}
                          >
                            {tr.common.max} {tr.common.lv} {MAX_UPGRADE_RANK}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-300 leading-snug">
                          {compactDescriptions
                            ? (wLoc?.shortNewEffect ?? wLoc?.newEffect ?? weapon.newEffect)
                            : (wLoc?.newEffect ?? weapon.newEffect)}
                        </p>
                        {!compactDescriptions && (
                          <p className="mt-0.5 text-[10px] text-slate-400 leading-snug">
                            {language === 'fa' ? 'ارتقا:' : 'Rank up:'}{' '}
                            {wLoc?.rankEffect ?? weapon.rankEffect}
                          </p>
                        )}
                      </div>
                    </div>

                    {evo && partner && (
                      <div className="mt-1.5 pt-1.5 border-t border-slate-800/80 flex items-center gap-1 text-[10px] text-slate-400">
                        <UpgradeIcon id={partner.id} className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          + <strong className="text-slate-200">{pLoc?.title ?? partner.title}</strong>
                        </span>
                        <span className="text-slate-600 shrink-0" aria-hidden="true">
                          {isRtl ? '←' : '→'}
                        </span>
                        <span className="text-amber-300 font-semibold truncate">
                          {eLoc?.title ?? evo.title}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Passives */}
        {showPassives && (
          <div className="mt-2.5">
            <h3
              className="text-xs sm:text-sm font-bold text-slate-100 mb-1.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {cTr.tabPassives}
            </h3>

            <div className="grid grid-cols-1 min-[520px]:grid-cols-2 min-[740px]:grid-cols-3 gap-2">
              {PASSIVES.map((passive) => {
                const evo = EVOLUTION_BY_PASSIVE[passive.id as PassiveUpgradeId];
                const partner = evo ? UPGRADE_BY_ID[evo.weaponKey] : null;
                const pLoc = tr.upgrades[passive.id];
                const wLoc = partner ? tr.upgrades[partner.id] : null;
                return (
                  <div
                    key={passive.id}
                    className="flex flex-col justify-between rounded-lg bg-slate-950/75 border border-slate-800 p-2"
                  >
                    <div className="flex items-start gap-2">
                      <UpgradeIcon id={passive.id} className="w-7 h-7 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-1.5">
                          <div
                            className="text-xs font-bold text-slate-50 leading-tight"
                            style={{ fontFamily: 'var(--font-display)' }}
                          >
                            {pLoc?.title ?? passive.title}
                          </div>
                          <span
                            className="font-mono text-[10px] font-semibold tabular-nums whitespace-nowrap shrink-0"
                            style={{ color: passive.accentColor }}
                          >
                            {tr.common.lv} {MAX_UPGRADE_RANK}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-300 leading-snug">
                          {compactDescriptions
                            ? (pLoc?.shortNewEffect ?? pLoc?.newEffect ?? passive.newEffect)
                            : (pLoc?.newEffect ?? passive.newEffect)}
                        </p>
                      </div>
                    </div>

                    {evo && partner && (
                      <div className="mt-1.5 pt-1.5 border-t border-slate-800/80 flex items-center gap-1 text-[10px] text-slate-400">
                        <UpgradeIcon id={partner.id} className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {cTr.evolvesInto}{' '}
                          <strong className="text-slate-200">{wLoc?.title ?? partner.title}</strong>
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Threats & Elites */}
        {showThreats && (
          <div className="mt-2.5">
            <h3
              className="text-xs sm:text-sm font-bold text-rose-300 mb-1.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {cTr.tabThreats}
            </h3>

            <div className="grid grid-cols-1 min-[520px]:grid-cols-2 min-[740px]:grid-cols-3 gap-2">
              {THREAT_MODIFIERS.map((mod) => {
                const mLoc = tr.threats[mod.id];
                return (
                  <div
                    key={mod.id}
                    className="rounded-lg bg-slate-950/75 border border-slate-800 p-2 flex items-start gap-2"
                  >
                    <span
                      className="w-7 h-7 rounded-md flex items-center justify-center border border-slate-950 text-slate-950 shrink-0"
                      style={{ backgroundColor: mod.accentColor }}
                    >
                      <ThreatIcon id={mod.id} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="text-xs font-bold text-slate-50 leading-tight">
                          {mLoc?.name ?? mod.name}
                        </div>
                        <span className="font-mono text-[10px] font-bold text-amber-300 whitespace-nowrap">
                          {formatLoc(cTr.medalBonus, mod.medalBonusPct)}
                        </span>
                      </div>
                      {!compactDescriptions && (
                        <div className="text-[10px] text-slate-400">{cTr.activeThreatMod}</div>
                      )}
                      <p className="mt-0.5 text-[11px] text-slate-300 leading-snug">
                        {compactDescriptions
                          ? (mLoc?.shortEffectSummary ?? mLoc?.effectSummary ?? mod.effectSummary)
                          : (mLoc?.effectSummary ?? mod.effectSummary)}
                      </p>
                    </div>
                  </div>
                );
              })}

              {ELITE_ARCHETYPES.map((elite) => {
                const eLoc = tr.elites[elite.id];
                return (
                  <div
                    key={elite.id}
                    className="rounded-lg bg-slate-950/75 border border-slate-800 p-2 flex items-start gap-2"
                  >
                    <span className="w-7 h-7 rounded-md flex items-center justify-center bg-slate-900 border border-slate-700 shrink-0">
                      <EliteIcon id={elite.id} className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div
                        className="text-xs font-bold leading-tight"
                        style={{ color: elite.accentColor }}
                      >
                        {eLoc?.name ?? elite.name}
                      </div>
                      {!compactDescriptions && (
                        <div className="text-[10px] text-slate-400">{cTr.fieldElite}</div>
                      )}
                      <p className="mt-0.5 text-[11px] text-slate-300 leading-snug">
                        {compactDescriptions
                          ? (eLoc?.shortRoleSummary ?? eLoc?.roleSummary ?? elite.roleSummary)
                          : (eLoc?.roleSummary ?? elite.roleSummary)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <h3
              className="text-xs sm:text-sm font-bold text-amber-300 mt-3 mb-1.5"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {cTr.bossesHeading}
            </h3>

            <div className="grid grid-cols-1 min-[520px]:grid-cols-2 min-[740px]:grid-cols-3 gap-2">
              {BOSS_LIST.map((boss) => {
                const bLoc = tr.bosses[boss.id];
                const defeats = bossRecords ? bossRecords[boss.id] ?? 0 : 0;
                return (
                  <div
                    key={boss.id}
                    className="rounded-lg bg-slate-950/80 border p-2 flex flex-col justify-between gap-1.5"
                    style={{ borderColor: defeats > 0 ? boss.accentColor : '#334155' }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <span
                          className="w-7 h-7 rounded-md flex items-center justify-center border border-slate-950 shrink-0 text-[10px] font-bold text-slate-950"
                          style={{ backgroundColor: boss.accentColor }}
                          aria-hidden="true"
                        >
                          {boss.isAerial ? '✈' : boss.maxPhases >= 3 ? '★' : '◆'}
                        </span>
                        <div className="min-w-0">
                          <div
                            className="text-xs font-bold text-slate-50 leading-tight"
                            style={{ fontFamily: 'var(--font-display)' }}
                          >
                            {bLoc?.name ?? (isRtl ? boss.nameFa : boss.name)}
                          </div>
                          <div className="text-[10px] text-slate-400 flex items-center gap-1.5 flex-wrap">
                            <span>{bLoc?.subtitle ?? (isRtl ? boss.subtitleFa : boss.subtitle)}</span>
                            <span className="text-slate-600" aria-hidden="true">·</span>
                            <span>{boss.isAerial ? cTr.aerialTag : cTr.groundTag}</span>
                          </div>
                        </div>
                      </div>
                      <span
                        dir="ltr"
                        className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                          defeats > 0 ? 'text-amber-300' : 'text-slate-600'
                        }`}
                      >
                        {defeats > 0 ? `×${defeats}` : '—'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[10px] pt-1 border-t border-slate-800/80">
                      <span className="text-slate-300 truncate">
                        {bLoc?.telegraphNote ?? (isRtl ? boss.telegraphNoteFa : boss.telegraphNote)}
                      </span>
                      <span className="font-mono font-bold text-amber-300 whitespace-nowrap shrink-0">
                        +{boss.bonusMedals} {tr.common.medalsShort}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
    </>
  );

  if (embedded) return content;

  return (
    <div
      className="safe-inset-overlay absolute inset-0 z-30 flex items-center justify-center p-2 sm:p-3.5 bg-slate-950/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="arsenal-heading"
    >
      <section className="w-full max-w-4xl max-h-[94dvh] overflow-y-auto rounded-xl bg-slate-900 border-2 border-slate-700 p-2.5 sm:p-3.5 shadow-2xl">
        {content}
      </section>
    </div>
  );
}
