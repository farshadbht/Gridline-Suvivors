import {
  BaseUpgradeId,
  EVOLUTION_BY_PASSIVE,
  EVOLUTION_BY_WEAPON,
  EVOLUTION_POOL,
  getConfettiFlakStats,
  getEmpStats,
  getGaussStats,
  getMissileStats,
  getMortarStats,
  getOrbStats,
  getReconDroneStats,
  getRicochetDiscStats,
  getSpringMortarStats,
  getStaticCoilStats,
  getToyMineStats,
  getTurretStats,
  isEvolutionId,
  isFallbackUpgradeId,
  MAX_ACTIVE_PASSIVES,
  MAX_ACTIVE_WEAPONS,
  MAX_UPGRADE_RANK,
  PassiveUpgradeId,
  UPGRADE_BY_ID,
  UPGRADE_POOL,
  WeaponUpgradeId,
} from '../config/weapons';
import {
  EvolutionsState,
  FallbackChoiceId,
  PlayerState,
  UpgradeEvolutionHint,
  UpgradeId,
  UpgradeOption,
  UpgradeRanks,
} from './types';

export {
  EVOLUTION_POOL,
  getConfettiFlakStats,
  getEmpStats,
  getGaussStats,
  getMissileStats,
  getMortarStats,
  getOrbStats,
  getReconDroneStats,
  getRicochetDiscStats,
  getSpringMortarStats,
  getStaticCoilStats,
  getToyMineStats,
  getTurretStats,
  isEvolutionId,
  isFallbackUpgradeId,
  MAX_ACTIVE_PASSIVES,
  MAX_ACTIVE_WEAPONS,
  MAX_UPGRADE_RANK,
  UPGRADE_POOL,
};
export type { FallbackChoiceId };

export function countActiveWeapons(ranks: UpgradeRanks): number {
  let count = 0;
  for (let i = 0; i < UPGRADE_POOL.length; i++) {
    const entry = UPGRADE_POOL[i];
    if (entry.category === 'Weapon' && ranks[entry.id] > 0) count++;
  }
  return count;
}

export function countActivePassives(ranks: UpgradeRanks): number {
  let count = 0;
  for (let i = 0; i < UPGRADE_POOL.length; i++) {
    const entry = UPGRADE_POOL[i];
    if (entry.category === 'Passive' && ranks[entry.id] > 0) count++;
  }
  return count;
}

function isEligibleForDraft(
  meta: (typeof UPGRADE_POOL)[number],
  ranks: UpgradeRanks,
  activeWeapons: number,
  activePassives: number
): boolean {
  const current = ranks[meta.id];
  if (current >= MAX_UPGRADE_RANK) return false;
  if (current === 0) {
    if (meta.category === 'Weapon' && activeWeapons >= MAX_ACTIVE_WEAPONS) return false;
    if (meta.category === 'Passive' && activePassives >= MAX_ACTIVE_PASSIVES) return false;
  }
  return true;
}

function buildEvolutionHintForBase(
  id: BaseUpgradeId,
  ranks: UpgradeRanks,
  evolutions: EvolutionsState
): UpgradeEvolutionHint | undefined {
  const weaponEvo = EVOLUTION_BY_WEAPON[id as WeaponUpgradeId];
  if (weaponEvo && !evolutions[weaponEvo.id]) {
    const partner = UPGRADE_BY_ID[weaponEvo.passiveKey];
    const partnerOwned = ranks[weaponEvo.passiveKey] >= 1;
    const weaponRank = ranks[weaponEvo.weaponKey];
    return {
      evolutionId: weaponEvo.id,
      evolutionTitle: weaponEvo.title,
      partnerId: weaponEvo.passiveKey,
      partnerTitle: partner.title,
      partnerOwned,
      prerequisitesMet: weaponRank >= MAX_UPGRADE_RANK && partnerOwned,
      completesPrerequisites: weaponRank === MAX_UPGRADE_RANK - 1 && partnerOwned,
    };
  }

  const passiveEvo = EVOLUTION_BY_PASSIVE[id as PassiveUpgradeId];
  if (passiveEvo && !evolutions[passiveEvo.id]) {
    const partner = UPGRADE_BY_ID[passiveEvo.weaponKey];
    const weaponRank = ranks[passiveEvo.weaponKey];
    const passiveRank = ranks[passiveEvo.passiveKey];
    return {
      evolutionId: passiveEvo.id,
      evolutionTitle: passiveEvo.title,
      partnerId: passiveEvo.weaponKey,
      partnerTitle: partner.title,
      partnerOwned: weaponRank >= 1,
      prerequisitesMet: weaponRank >= MAX_UPGRADE_RANK && passiveRank >= 1,
      completesPrerequisites: passiveRank === 0 && weaponRank >= MAX_UPGRADE_RANK,
    };
  }

  return undefined;
}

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
      const passiveMeta = UPGRADE_BY_ID[evo.passiveKey];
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
        evolutionHint: {
          evolutionId: evo.id,
          evolutionTitle: evo.title,
          partnerId: evo.passiveKey,
          partnerTitle: passiveMeta.title,
          partnerOwned: true,
          prerequisitesMet: true,
          completesPrerequisites: false,
        },
      });
    }
  }
  return ready;
}

