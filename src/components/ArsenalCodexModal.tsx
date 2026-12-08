import { useState } from 'react';
import { ArrowRight, BookOpen, Plus } from 'lucide-react';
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
import { UpgradeIcon } from './UpgradeIcon';

type CodexTab = 'all' | 'evolutions' | 'weapons' | 'passives';

interface ArsenalCodexModalProps {
  onClose: () => void;
}

const WEAPONS = UPGRADE_POOL.filter((item) => item.category === 'Weapon');
const PASSIVES = UPGRADE_POOL.filter((item) => item.category === 'Passive');

export function ArsenalCodexModal({ onClose }: ArsenalCodexModalProps) {
  const [tab, setTab] = useState<CodexTab>('all');

  const showEvolutions = tab === 'all' || tab === 'evolutions';
  const showWeapons = tab === 'all' || tab === 'weapons';
  const showPassives = tab === 'all' || tab === 'passives';

  return (
    <div
      className="safe-inset-overlay absolute inset-0 z-30 flex items-center justify-center p-2 sm:p-3.5 bg-slate-950/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="arsenal-heading"
    >
      <section className="w-full max-w-3xl max-h-[94dvh] overflow-y-auto rounded-xl bg-slate-900 border-2 border-slate-700 p-2.5 sm:p-3.5 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
            <div>
              <h2
                id="arsenal-heading"
                className="text-base sm:text-lg font-bold text-slate-50 leading-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Arsenal Codex
              </h2>
              <p className="text-[10px] sm:text-[11px] text-slate-400">
                Weapons, passives & evolutions · Max weapon at Lv {MAX_UPGRADE_RANK} + paired passive
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs border border-slate-600 active:scale-95 transition-transform duration-150 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-sky-400"
          >
            Done
          </button>
        </div>

        {/* Segmented Filter Tabs */}
        <div
          className="mt-2 inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-950 border border-slate-800"
          role="tablist"
          aria-label="Arsenal categories"
        >
          {(
            [
              { id: 'all', label: 'All Gear' },
              { id: 'evolutions', label: `Evolutions (${EVOLUTION_POOL.length})` },
              { id: 'weapons', label: `Weapons (${WEAPONS.length})` },
              { id: 'passives', label: `Passives (${PASSIVES.length})` },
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
                Evolution Recipes
              </h3>
              <span className="text-[10px] font-mono tabular-nums text-slate-400">
                Weapon Lv {MAX_UPGRADE_RANK} + Passive Lv 1+
              </span>
            </div>

            <div className="grid grid-cols-1 min-[520px]:grid-cols-3 gap-2">
              {EVOLUTION_POOL.map((evo) => {
                const weapon = UPGRADE_BY_ID[evo.weaponKey];
                const passive = UPGRADE_BY_ID[evo.passiveKey];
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
                          <ArrowRight className="w-3 h-3 text-amber-400 shrink-0" aria-hidden="true" />
                          <UpgradeIcon id={evo.id} className="w-6 h-6 shrink-0" />
                        </div>
                        <span className="font-mono text-[9px] font-bold tracking-wider text-amber-300 whitespace-nowrap">
                          EVOLVED
                        </span>
                      </div>

                      <div
                        className="mt-1.5 text-xs font-bold text-amber-100 leading-tight"
                        style={{ fontFamily: 'var(--font-display)' }}
                      >
                        {evo.title}
                      </div>

                      <div className="mt-0.5 text-[10px] text-slate-400 leading-tight">
                        <span>{weapon.title} (Lv 5)</span>
                        <span className="mx-1 text-slate-600" aria-hidden="true">
                          +
                        </span>
                        <span>{passive.title}</span>
                      </div>
                    </div>

                    <p className="mt-1.5 text-[11px] text-slate-300 leading-snug">{evo.effect}</p>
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
              Weapons
            </h3>

            <div className="grid grid-cols-1 min-[520px]:grid-cols-2 gap-2">
              {WEAPONS.map((weapon) => {
                const evo = EVOLUTION_BY_WEAPON[weapon.id as WeaponUpgradeId];
                const partner = evo ? UPGRADE_BY_ID[evo.passiveKey] : null;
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
                            {weapon.title}
                          </div>
                          <span
                            className="font-mono text-[10px] font-semibold tabular-nums whitespace-nowrap shrink-0"
                            style={{ color: weapon.accentColor }}
                          >
                            Max Lv {MAX_UPGRADE_RANK}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-300 leading-snug">
                          {weapon.newEffect}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400 leading-snug">
                          Rank up: {weapon.rankEffect}
                        </p>
                      </div>
                    </div>

                    <div className="mt-1.5 pt-1.5 border-t border-slate-800/80 flex items-center gap-1 text-[10px] text-slate-400">
                      {evo && partner ? (
                        <>
                          <UpgradeIcon id={partner.id} className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            Pairs with <strong className="text-slate-200">{partner.title}</strong>
                          </span>
                          <span className="text-slate-600" aria-hidden="true">
                            →
                          </span>
                          <span className="text-amber-300 font-semibold truncate">{evo.title}</span>
                        </>
                      ) : (
                        <span className="text-slate-500">Standalone crowd-control pulse · No evolution</span>
                      )}
                    </div>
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
              Passives
            </h3>

            <div className="grid grid-cols-1 min-[520px]:grid-cols-3 gap-2">
              {PASSIVES.map((passive) => {
                const evo = EVOLUTION_BY_PASSIVE[passive.id as PassiveUpgradeId];
                const partner = evo ? UPGRADE_BY_ID[evo.weaponKey] : null;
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
                            {passive.title}
                          </div>
                          <span
                            className="font-mono text-[10px] font-semibold tabular-nums whitespace-nowrap shrink-0"
                            style={{ color: passive.accentColor }}
                          >
                            Lv {MAX_UPGRADE_RANK}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-300 leading-snug">
                          {passive.newEffect}
                        </p>
                      </div>
                    </div>

                    {evo && partner && (
                      <div className="mt-1.5 pt-1.5 border-t border-slate-800/80 flex items-center gap-1 text-[10px] text-slate-400">
                        <UpgradeIcon id={partner.id} className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          Evolves <strong className="text-slate-200">{partner.title}</strong>
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
