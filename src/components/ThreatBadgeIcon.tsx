import { Flame, Plane, Zap } from 'lucide-react';
import {
  ELITE_ARCHETYPES,
  EliteArchetypeId,
  THREAT_MODIFIERS,
  ThreatModifierId,
  ThreatModifiersState,
} from '../config/threats';
import { DEFAULT_LANGUAGE, getTranslations, LanguageCode } from '../i18n/translations';
import { formatNumber } from '../i18n/format';

interface ThreatIconProps {
  id: ThreatModifierId;
  className?: string;
}

export function ThreatIcon({ id, className = 'w-3.5 h-3.5' }: ThreatIconProps) {
  switch (id) {
    case 'double_swarm':
      return <Flame className={className} aria-hidden="true" />;
    case 'hyper_speed':
      return <Zap className={className} aria-hidden="true" />;
    case 'twin_air_wing':
      return <Plane className={className} aria-hidden="true" />;
  }
}

interface EliteIconProps {
  id: EliteArchetypeId;
  className?: string;
}

export function EliteIcon({ id, className = 'w-3.5 h-3.5' }: EliteIconProps) {
  if (id === 'shield_bearer') {
    return (
      <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
        <path
          d="M12 2.5L4.5 5.8V11.6C4.5 16.5 7.7 20.6 12 22C16.3 20.6 19.5 16.5 19.5 11.6V5.8L12 2.5Z"
          fill="#0F172A"
          stroke="#38BDF8"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M7.8 9.2H16.2M12 5.8V18.4"
          stroke="#FACC15"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <rect x="8.8" y="8" width="6.4" height="2.4" rx="1" fill="#38BDF8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path
        d="M21 12L9.5 5.2L11.8 10.2H4.2L6.5 12L4.2 13.8H11.8L9.5 18.8L21 12Z"
        fill="#0F172A"
        stroke="#F43F5E"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M13.2 10.6L17.4 12L13.2 13.4V10.6Z" fill="#FACC15" />
    </svg>
  );
}

export function EliteThreatBadges({
  language = DEFAULT_LANGUAGE,
}: {
  language?: LanguageCode;
}) {
  const tr = getTranslations(language);
  return (
    <div
      className="flex items-center gap-1"
      aria-label={tr.codex.fieldElite}
    >
      {ELITE_ARCHETYPES.map((elite) => {
        const loc = tr.elites[elite.id];
        return (
          <span
            key={elite.id}
            title={`${loc?.name ?? elite.name}: ${loc?.roleSummary ?? elite.roleSummary}`}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/90 border border-slate-700/80 text-[9px] font-bold text-slate-200 whitespace-nowrap"
          >
            <EliteIcon id={elite.id} className="w-3 h-3 shrink-0" />
            <span style={{ color: elite.accentColor }}>{loc?.shortLabel ?? elite.shortLabel}</span>
          </span>
        );
      })}
    </div>
  );
}

interface CharacterThreatBadgesProps {
  earned: ThreatModifiersState;
  characterName: string;
  language?: LanguageCode;
  inline?: boolean;
}

export function CharacterThreatBadges({
  earned,
  characterName,
  language = DEFAULT_LANGUAGE,
  inline = false,
}: CharacterThreatBadgesProps) {
  const tr = getTranslations(language);
  let clearedCount = 0;
  for (let i = 0; i < THREAT_MODIFIERS.length; i++) {
    if (earned[THREAT_MODIFIERS[i].id]) clearedCount++;
  }

  return (
    <div
      className={
        inline
          ? 'inline-flex items-center gap-0.5 shrink-0'
          : 'mt-1.5 pt-1.5 border-t border-slate-800/80 w-full flex items-center justify-center gap-1'
      }
      aria-label={`${characterName}: ${clearedCount}/${THREAT_MODIFIERS.length}`}
    >
      {THREAT_MODIFIERS.map((mod) => {
        const isEarned = earned[mod.id];
        const modName = tr.threats[mod.id]?.name ?? mod.name;
        return (
          <span
            key={mod.id}
            title={
              isEarned
                ? `${modName} (+${mod.medalBonusPct}%)`
                : `${modName} (${tr.common.locked})`
            }
            aria-label={modName}
            className={`inline-flex items-center justify-center rounded-md border transition-colors ${
              inline ? 'w-4 h-4' : 'w-5 h-5'
            } ${
              isEarned
                ? 'border-slate-950 text-slate-950 shadow-sm'
                : 'bg-slate-900/80 border-slate-800 text-slate-600'
            }`}
            style={isEarned ? { backgroundColor: mod.accentColor } : undefined}
          >
            <ThreatIcon id={mod.id} className={inline ? 'w-2.5 h-2.5' : 'w-3 h-3'} />
          </span>
        );
      })}
      <span dir="ltr" className="ms-0.5 font-mono text-[10px] font-bold tabular-nums text-slate-400">
        {formatNumber(clearedCount, language)}/{formatNumber(THREAT_MODIFIERS.length, language)}
      </span>
    </div>
  );
}