function shuffleInPlace<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function buildBaseOption(
  id: BaseUpgradeId,
  ranks: UpgradeRanks,
  evolutions: EvolutionsState
): UpgradeOption {
  const meta = UPGRADE_BY_ID[id];
  const current = ranks[id];
  return {
    id: meta.id,
    title: meta.title,
    effect: current === 0 ? meta.newEffect : meta.rankEffect,
    category: meta.category,
    accentColor: meta.accentColor,
    currentRank: current,
    nextRank: current + 1,
    maxRank: MAX_UPGRADE_RANK,
    evolutionHint: buildEvolutionHintForBase(id, ranks, evolutions),
  };
}

function makeBonusMedalsOption(): UpgradeOption {
  return {
    id: 'bonus_medals',
    title: 'Bonus Medals',
    effect: 'All gear maxed! Grants +15 Bonus Tactical Medals.',
    category: 'Supply',
    accentColor: '#FACC15',
    currentRank: 0,
    nextRank: 1,
    maxRank: 1,
    isFallback: true,
    lockedAction: true,
  };
}

function makeSupplyDropOption(): UpgradeOption {
  return {
    id: 'supply_drop',
    title: 'Emergency Ration',
    effect: 'All gear maxed! Restores 35% Max HP.',
    category: 'Supply',
    accentColor: '#10B981',
    currentRank: 0,
    nextRank: 1,
    maxRank: 1,
    isFallback: true,
    lockedAction: true,
  };
}

export function makeFallbackOptions(): UpgradeOption[] {
  return [makeBonusMedalsOption(), makeSupplyDropOption()];
}

export function isFallbackOptionList(options: readonly UpgradeOption[]): boolean {
  return options.length > 0 && options.every((opt) => Boolean(opt.isFallback || opt.lockedAction));
}

export function pickUpgradeOptions(
  ranks: UpgradeRanks,
  evolutions: EvolutionsState,
  count = 3,
  banished?: ReadonlySet<BaseUpgradeId>,
  preferExcludeIds?: ReadonlySet<UpgradeId>
): UpgradeOption[] {
  const readyEvos = getReadyEvolutions(ranks, evolutions);
  const activeWeapons = countActiveWeapons(ranks);
  const activePassives = countActivePassives(ranks);
  const fresh: UpgradeOption[] = [];
  const fallback: UpgradeOption[] = [];

  for (let i = 0; i < UPGRADE_POOL.length; i++) {
    const meta = UPGRADE_POOL[i];
    if (banished?.has(meta.id)) continue;
    if (!isEligibleForDraft(meta, ranks, activeWeapons, activePassives)) continue;
    const opt = buildBaseOption(meta.id, ranks, evolutions);
    if (preferExcludeIds?.has(meta.id)) {
      fallback.push(opt);
    } else {
      fresh.push(opt);
    }
  }

  shuffleInPlace(fresh);
  shuffleInPlace(fallback);
  const available = [...fresh, ...fallback];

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

  return makeFallbackOptions();
}

export function replaceBanishedUpgradeOption(
  ranks: UpgradeRanks,
  evolutions: EvolutionsState,
  banished: ReadonlySet<BaseUpgradeId>,
  currentChoices: UpgradeOption[],
  banishedId: BaseUpgradeId
): UpgradeOption[] {
  const targetIdx = currentChoices.findIndex((c) => c.id === banishedId);
  if (targetIdx === -1) return currentChoices;

  const existingIds = new Set<UpgradeId>();
  for (let i = 0; i < currentChoices.length; i++) {
    if (i !== targetIdx) {
      existingIds.add(currentChoices[i].id);
    }
  }

  const readyEvos = getReadyEvolutions(ranks, evolutions).filter(
    (evo) => !existingIds.has(evo.id)
  );
  const activeWeapons = countActiveWeapons(ranks);
  const activePassives = countActivePassives(ranks);
  const pool: UpgradeOption[] = [];
  for (let i = 0; i < UPGRADE_POOL.length; i++) {
    const meta = UPGRADE_POOL[i];
    if (banished.has(meta.id) || existingIds.has(meta.id)) continue;
    if (!isEligibleForDraft(meta, ranks, activeWeapons, activePassives)) continue;
    pool.push(buildBaseOption(meta.id, ranks, evolutions));
  }
  shuffleInPlace(pool);

  const replacement = readyEvos[0] ?? pool[0] ?? null;
  const nextChoices: UpgradeOption[] = [];
  for (let i = 0; i < currentChoices.length; i++) {
    if (i === targetIdx) {
      if (replacement) {
        nextChoices.push(replacement);
      }
    } else {
      nextChoices.push(currentChoices[i]);
    }
  }

  if (nextChoices.length === 0) {
    return makeFallbackOptions();
  }
  return nextChoices;
}

