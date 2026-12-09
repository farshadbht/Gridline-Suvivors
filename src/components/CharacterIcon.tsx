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

  if (id === 'nuclear_scientist') {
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

  if (id === 'admiral') {
    // The Admiral: Oversized captain's hat, rubber ducky sidekick, and giant binoculars
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {/* Navy admiral coat */}
        <path
          d="M14 58 L19 34 L45 34 L50 58 Z"
          fill="#1E3A8A"
          stroke="#090D16"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Gold epaulettes */}
        <rect x="14" y="34" width="9" height="5" rx="2" fill="#FACC15" stroke="#090D16" strokeWidth="2.2" />
        <rect x="41" y="34" width="9" height="5" rx="2" fill="#FACC15" stroke="#090D16" strokeWidth="2.2" />

        {/* Face */}
        <circle cx="32" cy="25" r="11.5" fill="#FED7AA" stroke="#090D16" strokeWidth="3" />

        {/* Oversized white & gold captain's hat */}
        <path
          d="M9 17 L17 5 L47 5 L55 17 Z"
          fill="#F8FAFC"
          stroke="#090D16"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect x="14" y="15" width="36" height="4.5" fill="#1E293B" stroke="#090D16" strokeWidth="2" />
        <circle cx="32" cy="11" r="3.4" fill="#FACC15" stroke="#090D16" strokeWidth="2" />
        {/* Hat visor */}
        <path
          d="M15 19 Q32 24 49 19 L46 22 Q32 26 18 22 Z"
          fill="#0F172A"
          stroke="#090D16"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />

        {/* Giant binoculars */}
        <rect x="18" y="23" width="11" height="10" rx="3" fill="#334155" stroke="#090D16" strokeWidth="2.5" />
        <rect x="35" y="23" width="11" height="10" rx="3" fill="#334155" stroke="#090D16" strokeWidth="2.5" />
        <rect x="29" y="25" width="6" height="4" fill="#1E293B" stroke="#090D16" strokeWidth="2" />
        <circle cx="23.5" cy="28" r="3.3" fill="#38BDF8" stroke="#090D16" strokeWidth="1.6" />
        <circle cx="40.5" cy="28" r="3.3" fill="#38BDF8" stroke="#090D16" strokeWidth="1.6" />

        {/* Rubber ducky sidekick perched on left shoulder */}
        <circle cx="13" cy="49" r="6.5" fill="#FACC15" stroke="#090D16" strokeWidth="2.4" />
        <circle cx="15" cy="41.5" r="4.8" fill="#FACC15" stroke="#090D16" strokeWidth="2.4" />
        <path d="M19 41 L24 42.5 L19 44 Z" fill="#F97316" stroke="#090D16" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="16.5" cy="40.5" r="1.2" fill="#090D16" />
      </svg>
    );
  }

  if (id === 'artillery_ace') {
    // The Ordnance Ace: Blast helmet, bright orange safety earmuffs, brass rangefinder goggles & flak vest
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {/* Blast-orange flak torso */}
        <path
          d="M13 58 L18 34 L46 34 L51 58 Z"
          fill="#C2410C"
          stroke="#090D16"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M20 58 L22 36 L42 36 L44 58 Z"
          fill="#FB923C"
          stroke="#090D16"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        {/* Bandolier shells */}
        <rect x="24" y="42" width="5" height="9" rx="1.5" fill="#FACC15" stroke="#090D16" strokeWidth="2" />
        <rect x="31" y="42" width="5" height="9" rx="1.5" fill="#FACC15" stroke="#090D16" strokeWidth="2" />
        <rect x="38" y="42" width="5" height="9" rx="1.5" fill="#FACC15" stroke="#090D16" strokeWidth="2" />

        {/* Safety earmuffs */}
        <rect x="12" y="18" width="7" height="13" rx="3.5" fill="#F97316" stroke="#090D16" strokeWidth="2.5" />
        <rect x="45" y="18" width="7" height="13" rx="3.5" fill="#F97316" stroke="#090D16" strokeWidth="2.5" />

        {/* Head & dome helmet */}
        <circle cx="32" cy="24" r="11.5" fill="#FED7AA" stroke="#090D16" strokeWidth="3" />
        <path
          d="M18 20 Q19 6 32 6 Q45 6 46 20 Z"
          fill="#475569"
          stroke="#090D16"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Brass rangefinder goggles */}
        <circle cx="25.5" cy="21.5" r="5.5" fill="#FACC15" stroke="#090D16" strokeWidth="2.4" />
        <circle cx="38.5" cy="21.5" r="5.5" fill="#FACC15" stroke="#090D16" strokeWidth="2.4" />
        <circle cx="25.5" cy="21.5" r="3" fill="#38BDF8" stroke="#090D16" strokeWidth="1.4" />
        <circle cx="38.5" cy="21.5" r="3" fill="#38BDF8" stroke="#090D16" strokeWidth="1.4" />

        {/* Confident grin */}
        <path
          d="M27 30 Q32 34 37 29.5"
          fill="none"
          stroke="#090D16"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (id === 'cyber_commando') {
    // The Cyber Vanguard: Sleek dark-violet tactical visor helmet, shoulder antenna & glowing cyan core
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {/* Shoulder antenna */}
        <line x1="48" y1="36" x2="53" y2="14" stroke="#090D16" strokeWidth="4.5" strokeLinecap="round" />
        <line x1="48" y1="36" x2="53" y2="14" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
        <circle cx="53" cy="13" r="3.2" fill="#22D3EE" stroke="#090D16" strokeWidth="2" />

        {/* Tactical armor torso */}
        <path
          d="M13 58 L18 33 L46 33 L51 58 Z"
          fill="#312E81"
          stroke="#090D16"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Violet armor shoulder plates */}
        <rect x="13" y="34" width="10" height="7" rx="3" fill="#A855F7" stroke="#090D16" strokeWidth="2.2" />
        <rect x="41" y="34" width="10" height="7" rx="3" fill="#A855F7" stroke="#090D16" strokeWidth="2.2" />
        {/* Chest power core */}
        <circle cx="32" cy="46" r="5.5" fill="#22D3EE" stroke="#090D16" strokeWidth="2.4" />
        <circle cx="32" cy="46" r="2.2" fill="#ECFEFF" />

        {/* Cyber helmet */}
        <path
          d="M17 24 Q18 7 32 7 Q46 7 47 24 L43 34 L21 34 Z"
          fill="#1E1B4B"
          stroke="#090D16"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Helmet crest */}
        <rect x="29" y="6" width="6" height="9" rx="2" fill="#C084FC" stroke="#090D16" strokeWidth="2" />
        {/* Glowing neon visor */}
        <path
          d="M19 20 Q32 17 45 20 L43 27 Q32 25 21 27 Z"
          fill="#22D3EE"
          stroke="#090D16"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <line x1="23" y1="22" x2="31" y2="21" stroke="#ECFEFF" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (id === 'ballistics_engineer') {
    // The Ballistics Engineer: Cyan magnetic coil visor, rangefinder helmet & compact rail-carbine
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {/* Tech jacket torso */}
        <path
          d="M12 58 L18 33 L46 33 L52 58 Z"
          fill="#0E7490"
          stroke="#090D16"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Slate ballistic vest chest plate */}
        <path
          d="M20 58 L22 35 L42 35 L44 58 Z"
          fill="#1E293B"
          stroke="#090D16"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        {/* Cyan rail-capacitor chest strip */}
        <rect x="26" y="42" width="12" height="5" rx="2" fill="#22D3EE" stroke="#090D16" strokeWidth="2" />
        <circle cx="29" cy="52" r="2.2" fill="#FACC15" stroke="#090D16" strokeWidth="1.4" />
        <circle cx="35" cy="52" r="2.2" fill="#FACC15" stroke="#090D16" strokeWidth="1.4" />

        {/* Head & engineer dome helmet */}
        <circle cx="32" cy="24" r="11.5" fill="#FDE68A" stroke="#090D16" strokeWidth="3" />
        <path
          d="M18 20 Q19 6 32 6 Q45 6 46 20 Z"
          fill="#334155"
          stroke="#090D16"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Brass rangefinder crest */}
        <rect x="29" y="5" width="6" height="6" rx="1.5" fill="#FACC15" stroke="#090D16" strokeWidth="2" />
        {/* Dual cyan optics visor */}
        <rect x="20" y="18" width="24" height="8" rx="3" fill="#0F172A" stroke="#090D16" strokeWidth="2.4" />
        <circle cx="26.5" cy="22" r="3" fill="#22D3EE" />
        <circle cx="37.5" cy="22" r="3" fill="#22D3EE" />
        <circle cx="25.5" cy="21" r="1" fill="#ECFEFF" />
        <circle cx="36.5" cy="21" r="1" fill="#ECFEFF" />

        {/* Focused smile */}
        <path d="M27.5 30.5 Q32 33 36.5 30" fill="none" stroke="#090D16" strokeWidth="2.2" strokeLinecap="round" />

        {/* Compact railgun coil barrel held on right */}
        <rect x="44" y="34" width="14" height="9" rx="2.5" fill="#475569" stroke="#090D16" strokeWidth="2.4" />
        <rect x="47" y="35.5" width="3" height="6" fill="#22D3EE" />
        <rect x="52" y="35.5" width="3" height="6" fill="#22D3EE" />
      </svg>
    );
  }

  if (id === 'fortification_officer') {
    // The Fortification Officer: Emerald pioneer vest, amber safety hard-hat, headset & mini-turret pod
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {/* Emerald armored pioneer coat */}
        <path
          d="M12 58 L17 33 L47 33 L52 58 Z"
          fill="#047857"
          stroke="#090D16"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Metallic shoulder reinforcement pads */}
        <rect x="13" y="34" width="9" height="6" rx="2.5" fill="#94A3B8" stroke="#090D16" strokeWidth="2.2" />
        <rect x="42" y="34" width="9" height="6" rx="2.5" fill="#94A3B8" stroke="#090D16" strokeWidth="2.2" />
        {/* Chest emerald chevron */}
        <path
          d="M24 44 L32 39 L40 44 L40 50 L32 45 L24 50 Z"
          fill="#34D399"
          stroke="#090D16"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Tactical comms earcup */}
        <rect x="14" y="20" width="5" height="10" rx="2.5" fill="#334155" stroke="#090D16" strokeWidth="2.2" />
        <rect x="45" y="20" width="5" height="10" rx="2.5" fill="#334155" stroke="#090D16" strokeWidth="2.2" />

        {/* Head & bright amber pioneer hard-hat */}
        <circle cx="32" cy="25" r="11.5" fill="#FED7AA" stroke="#090D16" strokeWidth="3" />
        <path
          d="M16 19 Q18 6 32 6 Q46 6 48 19 Z"
          fill="#F59E0B"
          stroke="#090D16"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect x="15" y="17.5" width="34" height="4" rx="2" fill="#D97706" stroke="#090D16" strokeWidth="2.2" />
        <rect x="29.5" y="7" width="5" height="7" rx="1.5" fill="#FEF08A" stroke="#090D16" strokeWidth="1.8" />

        {/* Friendly eyes & confident grin */}
        <circle cx="27.5" cy="25" r="1.8" fill="#090D16" />
        <circle cx="36.5" cy="25" r="1.8" fill="#090D16" />
        <path d="M27.5 30 Q32 33.5 36.5 30" fill="none" stroke="#090D16" strokeWidth="2.2" strokeLinecap="round" />

        {/* Mini pocket sentry transceiver in hand */}
        <rect x="44" y="40" width="13" height="12" rx="3" fill="#334155" stroke="#090D16" strokeWidth="2.4" />
        <circle cx="50.5" cy="46" r="3" fill="#34D399" stroke="#090D16" strokeWidth="1.6" />
        <line x1="50.5" y1="40" x2="50.5" y2="34" stroke="#090D16" strokeWidth="3" strokeLinecap="round" />
        <circle cx="50.5" cy="34" r="2.4" fill="#34D399" stroke="#090D16" strokeWidth="1.6" />
      </svg>
    );
  }

  // The Logistics Chief: Clipboards, coffee mug, and cargo vest
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* Slate long-sleeve shirt */}
      <path
        d="M12 58 L17 34 L47 34 L52 58 Z"
        fill="#475569"
        stroke="#090D16"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {/* Khaki cargo pocket vest */}
      <path
        d="M18 58 L21 34 L43 34 L46 58 Z"
        fill="#D97706"
        stroke="#090D16"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <rect x="21" y="44" width="8" height="8" rx="1.5" fill="#F59E0B" stroke="#090D16" strokeWidth="2" />
      <rect x="35" y="44" width="8" height="8" rx="1.5" fill="#F59E0B" stroke="#090D16" strokeWidth="2" />

      {/* Head & visor cap */}
      <circle cx="32" cy="24" r="11.5" fill="#FDE68A" stroke="#090D16" strokeWidth="3" />
      <path
        d="M19 18 Q32 8 45 18 Z"
        fill="#0EA5E9"
        stroke="#090D16"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d="M21 18 L48 18 L45 21 L21 21 Z"
        fill="#0284C7"
        stroke="#090D16"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Friendly eyes & smile */}
      <circle cx="28" cy="24.5" r="1.7" fill="#090D16" />
      <circle cx="36" cy="24.5" r="1.7" fill="#090D16" />
      <path d="M27.5 29 Q32 32.5 36.5 29" fill="none" stroke="#090D16" strokeWidth="2.2" strokeLinecap="round" />

      {/* Steaming coffee mug (left hand) */}
      <path d="M12 43 Q15 40 12 37 M16 42 Q18 39 16 36" fill="none" stroke="#E2E8F0" strokeWidth="2" strokeLinecap="round" />
      <rect x="7" y="44" width="11" height="11" rx="2" fill="#F8FAFC" stroke="#090D16" strokeWidth="2.5" />
      <path d="M7 47 H4 V52 H7" fill="none" stroke="#090D16" strokeWidth="2.2" strokeLinejoin="round" />

      {/* Clipboard with checklist (right hand) */}
      <rect x="44" y="38" width="14" height="18" rx="2" fill="#B45309" stroke="#090D16" strokeWidth="2.5" />
      <rect x="46.5" y="41" width="9" height="12" fill="#F8FAFC" />
      <rect x="48.5" y="36" width="5" height="4" rx="1" fill="#94A3B8" stroke="#090D16" strokeWidth="1.8" />
      <line x1="48" y1="45" x2="54" y2="45" stroke="#0EA5E9" strokeWidth="1.8" />
      <line x1="48" y1="49" x2="54" y2="49" stroke="#0EA5E9" strokeWidth="1.8" />
    </svg>
  );
}
