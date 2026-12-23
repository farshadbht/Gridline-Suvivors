import { CharacterId } from '../game/types';

interface CharacterIconProps {
  id: CharacterId;
  className?: string;
}

/**
 * Local Vite-bundled character portraits (public/assets/aistudio/*) referenced
 * via relative "./assets/..." paths so `base: './'`, Capacitor WebView, and
 * Workbox PWA precaching work 100% offline with zero network requests.
 */
const CHARACTER_PORTRAITS: Record<CharacterId, string> = {
  supreme_leader: './assets/aistudio/1.Generalissimo_Plastic_1a74c065.png',
  field_marshal: './assets/aistudio/2.Sgt._Tinplate_a3ebe84e.png',
  nuclear_scientist: './assets/aistudio/3.Prof._Sparkplug_3ea7205c.png',
  admiral: './assets/aistudio/4.Commodore_Tubboat_94b2f920.png',
  logistics_chief: './assets/aistudio/5.Quartermaster_Crate_df2559e3.png',
  artillery_ace: './assets/aistudio/6.Capt._Triggerfinger_35f450a8.png',
  cyber_commando: './assets/aistudio/7.Lt._Glitchbyte_07e7db99.png',
  ballistics_engineer: './assets/aistudio/8.Eng._Ricochet_de1c14e1.png',
  fortification_officer: './assets/aistudio/9.Corp._Sandbag_ee8ff1aa.png',
};

export function CharacterIcon({ id, className = 'w-12 h-12' }: CharacterIconProps) {
  return (
    <img
      src={CHARACTER_PORTRAITS[id]}
      alt=""
      aria-hidden="true"
      draggable={false}
      decoding="async"
      className={`${className} object-contain select-none pointer-events-none drop-shadow-[0_1px_1px_rgba(9,13,22,0.75)]`}
    />
  );
}