function recomputePassiveStats(player: PlayerState): void {
  const r = player.ranks;
  player.speed = Math.round(
    player.baseSpeed * (1 + 0.12 * r.combat_boots + 0.1 * r.wing_battery)
  );
  player.pickupRadius = Math.round(player.basePickupRadius * (1 + 0.25 * r.radar_magnet));
  player.cooldownMultiplier =
    player.baseCooldownMultiplier *
    Math.max(0.45, 1 - 0.07 * r.capacitor_coil - 0.08 * r.blast_fuse - 0.07 * r.overclock_chip);
  player.areaMultiplier =
    player.baseAreaMultiplier *
    (1 + 0.08 * r.capacitor_coil + 0.06 * r.ammo_crate + 0.1 * r.blast_fuse);
  player.projectileSpeedMultiplier =
    player.baseProjectileSpeedMultiplier *
    (1 + 0.12 * r.gyro_stabilizer + 0.12 * r.rubber_bumper);
  player.bonusPierce = player.baseBonusPierce + r.gyro_stabilizer;
  player.critChance = Math.min(
    0.75,
    0.07 * r.targeting_optics + 0.06 * r.overclock_chip + 0.05 * r.brass_powder
  );
  player.rangeMultiplier = 1 + 0.1 * r.targeting_optics + 0.1 * r.wing_battery;
  player.damageMultiplier =
    player.baseDamageMultiplier *
    (1 + 0.1 * r.ammo_crate + 0.08 * r.rubber_bumper + 0.1 * r.brass_powder);

  const orbBaseRadius = player.evolutions.plasma_sawblades ? 104 : 76;
  const orbBaseSize = player.evolutions.plasma_sawblades ? 15 : 11;
  player.orbitRadius = Math.round(orbBaseRadius * player.areaMultiplier);
  player.orbSize = Math.round(orbBaseSize * (1 + (player.areaMultiplier - 1) * 0.4));
}

export function applyUpgradeToPlayer(player: PlayerState, upgradeId: UpgradeId): void {
  if (upgradeId === 'bonus_medals') {
    player.bonusMedals += 15;
    return;
  }
  if (upgradeId === 'supply_drop') {
    player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.35));
    return;
  }

  if (isEvolutionId(upgradeId)) {
    player.evolutions[upgradeId] = true;
    if (upgradeId === 'plasma_sawblades') {
      recomputePassiveStats(player);
    } else if (upgradeId === 'swarm_barrage') {
      player.missileCooldown = 0.02;
    } else if (upgradeId === 'carpet_bombing') {
      player.mortarCooldown = 0.02;
    } else if (upgradeId === 'ion_storm') {
      player.empCooldown = 0.02;
      player.ionArcCooldown = 0.02;
    } else if (upgradeId === 'railgun_lance') {
      player.gaussCooldown = 0.02;
    } else if (upgradeId === 'autonomous_bastion') {
      player.turretCooldown = 0.02;
    } else if (upgradeId === 'cluster_jackbox') {
      player.springMortarCooldown = 0.02;
    } else if (upgradeId === 'seismic_carpet') {
      player.mineCooldown = 0.02;
    } else if (upgradeId === 'tesla_overdrive') {
      player.staticCoilCooldown = 0.02;
    } else if (upgradeId === 'hyper_spinner') {
      player.discCooldown = 0.02;
    } else if (upgradeId === 'sky_squadron') {
      player.droneCooldown = 0.02;
    } else if (upgradeId === 'party_broadside') {
      player.flakCooldown = 0.02;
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
    case 'gauss_slug':
      if (nextRank === 1) player.gaussCooldown = 0.05;
      break;
    case 'sentry_turret':
      if (nextRank === 1) player.turretCooldown = 0.05;
      break;
    case 'spring_mortar':
      if (nextRank === 1) player.springMortarCooldown = 0.05;
      break;
    case 'toy_minefield':
      if (nextRank === 1) player.mineCooldown = 0.05;
      break;
    case 'static_coil':
      if (nextRank === 1) player.staticCoilCooldown = 0.05;
      break;
    case 'ricochet_disc':
      if (nextRank === 1) player.discCooldown = 0.05;
      break;
    case 'recon_drone':
      if (nextRank === 1) player.droneCooldown = 0.05;
      break;
    case 'confetti_flak':
      if (nextRank === 1) player.flakCooldown = 0.05;
      break;
    case 'reactive_plating':
      player.maxHp += 15;
      player.hp = Math.min(player.maxHp, player.hp + Math.round(player.maxHp * 0.2));
      break;
    case 'combat_boots':
    case 'radar_magnet':
    case 'capacitor_coil':
    case 'gyro_stabilizer':
    case 'targeting_optics':
    case 'ammo_crate':
    case 'blast_fuse':
    case 'overclock_chip':
    case 'rubber_bumper':
    case 'wing_battery':
    case 'brass_powder':
      recomputePassiveStats(player);
      break;
  }
}
