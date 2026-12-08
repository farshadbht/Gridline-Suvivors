import { ObjectPool } from './pools';
import { ThemeConfig } from './themes';
import {
  DamageNumber,
  Enemy,
  EnemyKind,
  JoystickState,
  Missile,
  MissileKind,
  Particle,
  ParticleKind,
  PlayerState,
  XpGem,
} from './types';
import { getOrbStats } from './upgrades';

const OUTLINE_COLOR = '#090D16';
const SHADOW_COLOR = 'rgba(9, 13, 22, 0.28)';

const GRID_TILE = 64;
const SECTOR_SIZE = 256;

export interface RenderContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  camX: number;
  camY: number;
  shakeX: number;
  shakeY: number;
  theme: ThemeConfig;
  player: PlayerState;
  enemies: ObjectPool<Enemy>;
  missiles: ObjectPool<Missile>;
  particles: ObjectPool<Particle>;
  damageNumbers: ObjectPool<DamageNumber>;
  gems: ObjectPool<XpGem>;
  joystick: JoystickState;
}

export function renderFrame(rc: RenderContext): void {
  const {
    ctx,
    width,
    height,
    camX,
    camY,
    shakeX,
    shakeY,
    theme,
    player,
    enemies,
    missiles,
    particles,
    damageNumbers,
    gems,
    joystick,
  } = rc;

  // 1. Modular Theme-driven Tactical Ground Grid
  drawTacticalGrid(ctx, width, height, camX - shakeX, camY - shakeY, theme);

  const offsetX = width * 0.5 - camX + shakeX;
  const offsetY = height * 0.5 - camY + shakeY;

  ctx.save();
  ctx.translate(offsetX, offsetY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const viewLeft = camX - width * 0.5 - 90;
  const viewRight = camX + width * 0.5 + 90;
  const viewTop = camY - height * 0.5 - 90;
  const viewBottom = camY + height * 0.5 + 90;

  // 2. Telegraphed Red Dashed Airstrike Lanes (ground layer)
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind === EnemyKind.BOSS_JET && e.bossState >= 1) {
      drawAirstrikeLane(ctx, e);
    }
  }

  // 3. XP Gems
  for (let i = 0; i < gems.activeCount; i++) {
    const g = gems.items[i];
    if (g.x < viewLeft || g.x > viewRight || g.y < viewTop || g.y > viewBottom) continue;
    drawXpGem(ctx, g, theme);
  }

  // 4. Ground Ring Particles (Blast rings & EMP shockwave rings) & Mortar Target Reticles
  for (let i = 0; i < particles.activeCount; i++) {
    const p = particles.items[i];
    if (p.kind === ParticleKind.RING) {
      if (p.x < viewLeft || p.x > viewRight || p.y < viewTop || p.y > viewBottom) continue;
      const progress = 1 - p.life / p.maxLife;
      const radius = p.size * (0.35 + progress * 0.85);
      ctx.globalAlpha = Math.max(0, 1 - progress) * 0.85;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 4 * (1 - progress * 0.5);
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.kind === ParticleKind.EMP_RING) {
      const progress = 1 - p.life / p.maxLife;
      const radius = p.size * (0.2 + progress * 0.8);
      const alpha = Math.max(0, 1 - progress);
      ctx.globalAlpha = alpha * 0.22;
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = alpha * 0.95;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 5 * (1 - progress * 0.45);
      ctx.beginPath();
      ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FEF08A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(4, radius - 5), 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;

  for (let i = 0; i < missiles.activeCount; i++) {
    const m = missiles.items[i];
    if (m.kind !== MissileKind.MORTAR) continue;
    drawMortarGroundMarker(ctx, m, theme);
  }

  // 5. Smoke trails
  for (let i = 0; i < particles.activeCount; i++) {
    const p = particles.items[i];
    if (p.kind !== ParticleKind.SMOKE) continue;
    if (p.x < viewLeft || p.x > viewRight || p.y < viewTop || p.y > viewBottom) continue;
    const t = p.life / p.maxLife;
    const r = p.size * (1.4 - t * 0.5);
    ctx.globalAlpha = Math.max(0, t * 0.55);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // 6. Ground Enemies (Trooper, Drone, Juggernaut)
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind === EnemyKind.BOSS_JET) continue;
    if (e.x < viewLeft || e.x > viewRight || e.y < viewTop || e.y > viewBottom) continue;
    drawEnemy(ctx, e, theme);
  }

  // 7. Player Operative
  drawPlayer(ctx, player);

  // 8. Orbiting Isotope Orbs
  if (player.ranks.isotope_orbs > 0) {
    drawOrbitingIsotopes(ctx, player);
  }

  // 9. Missiles & Arcing Mortar Shells
  for (let i = 0; i < missiles.activeCount; i++) {
    const m = missiles.items[i];
    if (m.kind === MissileKind.MORTAR) {
      drawMortarShell(ctx, m, theme);
    } else {
      if (m.x < viewLeft || m.x > viewRight || m.y < viewTop || m.y > viewBottom) continue;
      drawHomingMissile(ctx, m);
    }
  }

  // 10. Boss Interceptor Fighter Jet (flies above ground units!)
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind === EnemyKind.BOSS_JET) {
      drawFighterJetBoss(ctx, e, theme);
    }
  }

  // 11. Spark Particles
  for (let i = 0; i < particles.activeCount; i++) {
    const p = particles.items[i];
    if (p.kind !== ParticleKind.SPARK) continue;
    if (p.x < viewLeft || p.x > viewRight || p.y < viewTop || p.y > viewBottom) continue;
    const t = p.life / p.maxLife;
    const r = p.size * t;
    if (r <= 0.4) continue;
    ctx.globalAlpha = Math.min(1, t * 1.3);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 12. Pooled Floating Damage Numbers (max 25, batched font state)
  if (damageNumbers.activeCount > 0) {
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUTLINE_COLOR;

    for (let i = 0; i < damageNumbers.activeCount; i++) {
      const dn = damageNumbers.items[i];
      if (dn.x < viewLeft || dn.x > viewRight || dn.y < viewTop || dn.y > viewBottom) continue;
      const t = dn.life / dn.maxLife;
      ctx.globalAlpha = Math.min(1, t * 1.6);
      const text = String(dn.value);
      ctx.strokeText(text, dn.x, dn.y);
      ctx.fillStyle = dn.color;
      ctx.fillText(text, dn.x, dn.y);
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // 13. Off-screen Boss Edge Indicator Arrow (screen-space)
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind !== EnemyKind.BOSS_JET) continue;
    const sx = e.x + offsetX;
    const sy = e.y + offsetY;
    if (sx < 0 || sx > width || sy < 0 || sy > height) {
      drawBossEdgeIndicator(ctx, width, height, sx, sy);
    }
  }

  // 14. Screen-space Floating Virtual Joystick
  if (joystick.active) {
    drawJoystick(ctx, joystick);
  }
}

function drawTacticalGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  camX: number,
  camY: number,
  theme: ThemeConfig
): void {
  const g = theme.ground;
  ctx.fillStyle = g.base;
  ctx.fillRect(0, 0, width, height);

  const left = camX - width * 0.5;
  const top = camY - height * 0.5;

  const startTileX = Math.floor(left / GRID_TILE);
  const endTileX = Math.ceil((left + width) / GRID_TILE);
  const startTileY = Math.floor(top / GRID_TILE);
  const endTileY = Math.ceil((top + height) / GRID_TILE);

  ctx.fillStyle = g.tileAlt;
  for (let ty = startTileY; ty <= endTileY; ty++) {
    for (let tx = startTileX; tx <= endTileX; tx++) {
      if (((tx + ty) & 1) === 0) {
        const sx = tx * GRID_TILE - left;
        const sy = ty * GRID_TILE - top;
        ctx.fillRect(sx, sy, GRID_TILE, GRID_TILE);
      }
    }
  }

  ctx.strokeStyle = g.minorGrid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let tx = startTileX; tx <= endTileX; tx++) {
    const sx = Math.round(tx * GRID_TILE - left) + 0.5;
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, height);
  }
  for (let ty = startTileY; ty <= endTileY; ty++) {
    const sy = Math.round(ty * GRID_TILE - top) + 0.5;
    ctx.moveTo(0, sy);
    ctx.lineTo(width, sy);
  }
  ctx.stroke();

  const startSecX = Math.floor(left / SECTOR_SIZE);
  const endSecX = Math.ceil((left + width) / SECTOR_SIZE);
  const startSecY = Math.floor(top / SECTOR_SIZE);
  const endSecY = Math.ceil((top + height) / SECTOR_SIZE);

  ctx.strokeStyle = g.majorGrid;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
    const sx = sxIdx * SECTOR_SIZE - left;
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, height);
  }
  for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
    const sy = syIdx * SECTOR_SIZE - top;
    ctx.moveTo(0, sy);
    ctx.lineTo(width, sy);
  }
  ctx.stroke();

  ctx.strokeStyle = g.crosshair;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
    for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
      const cx = sxIdx * SECTOR_SIZE - left;
      const cy = syIdx * SECTOR_SIZE - top;
      ctx.moveTo(cx - 8, cy);
      ctx.lineTo(cx + 8, cy);
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx, cy + 8);
    }
  }
  ctx.stroke();

  ctx.strokeStyle = g.rangeRing;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
    if ((syIdx & 1) !== 0) continue;
    for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
      if ((sxIdx & 1) !== 0) continue;
      const cx = sxIdx * SECTOR_SIZE - left;
      const cy = syIdx * SECTOR_SIZE - top;
      ctx.moveTo(cx + 56, cy);
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    }
  }
  ctx.stroke();
}

