import { CharacterId } from '../game/types';

interface CharacterIconProps {
  id: CharacterId;
  className?: string;
}

/**
 * Lighthearted, strictly fictional cartoon toy-soldier caricatures
 * with bold ink outlines matching the canvas aesthetic.
 */
export function CharacterIcon({ id, className = 'w-12 h-12' }: CharacterIconProps) {
  if (id === 'supreme_leader') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {/* Dramatic crimson cape */}
        <path
          d="M12 58 L20 30 L44 30 L52 58 Q32 52 12 58 Z"
          fill="#E11D48"
          stroke="#090D16"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Toy tunic */}
        <path
          d="M19 56 L22 33 L42 33 L45 56 Z"
          fill="#334155"
          stroke="#090D16"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Gold shoulder trim */}
        <ellipse cx="22" cy="35" rx="5" ry="3.5" fill="#FACC15" stroke="#090D16" strokeWidth="2.4" />
        <ellipse cx="42" cy="35" rx="5" ry="3.5" fill="#FACC15" stroke="#090D16" strokeWidth="2.4" />

        {/* Head */}
        <circle cx="32" cy="23" r="13" fill="#FDE68A" stroke="#090D16" strokeWidth="3" />
        {/* Swoopy cartoon pompadour */}
        <path
          d="M19 19 Q21 7 34 8 Q46 9 45 19 Q38 14 29 15 Q23 15 19 19 Z"
          fill="#1E293B"
          stroke="#090D16"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Comical oversized sunglasses */}
        <rect
          x="16"
          y="18"
          width="14"
          height="10"
          rx="3"
          fill="#0F172A"
          stroke="#FACC15"
          strokeWidth="2"
        />
        <rect
          x="34"
          y="18"
          width="14"
          height="10"
          rx="3"
          fill="#0F172A"
          stroke="#FACC15"
          strokeWidth="2"
        />
        <line x1="30" y1="21" x2="34" y2="21" stroke="#FACC15" strokeWidth="2.5" />
        {/* Lens shine */}
        <line x1="19" y1="25" x2="25" y2="20" stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round" />
        <line x1="37" y1="25" x2="43" y2="20" stroke="#F8FAFC" strokeWidth="2" strokeLinecap="round" />
        {/* Smug smirk */}
        <path
          d="M27 31 Q32 34 37 30"
          fill="none"
          stroke="#090D16"
          strokeWidth="2.4"
          strokeLinecap="round"
        />

        {/* Tiny ceremonial baton */}
        <line x1="48" y1="45" x2="57" y2="29" stroke="#090D16" strokeWidth="6" strokeLinecap="round" />
        <line x1="48" y1="45" x2="57" y2="29" stroke="#F8FAFC" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="57" cy="29" r="3.5" fill="#FACC15" stroke="#090D16" strokeWidth="2" />
      </svg>
    );
  }

  if (id === 'field_marshal') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {/* Olive uniform torso */}
        <path
          d="M14 58 L19 33 L45 33 L50 58 Z"
          fill="#65A30D"
          stroke="#090D16"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Oversized shiny toy medals across chest */}
        <circle cx="24" cy="43" r="4.2" fill="#FACC15" stroke="#090D16" strokeWidth="2.2" />
        <circle cx="32" cy="44" r="4.2" fill="#38BDF8" stroke="#090D16" strokeWidth="2.2" />
        <circle cx="40" cy="43" r="4.2" fill="#F97316" stroke="#090D16" strokeWidth="2.2" />
        <circle cx="28" cy="52" r="3.8" fill="#E2E8F0" stroke="#090D16" strokeWidth="2.2" />
        <circle cx="36" cy="52" r="3.8" fill="#FACC15" stroke="#090D16" strokeWidth="2.2" />

        {/* Lower face & giant bushy mustache */}
        <circle cx="32" cy="26" r="12" fill="#FED7AA" stroke="#090D16" strokeWidth="3" />
        <path
          d="M19 29 Q25 24 32 28 Q39 24 45 29 Q41 35 32 32 Q23 35 19 29 Z"
          fill="#E2E8F0"
          stroke="#090D16"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Giant peaked cap covering his eyes */}
        <path
          d="M10 18 L18 6 L46 6 L54 18 Z"
          fill="#4D7C0F"
          stroke="#090D16"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Neutral toy gold cap button (no real-world emblem) */}
        <circle cx="32" cy="12" r="3.6" fill="#FACC15" stroke="#090D16" strokeWidth="2" />
        {/* Oversized visor brim covering eyes */}
        <path
          d="M13 18 Q32 26 51 18 L48 24 Q32 29 16 24 Z"
          fill="#1E293B"
          stroke="#090D16"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // The Nuclear Scientist
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Oversized lab coat */}
      <path
        d="M12 58 L18 33 L46 33 L52 58 Z"
        fill="#F8FAFC"
        stroke="#090D16"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Lab coat collar lapels */}
      <path d="M23 34 L32 45 L41 34" fill="#38BDF8" stroke="#090D16" strokeWidth="2.4" strokeLinejoin="round" />

      {/* Wild spiky white hair */}
      <path
        d="M15 24 L10 16 L19 15 L17 6 L26 11 L32 3 L38 11 L47 6 L45 15 L54 16 L49 24 Z"
        fill="#F1F5F9"
        stroke="#090D16"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Head */}
      <circle cx="32" cy="24" r="12" fill="#FDE68A" stroke="#090D16" strokeWidth="3" />

      {/* Thick glowing green goggles */}
      <circle cx="25.5" cy="22" r="7" fill="#334155" stroke="#090D16" strokeWidth="2.6" />
      <circle cx="38.5" cy="22" r="7" fill="#334155" stroke="#090D16" strokeWidth="2.6" />
      <circle cx="25.5" cy="22" r="4.5" fill="#4ADE80" stroke="#090D16" strokeWidth="1.6" />
      <circle cx="38.5" cy="22" r="4.5" fill="#4ADE80" stroke="#090D16" strokeWidth="1.6" />
      {/* Goggle highlights */}
      <circle cx="24" cy="20.5" r="1.5" fill="#ECFDF5" />
      <circle cx="37" cy="20.5" r="1.5" fill="#ECFDF5" />

      {/* Excited grin */}
      <path
        d="M27 31 Q32 35 37 31"
        fill="none"
        stroke="#090D16"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
