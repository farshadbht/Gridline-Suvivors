import {
  BeamKind,
  BeamSegment,
  DamageNumber,
  Enemy,
  EnemyKind,
  FireZone,
  Missile,
  MissileKind,
  Particle,
  ParticleKind,
  Pickup,
  PickupKind,
  SentryTurret,
  SupplyCrate,
  XpGem,
} from './types';

/**
 * Zero-GC fixed-capacity object pool using swap-with-last active compaction.
 * All objects are pre-allocated once at engine startup.
 */
export class ObjectPool<T> {
  public readonly items: T[];
  public activeCount = 0;

  constructor(capacity: number, factory: () => T) {
    this.items = new Array<T>(capacity);
    for (let i = 0; i < capacity; i++) {
      this.items[i] = factory();
    }
  }

  public acquire(): T | null {
    if (this.activeCount >= this.items.length) {
      return null;
    }
    const item = this.items[this.activeCount];
    this.activeCount++;
    return item;
  }

  public release(index: number): void {
    const last = this.activeCount - 1;
    if (index < 0 || index > last) {
      return;
    }
    if (index !== last) {
      const temp = this.items[index];
      this.items[index] = this.items[last];
      this.items[last] = temp;
    }
    this.activeCount = last;
  }

  public clear(): void {
    this.activeCount = 0;
  }
}

export function createEnemyPool(capacity = 260): ObjectPool<Enemy> {
  return new ObjectPool<Enemy>(capacity, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    radius: 16,
    hp: 20,
    maxHp: 20,
    speed: 95,
    damage: 12,
    xpValue: 5,
    kind: EnemyKind.TROOPER,
    hitFlash: 0,
    orbHitTimer: 0,
    stunTimer: 0,
    wobblePhase: 0,
    rotorPhase: 0,
    facingAngle: 0,
    bossState: 0,
    bossTimer: 0,
    bossOrbitAngle: 0,
    laneX1: 0,
    laneY1: 0,
    laneX2: 0,
    laneY2: 0,
    bombTimer: 0,
    bossType: 2,
    bossPhase: 1,
    bossTelegraphRadius: 0,
    bossMaxTimer: 0,
    eliteTimer: 0,
    elitePhase: 0,
    strafeSign: 1,
    shieldFlash: 0,
  }));
}

export function createMissilePool(capacity = 420): ObjectPool<Missile> {
  return new ObjectPool<Missile>(capacity, () => ({
    x: 0,
    y: 0,
    prevX: 0,
    prevY: 0,
    vx: 0,
    vy: 0,
    radius: 6,
    damage: 14,
    life: 0,
    maxLife: 1.4,
    pierce: 0,
    bouncesLeft: 0,
    canSplit: false,
    trailTimer: 0,
    kind: MissileKind.HOMING,
    isEvolved: false,
    leavesFireZone: false,
    startX: 0,
    startY: 0,
    targetX: 0,
    targetY: 0,
    splashRadius: 0,
    arcProgress: 0,
    smokeTimer: 0,
  }));
}

export function createBeamPool(capacity = 160): ObjectPool<BeamSegment> {
  return new ObjectPool<BeamSegment>(capacity, () => ({
    x1: 0,
    y1: 0,
    x2: 0,
    y2: 0,
    life: 0,
    maxLife: 0.2,
    width: 3,
    damage: 0,
    tickTimer: 0,
    color: '#38BDF8',
    kind: BeamKind.LIGHTNING,
    seed: 0,
  }));
}

export function createTurretPool(capacity = 16): ObjectPool<SentryTurret> {
  return new ObjectPool<SentryTurret>(capacity, () => ({
    x: 0,
    y: 0,
    aimAngle: 0,
    life: 0,
    maxLife: 10,
    fireTimer: 0,
    burstLeft: 0,
    burstTimer: 0,
    rocketTimer: 0,
    shieldTimer: 0,
    muzzleFlashTimer: 0,
    recoil: 0,
    range: 280,
    damage: 10,
    isEvolved: false,
    isUltimate: false,
    deployAnim: 0,
  }));
}

export function createParticlePool(capacity = 560): ObjectPool<Particle> {
  return new ObjectPool<Particle>(capacity, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 4,
    life: 0,
    maxLife: 0.4,
    color: '#38BDF8',
    kind: ParticleKind.SPARK,
  }));
}

export function createDamageNumberPool(capacity = 25): ObjectPool<DamageNumber> {
  return new ObjectPool<DamageNumber>(capacity, () => ({
    x: 0,
    y: 0,
    vy: -36,
    value: 0,
    life: 0,
    maxLife: 0.55,
    color: '#F8FAFC',
  }));
}

export function createXpGemPool(capacity = 360): ObjectPool<XpGem> {
  return new ObjectPool<XpGem>(capacity, () => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    value: 5,
    radius: 7,
    tier: 0,
    magnetized: false,
    bobPhase: 0,
  }));
}

export function createCratePool(capacity = 10): ObjectPool<SupplyCrate> {
  return new ObjectPool<SupplyCrate>(capacity, () => ({
    x: 0,
    y: 0,
    radius: 20,
    hp: 40,
    maxHp: 40,
    hitFlash: 0,
    orbHitTimer: 0,
  }));
}

export function createPickupPool(capacity = 24): ObjectPool<Pickup> {
  return new ObjectPool<Pickup>(capacity, () => ({
    x: 0,
    y: 0,
    radius: 14,
    kind: PickupKind.MEDKIT,
    bobPhase: 0,
  }));
}

export function createFireZonePool(capacity = 36): ObjectPool<FireZone> {
  return new ObjectPool<FireZone>(capacity, () => ({
    x: 0,
    y: 0,
    radius: 62,
    damage: 14,
    life: 0,
    maxLife: 3.0,
    tickTimer: 0,
  }));
}
