import {
  EVOLUTION_POOL,
  getEmpStats,
  getMissileStats,
  getMortarStats,
  getOrbStats,
  MAX_UPGRADE_RANK,
  UPGRADE_POOL,
} from '../config/weapons';
import {
  EvolutionsState,
  PlayerState,
  UpgradeId,
  UpgradeOption,
  UpgradeRanks,
} from './types';

export {
  EVOLUTION_POOL,
  getEmpStats,
  getMissileStats,
  getMortarStats,
  getOrbStats,
  MAX_UPGRADE_RANK,
  UPGRADE_POOL,
};

export function getReadyEvolutions(
  ranks: UpgradeRanks,
  evolutions: EvolutionsState
): UpgradeOption[] {
  const ready: UpgradeOption[] = [];
  for (let i = 0; i < EVOLUTION_POOL.length; i++) {
    const evo = EVOLUTION_POOL[i];
    if (
      !evolutions[evo.id] &&
      ranks[evo.weaponKey] >= MAX_UPGRADE_RANK &&
      ranks[evo.passiveKey] >= 1
    ) {
      ready.push({
        id: evo.id,
        title: evo.title,
        effect: evo.effect,
        category: 'Evolution',
        accentColor: '#FACC15',
        currentRank: MAX_UPGRADE_RANK,
        nextRank: MAX_UPGRADE_RANK + 1,
        maxRank: MAX_UPGRADE_RANK + 1,
        isEvolution: true,
      });
    }
  }
  return ready;
}

export function pickUpgradeOptions(
  ranks: UpgradeRanks,
  evolutions: EvolutionsState,
  count = 3
): UpgradeOption[] {
  const readyEvos = getReadyEvolutions(ranks, evolutions);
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

  for (let i = available.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = available[i];
    available[i] = available[j];
    available[j] = tmp;
  }

  // Prioritize ready golden evolution cards at the front
  const combined: UpgradeOption[] = [];
  for (let i = 0; i < readyEvos.length && combined.length < count; i++) {
    combined.push(readyEvos[i]);
  }
  for (let i = 0; i < available.length && combined.length < count; i++) {
    combined.push(available[i]);
  }

  if (combined.length > 0) {
    return combined;
  }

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

  if (
    upgradeId === 'swarm_barrage' ||
    upgradeId === 'plasma_sawblades' ||
    upgradeId === 'carpet_bombing'
  ) {
    player.evolutions[upgradeId] = true;
    if (upgradeId === 'plasma_sawblades') {
      player.orbitRadius = Math.round(104 * player.areaMultiplier);
      player.orbSize = Math.round(15 * (1 + (player.areaMultiplier - 1) * 0.4));
    } else if (upgradeId === 'swarm_barrage') {
      player.missileCooldown = 0.02;
    } else if (upgradeId === 'carpet_bombing') {
      player.mortarCooldown = 0.02;
    }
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
