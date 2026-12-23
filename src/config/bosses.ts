import type { GameModeId } from './modes';

export type BossId =
  | 'windup_titan'
  | 'baron_brickwall'
  | 'marshal_paperclip'
  | 'mortar_crate'
  | 'overclock_commander';

export const MAX_CONCURRENT_BOSSES = 2;

export interface BossDefinition {
  id: BossId;
  typeIndex: number;
  name: string;
  nameFa: string;
  subtitle: string;
  subtitleFa: string;
  telegraphNote: string;
  telegraphNoteFa: string;
  accentColor: string;
  secondaryColor: string;
  radius: number;
  baseHp: number;
  baseSpeed: number;
  contactDamage: number;
  xpValue: number;
  bonusMedals: number;
  isAerial: boolean;
  maxPhases: number;
}

export const BOSS_DEFINITIONS: Record<BossId, BossDefinition> = {
  windup_titan: {
    id: 'windup_titan',
    typeIndex: 0,
    name: 'Col. Wind-Up Titan',
    nameFa: 'سرهنگ کوکی غول‌پیکر',
    subtitle: 'Shockwave Walker',
    subtitleFa: 'مهاجم موج شوک',
    telegraphNote: 'Dodge ring, punish overheat',
    telegraphNoteFa: 'از حلقه بگریز، زمان داغ‌کردن بزن',
    accentColor: '#F59E0B',
    secondaryColor: '#78350F',
    radius: 34,
    baseHp: 760,
    baseSpeed: 82,
    contactDamage: 22,
    xpValue: 110,
    bonusMedals: 18,
    isAerial: false,
    maxPhases: 2,
  },
  baron_brickwall: {
    id: 'baron_brickwall',
    typeIndex: 1,
    name: 'Baron Brickwall',
    nameFa: 'بارون دیوارآجری',
    subtitle: 'Armored Charger',
    subtitleFa: 'یورشگر زره‌پوش',
    telegraphNote: 'Bait charge into cliffs to stun',
    telegraphNoteFa: 'یورش را به صخره بکشان تا گیج شود',
    accentColor: '#EA580C',
    secondaryColor: '#7C2D12',
    radius: 32,
    baseHp: 680,
    baseSpeed: 98,
    contactDamage: 24,
    xpValue: 105,
    bonusMedals: 16,
    isAerial: false,
    maxPhases: 2,
  },
  marshal_paperclip: {
    id: 'marshal_paperclip',
    typeIndex: 2,
    name: 'Air Marshal Paperclip',
    nameFa: 'مارشال هوایی گیره کاغذی',
    subtitle: 'Airstrike Flyer',
    subtitleFa: 'جنگنده بمب‌افکن',
    telegraphNote: 'Bypasses cliffs · dodge red lanes',
    telegraphNoteFa: 'عبور از صخره · از خطوط قرمز بگریز',
    accentColor: '#38BDF8',
    secondaryColor: '#0C4A6E',
    radius: 32,
    baseHp: 560,
    baseSpeed: 195,
    contactDamage: 24,
    xpValue: 95,
    bonusMedals: 15,
    isAerial: true,
    maxPhases: 2,
  },
  mortar_crate: {
    id: 'mortar_crate',
    typeIndex: 3,
    name: 'Quartermaster Mortar-Crate',
    nameFa: 'تدارکات‌چی جعبه خمپاره',
    subtitle: 'Siege Artillery',
    subtitleFa: 'توپخانه صحرایی',
    telegraphNote: 'Lobs shells onto open ground',
    telegraphNoteFa: 'شلیک روی مسیرهای باز',
    accentColor: '#10B981',
    secondaryColor: '#064E3B',
    radius: 34,
    baseHp: 640,
    baseSpeed: 72,
    contactDamage: 18,
    xpValue: 100,
    bonusMedals: 16,
    isAerial: false,
    maxPhases: 2,
  },
  overclock_commander: {
    id: 'overclock_commander',
    typeIndex: 4,
    name: 'Overclocked Toybox Commander',
    nameFa: 'فرمانده جعبه‌اسباب‌بازی اورکلاک',
    subtitle: '3-Phase Finale',
    subtitleFa: 'باس نهایی ۳ فازه',
    telegraphNote: 'Shockwave, charge & escort',
    telegraphNoteFa: 'موج شوک، یورش و اسکورت',
    accentColor: '#E11D48',
    secondaryColor: '#4C0519',
    radius: 38,
    baseHp: 1150,
    baseSpeed: 92,
    contactDamage: 26,
    xpValue: 160,
    bonusMedals: 30,
    isAerial: false,
    maxPhases: 3,
  },
};

export const BOSS_LIST: readonly BossDefinition[] = [
  BOSS_DEFINITIONS.windup_titan,
  BOSS_DEFINITIONS.baron_brickwall,
  BOSS_DEFINITIONS.marshal_paperclip,
  BOSS_DEFINITIONS.mortar_crate,
  BOSS_DEFINITIONS.overclock_commander,
];

export function getBossDefinitionByType(bossType: number): BossDefinition {
  if (bossType >= 0 && bossType < BOSS_LIST.length) {
    return BOSS_LIST[bossType];
  }
  return BOSS_LIST[2];
}

export function isBossTypeAerial(bossType: number): boolean {
  return bossType === BOSS_DEFINITIONS.marshal_paperclip.typeIndex;
}

export function getBossScheduleForCheckpoint(
  modeId: GameModeId,
  checkpointIndex: number,
  twinWing: boolean
): BossId[] {
  const result: BossId[] = [];

  if (modeId === 'blitz') {
    if (checkpointIndex <= 1) {
      result.push('baron_brickwall');
    } else {
      result.push('windup_titan');
    }
  } else if (modeId === 'operation') {
    if (checkpointIndex <= 1) {
      result.push('windup_titan');
    } else if (checkpointIndex === 2) {
      result.push('mortar_crate');
    } else {
      result.push('overclock_commander', 'marshal_paperclip');
    }
  } else {
    const cycle: BossId[] = [
      'windup_titan',
      'baron_brickwall',
      'marshal_paperclip',
      'mortar_crate',
      'overclock_commander',
    ];
    const idx = Math.max(0, checkpointIndex - 1);
    result.push(cycle[idx % cycle.length]);
    if (idx >= 3) {
      result.push(cycle[(idx + 2) % cycle.length]);
    }
  }

  if (twinWing && result.length < MAX_CONCURRENT_BOSSES) {
    const companion: BossId =
      result[0] === 'marshal_paperclip' ? 'baron_brickwall' : 'marshal_paperclip';
    result.push(companion);
  }

  return result.slice(0, MAX_CONCURRENT_BOSSES);
}