function drawAirstrikeLane(ctx: CanvasRenderingContext2D, boss: Enemy): void {
  const dx = boss.laneX2 - boss.laneX1;
  const dy = boss.laneY2 - boss.laneY1;
  const len = Math.hypot(dx, dy) || 1;
  const angle = Math.atan2(dy, dx);
  const laneHalfW = 30;

  ctx.save();
  ctx.translate(boss.laneX1, boss.laneY1);
  ctx.rotate(angle);

  // Subtle red hazard fill
  const pulse = boss.bossState === 1 ? 0.14 + Math.abs(Math.sin(boss.bossTimer * 10)) * 0.12 : 0.22;
  ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
  ctx.fillRect(0, -laneHalfW, len, laneHalfW * 2);

  // Bold red dashed border & centerline
  ctx.setLineDash([14, 10]);
  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(0, -laneHalfW);
  ctx.lineTo(len, -laneHalfW);
  ctx.moveTo(0, laneHalfW);
  ctx.lineTo(len, laneHalfW);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(254, 202, 202, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len, 0);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.restore();
}

function drawXpGem(ctx: CanvasRenderingContext2D, g: XpGem, theme: ThemeConfig): void {
  const bobY = Math.sin(g.bobPhase) * 2;
  const x = g.x;
  const y = g.y + bobY;
  const r = g.radius;

  ctx.fillStyle = SHADOW_COLOR;
  ctx.beginPath();
  ctx.ellipse(g.x, g.y + r * 0.9, r * 0.85, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  const gemsPalette = theme.gems;
  const fillColor =
    g.tier === 2 ? gemsPalette.tier2Fill : g.tier === 1 ? gemsPalette.tier1Fill : gemsPalette.tier0Fill;
  const facetColor =
    g.tier === 2
      ? gemsPalette.tier2Facet
      : g.tier === 1
        ? gemsPalette.tier1Facet
        : gemsPalette.tier0Facet;

  ctx.fillStyle = fillColor;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.4;

  ctx.beginPath();
  ctx.moveTo(x, y - r * 1.25);
  ctx.lineTo(x + r * 0.9, y);
  ctx.lineTo(x, y + r * 1.25);
  ctx.lineTo(x - r * 0.9, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = facetColor;
  ctx.beginPath();
  ctx.moveTo(x, y - r * 0.72);
  ctx.lineTo(x + r * 0.42, y - r * 0.08);
  ctx.lineTo(x, y + r * 0.12);
  ctx.lineTo(x - r * 0.42, y - r * 0.08);
  ctx.closePath();
  ctx.fill();
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, theme: ThemeConfig): void {
  const r = e.radius;
  const wobble = 1 + Math.sin(e.wobblePhase) * 0.05;
  const isFlashing = e.hitFlash > 0;
  const ep = theme.enemies;

  // Ground drop shadow
  ctx.fillStyle = SHADOW_COLOR;
  ctx.beginPath();
  ctx.ellipse(e.x, e.y + r * 0.85, r * 0.95, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(e.x, e.y);

  if (e.kind === EnemyKind.DRONE) {
    // Recon Drone: Small quad-copter with spinning rotor lines
    const armOffset = r * 0.78;
    const rotorR = r * 0.46;

    // Quad-copter X arms
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-armOffset, -armOffset);
    ctx.lineTo(armOffset, armOffset);
    ctx.moveTo(armOffset, -armOffset);
    ctx.lineTo(-armOffset, armOffset);
    ctx.stroke();

    // Central armored pod
    ctx.fillStyle = isFlashing ? '#FFFFFF' : ep.droneBody;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isFlashing) {
      // Sensor eye facing travel direction
      ctx.fillStyle = ep.droneCore;
      ctx.beginPath();
      ctx.arc(
        Math.cos(e.facingAngle) * r * 0.22,
        Math.sin(e.facingAngle) * r * 0.22,
        r * 0.22,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }

    // 4 spinning rotor blades
    drawRotor(ctx, -armOffset, -armOffset, rotorR, e.rotorPhase);
    drawRotor(ctx, armOffset, -armOffset, rotorR, -e.rotorPhase + 0.8);
    drawRotor(ctx, -armOffset, armOffset, rotorR, -e.rotorPhase + 1.4);
    drawRotor(ctx, armOffset, armOffset, rotorR, e.rotorPhase + 2.1);
  } else if (e.kind === EnemyKind.JUGGERNAUT) {
    // Heavy Juggernaut: Bulky armored square silhouette
    ctx.scale(wobble, 2 - wobble);
    ctx.fillStyle = isFlashing ? '#FFFFFF' : ep.juggernautBody;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3.6;
    traceRoundRect(ctx, -r, -r, r * 2, r * 2, 6);
    ctx.fill();
    ctx.stroke();

    if (!isFlashing) {
      // Top armor shoulder plates
      ctx.fillStyle = ep.juggernautPlate;
      ctx.lineWidth = 2.4;
      traceRoundRect(ctx, -r * 0.72, -r * 0.72, r * 1.44, r * 1.44, 4);
      ctx.fill();
      ctx.stroke();

      // Visor slit facing player
      const vx = Math.cos(e.facingAngle) * r * 0.22;
      const vy = Math.sin(e.facingAngle) * r * 0.22;
      ctx.fillStyle = ep.juggernautVisor;
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 2;
      traceRoundRect(ctx, vx - r * 0.45, vy - 3.5, r * 0.9, 7, 3);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // Rookie Trooper: Basic helmeted silhouette
    ctx.scale(wobble, 2 - wobble);

    // Shoulders
    ctx.fillStyle = isFlashing ? '#FFFFFF' : ep.trooperUniform;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    traceRoundRect(ctx, -r * 0.92, -r * 0.35, r * 1.84, r * 0.9, 5);
    ctx.fill();
    ctx.stroke();

    // Helmet dome
    ctx.fillStyle = isFlashing ? '#FFFFFF' : ep.trooperHelmet;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, -1, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isFlashing) {
      // Helmet brim / visor rim pointing toward player
      const bx = Math.cos(e.facingAngle) * r * 0.34;
      const by = Math.sin(e.facingAngle) * r * 0.34;
      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(bx, by - 1, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();

  // Electric stun ring indicator when stunned by EMP Shockwave Pulse
  if (e.stunTimer > 0) {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r + 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(e.x - r * 0.55, e.y - r - 2, 2.5, 0, Math.PI * 2);
    ctx.arc(e.x + r * 0.55, e.y - r - 2, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (e.hp < e.maxHp && e.hp > 0) {
    const bw = r * 1.7;
    const bh = 4.5;
    const bx = e.x - bw * 0.5;
    const by = e.y - r - 10;
    const pct = Math.max(0, e.hp / e.maxHp);

    ctx.fillStyle = OUTLINE_COLOR;
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = '#334155';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(bx, by, bw * pct, bh);
  }
}

function drawRotor(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  rotorR: number,
  phase: number
): void {
  // Faint blur circle
  ctx.fillStyle = 'rgba(248, 250, 252, 0.2)';
  ctx.beginPath();
  ctx.arc(rx, ry, rotorR, 0, Math.PI * 2);
  ctx.fill();

  // Spinning rotor cross lines
  const c1 = Math.cos(phase) * rotorR;
  const s1 = Math.sin(phase) * rotorR;
  const c2 = Math.cos(phase + Math.PI * 0.5) * rotorR;
  const s2 = Math.sin(phase + Math.PI * 0.5) * rotorR;

  ctx.strokeStyle = '#090D16';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(rx - c1, ry - s1);
  ctx.lineTo(rx + c1, ry + s1);
  ctx.moveTo(rx - c2, ry - s2);
  ctx.lineTo(rx + c2, ry + s2);
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawFighterJetBoss(ctx: CanvasRenderingContext2D, e: Enemy, theme: ThemeConfig): void {
  const isFlashing = e.hitFlash > 0;
  const r = e.radius;

  // High-altitude offset drop shadow
  ctx.fillStyle = 'rgba(9, 13, 22, 0.22)';
  ctx.beginPath();
  ctx.ellipse(e.x + 14, e.y + 26, r * 0.9, r * 0.45, e.facingAngle, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.facingAngle);

  // Twin afterburner exhaust flames
  const flameLen = e.bossState === 2 ? 22 : 12;
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.moveTo(-24, -7);
  ctx.lineTo(-24 - flameLen, -4);
  ctx.lineTo(-24, -1);
  ctx.moveTo(-24, 1);
  ctx.lineTo(-24 - flameLen, 4);
  ctx.lineTo(-24, 7);
  ctx.fill();

  // Neutral-grey swept delta wings
  ctx.fillStyle = isFlashing ? '#FFFFFF' : theme.enemies.bossJetWing;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-14, -36);
  ctx.lineTo(-24, -32);
  ctx.lineTo(-18, -8);
  ctx.lineTo(-26, -16);
  ctx.lineTo(-28, -8);
  ctx.lineTo(-28, 8);
  ctx.lineTo(-26, 16);
  ctx.lineTo(-18, 8);
  ctx.lineTo(-24, 32);
  ctx.lineTo(-14, 36);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Sleek fuselage spine
  ctx.fillStyle = isFlashing ? '#FFFFFF' : theme.enemies.bossJetBody;
  ctx.beginPath();
  ctx.moveTo(36, 0);
  ctx.lineTo(10, -8);
  ctx.lineTo(-26, -7);
  ctx.lineTo(-26, 7);
  ctx.lineTo(10, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (!isFlashing) {
    // Dark canopy glass
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(10, 0, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Canopy glint
    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.ellipse(13, -1.2, 4.5, 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  // Prominent Boss HP Bar above the jet
  const bw = 72;
  const bh = 7;
  const bx = e.x - bw * 0.5;
  const by = e.y - 44;
  const pct = Math.max(0, e.hp / e.maxHp);

  ctx.fillStyle = OUTLINE_COLOR;
  ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(bx, by, bw * pct, bh);
}

function drawBossEdgeIndicator(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sx: number,
  sy: number
): void {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const angle = Math.atan2(sy - cy, sx - cx);
  const pad = 28;
  const ix = Math.max(pad, Math.min(width - pad, sx));
  const iy = Math.max(pad + 36, Math.min(height - pad, sy));

  ctx.save();
  ctx.translate(ix, iy);
  ctx.rotate(angle);
  ctx.fillStyle = '#EF4444';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-8, -8);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: PlayerState): void {
  const r = p.radius;
  const moving = Math.abs(p.vx) > 2 || Math.abs(p.vy) > 2;
  const bobY = moving ? Math.abs(Math.sin(p.walkPhase)) * -3.5 : 0;

  ctx.fillStyle = SHADOW_COLOR;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + r * 0.95, r * 1.1, r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 18) % 2 === 1) {
    ctx.globalAlpha = 0.55;
  }

  ctx.save();
  ctx.translate(p.x, p.y + bobY);

  const stride = moving ? Math.sin(p.walkPhase) * 4.5 : 0;
  const flutter = Math.sin(p.walkPhase * 1.2) * 3;

  if (p.characterId === 'supreme_leader') {
    ctx.fillStyle = '#E11D48';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-10, -4);
    ctx.lineTo(-17 - flutter * 0.5, r * 0.95 + flutter);
    ctx.quadraticCurveTo(0, r * 0.72 + flutter, 17 + flutter * 0.5, r * 0.95 - flutter);
    ctx.lineTo(10, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawBoots(ctx, r, stride);

    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    traceRoundRect(ctx, r * 0.35, -3, r * 0.95, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(r * 1.32, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = '#334155';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 2, r * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-11, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(11, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FDE68A';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, -3, r * 0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.ellipse(0, -10, r * 0.62, r * 0.32, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const gx = Math.cos(p.aimAngle) * 2.5;
    const gy = Math.sin(p.aimAngle) * 2;
    ctx.fillStyle = '#090D16';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2;
    traceRoundRect(ctx, gx - 12, gy - 6.5, 11, 7.5, 2.5);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, gx + 1, gy - 6.5, 11, 7.5, 2.5);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#F8FAFC';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(gx - 9, gy - 1);
    ctx.lineTo(gx - 5, gy - 5);
    ctx.moveTo(gx + 4, gy - 1);
    ctx.lineTo(gx + 8, gy - 5);
    ctx.stroke();
  } else if (p.characterId === 'field_marshal') {
    drawBoots(ctx, r, stride);

    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.fillStyle = '#B45309';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    traceRoundRect(ctx, r * 0.2, -7, r * 1.0, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(r * 0.96, -5.5, 4, 11);
    if (p.muzzleFlashTimer > 0) {
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(r * 1.38, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#65A30D';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 1, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.lineWidth = 1.8;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(-6, 8, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, 9.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(6, 8, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F1F5F9';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(-4.5, 2, 5.5, 3, -0.2, 0, Math.PI * 2);
    ctx.ellipse(4.5, 2, 5.5, 3, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4D7C0F';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -6, r * 0.92, r * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -8, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, -1.5, r * 0.78, 4.5, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-12, -3);
    ctx.lineTo(-16 - flutter * 0.4, r * 0.88 + flutter * 0.6);
    ctx.lineTo(16 + flutter * 0.4, r * 0.88 - flutter * 0.6);
    ctx.lineTo(12, -3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    drawBoots(ctx, r, stride);

    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 1, r * 0.92, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#F1F5F9';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i * Math.PI) / 8;
      const rad = i % 2 === 0 ? r * 1.15 : r * 0.72;
      const hx = Math.cos(a) * rad;
      const hy = -4 + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FDE68A';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -2, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const gx = Math.cos(p.aimAngle) * 2.2;
    const gy = Math.sin(p.aimAngle) * 1.8;
    ctx.fillStyle = '#4ADE80';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(gx - 5.5, gy - 2.5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx + 5.5, gy - 2.5, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ECFDF5';
    ctx.beginPath();
    ctx.arc(gx - 7, gy - 4, 1.8, 0, Math.PI * 2);
    ctx.arc(gx + 4, gy - 4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.globalAlpha = 1;

  const hpW = 44;
  const hpH = 6;
  const hpX = p.x - hpW * 0.5;
  const hpY = p.y + r + 12;
  const hpRatio = Math.max(0, Math.min(1, p.hp / p.maxHp));

  ctx.fillStyle = OUTLINE_COLOR;
  ctx.fillRect(hpX - 1.5, hpY - 1.5, hpW + 3, hpH + 3);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(hpX, hpY, hpW, hpH);
  ctx.fillStyle = hpRatio > 0.5 ? '#10B981' : hpRatio > 0.25 ? '#F59E0B' : '#EF4444';
  ctx.fillRect(hpX, hpY, hpW * hpRatio, hpH);
}

function drawBoots(ctx: CanvasRenderingContext2D, r: number, stride: number): void {
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(-6, r * 0.66 + stride, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(6, r * 0.66 - stride, 5.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawOrbitingIsotopes(ctx: CanvasRenderingContext2D, p: PlayerState): void {
  const rank = p.ranks.isotope_orbs;
  if (rank <= 0) return;

  ctx.strokeStyle = 'rgba(34, 197, 94, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.orbitRadius, 0, Math.PI * 2);
  ctx.stroke();

  const count = getOrbStats(rank).count;
  const step = (Math.PI * 2) / count;
  const orbR = p.orbSize;

  for (let i = 0; i < count; i++) {
    const a = p.orbitAngle + i * step;
    const ox = p.x + Math.cos(a) * p.orbitRadius;
    const oy = p.y + Math.sin(a) * p.orbitRadius;

    ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
    ctx.beginPath();
    ctx.arc(ox, oy, orbR * 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#22C55E';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(ox, oy, orbR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#BBF7D0';
    ctx.beginPath();
    ctx.arc(ox - orbR * 0.22, oy - orbR * 0.22, orbR * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHomingMissile(ctx: CanvasRenderingContext2D, m: Missile): void {
  const angle = Math.atan2(m.vy, m.vx);

  ctx.strokeStyle = 'rgba(251, 146, 60, 0.55)';
  ctx.lineWidth = m.radius * 1.3;
  ctx.beginPath();
  ctx.moveTo(m.prevX, m.prevY);
  ctx.lineTo(m.x, m.y);
  ctx.stroke();

  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(angle);

  ctx.fillStyle = '#F8FAFC';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(m.radius * 1.6, 0);
  ctx.lineTo(-m.radius * 0.9, -m.radius * 0.85);
  ctx.lineTo(-m.radius * 0.6, 0);
  ctx.lineTo(-m.radius * 0.9, m.radius * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.moveTo(m.radius * 1.5, 0);
  ctx.lineTo(m.radius * 0.2, -m.radius * 0.5);
  ctx.lineTo(m.radius * 0.2, m.radius * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawMortarGroundMarker(
  ctx: CanvasRenderingContext2D,
  m: Missile,
  theme: ThemeConfig
): void {
  ctx.strokeStyle = theme.explosions.mortarRing;
  ctx.globalAlpha = 0.25 + m.arcProgress * 0.35;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(m.targetX, m.targetY, m.splashRadius * (0.4 + m.arcProgress * 0.6), 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const gx = m.startX + (m.targetX - m.startX) * m.arcProgress;
  const gy = m.startY + (m.targetY - m.startY) * m.arcProgress;
  ctx.fillStyle = SHADOW_COLOR;
  ctx.beginPath();
  ctx.ellipse(gx, gy + 4, 8, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawMortarShell(ctx: CanvasRenderingContext2D, m: Missile, theme: ThemeConfig): void {
  const arc = Math.sin(m.arcProgress * Math.PI);
  const scale = 1 + arc * 0.65;
  const r = m.radius * scale;

  ctx.save();
  ctx.translate(m.x, m.y);

  ctx.fillStyle = '#334155';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = theme.explosions.mortarCore;
  ctx.beginPath();
  ctx.arc(-r * 0.25, -r * 0.25, r * 0.38, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawJoystick(ctx: CanvasRenderingContext2D, joy: JoystickState): void {
  const { originX, originY, currentX, currentY, maxRadius } = joy;

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(originX, originY, maxRadius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(originX - maxRadius + 4, originY);
  ctx.lineTo(originX - maxRadius + 11, originY);
  ctx.moveTo(originX + maxRadius - 4, originY);
  ctx.lineTo(originX + maxRadius - 11, originY);
  ctx.moveTo(originX, originY - maxRadius + 4);
  ctx.lineTo(originX, originY - maxRadius + 11);
  ctx.moveTo(originX, originY + maxRadius - 4);
  ctx.lineTo(originX, originY + maxRadius - 11);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(originX, originY);
  ctx.lineTo(currentX, currentY);
  ctx.stroke();

  ctx.fillStyle = '#38BDF8';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(currentX, currentY, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#E0F2FE';
  ctx.beginPath();
  ctx.arc(currentX - 5, currentY - 5, 6, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function traceRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}
