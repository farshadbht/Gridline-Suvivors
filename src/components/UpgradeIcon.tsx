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

    case 'ion_storm':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="18" fill="#38BDF8" fillOpacity="0.22" stroke="#38BDF8" strokeWidth="2.4" strokeDasharray="5 3" />
          <path
            d="M11 26 L18 17 L21 22 L28 11 L25 22 L33 17 L27 36 L25 27 L16 34 Z"
            fill="#FACC15"
            stroke="#090D16"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="24" cy="24" r="4" fill="#38BDF8" stroke="#090D16" strokeWidth="2" />
        </svg>
      );

    case 'railgun_lance':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <g transform="rotate(-35 24 24)">
            <line x1="4" y1="24" x2="22" y2="24" stroke="#22D3EE" strokeWidth="5" strokeLinecap="round" />
            <line x1="6" y1="24" x2="22" y2="24" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
            <path
              d="M42 24 L24 16 L18 24 L24 32 Z"
              fill="#38BDF8"
              stroke="#090D16"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path d="M38 24 L25 20.5 L22 24 L25 27.5 Z" fill="#FEF08A" />
            <path d="M22 14 L15 11 M22 34 L15 37" stroke="#FACC15" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        </svg>
      );

    case 'autonomous_bastion':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M12 38 L24 30 L36 38 M24 30 L24 41" stroke="#090D16" strokeWidth="4" strokeLinecap="round" />
          <path d="M12 38 L24 30 L36 38 M24 30 L24 41" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="24" y="13" width="16" height="5" rx="1.8" fill="#64748B" stroke="#090D16" strokeWidth="2.2" />
          <rect x="24" y="21" width="16" height="5" rx="1.8" fill="#64748B" stroke="#090D16" strokeWidth="2.2" />
          <rect x="11" y="12" width="17" height="16" rx="4" fill="#FACC15" stroke="#090D16" strokeWidth="2.8" />
          <rect x="14" y="7" width="9" height="5" rx="1.5" fill="#EF4444" stroke="#090D16" strokeWidth="2" />
          <circle cx="19.5" cy="20" r="3.5" fill="#38BDF8" stroke="#090D16" strokeWidth="1.8" />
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

    case 'gauss_slug':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M8 34 L19 29 L15 21 L29 14" fill="none" stroke="#22D3EE" strokeWidth="2.4" strokeDasharray="3 3" strokeLinecap="round" />
          <g transform="rotate(-35 28 19)">
            <path
              d="M39 19 L25 13 L18 19 L25 25 Z"
              fill="#22D3EE"
              stroke="#090D16"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path d="M34 19 L25 16.5 L22 19 L25 21.5 Z" fill="#F8FAFC" />
          </g>
        </svg>
      );

    case 'sentry_turret':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M13 38 L24 29 L35 38 M24 29 L24 40" stroke="#090D16" strokeWidth="4" strokeLinecap="round" />
          <path d="M13 38 L24 29 L35 38 M24 29 L24 40" stroke="#64748B" strokeWidth="2" strokeLinecap="round" />
          <rect x="24" y="17" width="16" height="6" rx="2" fill="#94A3B8" stroke="#090D16" strokeWidth="2.4" />
          <rect x="11" y="13" width="16" height="14" rx="4" fill="#10B981" stroke="#090D16" strokeWidth="2.8" />
          <circle cx="19" cy="20" r="3" fill="#ECFDF5" />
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

    case 'capacitor_coil':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="14" y="13" width="20" height="25" rx="4" fill="#334155" stroke="#090D16" strokeWidth="2.8" />
          <rect x="17" y="18" width="14" height="4" rx="1.5" fill="#FACC15" stroke="#090D16" strokeWidth="1.8" />
          <rect x="17" y="25" width="14" height="4" rx="1.5" fill="#FACC15" stroke="#090D16" strokeWidth="1.8" />
          <circle cx="24" cy="10" r="4.5" fill="#38BDF8" stroke="#090D16" strokeWidth="2.4" />
          <path d="M12 10 L17 12 M36 10 L31 12" stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'gyro_stabilizer':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="16" fill="none" stroke="#22D3EE" strokeWidth="3" />
          <ellipse cx="24" cy="24" rx="15" ry="6.5" transform="rotate(-35 24 24)" fill="none" stroke="#94A3B8" strokeWidth="2.6" />
          <circle cx="24" cy="24" r="6" fill="#22D3EE" stroke="#090D16" strokeWidth="2.6" />
          <circle cx="22.5" cy="22.5" r="2" fill="#ECFEFF" />
        </svg>
      );

    case 'targeting_optics':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="15" fill="#1E293B" stroke="#090D16" strokeWidth="2.8" />
          <circle cx="24" cy="24" r="10.5" fill="#0F172A" stroke="#34D399" strokeWidth="2.2" />
          <path d="M24 8 V17 M24 31 V40 M8 24 H17 M31 24 H40" stroke="#34D399" strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="24" cy="24" r="3.5" fill="#FACC15" />
        </svg>
      );

    case 'bonus_medals':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M16 7 H24 L27 19 H21 Z" fill="#EF4444" stroke="#090D16" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M32 7 H24 L21 19 H27 Z" fill="#3B82F6" stroke="#090D16" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="24" cy="29" r="13" fill="#FACC15" stroke="#090D16" strokeWidth="2.8" />
          <circle cx="24" cy="29" r="9.2" fill="#EAB308" stroke="#FEF08A" strokeWidth="1.6" />
          <path
            d="M24 22.2 L26 26.4 L30.6 27 L27.2 30.2 L28.1 34.8 L24 32.6 L19.9 34.8 L20.8 30.2 L17.4 27 L22 26.4 Z"
            fill="#FFFBEB"
            stroke="#713F12"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'supply_drop':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="17" y="9" width="14" height="6" rx="2.5" fill="#64748B" stroke="#090D16" strokeWidth="2.4" />
          <rect x="8" y="14" width="32" height="26" rx="5.5" fill="#10B981" stroke="#090D16" strokeWidth="2.8" />
          <rect x="11.5" y="17.5" width="25" height="19" rx="3" fill="#059669" opacity="0.6" />
          <path d="M24 20 V34 M17 27 H31" stroke="#ECFDF5" strokeWidth="4.6" strokeLinecap="round" />
        </svg>
      );

    case 'cluster_jackbox':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M16 39 L32 33 L16 27 L32 21" fill="none" stroke="#FEF08A" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="24" cy="14" r="9" fill="#FACC15" stroke="#090D16" strokeWidth="2.8" />
          <circle cx="11" cy="20" r="4.5" fill="#F97316" stroke="#090D16" strokeWidth="2.2" />
          <circle cx="37" cy="20" r="4.5" fill="#F97316" stroke="#090D16" strokeWidth="2.2" />
          <circle cx="21" cy="11" r="2.5" fill="#FEF9C3" />
        </svg>
      );

    case 'seismic_carpet':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="17" fill="#F97316" fillOpacity="0.22" stroke="#FACC15" strokeWidth="2.4" strokeDasharray="4 3" />
          <circle cx="24" cy="24" r="10" fill="#991B1B" stroke="#090D16" strokeWidth="2.8" />
          <circle cx="24" cy="24" r="6" fill="none" stroke="#FACC15" strokeWidth="2.2" />
          <circle cx="24" cy="24" r="3" fill="#FEF08A" />
        </svg>
      );

    case 'tesla_overdrive':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="18" fill="#E879F9" fillOpacity="0.2" stroke="#C084FC" strokeWidth="2.4" />
          <path d="M27 7 L15 24 H24 L19 41 L34 21 H25 Z" fill="#F0ABFC" stroke="#090D16" strokeWidth="2.4" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="3" fill="#FFF" />
        </svg>
      );

    case 'hyper_spinner':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="16" fill="#FACC15" stroke="#090D16" strokeWidth="2.8" />
          <path d="M24 6 L28 20 L42 24 L28 28 L24 42 L20 28 L6 24 L20 20 Z" fill="#F97316" stroke="#090D16" strokeWidth="2.2" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="5" fill="#0F172A" stroke="#FEF08A" strokeWidth="2" />
        </svg>
      );

    case 'sky_squadron':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M24 7 L34 25 L24 21 L14 25 Z" fill="#FACC15" stroke="#090D16" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M12 23 L20 39 L12 36 L4 39 Z" fill="#60A5FA" stroke="#090D16" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M36 23 L44 39 L36 36 L28 39 Z" fill="#60A5FA" stroke="#090D16" strokeWidth="2.2" strokeLinejoin="round" />
        </svg>
      );

    case 'party_broadside':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="7" y="18" width="16" height="12" rx="3" fill="#475569" stroke="#090D16" strokeWidth="2.6" />
          <circle cx="30" cy="14" r="4.5" fill="#FACC15" stroke="#090D16" strokeWidth="2.2" />
          <circle cx="38" cy="20" r="4.5" fill="#F43F5E" stroke="#090D16" strokeWidth="2.2" />
          <circle cx="31" cy="26" r="4.5" fill="#FBBF24" stroke="#090D16" strokeWidth="2.2" />
          <circle cx="37" cy="33" r="4.5" fill="#F43F5E" stroke="#090D16" strokeWidth="2.2" />
        </svg>
      );

    case 'spring_mortar':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M17 38 L31 33 L17 28 L31 23" fill="none" stroke="#D97706" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="24" cy="16" r="9.5" fill="#FACC15" stroke="#090D16" strokeWidth="2.8" />
          <circle cx="20.5" cy="13" r="2.8" fill="#FEF9C3" />
        </svg>
      );

    case 'toy_minefield':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="25" r="14" fill="#334155" stroke="#090D16" strokeWidth="2.8" />
          <circle cx="24" cy="25" r="9" fill="none" stroke="#FB923C" strokeWidth="2.6" />
          <circle cx="24" cy="25" r="4.5" fill="#EF4444" stroke="#090D16" strokeWidth="1.8" />
          <circle cx="22.5" cy="23.5" r="1.4" fill="#FEF08A" />
        </svg>
      );

    case 'static_coil':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="18" y="26" width="12" height="14" rx="2" fill="#475569" stroke="#090D16" strokeWidth="2.4" />
          <circle cx="24" cy="19" r="9" fill="#C084FC" stroke="#090D16" strokeWidth="2.6" />
          <path d="M26 12 L19 20 H24 L21 27 L29 18 H24 Z" fill="#FEF08A" stroke="#090D16" strokeWidth="1.4" strokeLinejoin="round" />
        </svg>
      );

    case 'ricochet_disc':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="14" fill="#38BDF8" stroke="#090D16" strokeWidth="2.8" />
          <path d="M24 10 V38 M10 24 H38" stroke="#E0F2FE" strokeWidth="2.6" />
          <circle cx="24" cy="24" r="4" fill="#0F172A" />
        </svg>
      );

    case 'recon_drone':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M24 7 L40 37 L24 30 L8 37 Z" fill="#60A5FA" stroke="#090D16" strokeWidth="2.8" strokeLinejoin="round" />
          <path d="M24 14 L32 30 L24 26 L16 30 Z" fill="#E0F2FE" />
        </svg>
      );

    case 'confetti_flak':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="8" y="20" width="16" height="10" rx="2.5" fill="#475569" stroke="#090D16" strokeWidth="2.6" />
          <circle cx="31" cy="17" r="4" fill="#FBBF24" stroke="#090D16" strokeWidth="2" />
          <circle cx="37" cy="24" r="4" fill="#FB7185" stroke="#090D16" strokeWidth="2" />
          <circle cx="31" cy="31" r="4" fill="#FBBF24" stroke="#090D16" strokeWidth="2" />
        </svg>
      );

    case 'ammo_crate':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="9" y="14" width="30" height="24" rx="4" fill="#EAB308" stroke="#090D16" strokeWidth="2.8" />
          <rect x="14" y="9" width="20" height="7" rx="2" fill="#A16207" stroke="#090D16" strokeWidth="2.4" />
          <rect x="18" y="21" width="12" height="10" rx="2" fill="#FEF08A" stroke="#090D16" strokeWidth="2" />
        </svg>
      );

    case 'blast_fuse':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <path d="M24 38 L24 22 Q24 14 32 14" fill="none" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
          <rect x="16" y="29" width="16" height="11" rx="3" fill="#F97316" stroke="#090D16" strokeWidth="2.6" />
          <circle cx="35" cy="13" r="6" fill="#FACC15" stroke="#090D16" strokeWidth="2.2" />
        </svg>
      );

    case 'overclock_chip':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="13" y="13" width="22" height="22" rx="4" fill="#7E22CE" stroke="#090D16" strokeWidth="2.8" />
          <path d="M18 9 V13 M24 9 V13 M30 9 V13 M18 35 V39 M24 35 V39 M30 35 V39 M9 18 H13 M9 24 H13 M9 30 H13 M35 18 H39 M35 24 H39 M35 30 H39" stroke="#C084FC" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M25 17 L19 25 H24 L22 31 L29 22 H24 Z" fill="#FACC15" />
        </svg>
      );

    case 'rubber_bumper':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <circle cx="24" cy="24" r="15" fill="#2DD4BF" stroke="#090D16" strokeWidth="2.8" />
          <circle cx="24" cy="24" r="9" fill="#0F766E" stroke="#99F6E4" strokeWidth="2.4" />
          <circle cx="21" cy="21" r="2.6" fill="#CCFBF1" />
        </svg>
      );

    case 'wing_battery':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="20" y="9" width="8" height="4" rx="1" fill="#94A3B8" stroke="#090D16" strokeWidth="2" />
          <rect x="13" y="13" width="22" height="26" rx="4" fill="#60A5FA" stroke="#090D16" strokeWidth="2.8" />
          <path d="M26 19 L19 28 H24 L22 35 L30 25 H25 Z" fill="#FEF08A" />
        </svg>
      );

    case 'brass_powder':
      return (
        <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
          <rect x="12" y="12" width="24" height="27" rx="6" fill="#F43F5E" stroke="#090D16" strokeWidth="2.8" />
          <path d="M12 20 H36 M12 31 H36" stroke="#FACC15" strokeWidth="3" />
          <circle cx="24" cy="25.5" r="3.2" fill="#FEF08A" />
        </svg>
      );

    case 'reactive_plating':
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
