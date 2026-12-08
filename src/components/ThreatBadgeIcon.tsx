import { Flame, Plane, Zap } from 'lucide-react';
import {
  THREAT_MODIFIERS,
  ThreatModifierId,
  ThreatModifiersState,
} from '../config/threats';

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

interface CharacterThreatBadgesProps {
  earned: ThreatModifiersState;
  characterName: string;
}

export function CharacterThreatBadges({ earned, characterName }: CharacterThreatBadgesProps) {
  let clearedCount = 0;
  for (let i = 0; i < THREAT_MODIFIERS.length; i++) {
    if (earned[THREAT_MODIFIERS[i].id]) clearedCount++;
  }

  return (
    <div
      className="mt-1.5 pt-1.5 border-t border-slate-800/80 w-full flex items-center justify-center gap-1"
      aria-label={`${characterName}: ${clearedCount} of ${THREAT_MODIFIERS.length} Threat badges earned`}
    >
      {THREAT_MODIFIERS.map((mod) => {
        const isEarned = earned[mod.id];
        return (
          <span
            key={mod.id}
            title={
              isEarned
                ? `${mod.name} Cleared (+${mod.medalBonusPct}%)`
                : `${mod.name} Not Cleared`
            }
            aria-label={
              isEarned ? `${mod.name} badge earned` : `${mod.name} badge locked`
            }
            className={`inline-flex items-center justify-center w-5 h-5 rounded-md border transition-colors ${
              isEarned
                ? 'border-slate-950 text-slate-950 shadow-sm'
                : 'bg-slate-900/80 border-slate-800 text-slate-600'
            }`}
            style={isEarned ? { backgroundColor: mod.accentColor } : undefined}
          >
            <ThreatIcon id={mod.id} className="w-3 h-3" />
          </span>
        );
      })}
      <span className="ml-0.5 font-mono text-[10px] font-bold tabular-nums text-slate-400">
        {clearedCount}/{THREAT_MODIFIERS.length}
      </span>
    </div>
  );
}
