import { soundEngine } from './audio';
import { CHARACTERS } from './characters';
import {
  createDamageNumberPool,
  createEnemyPool,
  createMissilePool,
  createParticlePool,
  createXpGemPool,
  ObjectPool,
} from './pools';
import { renderFrame } from './renderer';
import { ThemeConfig, ThemeId, THEMES } from './themes';
import {
  CharacterId,
  DamageNumber,
  Enemy,
  EnemyKind,
  GameState,
  HudSnapshot,
  JoystickState,
  Missile,
  MissileKind,
  Particle,
  ParticleKind,
  PlayerState,
  UpgradeId,
  UpgradeOption,
  XpGem,
} from './types';
import {
  applyUpgradeToPlayer,
  getEmpStats,
  getMissileStats,
  getMortarStats,
  getOrbStats,
  pickUpgradeOptions,
} from './upgrades';

const MATCH_DURATION_SEC = 300;
const MAX_DPR = 1.5;

export class SurvivalEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHudChange: (hud: HudSnapshot) => void;

  private rafId = 0;
  private lastTimestamp = 0;
  private running = false;

  private viewWidth = 800;
  private viewHeight = 450;

  private theme: ThemeConfig = THEMES.desert;
  private selectedCharacterId: CharacterId = 'supreme_leader';

  private gameState: GameState = 'TITLE';
  private pausedBeforePortrait = false;
  private timeRemaining = MATCH_DURATION_SEC;
  private spawnTimer = 0.6;
  private droneTimer = 4.5;
  private juggTimer = 8.0;
  private boss230Spawned = false;
  private boss430Spawned = false;
  private nextEnemyUid = 1;

  private camX = 0;
  private camY = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;

  private readonly player: PlayerState;
  private readonly joystick: JoystickState;
  private readonly keys = {
    up: false,
    down: false,
    left: false,
    right: false,
  };

  private readonly enemies: ObjectPool<Enemy>;
  private readonly missiles: ObjectPool<Missile>;
  private readonly particles: ObjectPool<Particle>;
  private readonly damageNumbers: ObjectPool<DamageNumber>;
  private readonly gems: ObjectPool<XpGem>;

  private readonly enemyUids: Int32Array;
  private readonly missileHit1: Int32Array;
  private readonly missileHit2: Int32Array;
  private readonly missileHit3: Int32Array;

  private upgradeChoices: UpgradeOption[] = [];

  private lastHudState: GameState = 'TITLE';
  private lastHudChar: CharacterId = 'supreme_leader';
  private lastHudSec = -1;
  private lastHudHp = -1;
  private lastHudMaxHp = -1;
  private lastHudXp = -1;
  private lastHudLevel = -1;
  private lastHudKills = -1;

  constructor(canvas: HTMLCanvasElement, onHudChange: (hud: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false });
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.onHudChange = onHudChange;

    this.enemies = createEnemyPool(260);
    this.missiles = createMissilePool(240);
    this.particles = createParticlePool(520);
    this.damageNumbers = createDamageNumberPool(25);
    this.gems = createXpGemPool(360);

    this.enemyUids = new Int32Array(260);
    this.missileHit1 = new Int32Array(240);
    this.missileHit2 = new Int32Array(240);
    this.missileHit3 = new Int32Array(240);

    this.player = this.createPlayerForCharacter(this.selectedCharacterId);
    this.joystick = {
      active: false,
      pointerId: -1,
      originX: 0,
      originY: 0,
      currentX: 0,
      currentY: 0,
      dx: 0,
      dy: 0,
      maxRadius: 56,
    };

    this.resize();
    this.attachEvents();
    this.emitHud(true);
  }

  private createPlayerForCharacter(charId: CharacterId): PlayerState {
    const cfg = CHARACTERS[charId];
    return {
      characterId: cfg.id,
      weaponKind: cfg.weaponKind,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      radius: 17,
      aimAngle: 0,
      hp: cfg.stats.maxHp,
      maxHp: cfg.stats.maxHp,
      xp: 0,
      xpToNext: 25,
      level: 1,
      baseSpeed: cfg.stats.speed,
      speed: cfg.stats.speed,
      basePickupRadius: cfg.stats.pickupRadius,
      pickupRadius: cfg.stats.pickupRadius,
      armorMultiplier: cfg.stats.armorMultiplier,
      cooldownMultiplier: cfg.stats.cooldownMultiplier,
      projectileSpeedMultiplier: cfg.stats.projectileSpeedMultiplier,
      missileCooldown: 0.15,
      mortarCooldown: 0.25,
      empCooldown: 0.4,
      orbitAngle: 0,
      orbitRadius: 76,
      orbSize: 11,
      ranks: {
        homing_missiles: cfg.weaponKind === 'homing_missile' ? 1 : 0,
        isotope_orbs: cfg.weaponKind === 'isotope_orb' ? 1 : 0,
        mortar_shells: cfg.weaponKind === 'mortar' ? 1 : 0,
        emp_pulse: 0,
        combat_boots: 0,
        radar_magnet: 0,
        reactive_plating: 0,
      },
      invulnTimer: 0,
      walkPhase: 0,
      muzzleFlashTimer: 0,
      kills: 0,
      gemsCollected: 0,
    };
  }

  public setTheme(themeId: ThemeId): void {
    this.theme = THEMES[themeId];
  }

  public setCharacter(charId: CharacterId): void {
    this.selectedCharacterId = charId;
    if (this.gameState === 'TITLE') {
      const cx = this.player.x;
      const cy = this.player.y;
      const aim = this.player.aimAngle;
      Object.assign(this.player, this.createPlayerForCharacter(charId));
      this.player.x = cx;
      this.player.y = cy;
      this.player.aimAngle = aim;
      this.emitHud(true);
    }
  }

  public startLoop(): void {
    if (this.running) return;
    this.running = true;
    this.lastTimestamp = performance.now();
    this.rafId = requestAnimationFrame(this.loop);
  }

  public destroy(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    this.detachEvents();
  }

  public startNewGame(): void {
    soundEngine.unlock();
    this.enemies.clear();
    this.missiles.clear();
    this.particles.clear();
    this.damageNumbers.clear();
    this.gems.clear();

    const fresh = this.createPlayerForCharacter(this.selectedCharacterId);
    Object.assign(this.player, fresh);

    this.camX = 0;
    this.camY = 0;
    this.shakeTimer = 0;
    this.shakeIntensity = 0;
    this.timeRemaining = MATCH_DURATION_SEC;
    this.spawnTimer = 0.4;
    this.droneTimer = 3.0;
    this.juggTimer = 5.0;
    this.boss230Spawned = false;
    this.boss430Spawned = false;
    this.upgradeChoices = [];
    this.clearJoystick();

    this.gameState = 'PLAYING';
    this.pausedBeforePortrait = false;

    // Initial Rookie Trooper group
    this.spawnTrooperGroup(4);

    this.emitHud(true);
  }

  public togglePause(): void {
    if (this.gameState === 'PLAYING') {
      this.gameState = 'PAUSED';
      this.clearJoystick();
      this.emitHud(true);
    } else if (this.gameState === 'PAUSED') {
      this.gameState = 'PLAYING';
      this.lastTimestamp = performance.now();
      this.emitHud(true);
    }
  }

  public setPortraitLocked(isPortrait: boolean): void {
    if (isPortrait) {
      if (this.gameState === 'PLAYING') {
        this.pausedBeforePortrait = true;
        this.gameState = 'PAUSED';
        this.clearJoystick();
        this.emitHud(true);
      }
    } else if (this.pausedBeforePortrait) {
      this.pausedBeforePortrait = false;
      if (this.gameState === 'PAUSED') {
        this.gameState = 'PLAYING';
        this.lastTimestamp = performance.now();
        this.emitHud(true);
      }
    }
  }

  public selectUpgrade(upgradeId: UpgradeId): void {
    if (this.gameState !== 'LEVEL_UP') return;
    applyUpgradeToPlayer(this.player, upgradeId);
    this.upgradeChoices = [];
    this.gameState = 'PLAYING';
    this.lastTimestamp = performance.now();
    this.emitHud(true);
  }

  public returnToTitle(): void {
    this.enemies.clear();
    this.missiles.clear();
    this.particles.clear();
    this.damageNumbers.clear();
    this.gems.clear();
    Object.assign(this.player, this.createPlayerForCharacter(this.selectedCharacterId));
    this.clearJoystick();
    this.shakeTimer = 0;
    this.timeRemaining = MATCH_DURATION_SEC;
    this.gameState = 'TITLE';
    this.emitHud(true);
  }

  public resize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);

    this.viewWidth = w;
    this.viewHeight = h;

    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  private clearJoystick(): void {
    this.joystick.active = false;
    this.joystick.pointerId = -1;
    this.joystick.dx = 0;
    this.joystick.dy = 0;
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.gameState !== 'PLAYING') return;
    if (this.joystick.active) return;

    soundEngine.unlock();
    this.joystick.active = true;
    this.joystick.pointerId = e.pointerId;
    this.joystick.originX = e.clientX;
    this.joystick.originY = e.clientY;
    this.joystick.currentX = e.clientX;
    this.joystick.currentY = e.clientY;
    this.joystick.dx = 0;
    this.joystick.dy = 0;

    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.joystick.active || e.pointerId !== this.joystick.pointerId) return;

    const rawDx = e.clientX - this.joystick.originX;
    const rawDy = e.clientY - this.joystick.originY;
    const dist = Math.hypot(rawDx, rawDy);
    const maxR = this.joystick.maxRadius;

    if (dist > maxR && dist > 0) {
      const scale = maxR / dist;
      this.joystick.currentX = this.joystick.originX + rawDx * scale;
      this.joystick.currentY = this.joystick.originY + rawDy * scale;
    } else {
      this.joystick.currentX = e.clientX;
      this.joystick.currentY = e.clientY;
    }

    if (dist < 4) {
      this.joystick.dx = 0;
      this.joystick.dy = 0;
    } else {
      const clampedMag = Math.min(dist, maxR) / maxR;
      this.joystick.dx = (rawDx / dist) * clampedMag;
      this.joystick.dy = (rawDy / dist) * clampedMag;
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (!this.joystick.active || e.pointerId !== this.joystick.pointerId) return;
    this.clearJoystick();
    try {
      this.canvas.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.up = true;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.down = true;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.left = true;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.right = true;
        break;
      case 'Escape':
      case 'KeyP':
        if (this.gameState === 'PLAYING' || this.gameState === 'PAUSED') {
          this.togglePause();
        }
        break;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    switch (e.code) {
      case 'KeyW':
      case 'ArrowUp':
        this.keys.up = false;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.down = false;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.left = false;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.right = false;
        break;
    }
  };

  private handleBlur = (): void => {
    this.keys.up = false;
    this.keys.down = false;
    this.keys.left = false;
    this.keys.right = false;
    this.clearJoystick();
  };

  private attachEvents(): void {
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerup', this.handlePointerUp);
    this.canvas.addEventListener('pointercancel', this.handlePointerUp);
  }

  private detachEvents(): void {
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerup', this.handlePointerUp);
    this.canvas.removeEventListener('pointercancel', this.handlePointerUp);
  }

  private loop = (now: number): void => {
    if (!this.running) return;
    const rawDt = (now - this.lastTimestamp) * 0.001;
    this.lastTimestamp = now;
    const dt = rawDt > 0.05 ? 0.05 : rawDt < 0 ? 0 : rawDt;

    if (this.gameState === 'TITLE') {
      this.camX += 26 * dt;
      this.camY += 14 * dt;
      this.player.x = this.camX;
      this.player.y = this.camY;
      this.player.aimAngle += 0.65 * dt;
      this.player.orbitAngle += 2.4 * dt;
    } else if (this.gameState === 'PLAYING') {
      this.update(dt);
    }

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0 && this.gameState === 'PLAYING') {
      const mag = this.shakeIntensity * (this.shakeTimer / 0.38);
      shakeX = (Math.random() - 0.5) * 2 * mag;
      shakeY = (Math.random() - 0.5) * 2 * mag;
    }

    renderFrame({
      ctx: this.ctx,
      width: this.viewWidth,
      height: this.viewHeight,
      camX: this.camX,
      camY: this.camY,
      shakeX,
      shakeY,
      theme: this.theme,
      player: this.player,
      enemies: this.enemies,
      missiles: this.missiles,
      particles: this.particles,
      damageNumbers: this.damageNumbers,
      gems: this.gems,
      joystick: this.joystick,
    });

    this.rafId = requestAnimationFrame(this.loop);
  };

  private update(dt: number): void {
    const p = this.player;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    this.timeRemaining -= dt;
    if (this.timeRemaining <= 0) {
      this.timeRemaining = 0;
      this.gameState = 'VICTORY';
      this.clearJoystick();
      this.emitHud(true);
      return;
    }

    // Player movement
    let moveX = this.joystick.dx;
    let moveY = this.joystick.dy;

    let kx = 0;
    let ky = 0;
    if (this.keys.left) kx -= 1;
    if (this.keys.right) kx += 1;
    if (this.keys.up) ky -= 1;
    if (this.keys.down) ky += 1;

    if (kx !== 0 || ky !== 0) {
      const kLen = Math.hypot(kx, ky);
      moveX += kx / kLen;
      moveY += ky / kLen;
    }

    const mag = Math.hypot(moveX, moveY);
    if (mag > 1) {
      moveX /= mag;
      moveY /= mag;
    }

    p.vx = moveX * p.speed;
    p.vy = moveY * p.speed;
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    if (mag > 0.05) {
      p.walkPhase += dt * 13;
    }

    this.camX = p.x;
    this.camY = p.y;

    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.muzzleFlashTimer > 0) p.muzzleFlashTimer = Math.max(0, p.muzzleFlashTimer - dt);

    // 5-Minute Wave Director
    this.updateWaveDirector(dt);

    // Character facing angle
    const nearestIdx = this.findNearestEnemyIndex(p.x, p.y, 520);
    if (nearestIdx !== -1) {
      const target = this.enemies.items[nearestIdx];
      p.aimAngle = Math.atan2(target.y - p.y, target.x - p.x);
    } else if (mag > 0.1) {
      p.aimAngle = Math.atan2(moveY, moveX);
    }

    // 1. Homing Micro-Missiles
    if (p.ranks.homing_missiles > 0) {
      p.missileCooldown -= dt;
      if (p.missileCooldown <= 0 && nearestIdx !== -1) {
        const stats = getMissileStats(p.ranks.homing_missiles);
        this.fireHomingVolley(p.aimAngle, stats.count, stats.damage);
        p.missileCooldown = stats.interval * p.cooldownMultiplier;
      }
    }

    // 2. Orbiting Isotope Orbs
    if (p.ranks.isotope_orbs > 0) {
      const stats = getOrbStats(p.ranks.isotope_orbs);
      p.orbitAngle += stats.spinSpeed * dt;
      this.updateIsotopeOrbs(stats.count, stats.damage, stats.knockback);
    }

    // 3. Tactical Mortar Shells
    if (p.ranks.mortar_shells > 0) {
      p.mortarCooldown -= dt;
      if (p.mortarCooldown <= 0) {
        const stats = getMortarStats(p.ranks.mortar_shells);
        this.fireMortarVolley(stats.count, stats.splashRadius, stats.damage);
        p.mortarCooldown = stats.interval * p.cooldownMultiplier;
      }
    }

    // 4. EMP Shockwave Pulse
    if (p.ranks.emp_pulse > 0) {
      p.empCooldown -= dt;
      if (p.empCooldown <= 0) {
        const stats = getEmpStats(p.ranks.emp_pulse);
        this.triggerEmpPulse(stats.radius, stats.damage, stats.stunDuration);
        p.empCooldown = stats.interval * p.cooldownMultiplier;
      }
    }

    this.updateMissiles(dt);
    this.updateEnemies(dt);
    this.updateGems(dt);
    this.updateParticles(dt);
    this.updateDamageNumbers(dt);

    this.emitHud(false);
  }

  private updateWaveDirector(dt: number): void {
    const elapsed = MATCH_DURATION_SEC - this.timeRemaining;
    const progress = elapsed / MATCH_DURATION_SEC;

    // Boss 1 at 2:30 (150s elapsed)
    if (!this.boss230Spawned && elapsed >= 150) {
      this.boss230Spawned = true;
      this.spawnBossJet(1);
    }

    // Boss 2 at 4:30 (270s elapsed)
    if (!this.boss430Spawned && elapsed >= 270) {
      this.boss430Spawned = true;
      this.spawnBossJet(2);
    }

    // 0:00+: Rookie Troopers spawn in groups
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const groupInterval = Math.max(1.05, 2.35 - progress * 1.25);
      this.spawnTimer = groupInterval;
      const groupSize = elapsed > 180 ? 5 : elapsed > 90 ? 4 : 3;
      this.spawnTrooperGroup(groupSize);
    }

    // 1:00+: Recon Drones rush in diagonal lines
    if (elapsed >= 60) {
      this.droneTimer -= dt;
      if (this.droneTimer <= 0) {
        this.droneTimer = Math.max(2.1, 4.2 - progress * 1.8);
        const lineCount = elapsed > 190 ? 4 : 3;
        this.spawnDroneDiagonalSquad(lineCount);
      }
    }

    // 2:00+: Heavy Juggernauts
    if (elapsed >= 120) {
      this.juggTimer -= dt;
      if (this.juggTimer <= 0) {
        this.juggTimer = Math.max(3.6, 6.8 - progress * 2.6);
        const count = elapsed > 210 ? 2 : 1;
        for (let i = 0; i < count; i++) {
          this.spawnJuggernaut();
        }
      }
    }
  }

  private getPerimeterPos(angle: number): { x: number; y: number } {
    const halfW = this.viewWidth * 0.5 + 56;
    const halfH = this.viewHeight * 0.5 + 56;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const dist = Math.max(Math.hypot(halfW * cos, halfH * sin), 320);
    return {
      x: this.player.x + cos * dist,
      y: this.player.y + sin * dist,
    };
  }

  private spawnTrooperGroup(groupSize: number): void {
    const elapsed = MATCH_DURATION_SEC - this.timeRemaining;
    const hpScale = 1 + (elapsed / MATCH_DURATION_SEC) * 1.4;
    const baseAngle = Math.random() * Math.PI * 2;
    const anchor = this.getPerimeterPos(baseAngle);

    for (let i = 0; i < groupSize; i++) {
      if (this.enemies.activeCount >= this.enemies.items.length) break;
      const idx = this.enemies.activeCount;
      const e = this.enemies.acquire();
      if (!e) break;

      const offsetAngle = (i / groupSize) * Math.PI * 2;
      const clusterR = i === 0 ? 0 : 28 + Math.random() * 18;
      e.x = anchor.x + Math.cos(offsetAngle) * clusterR;
      e.y = anchor.y + Math.sin(offsetAngle) * clusterR;
      e.vx = 0;
      e.vy = 0;
      e.kind = EnemyKind.TROOPER;
      e.radius = 15;
      e.maxHp = Math.round(22 * hpScale);
      e.hp = e.maxHp;
      e.speed = 82 + Math.min(24, elapsed * 0.08);
      e.damage = 12;
      e.xpValue = 5;
      e.hitFlash = 0;
      e.orbHitTimer = 0;
      e.stunTimer = 0;
      e.wobblePhase = Math.random() * Math.PI * 2;
      e.rotorPhase = 0;
      e.facingAngle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
      e.bossState = 0;

      this.enemyUids[idx] = this.nextEnemyUid++;
    }
  }

  private spawnDroneDiagonalSquad(count: number): void {
    const elapsed = MATCH_DURATION_SEC - this.timeRemaining;
    const hpScale = 1 + (elapsed / MATCH_DURATION_SEC) * 1.1;

    // Pick one of 4 diagonal corners so drones streak cleanly across the screen
    const cornerIndex = Math.floor(Math.random() * 4);
    const diagAngle = (cornerIndex * Math.PI) / 2 + Math.PI / 4; // 45, 135, 225, 315 deg
    const anchor = this.getPerimeterPos(diagAngle);

    // Diagonal rush vector heading across the player's arena
    const targetX = this.player.x + (Math.random() - 0.5) * 90;
    const targetY = this.player.y + (Math.random() - 0.5) * 90;
    const rushAngle = Math.atan2(targetY - anchor.y, targetX - anchor.x);
    const perpX = -Math.sin(rushAngle);
    const perpY = Math.cos(rushAngle);
    const droneSpeed = 178 + Math.min(42, elapsed * 0.14);

    for (let i = 0; i < count; i++) {
      if (this.enemies.activeCount >= this.enemies.items.length) break;
      const idx = this.enemies.activeCount;
      const e = this.enemies.acquire();
      if (!e) break;

      const laneOffset = (i - (count - 1) * 0.5) * 38;
      e.x = anchor.x + perpX * laneOffset;
      e.y = anchor.y + perpY * laneOffset;
      e.vx = Math.cos(rushAngle) * droneSpeed;
      e.vy = Math.sin(rushAngle) * droneSpeed;
      e.kind = EnemyKind.DRONE;
      e.radius = 13;
      e.maxHp = Math.round(13 * hpScale);
      e.hp = e.maxHp;
      e.speed = droneSpeed;
      e.damage = 10;
      e.xpValue = 8;
      e.hitFlash = 0;
      e.orbHitTimer = 0;
      e.stunTimer = 0;
      e.wobblePhase = 0;
      e.rotorPhase = Math.random() * Math.PI * 2;
      e.facingAngle = rushAngle;
      e.bossState = 0;

      this.enemyUids[idx] = this.nextEnemyUid++;
    }
  }

  private spawnJuggernaut(): void {
    if (this.enemies.activeCount >= this.enemies.items.length) return;
    const idx = this.enemies.activeCount;
    const e = this.enemies.acquire();
    if (!e) return;

    const elapsed = MATCH_DURATION_SEC - this.timeRemaining;
    const hpScale = 1 + (elapsed / MATCH_DURATION_SEC) * 1.45;
    const pos = this.getPerimeterPos(Math.random() * Math.PI * 2);

    e.x = pos.x;
    e.y = pos.y;
    e.vx = 0;
    e.vy = 0;
    e.kind = EnemyKind.JUGGERNAUT;
    e.radius = 23;
    e.maxHp = Math.round(85 * hpScale);
    e.hp = e.maxHp;
    e.speed = 62 + Math.min(16, elapsed * 0.05);
    e.damage = 22;
    e.xpValue = 25;
    e.hitFlash = 0;
    e.orbHitTimer = 0;
    e.stunTimer = 0;
    e.wobblePhase = Math.random() * Math.PI * 2;
    e.rotorPhase = 0;
    e.facingAngle = Math.atan2(this.player.y - e.y, this.player.x - e.x);
    e.bossState = 0;

    this.enemyUids[idx] = this.nextEnemyUid++;
  }

  private spawnBossJet(tier: number): void {
    if (this.enemies.activeCount >= this.enemies.items.length) return;
    const idx = this.enemies.activeCount;
    const e = this.enemies.acquire();
    if (!e) return;

    const orbitAngle = Math.random() * Math.PI * 2;
    const orbitR = 220;

    e.x = this.player.x + Math.cos(orbitAngle) * orbitR;
    e.y = this.player.y + Math.sin(orbitAngle) * orbitR;
    e.vx = 0;
    e.vy = 0;
    e.kind = EnemyKind.BOSS_JET;
    e.radius = 32;
    e.maxHp = tier === 2 ? 950 : 520;
    e.hp = e.maxHp;
    e.speed = 190;
    e.damage = 24;
    e.xpValue = 90;
    e.hitFlash = 0;
    e.orbHitTimer = 0;
    e.stunTimer = 0;
    e.wobblePhase = 0;
    e.rotorPhase = 0;
    e.facingAngle = orbitAngle + Math.PI * 0.5;
    e.bossState = 0; // Start circling arena
    e.bossTimer = 3.8;
    e.bossOrbitAngle = orbitAngle;
    e.laneX1 = 0;
    e.laneY1 = 0;
    e.laneX2 = 0;
    e.laneY2 = 0;
    e.bombTimer = 0;

    this.enemyUids[idx] = this.nextEnemyUid++;
    this.spawnRing(e.x, e.y, '#EF4444', 70);
  }

  private releaseEnemyAt(index: number): void {
    const last = this.enemies.activeCount - 1;
    if (index !== last) {
      this.enemyUids[index] = this.enemyUids[last];
    }
    this.enemies.release(index);
  }

  private findNearestEnemyIndex(x: number, y: number, maxRange: number): number {
    let bestIdx = -1;
    let bestDistSq = maxRange * maxRange;
    const count = this.enemies.activeCount;
    const items = this.enemies.items;

    for (let i = 0; i < count; i++) {
      const e = items[i];
      const dx = e.x - x;
      const dy = e.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  private fireHomingVolley(baseAngle: number, count: number, damage: number): void {
    const p = this.player;
    const spreadStep = 0.24;
    const startAngle = baseAngle - ((count - 1) * spreadStep) * 0.5;
    const speed = 430 * p.projectileSpeedMultiplier;

    for (let i = 0; i < count; i++) {
      const mIdx = this.missiles.activeCount;
      const m = this.missiles.acquire();
      if (!m) break;

      const angle = startAngle + i * spreadStep;
      const muzzleX = p.x + Math.cos(angle) * (p.radius + 6);
      const muzzleY = p.y + Math.sin(angle) * (p.radius + 6);

      m.kind = MissileKind.HOMING;
      m.x = muzzleX;
      m.y = muzzleY;
      m.prevX = muzzleX;
      m.prevY = muzzleY;
      m.vx = Math.cos(angle) * speed;
      m.vy = Math.sin(angle) * speed;
      m.radius = 6;
      m.damage = damage;
      m.maxLife = 1.65;
      m.life = m.maxLife;
      m.pierce = 0;
      m.smokeTimer = 0.02;

      this.missileHit1[mIdx] = 0;
      this.missileHit2[mIdx] = 0;
      this.missileHit3[mIdx] = 0;
    }

    p.muzzleFlashTimer = 0.065;
    soundEngine.playShoot();
  }

  private fireMortarVolley(count: number, splashRadius: number, damage: number): void {
    const p = this.player;

    for (let i = 0; i < count; i++) {
      const mIdx = this.missiles.activeCount;
      const m = this.missiles.acquire();
      if (!m) break;

      const angle = Math.random() * Math.PI * 2;
      const dist = 85 + Math.random() * 155;
      const tx = p.x + Math.cos(angle) * dist;
      const ty = p.y + Math.sin(angle) * dist;

      const speed = 340 * p.projectileSpeedMultiplier;
      const flightTime = Math.max(0.4, Math.min(0.75, dist / speed));

      m.kind = MissileKind.MORTAR;
      m.startX = p.x;
      m.startY = p.y;
      m.x = p.x;
      m.y = p.y;
      m.prevX = p.x;
      m.prevY = p.y;
      m.targetX = tx;
      m.targetY = ty;
      m.vx = 0;
      m.vy = 0;
      m.radius = 7.5;
      m.damage = damage;
      m.maxLife = flightTime;
      m.life = flightTime;
      m.splashRadius = splashRadius;
      m.arcProgress = 0;
      m.pierce = 0;
      m.smokeTimer = 0;

      this.missileHit1[mIdx] = 0;
      this.missileHit2[mIdx] = 0;
      this.missileHit3[mIdx] = 0;
    }

    p.muzzleFlashTimer = 0.08;
    soundEngine.playShoot();
  }

  private triggerEmpPulse(radius: number, damage: number, stunDuration: number): void {
    const p = this.player;
    this.spawnEmpRing(p.x, p.y, radius);
    soundEngine.playEmpPulse();

    for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
      const e = this.enemies.items[j];
      const dx = e.x - p.x;
      const dy = e.y - p.y;
      const hitR = radius + e.radius;
      if (dx * dx + dy * dy <= hitR * hitR) {
        this.damageEnemyAt(j, damage, '#38BDF8');
        if (j < this.enemies.activeCount && this.enemies.items[j] === e) {
          e.stunTimer = Math.max(
            e.stunTimer,
            e.kind === EnemyKind.BOSS_JET ? stunDuration * 0.25 : stunDuration
          );
        }
      }
    }
  }

  private updateIsotopeOrbs(count: number, damage: number, knockback: number): void {
    const p = this.player;
    const step = (Math.PI * 2) / count;

    for (let k = 0; k < count; k++) {
      const a = p.orbitAngle + k * step;
      const ox = p.x + Math.cos(a) * p.orbitRadius;
      const oy = p.y + Math.sin(a) * p.orbitRadius;

      for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
        const e = this.enemies.items[j];
        if (e.orbHitTimer > 0) continue;

        const dx = e.x - ox;
        const dy = e.y - oy;
        const hitR = e.radius + p.orbSize;
        if (dx * dx + dy * dy <= hitR * hitR) {
          e.orbHitTimer = 0.3;

          if (e.kind !== EnemyKind.BOSS_JET) {
            const pdx = e.x - p.x;
            const pdy = e.y - p.y;
            const pd = Math.hypot(pdx, pdy) || 1;
            e.x += (pdx / pd) * knockback;
            e.y += (pdy / pd) * knockback;
          }

          this.spawnHitSparks(e.x, e.y, '#4ADE80', 4);
          soundEngine.playOrbZap();
          this.damageEnemyAt(j, damage, '#4ADE80');
        }
      }
    }
  }

  private damageEnemyAt(index: number, amount: number, numberColor: string): void {
    const e = this.enemies.items[index];
    e.hp -= amount;
    e.hitFlash = 0.08;
    this.spawnDamageNumber(e.x, e.y - e.radius - 6, amount, numberColor);

    if (e.hp <= 0) {
      this.defeatEnemy(index);
    }
  }

  private releaseMissileAt(index: number): void {
    const last = this.missiles.activeCount - 1;
    if (index !== last) {
      this.missileHit1[index] = this.missileHit1[last];
      this.missileHit2[index] = this.missileHit2[last];
      this.missileHit3[index] = this.missileHit3[last];
    }
    this.missiles.release(index);
  }

  private updateMissiles(dt: number): void {
    for (let i = this.missiles.activeCount - 1; i >= 0; i--) {
      const m = this.missiles.items[i];
      m.prevX = m.x;
      m.prevY = m.y;

      if (m.kind === MissileKind.MORTAR) {
        m.life -= dt;
        const progress = Math.min(1, 1 - m.life / m.maxLife);
        m.arcProgress = progress;
        const groundX = m.startX + (m.targetX - m.startX) * progress;
        const groundY = m.startY + (m.targetY - m.startY) * progress;
        const lift = Math.sin(progress * Math.PI) * 56;
        m.x = groundX;
        m.y = groundY - lift;

        if (m.life <= 0) {
          this.detonateMortar(m.targetX, m.targetY, m.splashRadius, m.damage);
          this.releaseMissileAt(i);
        }
        continue;
      }

      const targetIdx = this.findNearestEnemyIndex(m.x, m.y, 280);
      if (targetIdx !== -1) {
        const target = this.enemies.items[targetIdx];
        const desiredAngle = Math.atan2(target.y - m.y, target.x - m.x);
        const curAngle = Math.atan2(m.vy, m.vx);
        let diff = desiredAngle - curAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        const maxTurn = 5.4 * dt;
        const turn = diff > maxTurn ? maxTurn : diff < -maxTurn ? -maxTurn : diff;
        const speed = Math.hypot(m.vx, m.vy);
        const nextAngle = curAngle + turn;
        m.vx = Math.cos(nextAngle) * speed;
        m.vy = Math.sin(nextAngle) * speed;
      }

      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.life -= dt;

      m.smokeTimer -= dt;
      if (m.smokeTimer <= 0) {
        m.smokeTimer = 0.045;
        this.spawnSmokePuff(m.x, m.y);
      }

      if (m.life <= 0) {
        this.releaseMissileAt(i);
        continue;
      }

      let consumed = false;
      for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
        const e = this.enemies.items[j];
        const eUid = this.enemyUids[j];

        if (
          this.missileHit1[i] === eUid ||
          this.missileHit2[i] === eUid ||
          this.missileHit3[i] === eUid
        ) {
          continue;
        }

        const dx = e.x - m.x;
        const dy = e.y - m.y;
        const hitR = e.radius + m.radius;
        if (dx * dx + dy * dy <= hitR * hitR) {
          if (this.missileHit1[i] === 0) this.missileHit1[i] = eUid;
          else if (this.missileHit2[i] === 0) this.missileHit2[i] = eUid;
          else this.missileHit3[i] = eUid;

          if (e.kind !== EnemyKind.BOSS_JET) {
            const mLen = Math.hypot(m.vx, m.vy) || 1;
            e.x += (m.vx / mLen) * 5;
            e.y += (m.vy / mLen) * 5;
          }

          this.spawnHitSparks(m.x, m.y, this.theme.explosions.hitSpark, 3);
          this.damageEnemyAt(j, m.damage, '#F8FAFC');

          if (m.pierce > 0) {
            m.pierce--;
          } else {
            consumed = true;
            break;
          }
        }
      }

      if (consumed) {
        this.releaseMissileAt(i);
      }
    }
  }

  private detonateMortar(bx: number, by: number, radius: number, damage: number): void {
    this.spawnRing(bx, by, this.theme.explosions.mortarRing, radius);
    this.spawnHitSparks(bx, by, this.theme.explosions.mortarCore, 10);
    soundEngine.playMortarBlast();

    for (let j = this.enemies.activeCount - 1; j >= 0; j--) {
      const e = this.enemies.items[j];
      const dx = e.x - bx;
      const dy = e.y - by;
      const blastR = radius + e.radius;
      if (dx * dx + dy * dy <= blastR * blastR) {
        if (e.kind !== EnemyKind.BOSS_JET) {
          const d = Math.hypot(dx, dy) || 1;
          e.x += (dx / d) * 11;
          e.y += (dy / d) * 11;
        }
        this.damageEnemyAt(j, damage, '#FDE047');
      }
    }
  }

  private defeatEnemy(index: number): void {
    const e = this.enemies.items[index];
    const ex = e.x;
    const ey = e.y;
    const kind = e.kind;
    const xpVal = e.xpValue;

    const exPalette = this.theme.explosions;
    if (kind === EnemyKind.BOSS_JET) {
      // Subtle screen shake + celebratory burst on Boss defeat
      this.shakeTimer = 0.38;
      this.shakeIntensity = 9;
      this.spawnHitSparks(ex, ey, exPalette.bossSpark, 24);
      this.spawnRing(ex, ey, '#EF4444', 95);
      soundEngine.playMortarBlast();

      // Drop 6 high-value Gold/Emerald XP gems
      for (let k = 0; k < 6; k++) {
        const g = this.gems.acquire();
        if (!g) break;
        const a = (k / 6) * Math.PI * 2;
        g.x = ex + Math.cos(a) * 18;
        g.y = ey + Math.sin(a) * 18;
        g.vx = Math.cos(a) * 75;
        g.vy = Math.sin(a) * 75;
        g.value = 15;
        g.tier = 2;
        g.radius = 8.5;
        g.magnetized = false;
        g.bobPhase = Math.random() * Math.PI * 2;
      }
    } else {
      const burstColor =
        kind === EnemyKind.JUGGERNAUT
          ? exPalette.juggernautSpark
          : kind === EnemyKind.DRONE
            ? exPalette.droneSpark
            : exPalette.trooperSpark;

      this.spawnHitSparks(ex, ey, burstColor, kind === EnemyKind.JUGGERNAUT ? 11 : 7);
      if (kind === EnemyKind.JUGGERNAUT) {
        this.spawnRing(ex, ey, exPalette.juggernautSpark, 36);
      }

      const g = this.gems.acquire();
      if (g) {
        g.x = ex;
        g.y = ey;
        g.vx = (Math.random() - 0.5) * 40;
        g.vy = (Math.random() - 0.5) * 40;
        g.value = xpVal;
        g.tier = kind === EnemyKind.JUGGERNAUT ? 2 : kind === EnemyKind.DRONE ? 1 : 0;
        g.radius = kind === EnemyKind.JUGGERNAUT ? 8.5 : 7;
        g.magnetized = false;
        g.bobPhase = Math.random() * Math.PI * 2;
      }
      soundEngine.playEnemyDefeat();
    }

    this.player.kills++;
    this.releaseEnemyAt(index);
  }

  private updateEnemies(dt: number): void {
    const p = this.player;

    for (let i = this.enemies.activeCount - 1; i >= 0; i--) {
      const e = this.enemies.items[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
      if (e.orbHitTimer > 0) e.orbHitTimer = Math.max(0, e.orbHitTimer - dt);

      if (e.kind === EnemyKind.BOSS_JET) {
        this.updateBossJet(e, dt);
        continue;
      }

      if (e.stunTimer > 0) {
        e.stunTimer = Math.max(0, e.stunTimer - dt);
        if (e.kind !== EnemyKind.DRONE) {
          e.vx = 0;
          e.vy = 0;
        }
        continue;
      }

      if (e.kind === EnemyKind.DRONE) {
        // Recon Drones spin rotors & rush in diagonal lines
        e.rotorPhase += dt * 26;
        e.x += e.vx * dt;
        e.y += e.vy * dt;

        // If drone streaks way past the arena, cleanly re-aim or recycle
        const dxP = p.x - e.x;
        const dyP = p.y - e.y;
        if (dxP * dxP + dyP * dyP > 780 * 780) {
          this.releaseEnemyAt(i);
          continue;
        }
      } else {
        // Troopers & Juggernauts chase player steadily
        e.wobblePhase += dt * (e.kind === EnemyKind.JUGGERNAUT ? 6 : 9);
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const distSq = dx * dx + dy * dy;

        if (distSq > 1) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          e.vx = nx * e.speed;
          e.vy = ny * e.speed;
          e.facingAngle = Math.atan2(ny, nx);
        } else {
          e.vx = 0;
          e.vy = 0;
        }
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      }

      // Player contact damage
      const cdx = p.x - e.x;
      const cdy = p.y - e.y;
      const touchDist = p.radius + e.radius - 3;
      if (cdx * cdx + cdy * cdy < touchDist * touchDist && p.invulnTimer <= 0) {
        this.applyPlayerDamage(e.damage);
        if (this.gameState === 'GAME_OVER') return;
      }
    }

    // Pairwise separation for ground units (skip Drones & flying Boss Jet)
    const count = this.enemies.activeCount;
    const items = this.enemies.items;
    for (let i = 0; i < count; i++) {
      const a = items[i];
      if (a.kind === EnemyKind.BOSS_JET || a.kind === EnemyKind.DRONE) continue;
      for (let j = i + 1; j < count; j++) {
        const b = items[j];
        if (b.kind === EnemyKind.BOSS_JET || b.kind === EnemyKind.DRONE) continue;
        const sx = b.x - a.x;
        const sy = b.y - a.y;
        const minD = a.radius + b.radius;
        const dSq = sx * sx + sy * sy;
        if (dSq > 0.01 && dSq < minD * minD) {
          const d = Math.sqrt(dSq);
          const overlap = (minD - d) * 0.38;
          const nx = sx / d;
          const ny = sy / d;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;
        }
      }
    }
  }

  private updateBossJet(e: Enemy, dt: number): void {
    const p = this.player;
    const speedScale = e.stunTimer > 0 ? 0.5 : 1;
    if (e.stunTimer > 0) e.stunTimer = Math.max(0, e.stunTimer - dt);

    if (e.bossState === 0) {
      // Circle the arena around the player
      e.bossOrbitAngle += 1.25 * speedScale * dt;
      const orbitR = 215;
      const targetX = p.x + Math.cos(e.bossOrbitAngle) * orbitR;
      const targetY = p.y + Math.sin(e.bossOrbitAngle) * orbitR;

      const dx = targetX - e.x;
      const dy = targetY - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const move = Math.min(d, 260 * speedScale * dt);
      e.x += (dx / d) * move;
      e.y += (dy / d) * move;
      e.facingAngle = e.bossOrbitAngle + Math.PI * 0.5;

      e.bossTimer -= dt;
      if (e.bossTimer <= 0) {
        // Prepare red dashed airstrike lane passing across player
        const laneAngle = Math.atan2(p.y - e.y, p.x - e.x);
        const halfLen = 400;
        e.laneX1 = p.x - Math.cos(laneAngle) * halfLen;
        e.laneY1 = p.y - Math.sin(laneAngle) * halfLen;
        e.laneX2 = p.x + Math.cos(laneAngle) * halfLen;
        e.laneY2 = p.y + Math.sin(laneAngle) * halfLen;
        e.bossState = 1;
        e.bossTimer = 1.25;
      }
    } else if (e.bossState === 1) {
      // Telegraph red dashed airstrike lane & line up at start of lane
      const dx = e.laneX1 - e.x;
      const dy = e.laneY1 - e.y;
      const d = Math.hypot(dx, dy) || 1;
      const move = Math.min(d, 380 * dt);
      e.x += (dx / d) * move;
      e.y += (dy / d) * move;
      e.facingAngle = Math.atan2(e.laneY2 - e.laneY1, e.laneX2 - e.laneX1);

      e.bossTimer -= dt;
      if (e.bossTimer <= 0) {
        e.bossState = 2;
        e.bombTimer = 0.08;
      }
    } else {
      // Swoop across the telegraphed lane and drop bombs
      const dx = e.laneX2 - e.laneX1;
      const dy = e.laneY2 - e.laneY1;
      const len = Math.hypot(dx, dy) || 1;
      const nx = dx / len;
      const ny = dy / len;
      const swoopSpeed = 510 * speedScale;
      e.x += nx * swoopSpeed * dt;
      e.y += ny * swoopSpeed * dt;
      e.facingAngle = Math.atan2(ny, nx);

      e.bombTimer -= dt;
      if (e.bombTimer <= 0) {
        e.bombTimer = 0.16;
        this.detonateAirstrikeBomb(e.x, e.y);
      }

      // Check if jet completed the pass
      const prog = (e.x - e.laneX1) * nx + (e.y - e.laneY1) * ny;
      if (prog >= len) {
        e.bossState = 0;
        e.bossTimer = 3.6;
        e.bossOrbitAngle = Math.atan2(e.y - p.y, e.x - p.x);
      }
    }
  }

  private detonateAirstrikeBomb(bx: number, by: number): void {
    this.spawnRing(bx, by, '#EF4444', 44);
    this.spawnHitSparks(bx, by, '#FACC15', 6);
    soundEngine.playMortarBlast();

    const p = this.player;
    const dx = p.x - bx;
    const dy = p.y - by;
    const hitR = 40 + p.radius;
    if (dx * dx + dy * dy <= hitR * hitR && p.invulnTimer <= 0) {
      this.applyPlayerDamage(18);
    }
  }

  private applyPlayerDamage(rawDamage: number): void {
    const p = this.player;
    const mitigated = Math.max(1, Math.round(rawDamage * p.armorMultiplier));
    p.hp = Math.max(0, p.hp - mitigated);
    p.invulnTimer = 0.55;
    this.spawnHitSparks(p.x, p.y, '#EF4444', 8);
    soundEngine.playPlayerHit();

    if (p.hp <= 0) {
      this.gameState = 'GAME_OVER';
      this.clearJoystick();
      this.emitHud(true);
    }
  }

  private updateGems(dt: number): void {
    const p = this.player;
    const pickupSq = p.pickupRadius * p.pickupRadius;
    const collectR = p.radius + 10;
    const collectSq = collectR * collectR;

    for (let i = this.gems.activeCount - 1; i >= 0; i--) {
      const g = this.gems.items[i];
      g.bobPhase += dt * 5;

      if (!g.magnetized) {
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        g.vx *= 0.88;
        g.vy *= 0.88;
      }

      const dx = p.x - g.x;
      const dy = p.y - g.y;
      const dSq = dx * dx + dy * dy;

      if (!g.magnetized && dSq <= pickupSq) {
        g.magnetized = true;
      }

      if (g.magnetized) {
        const d = Math.sqrt(dSq) || 1;
        const pullSpeed = 480;
        g.x += (dx / d) * pullSpeed * dt;
        g.y += (dy / d) * pullSpeed * dt;
      }

      if (dSq <= collectSq) {
        p.xp += g.value;
        p.gemsCollected++;
        this.gems.release(i);
        soundEngine.playGemPickup(p.xp / p.xpToNext);

        if (p.xp >= p.xpToNext) {
          p.xp -= p.xpToNext;
          p.level++;
          p.xpToNext = Math.round(p.xpToNext * 1.32 + 15);
          this.spawnRing(p.x, p.y, '#38BDF8', 58);
          soundEngine.playLevelUp();

          this.upgradeChoices = pickUpgradeOptions(p.ranks, 3);
          this.gameState = 'LEVEL_UP';
          this.clearJoystick();
          this.emitHud(true);
          return;
        }
      }
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.activeCount - 1; i >= 0; i--) {
      const pt = this.particles.items[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.release(i);
        continue;
      }
      if (pt.kind === ParticleKind.SPARK) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.92;
        pt.vy *= 0.92;
      } else if (pt.kind === ParticleKind.SMOKE) {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }
    }
  }

  private updateDamageNumbers(dt: number): void {
    for (let i = this.damageNumbers.activeCount - 1; i >= 0; i--) {
      const dn = this.damageNumbers.items[i];
      dn.life -= dt;
      if (dn.life <= 0) {
        this.damageNumbers.release(i);
        continue;
      }
      dn.y += dn.vy * dt;
    }
  }

  private spawnDamageNumber(x: number, y: number, value: number, color: string): void {
    // Strictly cap at 25 floating damage numbers on screen at once
    if (this.damageNumbers.activeCount >= this.damageNumbers.items.length) {
      this.damageNumbers.release(0);
    }
    const dn = this.damageNumbers.acquire();
    if (!dn) return;
    dn.x = x + (Math.random() - 0.5) * 14;
    dn.y = y;
    dn.vy = -38;
    dn.value = Math.round(value);
    dn.maxLife = 0.55;
    dn.life = dn.maxLife;
    dn.color = color;
  }

  private spawnSmokePuff(x: number, y: number): void {
    const pt = this.particles.acquire();
    if (!pt) return;
    pt.x = x + (Math.random() - 0.5) * 4;
    pt.y = y + (Math.random() - 0.5) * 4;
    pt.vx = (Math.random() - 0.5) * 14;
    pt.vy = (Math.random() - 0.5) * 14;
    pt.size = 3.5 + Math.random() * 1.8;
    pt.maxLife = 0.24;
    pt.life = pt.maxLife;
    pt.color = '#E2E8F0';
    pt.kind = ParticleKind.SMOKE;
  }

  private spawnHitSparks(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const pt = this.particles.acquire();
      if (!pt) break;
      const angle = Math.random() * Math.PI * 2;
      const speed = 75 + Math.random() * 145;
      pt.x = x;
      pt.y = y;
      pt.vx = Math.cos(angle) * speed;
      pt.vy = Math.sin(angle) * speed;
      pt.size = 3.2 + Math.random() * 3.2;
      pt.maxLife = 0.22 + Math.random() * 0.16;
      pt.life = pt.maxLife;
      pt.color = color;
      pt.kind = ParticleKind.SPARK;
    }
  }

  private spawnRing(x: number, y: number, color: string, size: number): void {
    const pt = this.particles.acquire();
    if (!pt) return;
    pt.x = x;
    pt.y = y;
    pt.vx = 0;
    pt.vy = 0;
    pt.size = size;
    pt.maxLife = 0.38;
    pt.life = pt.maxLife;
    pt.color = color;
    pt.kind = ParticleKind.RING;
  }

  private spawnEmpRing(x: number, y: number, size: number): void {
    const pt = this.particles.acquire();
    if (!pt) return;
    pt.x = x;
    pt.y = y;
    pt.vx = 0;
    pt.vy = 0;
    pt.size = size;
    pt.maxLife = 0.36;
    pt.life = pt.maxLife;
    pt.color = '#38BDF8';
    pt.kind = ParticleKind.EMP_RING;
  }

  private emitHud(force: boolean): void {
    const sec = Math.ceil(this.timeRemaining);
    const hp = Math.ceil(this.player.hp);
    const maxHp = this.player.maxHp;
    const xp = this.player.xp;
    const level = this.player.level;
    const kills = this.player.kills;

    if (
      !force &&
      this.gameState === this.lastHudState &&
      this.selectedCharacterId === this.lastHudChar &&
      sec === this.lastHudSec &&
      hp === this.lastHudHp &&
      maxHp === this.lastHudMaxHp &&
      xp === this.lastHudXp &&
      level === this.lastHudLevel &&
      kills === this.lastHudKills
    ) {
      return;
    }

    this.lastHudState = this.gameState;
    this.lastHudChar = this.selectedCharacterId;
    this.lastHudSec = sec;
    this.lastHudHp = hp;
    this.lastHudMaxHp = maxHp;
    this.lastHudXp = xp;
    this.lastHudLevel = level;
    this.lastHudKills = kills;

    this.onHudChange({
      gameState: this.gameState,
      characterId: this.selectedCharacterId,
      timeRemainingSec: sec,
      timeSurvivedSec: MATCH_DURATION_SEC - sec,
      hp,
      maxHp,
      xp,
      xpToNext: this.player.xpToNext,
      level,
      kills,
      gemsCollected: this.player.gemsCollected,
      upgradeChoices: this.upgradeChoices,
    });
  }
}
