import { UpgradeId } from '../game/types';

interface UpgradeIconProps {
  id: UpgradeId;
  className?: string;
}

/**
 * Purely arcade-style, bold-outlined cartoon icons for Level-Up and Evolution cards.
 */
export function UpgradeIcon({ id, className = 'w-9 h-9' }: UpgradeIconProps) {
  switch (id) {
    case 'swarm_barrage':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <g transform="rotate(-40 24 24)">
            <rect x="8" y="9" width="16" height="7" rx="3" fill="#FACC15" stroke="#090D16" strokeWidth="2.4" />
            <path d="M23 9 L30 12.5 L23 16 Z" fill="#EF4444" stroke="#090D16" strokeWidth="2.2" />
            <rect x="15" y="20" width="18" height="8" rx="3.5" fill="#FEF08A" stroke="#090D16" strokeWidth="2.5" />
            <path d="M32 20 L40 24 L32 28 Z" fill="#EF4444" stroke="#090D16" strokeWidth="2.3" />
            <rect x="10" y="32" width="16" height="7" rx="3" fill="#FACC15" stroke="#090D16" strokeWidth="2.4" />
            <path d="M25 32 L32 35.5 L25 39 Z" fill="#EF4444" stroke="#090D16" strokeWidth="2.2" />
          </g>
        </svg>
      );

    case 'plasma_sawblades':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="18" fill="#38BDF8" fillOpacity="0.2" />
          <path
            d="M24 5 L28 13 L37 10 L34 19 L43 24 L34 29 L37 38 L28 35 L24 43 L20 35 L11 38 L14 29 L5 24 L14 19 L11 10 L20 13 Z"
            fill="#FACC15"
            stroke="#090D16"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="24" r="7" fill="#38BDF8" stroke="#090D16" strokeWidth="2.4" />
          <circle cx="24" cy="24" r="3" fill="#FEF08A" />
        </svg>
      );

    case 'carpet_bombing':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <ellipse cx="24" cy="36" rx="18" ry="6" fill="#F97316" stroke="#090D16" strokeWidth="2.2" />
          <ellipse cx="24" cy="35" rx="11" ry="3.5" fill="#FACC15" />
          <circle cx="15" cy="18" r="6" fill="#FACC15" stroke="#090D16" strokeWidth="2.4" />
          <circle cx="25" cy="12" r="6.5" fill="#FEF08A" stroke="#090D16" strokeWidth="2.4" />
          <circle cx="34" cy="20" r="6" fill="#FACC15" stroke="#090D16" strokeWidth="2.4" />
        </svg>
      );

    case 'homing_missiles':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M10 38 L18 30 M7 33 L13 27 M15 41 L21 35"
            stroke="#94A3B8"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <g transform="rotate(-45 26 22)">
            <rect
              x="16"
              y="16"
              width="20"
              height="12"
              rx="4"
              fill="#F8FAFC"
              stroke="#090D16"
              strokeWidth="2.8"
            />
            <path
              d="M32 16 L41 22 L32 28 Z"
              fill="#EF4444"
              stroke="#090D16"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <path
              d="M16 16 L11 11 L19 16 Z M16 28 L11 33 L19 28 Z"
              fill="#EF4444"
              stroke="#090D16"
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      );

    case 'isotope_orbs':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <ellipse
            cx="24"
            cy="24"
            rx="18"
            ry="8"
            transform="rotate(30 24 24)"
            fill="none"
            stroke="#4ADE80"
            strokeWidth="2.6"
          />
          <ellipse
            cx="24"
            cy="24"
            rx="18"
            ry="8"
            transform="rotate(-30 24 24)"
            fill="none"
            stroke="#4ADE80"
            strokeWidth="2.6"
          />
          <circle cx="24" cy="24" r="9" fill="#22C55E" stroke="#090D16" strokeWidth="2.8" />
          <circle cx="21" cy="21" r="3" fill="#DCFCE7" />
        </svg>
      );

    case 'mortar_shells':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="36" r="10" fill="none" stroke="#F97316" strokeWidth="2.6" strokeDasharray="4 3" />
          <circle cx="24" cy="21" r="10" fill="#475569" stroke="#090D16" strokeWidth="2.8" />
          <path d="M20 12 L28 12 L26 8 L22 8 Z" fill="#FACC15" stroke="#090D16" strokeWidth="2.2" />
          <circle cx="20.5" cy="18" r="2.8" fill="#FEF08A" />
        </svg>
      );

    case 'emp_pulse':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="18" fill="none" stroke="#38BDF8" strokeWidth="2.8" />
          <circle cx="24" cy="24" r="12" fill="#0EA5E9" fillOpacity="0.25" stroke="#7DD3FC" strokeWidth="2.2" />
          <path
            d="M26 11 L17 25 L24 25 L21 37 L31 22 L24 22 Z"
            fill="#FACC15"
            stroke="#090D16"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'combat_boots':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M14 12 L27 12 L27 26 L38 28 Q41 29 41 35 L12 35 L12 24 Z"
            fill="#10B981"
            stroke="#090D16"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <rect x="11" y="34" width="31" height="5" rx="2" fill="#1E293B" stroke="#090D16" strokeWidth="2.4" />
          <path d="M6 20 L11 20 M4 26 L10 26" stroke="#A7F3D0" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );

    case 'radar_magnet':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M13 13 L13 26 A11 11 0 0 0 35 26 L35 13 L28 13 L28 26 A4 4 0 0 1 20 26 L20 13 Z"
            fill="#EF4444"
            stroke="#090D16"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <rect x="13" y="10" width="7" height="6" fill="#E2E8F0" stroke="#090D16" strokeWidth="2.4" />
          <rect x="28" y="10" width="7" height="6" fill="#E2E8F0" stroke="#090D16" strokeWidth="2.4" />
          <path d="M18 39 L24 43 L30 39" fill="none" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path
            d="M24 7 L39 13 L37 28 Q35 37 24 42 Q13 37 11 28 L9 13 Z"
            fill="#FB7185"
            stroke="#090D16"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M24 16 V32 M16 24 H32" stroke="#FFF1F2" strokeWidth="4.2" strokeLinecap="round" />
        </svg>
      );
  }
}
