import { PlayerState, UpgradeId, UpgradeOption, UpgradeRanks } from './types';

export const MAX_UPGRADE_RANK = 5;

interface UpgradeMeta {
  id: Exclude<UpgradeId, 'supply_drop'>;
  title: string;
  category: 'Weapon' | 'Passive';
  accentColor: string;
  newEffect: string;
  rankEffect: string;
}

export const UPGRADE_POOL: UpgradeMeta[] = [
  {
    id: 'homing_missiles',
    title: 'Homing Micro-Missiles',
    category: 'Weapon',
    accentColor: '#F43F5E',
    newEffect: 'Fires mini rockets with smoke trails at nearest enemies.',
    rankEffect: '+1 missile per volley and faster reload speed.',
  },
  {
    id: 'isotope_orbs',
    title: 'Orbiting Isotope Orbs',
    category: 'Weapon',
    accentColor: '#22C55E',
    newEffect: 'Glowing green spheres orbit you and knock back foes.',
    rankEffect: '+1 orbiting sphere and faster rotation speed.',
  },
  {
    id: 'mortar_shells',
    title: 'Tactical Mortar Shells',
    category: 'Weapon',
    accentColor: '#F59E0B',
    newEffect: 'Lobs shells to nearby spots creating AoE blast rings.',
    rankEffect: 'Larger blast radius and heavier explosion damage.',
  },
  {
    id: 'emp_pulse',
    title: 'EMP Shockwave Pulse',
    category: 'Weapon',
    accentColor: '#38BDF8',
    newEffect: 'Emits an electric ring that damages and stuns foes.',
    rankEffect: 'Wider shockwave ring, longer stun, faster recharge.',
  },
  {
    id: 'combat_boots',
    title: 'Combat Boots',
    category: 'Passive',
    accentColor: '#10B981',
    newEffect: '+12% movement speed per rank.',
    rankEffect: '+12% movement speed.',
  },
  {
    id: 'radar_magnet',
    title: 'Radar Magnet',
    category: 'Passive',
    accentColor: '#0EA5E9',
    newEffect: '+25% XP gem pickup radius per rank.',
    rankEffect: '+25% XP gem pickup radius.',
  },
  {
    id: 'reactive_plating',
    title: 'Reactive Plating',
    category: 'Passive',
    accentColor: '#FB7185',
    newEffect: '+15 Max HP and restores 20% HP on pickup.',
    rankEffect: '+15 Max HP and restores 20% HP.',
  },
];

export function pickUpgradeOptions(ranks: UpgradeRanks, count = 3): UpgradeOption[] {
  const available: UpgradeOption[] = [];

  for (let i = 0; i < UPGRADE_POOL.length; i++) {
    const meta = UPGRADE_POOL[i];
    const current = ranks[meta.id];
    if (current < MAX_UPGRADE_RANK) {
      available.push({
        id: meta.id,
        title: meta.title,
        effect: current === 0 ? meta.newEffect : meta.rankEffect,
        category: meta.category,
        accentColor: meta.accentColor,
        currentRank: current,
        nextRank: current + 1,
        maxRank: MAX_UPGRADE_RANK,
      });
    }
  }

  // Fisher-Yates shuffle
  for (let i = available.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = available[i];
    available[i] = available[j];
    available[j] = tmp;
  }

  if (available.length > 0) {
    return available.slice(0, count);
  }

  // Fallback only if every weapon and passive is maxed at Lv 5
  return [
    {
      id: 'supply_drop',
      title: 'Emergency Ration',
      effect: 'All gear maxed! Restores 35% Max HP.',
      category: 'Supply',
      accentColor: '#10B981',
      currentRank: 0,
      nextRank: 1,
      maxRank: 1,
    },
  ];
}

export function applyUpgradeToPlayer(player: PlayerState, upgradeId: UpgradeId): void {
  if (upgradeId === 'supply_drop') {
    player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.35));
    return;
  }

  const nextRank = Math.min(MAX_UPGRADE_RANK, player.ranks[upgradeId] + 1);
  player.ranks[upgradeId] = nextRank;

  switch (upgradeId) {
    case 'homing_missiles':
      if (nextRank === 1) player.missileCooldown = 0.05;
      break;
    case 'mortar_shells':
      if (nextRank === 1) player.mortarCooldown = 0.05;
      break;
    case 'emp_pulse':
      if (nextRank === 1) player.empCooldown = 0.05;
      break;
    case 'combat_boots':
      player.speed = Math.round(player.baseSpeed * (1 + 0.12 * nextRank));
      break;
    case 'radar_magnet':
      player.pickupRadius = Math.round(player.basePickupRadius * (1 + 0.25 * nextRank));
      break;
    case 'reactive_plating':
      player.maxHp += 15;
      player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.2));
      break;
  }
}

// Weapon stat tables by Rank 1..5
export function getMissileStats(rank: number) {
  return {
    count: rank, // 1 -> 2 -> 3 -> 4 -> 5 missiles per volley
    interval: Math.max(0.32, 0.72 - (rank - 1) * 0.095),
    damage: 14 + (rank - 1) * 4,
  };
}

export function getOrbStats(rank: number) {
  return {
    count: rank + 1, // 2 -> 3 -> 4 -> 5 -> 6 orbs
    spinSpeed: 2.8 + (rank - 1) * 0.55,
    damage: 15 + (rank - 1) * 5,
    knockback: 16 + (rank - 1) * 3,
  };
}

export function getMortarStats(rank: number) {
  return {
    count: rank >= 4 ? 2 : 1, // 1 shell (Lv1-3), 2 shells (Lv4-5)
    interval: Math.max(0.72, 1.15 - (rank - 1) * 0.09),
    splashRadius: 58 + (rank - 1) * 15, // 58 -> 73 -> 88 -> 103 -> 118
    damage: 24 + (rank - 1) * 11,
  };
}

export function getEmpStats(rank: number) {
  return {
    interval: Math.max(1.9, 3.8 - (rank - 1) * 0.45),
    radius: 108 + (rank - 1) * 22, // 108 -> 130 -> 152 -> 174 -> 196
    damage: 18 + (rank - 1) * 7,
    stunDuration: 0.75 + (rank - 1) * 0.16,
  };
}
