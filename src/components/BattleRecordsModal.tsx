import { Trophy } from 'lucide-react';
import { BOSS_LIST, BossDefeatRecords } from '../game/bosses';
import { BattleRecord, formatRunDuration } from '../game/records';
import { TACTICAL_DOCTRINE_MAP } from '../game/types';
import { CHARACTER_LIST } from '../config/characters';
import { THEME_LIST, THEMES } from '../config/themes';
import {
  DEFAULT_LANGUAGE,
  getLocalizedUpgradeNameByEnglishTitle,
  getTranslations,
  LanguageCode,
} from '../i18n/translations';
import { CharacterIcon } from './CharacterIcon';
import type { UnlocksState } from '../game/unlocks';

interface BattleRecordsModalProps {
  records: BattleRecord[];
  endlessBestSec: number;
  bossRecords?: BossDefeatRecords;
  unlocksState?: UnlocksState;
  language?: LanguageCode;
  embedded?: boolean;
  onClose: () => void;
}

export function BattleRecordsModal({
  records,
  endlessBestSec,
  bossRecords,
  unlocksState,
  language = DEFAULT_LANGUAGE,
  embedded = false,
  onClose,
}: BattleRecordsModalProps) {
  const tr = getTranslations(language);
  const recTr = tr.records;
  const numLocale = language === 'fa' ? 'fa-IR' : 'en-US';
  const formatHours = (sec: number): string => {
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    if (language === 'fa') return `${hrs}س ${mins}د`;
    return `${hrs}h ${mins}m`;
  };

  const content = (
    <>
      {embedded ? (
        endlessBestSec > 0 ? (
          <div className="mb-2 text-[11px] font-mono tabular-nums text-slate-400">
            {recTr.endlessBest}:{' '}
            <strong className="text-amber-300">{formatRunDuration(endlessBestSec)}</strong>
          </div>
        ) : null
      ) : (
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-amber-400 shrink-0" aria-hidden="true" />
            <div>
              <h2
                id="records-heading"
                className="text-xl sm:text-2xl font-bold text-slate-50 leading-tight"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {recTr.title}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-400">
                {recTr.subtitle}
                {endlessBestSec > 0
                  ? ` · ${recTr.endlessBest}: ${formatRunDuration(endlessBestSec)}`
                  : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm border border-slate-600 active:scale-95 transition-transform duration-150 whitespace-nowrap"
          >
            {tr.common.close}
          </button>
        </div>
      )}

      {unlocksState && (
        <div className="mt-2.5 mb-3 rounded-xl bg-slate-950/75 border border-slate-800 p-2.5">
          <div className="text-[11px] font-bold text-slate-200 mb-2">
            {language === 'fa' ? 'آمار کل دوره بازی' : 'Lifetime Career Stats'}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
            {[
              {
                label: language === 'fa' ? 'زمان کل نبرد' : 'Combat Time',
                value: formatHours(unlocksState.stats.totalPlaytimeSec),
                color: 'text-sky-300',
              },
              {
                label: language === 'fa' ? 'مدال ذخیره‌شده' : 'Medals Banked',
                value: unlocksState.stats.lifetimeMedalsBanked.toLocaleString(numLocale),
                color: 'text-amber-300',
              },
              {
                label: language === 'fa' ? 'کل دشمنان' : 'Total Kills',
                value: unlocksState.stats.totalKills.toLocaleString(numLocale),
                color: 'text-rose-300',
              },
              {
                label: language === 'fa' ? 'کل باس‌ها' : 'Boss Kills',
                value: unlocksState.stats.totalBossKills.toLocaleString(numLocale),
                color: 'text-orange-300',
              },
              {
                label: language === 'fa' ? 'قهرمانان پیروز' : 'Heroes Cleared',
                value: `${unlocksState.stats.uniqueHeroesCleared}/${CHARACTER_LIST.length}`,
                color: 'text-emerald-300',
              },
              {
                label: language === 'fa' ? 'نقشه‌های پیروز' : 'Maps Cleared',
                value: `${unlocksState.stats.uniqueThemesCleared}/${THEME_LIST.length}`,
                color: 'text-cyan-300',
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-lg bg-slate-900/90 border border-slate-800 px-2 py-1.5 text-center"
              >
                <div className="text-[9px] text-slate-400 truncate">{stat.label}</div>
                <div
                  dir="ltr"
                  className={`font-mono text-xs font-bold tabular-nums mt-0.5 ${stat.color}`}
                >
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {bossRecords && (
        <div className="mt-2.5 mb-3 rounded-xl bg-slate-950/75 border border-slate-800 p-2.5">
          <div className="text-[11px] font-bold text-slate-200 mb-2">
            {recTr.bossBountiesTitle}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-1.5">
            {BOSS_LIST.map((boss) => {
              const count = bossRecords[boss.id] ?? 0;
              const bLoc = tr.bosses[boss.id];
              return (
                <div
                  key={boss.id}
                  className="rounded-lg bg-slate-900/90 border px-2 py-1.5 flex items-center justify-between gap-2"
                  style={{ borderColor: count > 0 ? boss.accentColor : '#334155' }}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-sm shrink-0"
                        style={{ backgroundColor: boss.accentColor }}
                        aria-hidden="true"
                      />
                      <span className="text-[10px] font-bold text-slate-100 truncate">
                        {bLoc?.name ?? (language === 'fa' ? boss.nameFa : boss.name)}
                      </span>
                    </div>
                    <div className="text-[9px] text-slate-400 truncate mt-0.5">
                      {bLoc?.subtitle ?? (language === 'fa' ? boss.subtitleFa : boss.subtitle)}
                    </div>
                  </div>
                  <span
                    dir="ltr"
                    className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                      count > 0 ? 'text-amber-300' : 'text-slate-600'
                    }`}
                  >
                    {count > 0 ? `×${count}` : '—'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

        {records.length === 0 ? (
          <div className="my-6 rounded-xl bg-slate-950/70 border border-slate-800 p-6 text-center">
            <p className="text-sm font-semibold text-slate-200">{recTr.emptyTitle}</p>
            <p className="mt-1 text-xs text-slate-400">{recTr.emptyDesc}</p>
          </div>
        ) : (
          <ol className="mt-3 flex flex-col gap-2">
            {records.map((rec, index) => {
              const charName = tr.characters[rec.characterId]?.name ?? rec.characterId;
              const themeCfg = THEMES[rec.themeId];
              const themeName = tr.themes[rec.themeId]?.name ?? themeCfg.name;
              const modeShort = tr.modes[rec.modeId]?.shortLabel ?? rec.modeId;
              const localizedWeapon = getLocalizedUpgradeNameByEnglishTitle(
                rec.highestWeaponName,
                language
              );
              const rankBadgeClass =
                index === 0
                  ? 'bg-amber-400 text-slate-950 border-slate-950'
                  : index === 1
                    ? 'bg-slate-200 text-slate-950 border-slate-950'
                    : index === 2
                      ? 'bg-amber-700 text-amber-100 border-slate-950'
                      : 'bg-slate-800 text-slate-300 border-slate-700';

              const weaponLabel = rec.highestWeaponEvolved
                ? `${localizedWeapon} · ${recTr.evolvedTag}`
                : `${localizedWeapon} · ${tr.common.lv} ${rec.highestWeaponLevel}`;

              return (
                <li
                  key={rec.id}
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 rounded-xl bg-slate-950/75 border border-slate-800 px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      dir="ltr"
                      className={`flex items-center justify-center w-7 h-7 rounded-lg font-mono text-xs font-bold border shrink-0 ${rankBadgeClass}`}
                    >
                      #{index + 1}
                    </span>

                    <CharacterIcon id={rec.characterId} className="w-9 h-9 shrink-0" />

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="text-xs sm:text-sm font-bold text-slate-50 truncate"
                          style={{ fontFamily: 'var(--font-display)' }}
                        >
                          {charName}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wide ${
                            rec.victory ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {rec.victory ? recTr.victory : recTr.defeat}
                        </span>
                        <span className="text-[10px] font-mono font-semibold text-slate-400">
                          {modeShort}
                        </span>
                        {rec.doctrineId && rec.doctrineId !== 'standard' && (
                          <span
                            className="text-[10px] font-mono font-bold"
                            style={{ color: TACTICAL_DOCTRINE_MAP[rec.doctrineId].accentColor }}
                          >
                            · {tr.doctrines[rec.doctrineId]?.shortLabel}
                          </span>
                        )}
                      </div>

                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-sm border border-slate-950 shrink-0"
                            style={{ backgroundColor: themeCfg.swatchPrimary }}
                            aria-hidden="true"
                          />
                          <span>{themeName}</span>
                        </span>
                        <span className="text-slate-600" aria-hidden="true">
                          ·
                        </span>
                        <span
                          className={
                            rec.highestWeaponEvolved
                              ? 'text-amber-300 font-semibold'
                              : 'text-sky-300 font-medium'
                          }
                        >
                          {weaponLabel}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 ms-auto shrink-0 text-end">
                    <div>
                      <div className="text-[10px] text-slate-400">
                        {language === 'fa' ? 'زمان' : 'Time'}
                      </div>
                      <div
                        dir="ltr"
                        className="font-mono text-xs sm:text-sm font-bold tabular-nums text-slate-100"
                      >
                        {formatRunDuration(rec.timeSurvivedSec)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">{tr.common.defeated}</div>
                      <div
                        dir="ltr"
                        className="font-mono text-xs sm:text-sm font-bold tabular-nums text-amber-400"
                      >
                        {rec.kills}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
    </>
  );

  if (embedded) return content;

  return (
    <div
      className="safe-inset-overlay absolute inset-0 z-30 flex items-center justify-center p-2 sm:p-3.5 bg-slate-950/75"
      role="dialog"
      aria-modal="true"
      aria-labelledby="records-heading"
    >
      <section className="w-full max-w-3xl max-h-[94dvh] overflow-y-auto rounded-xl bg-slate-900 border-2 border-slate-700 p-2.5 sm:p-3.5 shadow-2xl">
        {content}
      </section>
    </div>
  );
}
