import { ThemeConfig } from '../config/themes';
import { DEFAULT_LANGUAGE, getTranslations, LanguageCode } from '../i18n/translations';
import { ensureGameFontsLoaded, formatNumber } from '../i18n/format';
import { ObjectPool } from './pools';
import {
  ActiveMapEvent,
  AirstrikeCircle,
  BeamKind,
  BeamSegment,
  DamageNumber,
  Enemy,
  EnemyKind,
  FireZone,
  JoystickState,
  Missile,
  MissileKind,
  Particle,
  ParticleKind,
  Pickup,
  PickupKind,
  PlayerState,
  SentryTurret,
  SupplyCrate,
  ThermalVent,
  XpGem,
  ZoneHazardState,
} from './types';
import { getOrbStats } from './upgrades';
import {
  getArcticIceInSector,
  getDesertSandInSector,
  getUrbanBlockInSector,
  SectorBlockObstacle,
  SectorEllipsePatch,
} from './zoneHazards';

const LOCAL_MONO_FONT_STACK = "'JetBrains Mono', 'Vazirmatn', Tahoma, monospace";
let canvasFontApiChecked = false;
let canvasFontsTriggered = false;
let faHudFontFamily = '"Vazirmatn"';
let faDisplayFontFamily = '"Lalezar"';

function checkCanvasFontSupport(): void {
  if (!canvasFontsTriggered) {
    canvasFontsTriggered = true;
    void ensureGameFontsLoaded();
  }
  if (!canvasFontApiChecked) {
    canvasFontApiChecked = true;
    try {
      const hasFontsApi =
        typeof document !== 'undefined' &&
        'fonts' in document &&
        document.fonts !== null &&
        typeof document.fonts.check === 'function';
      if (!hasFontsApi) {
        faHudFontFamily = 'Tahoma, system-ui, sans-serif';
        faDisplayFontFamily = 'Tahoma, system-ui, sans-serif';
      }
    } catch {
      faHudFontFamily = 'Tahoma, system-ui, sans-serif';
      faDisplayFontFamily = 'Tahoma, system-ui, sans-serif';
    }
  }
}

function getFaHudFont(weight: number, sizePx: number): string {
  checkCanvasFontSupport();
  return `${weight} ${sizePx}px ${faHudFontFamily}`;
}

function getFaDisplayFont(sizePx: number): string {
  checkCanvasFontSupport();
  return `400 ${sizePx}px ${faDisplayFontFamily}`;
}

const RENDER_PATCH_SCRATCH: SectorEllipsePatch = {
  active: false,
  cx: 0,
  cy: 0,
  rx: 0,
  ry: 0,
  rot: 0,
};

const RENDER_BLOCK_SCRATCH: SectorBlockObstacle = {
  active: false,
  x: 0,
  y: 0,
  w: 0,
  h: 0,
  horizontal: true,
};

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
  cameraZoom: number;
  shakeX: number;
  shakeY: number;
  nukeFlashTimer: number;
  theme: ThemeConfig;
  player: PlayerState;
  enemies: ObjectPool<Enemy>;
  missiles: ObjectPool<Missile>;
  beams: ObjectPool<BeamSegment>;
  turrets: ObjectPool<SentryTurret>;
  particles: ObjectPool<Particle>;
  damageNumbers: ObjectPool<DamageNumber>;
  gems: ObjectPool<XpGem>;
  crates: ObjectPool<SupplyCrate>;
  pickups: ObjectPool<Pickup>;
  fireZones: ObjectPool<FireZone>;
  mapEvent: ActiveMapEvent;
  zoneHazard: ZoneHazardState;
  joystick: JoystickState;
  language?: LanguageCode;
}

export function renderFrame(rc: RenderContext): void {
  const {
    ctx,
    width,
    height,
    camX,
    camY,
    cameraZoom,
    shakeX,
    shakeY,
    nukeFlashTimer,
    theme,
    player,
    enemies,
    missiles,
    beams,
    turrets,
    particles,
    damageNumbers,
    gems,
    crates,
    pickups,
    fireZones,
    mapEvent,
    zoneHazard,
    joystick,
  } = rc;
  const lang: LanguageCode = rc.language ?? DEFAULT_LANGUAGE;
  const canvasTr = getTranslations(lang).canvas;

  const zoom = Math.max(0.4, Math.min(1.5, cameraZoom || 0.65));
  const viewCamX = camX - shakeX;
  const viewCamY = camY - shakeY;
  const worldW = width / zoom;
  const worldH = height / zoom;

  ctx.save();
  ctx.translate(width * 0.5, height * 0.5);
  ctx.scale(zoom, zoom);
  ctx.translate(-viewCamX, -viewCamY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 1. Modular Theme-driven Tactical Ground Grid (world-space so grid & units scale together)
  drawTacticalGrid(ctx, worldW, worldH, viewCamX, viewCamY, theme);

  const halfViewW = worldW * 0.5;
  const halfViewH = worldH * 0.5;
  const viewLeft = camX - halfViewW - 90;
  const viewRight = camX + halfViewW + 90;
  const viewTop = camY - halfViewH - 90;
  const viewBottom = camY + halfViewH + 90;

  // 2. Telegraphed Red Dashed Airstrike Lanes (ground layer)
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind === EnemyKind.BOSS_JET && e.bossState >= 1) {
      drawAirstrikeLane(ctx, e);
    }
  }

  // 2b. Carpet Bombing Lingering Fire Zones & Railgun Lance Electrified Ground Trails
  for (let i = 0; i < fireZones.activeCount; i++) {
    const fz = fireZones.items[i];
    if (fz.x + fz.radius < viewLeft || fz.x - fz.radius > viewRight || fz.y + fz.radius < viewTop || fz.y - fz.radius > viewBottom) {
      continue;
    }
    drawFireZone(ctx, fz);
  }

  for (let i = 0; i < beams.activeCount; i++) {
    const b = beams.items[i];
    if (b.kind !== BeamKind.ELECTRIC_TRAIL) continue;
    const minX = Math.min(b.x1, b.x2) - 24;
    const maxX = Math.max(b.x1, b.x2) + 24;
    const minY = Math.min(b.y1, b.y2) - 24;
    const maxY = Math.max(b.y1, b.y2) + 24;
    if (maxX < viewLeft || minX > viewRight || maxY < viewTop || minY > viewBottom) continue;
    drawElectricTrail(ctx, b);
  }

  // 2c. Dynamic Map Event Ground Layer (Signal Relay Zone, Convoy Route, or Danger Zone Airstrike Circles)
  if (mapEvent.active) {
    if (mapEvent.type === 'signal_relay') {
      drawSignalRelayZone(ctx, mapEvent, lang);
    } else if (mapEvent.type === 'supply_convoy') {
      drawConvoyRoute(ctx, mapEvent);
    } else if (mapEvent.type === 'danger_airstrike') {
      for (let i = 0; i < mapEvent.airstrikeCircles.length; i++) {
        const ac = mapEvent.airstrikeCircles[i];
        if (!ac.active) continue;
        drawDangerAirstrikeCircle(ctx, ac);
      }
    }
  }

  // 2d. Zone-Specific Ground Hazards (Arctic Thermal Vent Telegraphs & Bursts)
  if (zoneHazard.mechanic === 'arctic_ice') {
    for (let i = 0; i < zoneHazard.vents.length; i++) {
      const v = zoneHazard.vents[i];
      if (!v.active) continue;
      if (
        v.x + v.radius < viewLeft ||
        v.x - v.radius > viewRight ||
        v.y + v.radius < viewTop ||
        v.y - v.radius > viewBottom
      ) {
        continue;
      }
      drawThermalVent(ctx, v);
    }
  }

  // 3. XP Gems
  for (let i = 0; i < gems.activeCount; i++) {
    const g = gems.items[i];
    if (g.x < viewLeft || g.x > viewRight || g.y < viewTop || g.y > viewBottom) continue;
    drawXpGem(ctx, g, theme);
  }

  // 3b. Supply Pickups (Medkit, Super Magnet, Tactical Nuke, Boss Supply Drop)
  for (let i = 0; i < pickups.activeCount; i++) {
    const pk = pickups.items[i];
    if (pk.x < viewLeft || pk.x > viewRight || pk.y < viewTop || pk.y > viewBottom) continue;
    drawPickup(ctx, pk);
  }

  // 3c. Destructible Tactical Supply Crates
  for (let i = 0; i < crates.activeCount; i++) {
    const c = crates.items[i];
    if (c.x < viewLeft || c.x > viewRight || c.y < viewTop || c.y > viewBottom) continue;
    drawSupplyCrate(ctx, c);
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

  // 6. Ground Enemies (Trooper, Drone, Juggernaut) & Armored Supply Convoy
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind === EnemyKind.BOSS_JET) continue;
    if (e.x < viewLeft || e.x > viewRight || e.y < viewTop || e.y > viewBottom) continue;
    drawEnemy(ctx, e, theme);
  }

  if (mapEvent.active && mapEvent.type === 'supply_convoy') {
    drawSupplyConvoyTruck(ctx, mapEvent);
  }

  // 6b. Deployable Sentry Turrets & Autonomous Bastions
  for (let i = 0; i < turrets.activeCount; i++) {
    const t = turrets.items[i];
    if (t.x < viewLeft - 40 || t.x > viewRight + 40 || t.y < viewTop - 40 || t.y > viewBottom + 40) {
      continue;
    }
    drawSentryTurret(ctx, t);
  }

  // 7. Player Operative (with subtle traction/sand ground ring when active)
  if (zoneHazard.playerOnIce) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + player.radius * 0.92, player.radius * 1.25, player.radius * 0.56, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  } else if (zoneHazard.playerInSand) {
    ctx.save();
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.45)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + player.radius * 0.92, player.radius * 1.18, player.radius * 0.52, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  drawPlayer(ctx, player);

  // 8. Orbiting Isotope Orbs
  if (player.ranks.isotope_orbs > 0) {
    drawOrbitingIsotopes(ctx, player);
  }

  // 9. Missiles, Gauss Slugs, Railgun Lances, Turret Rounds & Arcing Mortar Shells
  for (let i = 0; i < missiles.activeCount; i++) {
    const m = missiles.items[i];
    if (m.kind === MissileKind.MORTAR) {
      drawMortarShell(ctx, m, theme);
    } else {
      if (m.x < viewLeft || m.x > viewRight || m.y < viewTop || m.y > viewBottom) continue;
      if (m.kind === MissileKind.GAUSS_SLUG) {
        drawGaussSlug(ctx, m);
      } else if (m.kind === MissileKind.RAILGUN_LANCE) {
        drawRailgunLance(ctx, m);
      } else if (m.kind === MissileKind.TURRET_BULLET) {
        drawTurretBullet(ctx, m);
      } else if (m.kind === MissileKind.TURRET_ROCKET) {
        drawTurretRocket(ctx, m);
      } else {
        drawHomingMissile(ctx, m);
      }
    }
  }

  // 9b. Active Chain Lightning Arcs & Railgun Beams
  for (let i = 0; i < beams.activeCount; i++) {
    const b = beams.items[i];
    if (b.kind === BeamKind.ELECTRIC_TRAIL) continue;
    const minX = Math.min(b.x1, b.x2) - 40;
    const maxX = Math.max(b.x1, b.x2) + 40;
    const minY = Math.min(b.y1, b.y2) - 40;
    const maxY = Math.max(b.y1, b.y2) + 40;
    if (maxX < viewLeft || minX > viewRight || maxY < viewTop || minY > viewBottom) continue;
    if (b.kind === BeamKind.RAIL_BEAM) {
      drawRailBeam(ctx, b);
    } else {
      drawLightningArc(ctx, b);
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

  // 11b. Directional Wind / Sand / Sea-Spray Streaks (pooled)
  for (let i = 0; i < particles.activeCount; i++) {
    const p = particles.items[i];
    if (p.kind !== ParticleKind.WIND_STREAK) continue;
    if (p.x < viewLeft || p.x > viewRight || p.y < viewTop || p.y > viewBottom) continue;
    const t = p.life / p.maxLife;
    const vLen = Math.hypot(p.vx, p.vy) || 1;
    const nx = p.vx / vLen;
    const ny = p.vy / vLen;
    const segLen = p.size * (0.65 + t * 0.55);
    ctx.globalAlpha = Math.min(0.68, t * 0.85);
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(p.x - nx * segLen * 0.5, p.y - ny * segLen * 0.5);
    ctx.lineTo(p.x + nx * segLen * 0.5, p.y + ny * segLen * 0.5);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 12. Pooled Floating Damage Numbers (max 25, batched font state)
  if (damageNumbers.activeCount > 0) {
    ctx.font = lang === 'fa' ? getFaHudFont(700, 13) : `700 13px ${LOCAL_MONO_FONT_STACK}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUTLINE_COLOR;

    for (let i = 0; i < damageNumbers.activeCount; i++) {
      const dn = damageNumbers.items[i];
      if (dn.x < viewLeft || dn.x > viewRight || dn.y < viewTop || dn.y > viewBottom) continue;
      const t = dn.life / dn.maxLife;
      ctx.globalAlpha = Math.min(1, t * 1.6);
      const text = formatNumber(dn.value, lang);
      ctx.strokeText(text, dn.x, dn.y);
      ctx.fillStyle = dn.color;
      ctx.fillText(text, dn.x, dn.y);
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // 13. Off-screen Edge Indicator Arrows (Boss Jet, Supply Crates, Boss Supply Drop)
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind !== EnemyKind.BOSS_JET) continue;
    const sx = (e.x - viewCamX) * zoom + width * 0.5;
    const sy = (e.y - viewCamY) * zoom + height * 0.5;
    if (sx < 0 || sx > width || sy < 0 || sy > height) {
      drawEdgeIndicator(ctx, width, height, sx, sy, '#EF4444', 1);
    }
  }

  for (let i = 0; i < crates.activeCount; i++) {
    const c = crates.items[i];
    const sx = (c.x - viewCamX) * zoom + width * 0.5;
    const sy = (c.y - viewCamY) * zoom + height * 0.5;
    if (sx < 0 || sx > width || sy < 0 || sy > height) {
      drawEdgeIndicator(ctx, width, height, sx, sy, '#F59E0B', 0.85);
    }
  }

  for (let i = 0; i < pickups.activeCount; i++) {
    const pk = pickups.items[i];
    if (pk.kind !== PickupKind.BOSS_DROP) continue;
    const sx = (pk.x - viewCamX) * zoom + width * 0.5;
    const sy = (pk.y - viewCamY) * zoom + height * 0.5;
    if (sx < 0 || sx > width || sy < 0 || sy > height) {
      drawEdgeIndicator(ctx, width, height, sx, sy, '#FACC15', 0.92);
    }
  }

  // 13b. Active Map Event Edge-of-Screen Directional Arrow & Distance Indicator
  if (mapEvent.active) {
    const sx = (mapEvent.targetX - viewCamX) * zoom + width * 0.5;
    const sy = (mapEvent.targetY - viewCamY) * zoom + height * 0.5;
    const distMeters = Math.max(
      1,
      Math.round(Math.hypot(mapEvent.targetX - player.x, mapEvent.targetY - player.y) / 12)
    );
    if (sx < 18 || sx > width - 18 || sy < 52 || sy > height - 18) {
      const formattedDist = formatNumber(distMeters, lang);
      drawObjectiveEdgeArrow(
        ctx,
        width,
        height,
        sx,
        sy,
        mapEvent.accentColor,
        lang === 'fa' ? `${formattedDist} ${canvasTr.metersSuffix}` : `${formattedDist}${canvasTr.metersSuffix}`,
        lang
      );
    }
  }

  // 13c. Screen-space Zone Telegraph & Active Gust/Roll Indicator
  if (
    zoneHazard.phase !== 'idle' &&
    (zoneHazard.mechanic === 'desert_gust' || zoneHazard.mechanic === 'naval_swell')
  ) {
    drawZoneDirectionalCue(ctx, width, height, zoneHazard, lang);
  }

  // 14. Screen-space Floating Virtual Joystick
  if (joystick.active) {
    drawJoystick(ctx, joystick);
  }

  // 15. Tactical Nuke Flash Overlay
  if (nukeFlashTimer > 0) {
    const alpha = Math.min(0.85, (nukeFlashTimer / 0.38) * 0.85);
    ctx.fillStyle = `rgba(254, 249, 195, ${alpha})`;
    ctx.fillRect(0, 0, width, height);
  }
}

function drawTacticalGrid(
  ctx: CanvasRenderingContext2D,
  worldW: number,
  worldH: number,
  camX: number,
  camY: number,
  theme: ThemeConfig
): void {
  const g = theme.ground;
  const left = camX - worldW * 0.5;
  const top = camY - worldH * 0.5;
  const right = left + worldW;
  const bottom = top + worldH;

  ctx.fillStyle = g.base;
  ctx.fillRect(left - 2, top - 2, worldW + 4, worldH + 4);

  const startTileX = Math.floor(left / GRID_TILE);
  const endTileX = Math.ceil(right / GRID_TILE);
  const startTileY = Math.floor(top / GRID_TILE);
  const endTileY = Math.ceil(bottom / GRID_TILE);

  ctx.fillStyle = g.tileAlt;
  for (let ty = startTileY; ty <= endTileY; ty++) {
    for (let tx = startTileX; tx <= endTileX; tx++) {
      if (((tx + ty) & 1) === 0) {
        ctx.fillRect(tx * GRID_TILE, ty * GRID_TILE, GRID_TILE, GRID_TILE);
      }
    }
  }

  ctx.strokeStyle = g.minorGrid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let tx = startTileX; tx <= endTileX; tx++) {
    const wx = tx * GRID_TILE;
    ctx.moveTo(wx, top);
    ctx.lineTo(wx, bottom);
  }
  for (let ty = startTileY; ty <= endTileY; ty++) {
    const wy = ty * GRID_TILE;
    ctx.moveTo(left, wy);
    ctx.lineTo(right, wy);
  }
  ctx.stroke();

  const startSecX = Math.floor(left / SECTOR_SIZE);
  const endSecX = Math.ceil(right / SECTOR_SIZE);
  const startSecY = Math.floor(top / SECTOR_SIZE);
  const endSecY = Math.ceil(bottom / SECTOR_SIZE);

  ctx.strokeStyle = g.majorGrid;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
    const wx = sxIdx * SECTOR_SIZE;
    ctx.moveTo(wx, top);
    ctx.lineTo(wx, bottom);
  }
  for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
    const wy = syIdx * SECTOR_SIZE;
    ctx.moveTo(left, wy);
    ctx.lineTo(right, wy);
  }
  ctx.stroke();

  ctx.strokeStyle = g.crosshair;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
    for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
      const cx = sxIdx * SECTOR_SIZE;
      const cy = syIdx * SECTOR_SIZE;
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
      const cx = sxIdx * SECTOR_SIZE;
      const cy = syIdx * SECTOR_SIZE;
      ctx.moveTo(cx + 56, cy);
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
    }
  }
  ctx.stroke();

  // Optional crisp Naval Carrier Deck runway markings
  if (g.runwayDash) {
    const laneSpacing = SECTOR_SIZE * 2;
    const startLaneY = Math.floor(top / laneSpacing);
    const endLaneY = Math.ceil(bottom / laneSpacing);

    if (g.runwayEdge) {
      ctx.strokeStyle = g.runwayEdge;
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let ly = startLaneY; ly <= endLaneY; ly++) {
        const cy = ly * laneSpacing;
        ctx.moveTo(left, cy - 84);
        ctx.lineTo(right, cy - 84);
        ctx.moveTo(left, cy + 84);
        ctx.lineTo(right, cy + 84);
      }
      ctx.stroke();
    }

    const dashPeriod = 50;
    const dashStartX = Math.floor(left / dashPeriod) * dashPeriod;
    ctx.strokeStyle = g.runwayDash;
    ctx.lineWidth = 4;
    ctx.setLineDash([28, 22]);
    ctx.lineDashOffset = 0;
    ctx.beginPath();
    for (let ly = startLaneY; ly <= endLaneY; ly++) {
      const cy = ly * laneSpacing;
      ctx.moveTo(dashStartX, cy);
      ctx.lineTo(right, cy);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
  }

  // Optional Urban Proving Ground concrete lanes, hazard curbs & low toy-block cover accents
  if (g.laneMarking) {
    const avenueSpacing = SECTOR_SIZE * 2;
    const startAvX = Math.floor(left / avenueSpacing);
    const endAvX = Math.ceil(right / avenueSpacing);
    const startAvY = Math.floor(top / avenueSpacing);
    const endAvY = Math.ceil(bottom / avenueSpacing);
    const dashPeriod = 42;
    const dashStartX = Math.floor(left / dashPeriod) * dashPeriod;
    const dashStartY = Math.floor(top / dashPeriod) * dashPeriod;

    ctx.strokeStyle = g.laneMarking;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([18, 24]);
    ctx.lineDashOffset = 0;
    ctx.beginPath();
    for (let ay = startAvY; ay <= endAvY; ay++) {
      const cy = ay * avenueSpacing + SECTOR_SIZE * 0.5;
      ctx.moveTo(dashStartX, cy);
      ctx.lineTo(right, cy);
    }
    for (let ax = startAvX; ax <= endAvX; ax++) {
      const cx = ax * avenueSpacing + SECTOR_SIZE * 0.5;
      ctx.moveTo(cx, dashStartY);
      ctx.lineTo(cx, bottom);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineDashOffset = 0;
  }

  if (g.hazardStripe) {
    ctx.strokeStyle = g.hazardStripe;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
      for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
        if (((sxIdx + syIdx) & 1) !== 0) continue;
        const sx = sxIdx * SECTOR_SIZE;
        const sy = syIdx * SECTOR_SIZE;
        const inset = 14;
        const leg = 22;
        // Top-left & bottom-right concrete pad hazard corner brackets
        ctx.moveTo(sx + inset, sy + inset + leg);
        ctx.lineTo(sx + inset, sy + inset);
        ctx.lineTo(sx + inset + leg, sy + inset);

        ctx.moveTo(sx + SECTOR_SIZE - inset - leg, sy + SECTOR_SIZE - inset);
        ctx.lineTo(sx + SECTOR_SIZE - inset, sy + SECTOR_SIZE - inset);
        ctx.lineTo(sx + SECTOR_SIZE - inset, sy + SECTOR_SIZE - inset - leg);
      }
    }
    ctx.stroke();
  }

  if (theme.zoneMechanic === 'desert_gust') {
    for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
      for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
        if (!getDesertSandInSector(sxIdx, syIdx, RENDER_PATCH_SCRATCH)) continue;
        const { cx, cy, rx, ry, rot } = RENDER_PATCH_SCRATCH;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.fillStyle = 'rgba(180, 128, 62, 0.34)';
        ctx.strokeStyle = 'rgba(146, 98, 42, 0.36)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Subtle dune ripple lines
        ctx.strokeStyle = 'rgba(245, 214, 158, 0.36)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, ry * 0.12, rx * 0.55, Math.PI * 1.15, Math.PI * 1.85);
        ctx.moveTo(-rx * 0.35, ry * 0.25);
        ctx.quadraticCurveTo(0, ry * 0.08, rx * 0.35, ry * 0.25);
        ctx.stroke();
        ctx.restore();
      }
    }
  } else if (theme.zoneMechanic === 'arctic_ice') {
    for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
      for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
        if (!getArcticIceInSector(sxIdx, syIdx, RENDER_PATCH_SCRATCH)) continue;
        const { cx, cy, rx, ry, rot } = RENDER_PATCH_SCRATCH;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.45)';
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Crisp specular ice sheen streaks
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-rx * 0.42, -ry * 0.12);
        ctx.lineTo(-rx * 0.08, -ry * 0.42);
        ctx.moveTo(-rx * 0.14, ry * 0.18);
        ctx.lineTo(rx * 0.28, -ry * 0.22);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  if (g.coverBlockFill && g.coverBlockTrim && g.coverBlockStud) {
    for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
      for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
        if (!getUrbanBlockInSector(sxIdx, syIdx, RENDER_BLOCK_SCRATCH)) continue;
        const { x: bx, y: by, w: bw, h: bh, horizontal } = RENDER_BLOCK_SCRATCH;

        // Low concrete toy-block tactical cover obstacle (matches O(1) sector collision)
        ctx.fillStyle = 'rgba(9, 13, 22, 0.34)';
        ctx.fillRect(bx + 4, by + 4, bw, bh);

        ctx.fillStyle = g.coverBlockFill;
        ctx.strokeStyle = OUTLINE_COLOR;
        ctx.lineWidth = 2.4;
        ctx.fillRect(bx, by, bw, bh);
        ctx.strokeRect(bx, by, bw, bh);

        ctx.strokeStyle = g.coverBlockTrim;
        ctx.lineWidth = 1.6;
        ctx.strokeRect(bx + 2.5, by + 2.5, bw - 5, bh - 5);

        // Toy-brick stud circles along block top
        ctx.fillStyle = g.coverBlockStud;
        ctx.beginPath();
        if (horizontal) {
          ctx.arc(bx + 15, by + bh * 0.5, 4.4, 0, Math.PI * 2);
          ctx.moveTo(bx + bw - 10.6, by + bh * 0.5);
          ctx.arc(bx + bw - 15, by + bh * 0.5, 4.4, 0, Math.PI * 2);
        } else {
          ctx.arc(bx + bw * 0.5, by + 15, 4.4, 0, Math.PI * 2);
          ctx.moveTo(bx + bw * 0.5 + 4.4, by + bh - 15);
          ctx.arc(bx + bw * 0.5, by + bh - 15, 4.4, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }
  }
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

  const isSuper = g.tier >= 3;
  if (isSuper) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
    ctx.beginPath();
    ctx.arc(x, y, r * 1.38, 0, Math.PI * 2);
    ctx.fill();
  }

  const gemsPalette = theme.gems;
  const fillColor = isSuper
    ? '#FACC15'
    : g.tier === 2
      ? gemsPalette.tier2Fill
      : g.tier === 1
        ? gemsPalette.tier1Fill
        : gemsPalette.tier0Fill;
  const facetColor = isSuper
    ? '#FFFFFF'
    : g.tier === 2
      ? gemsPalette.tier2Facet
      : g.tier === 1
        ? gemsPalette.tier1Facet
        : gemsPalette.tier0Facet;

  ctx.fillStyle = fillColor;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = isSuper ? 2.8 : 2.4;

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
  } else if (e.kind === EnemyKind.SHIELD_BEARER) {
    // Vanguard Shield-Bearer: Armored elite with curved frontal blast shield
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.save();
    ctx.scale(wobble, 2 - wobble);

    // Heavy armored shoulders
    ctx.fillStyle = isFlashing ? '#FFFFFF' : ep.juggernautBody;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3.2;
    traceRoundRect(ctx, -r * 0.96, -r * 0.56, r * 1.92, r * 1.12, 6);
    ctx.fill();
    ctx.stroke();

    // Helmet dome + elite gold crest
    ctx.fillStyle = isFlashing ? '#FFFFFF' : ep.juggernautPlate;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, -1, r * 0.64, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isFlashing) {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(-4, -r * 0.45);
      ctx.lineTo(0, -r * 0.68);
      ctx.lineTo(4, -r * 0.45);
      ctx.lineTo(0, -r * 0.3);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Rotated frontal curved riot/blast shield
    ctx.save();
    ctx.rotate(e.facingAngle);
    const shieldR = r * 1.08;
    const shieldArc = 1.02;

    ctx.lineCap = 'round';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(0, 0, shieldR, -shieldArc, shieldArc);
    ctx.stroke();

    ctx.strokeStyle = e.shieldFlash > 0 ? '#7DD3FC' : '#94A3B8';
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.arc(0, 0, shieldR, -shieldArc, shieldArc);
    ctx.stroke();

    // Amber hazard centerline chevron on shield
    ctx.strokeStyle = e.shieldFlash > 0 ? '#FFFFFF' : '#FACC15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, shieldR, -0.34, 0.34);
    ctx.stroke();

    if (e.shieldFlash > 0) {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.9)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, shieldR + 4.5, -shieldArc * 1.05, shieldArc * 1.05);
      ctx.stroke();
    }
    ctx.restore();
  } else if (e.kind === EnemyKind.FLANKER_RAIDER) {
    // Flanker Raider: Sleek swept recon-raider with dash telegraph & speed streaks
    if (e.elitePhase === 1) {
      // Dash wind-up telegraph ring & arrow
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    ctx.rotate(e.facingAngle);

    if (e.elitePhase === 1) {
      // Forward dash trajectory telegraph line + chevron
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.72)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(r + 4, 0);
      ctx.lineTo(r + 28, 0);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(r + 6, -7);
      ctx.lineTo(r + 14, 0);
      ctx.lineTo(r + 6, 7);
      ctx.stroke();
    } else if (e.elitePhase === 2) {
      // Twin flank dash speed trails
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, -r * 0.55);
      ctx.lineTo(-r * 1.75, -r * 0.72);
      ctx.moveTo(-r * 0.7, r * 0.55);
      ctx.lineTo(-r * 1.75, r * 0.72);
      ctx.stroke();
    }

    // Swept chevron chassis
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#1E293B';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(r * 1.28, 0);
    ctx.lineTo(-r * 0.55, -r * 0.98);
    ctx.lineTo(-r * 0.25, -r * 0.28);
    ctx.lineTo(-r * 0.95, 0);
    ctx.lineTo(-r * 0.25, r * 0.28);
    ctx.lineTo(-r * 0.55, r * 0.98);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (!isFlashing) {
      // Crimson wing fins + glowing amber visor
      ctx.fillStyle = e.elitePhase >= 1 ? '#FB7185' : '#F43F5E';
      ctx.beginPath();
      ctx.moveTo(r * 0.35, 0);
      ctx.lineTo(-r * 0.42, -r * 0.62);
      ctx.lineTo(-r * 0.22, 0);
      ctx.lineTo(-r * 0.42, r * 0.62);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(r * 0.42, 0, r * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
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

function drawEdgeIndicator(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sx: number,
  sy: number,
  color: string,
  scale = 1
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
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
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

function drawObjectiveEdgeArrow(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  sx: number,
  sy: number,
  color: string,
  distanceText: string,
  lang: LanguageCode = DEFAULT_LANGUAGE
): void {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const dx = sx - cx;
  const dy = sy - cy;
  const angle = Math.atan2(dy, dx);

  // Project onto screen boundary margin so the arrow sits cleanly along the viewport edge
  const minX = 38;
  const maxX = width - 38;
  const minY = 76;
  const maxY = height - 34;

  let t = Number.POSITIVE_INFINITY;
  if (dx > 0.001) t = Math.min(t, (maxX - cx) / dx);
  else if (dx < -0.001) t = Math.min(t, (minX - cx) / dx);
  if (dy > 0.001) t = Math.min(t, (maxY - cy) / dy);
  else if (dy < -0.001) t = Math.min(t, (minY - cy) / dy);

  const ix = Number.isFinite(t) ? Math.max(minX, Math.min(maxX, cx + dx * t)) : cx;
  const iy = Number.isFinite(t) ? Math.max(minY, Math.min(maxY, cy + dy * t)) : minY;

  // Arrow head pointing outward toward objective
  ctx.save();
  ctx.translate(ix, iy);
  ctx.rotate(angle);

  ctx.fillStyle = color;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-8, -10);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-8, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Distance badge offset slightly inward toward screen center
  const labelDist = 24;
  const lx = Math.max(40, Math.min(width - 40, ix - Math.cos(angle) * labelDist));
  const ly = Math.max(76, Math.min(height - 24, iy - Math.sin(angle) * labelDist));

  ctx.save();
  ctx.font =
    lang === 'fa'
      ? getFaHudFont(700, 11)
      : `700 11px ${LOCAL_MONO_FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const tw = Math.max(30, ctx.measureText(distanceText).width + 10);
  ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.6;
  traceRoundRect(ctx, lx - tw * 0.5, ly - 9, tw, 18, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(distanceText, lx, ly + 0.5);
  ctx.restore();
}

function drawSignalRelayZone(
  ctx: CanvasRenderingContext2D,
  ev: ActiveMapEvent,
  lang: LanguageCode = DEFAULT_LANGUAGE
): void {
  const x = ev.targetX;
  const y = ev.targetY;
  const r = ev.relayRadius;
  const progress = Math.max(0, Math.min(1, ev.relayProgress));
  const activeColor = ev.playerInsideRelay ? '#10B981' : '#38BDF8';

  ctx.save();
  // Soft floor aura
  ctx.fillStyle = ev.playerInsideRelay
    ? 'rgba(16, 185, 129, 0.16)'
    : 'rgba(56, 189, 248, 0.12)';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  // Outer dashed perimeter ring
  ctx.strokeStyle = activeColor;
  ctx.lineWidth = 2.6;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Background track for 0-100% progress ring
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(x, y, r - 6, 0, Math.PI * 2);
  ctx.stroke();

  // Active 0% -> 100% charge progress arc
  if (progress > 0.005) {
    ctx.strokeStyle = '#10B981';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(x, y, r - 6, -Math.PI * 0.5, -Math.PI * 0.5 + progress * Math.PI * 2);
    ctx.stroke();
  }

  // Center relay beacon pylon
  ctx.fillStyle = '#1E293B';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = activeColor;
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fill();

  // Percentage label above beacon
  const pctNum = Math.round(progress * 100);
  const pctText = lang === 'fa' ? `${formatNumber(pctNum, lang)}٪` : `${pctNum}%`;
  ctx.font = lang === 'fa' ? getFaHudFont(700, 12) : `700 12px ${LOCAL_MONO_FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.strokeText(pctText, x, y - 22);
  ctx.fillStyle = '#F8FAFC';
  ctx.fillText(pctText, x, y - 22);
  ctx.restore();
}

function drawConvoyRoute(ctx: CanvasRenderingContext2D, ev: ActiveMapEvent): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.32)';
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(ev.convoyX, ev.convoyY);
  ctx.lineTo(ev.convoyEndX, ev.convoyEndY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawSupplyConvoyTruck(ctx: CanvasRenderingContext2D, ev: ActiveMapEvent): void {
  const x = ev.convoyX;
  const y = ev.convoyY;
  const r = ev.convoyRadius;
  const flashing = ev.convoyHitFlash > 0;

  ctx.fillStyle = SHADOW_COLOR;
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.72, r * 1.35, r * 0.6, ev.convoyAngle, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ev.convoyAngle);

  // 6 armored heavy tires
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2;
  const wheelXs = [-20, -2, 16];
  for (let i = 0; i < wheelXs.length; i++) {
    ctx.fillRect(wheelXs[i] - 5, -18, 10, 5);
    ctx.strokeRect(wheelXs[i] - 5, -18, 10, 5);
    ctx.fillRect(wheelXs[i] - 5, 13, 10, 5);
    ctx.strokeRect(wheelXs[i] - 5, 13, 10, 5);
  }

  // Rear cargo bed
  ctx.fillStyle = flashing ? '#FFFFFF' : '#B45309';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 3;
  traceRoundRect(ctx, -28, -14, 34, 28, 4);
  ctx.fill();
  ctx.stroke();

  if (!flashing) {
    // Cargo tarpaulin / supply slats
    ctx.fillStyle = '#F59E0B';
    traceRoundRect(ctx, -24, -10, 26, 20, 2);
    ctx.fill();
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-16, -10);
    ctx.lineTo(-16, 10);
    ctx.moveTo(-8, -10);
    ctx.lineTo(-8, 10);
    ctx.stroke();
  }

  // Armored cab
  ctx.fillStyle = flashing ? '#FFFFFF' : '#475569';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 3;
  traceRoundRect(ctx, 6, -13, 20, 26, 4);
  ctx.fill();
  ctx.stroke();

  if (!flashing) {
    // Cyan armored windshield visor
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    traceRoundRect(ctx, 15, -9, 6, 18, 2);
    ctx.fill();
    ctx.stroke();

    // Headlight beams
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(25, -9, 3, 4);
    ctx.fillRect(25, 5, 3, 4);
  }

  ctx.restore();

  // Prominent Convoy HP bar above truck
  const bw = 64;
  const bh = 6.5;
  const bx = x - bw * 0.5;
  const by = y - r - 14;
  const pct = Math.max(0, ev.convoyHp / ev.convoyMaxHp);

  ctx.fillStyle = OUTLINE_COLOR;
  ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(bx, by, bw * pct, bh);
}

function drawDangerAirstrikeCircle(
  ctx: CanvasRenderingContext2D,
  ac: AirstrikeCircle
): void {
  const progress = Math.max(0, Math.min(1, 1 - ac.fuse / ac.maxFuse));
  const pulse = 0.16 + Math.sin(progress * Math.PI * 6) * 0.05;

  ctx.save();
  // Outer red warning zone
  ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`;
  ctx.beginPath();
  ctx.arc(ac.x, ac.y, ac.radius, 0, Math.PI * 2);
  ctx.fill();

  // Inner growing shell impact fill
  ctx.fillStyle = 'rgba(239, 68, 68, 0.34)';
  ctx.beginPath();
  ctx.arc(ac.x, ac.y, ac.radius * progress, 0, Math.PI * 2);
  ctx.fill();

  // Bold red dashed boundary
  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.arc(ac.x, ac.y, ac.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Center impact reticle
  ctx.strokeStyle = '#FCA5A5';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(ac.x - 8, ac.y);
  ctx.lineTo(ac.x + 8, ac.y);
  ctx.moveTo(ac.x, ac.y - 8);
  ctx.lineTo(ac.x, ac.y + 8);
  ctx.stroke();
  ctx.restore();
}

function drawFireZone(ctx: CanvasRenderingContext2D, fz: FireZone): void {
  const fade = Math.min(1, fz.life / 0.6);
  const flicker = 0.92 + Math.sin(fz.life * 16 + fz.x) * 0.08;
  const r = fz.radius * flicker;

  ctx.save();
  ctx.globalAlpha = fade * 0.42;
  ctx.fillStyle = '#F97316';
  ctx.beginPath();
  ctx.arc(fz.x, fz.y, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = fade * 0.72;
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 2.4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(fz.x, fz.y, fz.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cartoon flame tongues inside zone
  ctx.globalAlpha = fade * 0.85;
  for (let i = 0; i < 4; i++) {
    const a = i * (Math.PI * 0.5) + fz.life * 1.4;
    const dist = fz.radius * 0.44;
    const fx = fz.x + Math.cos(a) * dist;
    const fy = fz.y + Math.sin(a) * dist;
    const fh = 10 + Math.sin(fz.life * 18 + i * 2) * 3;
    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(fx, fy - fh);
    ctx.lineTo(fx + 5.5, fy + 3);
    ctx.lineTo(fx - 5.5, fy + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawSupplyCrate(ctx: CanvasRenderingContext2D, c: SupplyCrate): void {
  const r = c.radius;
  const flashing = c.hitFlash > 0;

  // Ground shadow
  ctx.fillStyle = SHADOW_COLOR;
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + r * 0.95, r * 1.05, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(c.x, c.y);

  // Outer steel frame
  ctx.fillStyle = flashing ? '#FFFFFF' : '#B45309';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 3.2;
  traceRoundRect(ctx, -r, -r, r * 2, r * 2, 5);
  ctx.fill();
  ctx.stroke();

  if (!flashing) {
    // Wooden inner plank panel
    ctx.fillStyle = '#D97706';
    ctx.lineWidth = 2.2;
    traceRoundRect(ctx, -r * 0.76, -r * 0.76, r * 1.52, r * 1.52, 3);
    ctx.fill();
    ctx.stroke();

    // Diagonal brace
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, r * 0.65);
    ctx.lineTo(r * 0.65, -r * 0.65);
    ctx.stroke();

    // Metal corner brackets & rivets
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.6;
    const corners = [
      [-r + 3, -r + 3],
      [r - 7, -r + 3],
      [-r + 3, r - 7],
      [r - 7, r - 7],
    ];
    for (let i = 0; i < corners.length; i++) {
      ctx.fillRect(corners[i][0], corners[i][1], 4, 4);
    }

    // Center amber supply stencil
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  if (c.hp < c.maxHp && c.hp > 0) {
    const bw = r * 1.8;
    const bh = 5;
    const bx = c.x - bw * 0.5;
    const by = c.y - r - 11;
    const pct = Math.max(0, c.hp / c.maxHp);

    ctx.fillStyle = OUTLINE_COLOR;
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(bx, by, bw * pct, bh);
  }
}

function drawPickup(ctx: CanvasRenderingContext2D, pk: Pickup): void {
  const bobY = Math.sin(pk.bobPhase) * 3;
  const x = pk.x;
  const y = pk.y + bobY;
  const r = pk.radius;

  ctx.fillStyle = SHADOW_COLOR;
  ctx.beginPath();
  ctx.ellipse(pk.x, pk.y + r * 0.95, r * 0.9, r * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(x, y);

  if (pk.kind === PickupKind.MEDKIT) {
    // Soft green aura
    ctx.fillStyle = 'rgba(16, 185, 129, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    traceRoundRect(ctx, -r, -r * 0.85, r * 2, r * 1.7, 5);
    ctx.fill();
    ctx.stroke();

    // Red medical cross
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-3, -r * 0.55, 6, r * 1.1);
    ctx.fillRect(-r * 0.55, -3, r * 1.1, 6);
  } else if (pk.kind === PickupKind.SUPER_MAGNET) {
    // Cyan magnetic aura
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Horseshoe U-magnet
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 9.5;
    ctx.beginPath();
    ctx.arc(0, -1, r * 0.62, 0, Math.PI, false);
    ctx.stroke();

    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(0, -1, r * 0.62, 0, Math.PI, false);
    ctx.stroke();

    // Magnet silver tips
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.fillRect(-r * 0.62 - 3.5, -6, 7, 6);
    ctx.strokeRect(-r * 0.62 - 3.5, -6, 7, 6);
    ctx.fillRect(r * 0.62 - 3.5, -6, 7, 6);
    ctx.strokeRect(r * 0.62 - 3.5, -6, 7, 6);
  } else if (pk.kind === PickupKind.TACTICAL_NUKE) {
    // Amber hazard aura
    ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Yellow hazard canister
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Trefoil blades inside
    ctx.fillStyle = OUTLINE_COLOR;
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i++) {
      const a = i * ((Math.PI * 2) / 3) - Math.PI * 0.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r * 0.72, a - 0.36, a + 0.36);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pk.kind === PickupKind.OVERCLOCK_SURGE) {
    // Electric cyan surge aura
    ctx.fillStyle = 'rgba(34, 211, 238, 0.3)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Hexagonal power core
    ctx.fillStyle = '#0891B2';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
      const vx = Math.cos(a) * r;
      const vy = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // High-contrast golden lightning bolt inside
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(2, -r * 0.62);
    ctx.lineTo(-r * 0.38, r * 0.05);
    ctx.lineTo(-0.5, r * 0.05);
    ctx.lineTo(-2, r * 0.62);
    ctx.lineTo(r * 0.38, -r * 0.05);
    ctx.lineTo(0.5, -r * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (pk.kind === PickupKind.BONUS_MEDAL) {
    // Warm gold medallion aura
    ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.48, 0, Math.PI * 2);
    ctx.fill();

    // Crimson/sky tactical ribbon crown
    ctx.fillStyle = '#E11D48';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.55);
    ctx.lineTo(-r * 0.7, -r * 1.08);
    ctx.lineTo(0, -r * 0.85);
    ctx.lineTo(r * 0.7, -r * 1.08);
    ctx.lineTo(r * 0.55, -r * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold coin medallion body
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.86, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(0, r * 0.08, r * 0.62, 0, Math.PI * 2);
    ctx.fill();

    // Crisp 5-point star emblem
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI * 0.5;
      const rad = i % 2 === 0 ? r * 0.44 : r * 0.19;
      const sx = Math.cos(a) * rad;
      const sy = r * 0.08 + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    // BOSS_DROP: Golden winged supply pod
    ctx.fillStyle = 'rgba(250, 204, 21, 0.38)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.65, 0, Math.PI * 2);
    ctx.fill();

    // Wings
    ctx.fillStyle = '#FEF08A';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-r * 0.6, 0);
    ctx.lineTo(-r * 1.45, -r * 0.65);
    ctx.lineTo(-r * 1.15, r * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(r * 0.6, 0);
    ctx.lineTo(r * 1.45, -r * 0.65);
    ctx.lineTo(r * 1.15, r * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Golden pod core
    ctx.fillStyle = '#FACC15';
    traceRoundRect(ctx, -r * 0.8, -r * 0.8, r * 1.6, r * 1.6, 5);
    ctx.fill();
    ctx.stroke();

    // Star / chevron emblem
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.48);
    ctx.lineTo(r * 0.36, r * 0.15);
    ctx.lineTo(0, r * 0.45);
    ctx.lineTo(-r * 0.36, r * 0.15);
    ctx.closePath();
    ctx.fill();
  }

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

  if (p.evolutions.ion_storm) {
    const pulse = 0.5 + 0.5 * Math.sin(p.ionArcCooldown * 18 + p.orbitAngle * 3);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 9 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    for (let k = 0; k < 3; k++) {
      const a = p.orbitAngle * 2.2 + k * ((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * (r + 10), p.y + Math.sin(a) * (r + 10), 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (p.overclockTimer > 0) {
    const spin = p.walkPhase * 0.6 + p.overclockTimer * 6;
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.78)';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 6.5, spin, spin + Math.PI * 0.78);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.78)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 6.5, spin + Math.PI, spin + Math.PI * 1.78);
    ctx.stroke();
  }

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
  } else if (p.characterId === 'nuclear_scientist') {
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
  } else if (p.characterId === 'admiral') {
    // Commodore Tubboat: Oversized captain's hat, rubber ducky sidekick, and giant binoculars
    drawBoots(ctx, r, stride);

    // Giant binoculars held forward toward aimAngle
    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    traceRoundRect(ctx, r * 0.45, -9, r * 0.72, 7.5, 2.5);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, r * 0.45, 1.5, r * 0.72, 7.5, 2.5);
    ctx.fill();
    ctx.stroke();
    // Cyan binocular lenses
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(r * 1.05, -7.5, 3, 4.5);
    ctx.fillRect(r * 1.05, 3, 3, 4.5);
    ctx.restore();

    // Navy commodore coat & gold epaulettes
    ctx.fillStyle = '#1E3A8A';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 2, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.lineWidth = 2.2;
    traceRoundRect(ctx, -r * 0.96, -3, 7, 6, 2);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, r * 0.96 - 7, -3, 7, 6, 2);
    ctx.fill();
    ctx.stroke();

    // Face
    ctx.fillStyle = '#FED7AA';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -1, r * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Oversized crisp white & navy captain's hat
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -6, r * 0.98, r * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gold cap button & visor brim
    ctx.fillStyle = '#FACC15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -8, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -1, r * 0.78, 4, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Rubber ducky sidekick perched on left shoulder
    const duckBob = Math.sin(p.walkPhase * 1.3) * 1.8;
    ctx.save();
    ctx.translate(-r * 0.92, -6 + duckBob);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(1, -3, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(4.5, -3.5);
    ctx.lineTo(8.5, -2.5);
    ctx.lineTo(4.5, -1.5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (p.characterId === 'artillery_ace') {
    // Capt. Triggerfinger: Orange flak vest, dome helmet, brass goggles & mortar rangefinder
    drawBoots(ctx, r, stride);

    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.fillStyle = '#EA580C';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    traceRoundRect(ctx, r * 0.18, -6.5, r * 0.95, 13, 3.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(r * 0.92, -4.5, 4, 9);
    if (p.muzzleFlashTimer > 0) {
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = '#FB923C';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(r * 1.32, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Flak body
    ctx.fillStyle = '#FB923C';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 2, r * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Earmuffs
    ctx.fillStyle = '#F97316';
    ctx.lineWidth = 2.2;
    traceRoundRect(ctx, -r * 0.92, -6, 6, 10, 2.5);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, r * 0.92 - 6, -6, 6, 10, 2.5);
    ctx.fill();
    ctx.stroke();

    // Helmet & brass goggles
    ctx.fillStyle = '#475569';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, -2, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const gx = Math.cos(p.aimAngle) * 2.2;
    const gy = Math.sin(p.aimAngle) * 1.8;
    ctx.fillStyle = '#FACC15';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(gx - 5, gy - 2, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(gx + 5, gy - 2, 4.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(gx - 5, gy - 2, 2.2, 0, Math.PI * 2);
    ctx.arc(gx + 5, gy - 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.characterId === 'cyber_commando') {
    // Lt. Glitchbyte: Indigo armor, violet pauldrons, cyan visor & shoulder antenna
    drawBoots(ctx, r, stride);

    // Subtle energy pulse emitter forward
    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.fillStyle = '#312E81';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    traceRoundRect(ctx, r * 0.25, -5, r * 0.85, 10, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(r * 0.88, -3, 4, 6);
    ctx.restore();

    // Indigo armor torso
    ctx.fillStyle = '#312E81';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 2, r * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Violet shoulder pads
    ctx.fillStyle = '#A855F7';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-11, 1, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(11, 1, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Helmet + crest + neon cyan visor
    ctx.fillStyle = '#1E1B4B';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, -2, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#C084FC';
    ctx.lineWidth = 1.8;
    traceRoundRect(ctx, -2.5, -12, 5, 7, 1.5);
    ctx.fill();
    ctx.stroke();

    const gx = Math.cos(p.aimAngle) * 2.5;
    const gy = Math.sin(p.aimAngle) * 2;
    ctx.fillStyle = '#22D3EE';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    traceRoundRect(ctx, gx - 9, gy - 4.5, 18, 6, 2.5);
    ctx.fill();
    ctx.stroke();

    // Shoulder antenna tip
    ctx.fillStyle = '#22D3EE';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(12, -10, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (p.characterId === 'ballistics_engineer') {
    // Eng. Ricochet: Cyan tech jacket, railgun carbine & dual cyan visor helmet
    drawBoots(ctx, r, stride);

    // Sleek coil rail-carbine held toward aimAngle
    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    traceRoundRect(ctx, r * 0.25, -4.5, r * 1.1, 9, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(r * 0.65, -3, 3.5, 6);
    ctx.fillRect(r * 0.95, -3, 3.5, 6);
    if (p.muzzleFlashTimer > 0) {
      ctx.fillStyle = '#ECFEFF';
      ctx.strokeStyle = '#22D3EE';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(r * 1.48, 0, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Cyan tech torso & dark slate chest plate
    ctx.fillStyle = '#0E7490';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 2, r * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    ctx.lineWidth = 2;
    traceRoundRect(ctx, -9, -2, 18, 13, 3);
    ctx.fill();
    ctx.stroke();

    // Engineer dome helmet & dual cyan optic visor
    ctx.fillStyle = '#334155';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, -2, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.lineWidth = 1.8;
    traceRoundRect(ctx, -2.5, -11, 5, 6, 1.5);
    ctx.fill();
    ctx.stroke();

    const gx = Math.cos(p.aimAngle) * 2.4;
    const gy = Math.sin(p.aimAngle) * 1.8;
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.8;
    traceRoundRect(ctx, gx - 8.5, gy - 4.5, 17, 6.5, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.arc(gx - 4, gy - 1.2, 2.2, 0, Math.PI * 2);
    ctx.arc(gx + 4, gy - 1.2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.characterId === 'fortification_officer') {
    // Corp. Sandbag: Emerald armored vest, metallic pads, amber hard-hat & turret beacon
    drawBoots(ctx, r, stride);

    // Compact turret-deployer transceiver pod held toward aimAngle
    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    traceRoundRect(ctx, r * 0.35, -6, r * 0.72, 12, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#34D399';
    ctx.beginPath();
    ctx.arc(r * 0.78, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Emerald pioneer vest
    ctx.fillStyle = '#047857';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 2, r * 0.96, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Metallic shoulder pads
    ctx.fillStyle = '#94A3B8';
    ctx.lineWidth = 2.2;
    traceRoundRect(ctx, -r * 0.94, -3, 7, 7, 2);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, r * 0.94 - 7, -3, 7, 7, 2);
    ctx.fill();
    ctx.stroke();

    // Bright amber hard-hat with brim
    ctx.fillStyle = '#F59E0B';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0, -2, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FEF08A';
    ctx.lineWidth = 1.8;
    traceRoundRect(ctx, -2.5, -10.5, 5, 6, 1.5);
    ctx.fill();
    ctx.stroke();

    // Shoulder beacon antenna
    ctx.fillStyle = '#34D399';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(-11, -9, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    // Quartermaster Crate: Clipboards, steaming coffee mug, and cargo vest
    drawBoots(ctx, r, stride);

    // Held clipboard toward aimAngle
    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.fillStyle = '#B45309';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.5;
    traceRoundRect(ctx, r * 0.42, -7.5, r * 0.72, 15, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(r * 0.52, -5.5, r * 0.5, 11);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(r * 0.44, -2.5, 3, 5);
    ctx.restore();

    // Tan cargo vest over slate sleeves
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 2, r * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#D97706';
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, -r * 0.75, -4, r * 1.5, r * 1.1, 4);
    ctx.fill();
    ctx.stroke();

    // Cargo vest pockets
    ctx.fillStyle = '#F59E0B';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-10, 4, 6, 5.5);
    ctx.strokeRect(-10, 4, 6, 5.5);
    ctx.fillRect(4, 4, 6, 5.5);
    ctx.strokeRect(4, 4, 6, 5.5);

    // Head & practical visor cap
    ctx.fillStyle = '#FDE68A';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, -3, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0EA5E9';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, -7, r * 0.66, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // White coffee mug on left side
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.2;
    traceRoundRect(ctx, -r * 1.05, -2, 8.5, 9, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#78350F';
    ctx.fillRect(-r * 1.05 + 1.5, -0.5, 5.5, 3);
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

  const isSawblade = p.evolutions.plasma_sawblades;

  ctx.strokeStyle = isSawblade ? 'rgba(56, 189, 248, 0.34)' : 'rgba(34, 197, 94, 0.22)';
  ctx.lineWidth = isSawblade ? 2.5 : 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.orbitRadius, 0, Math.PI * 2);
  ctx.stroke();

  const count = getOrbStats(rank, isSawblade).count;
  const step = (Math.PI * 2) / count;
  const orbR = p.orbSize;

  for (let i = 0; i < count; i++) {
    const a = p.orbitAngle + i * step;
    const ox = p.x + Math.cos(a) * p.orbitRadius;
    const oy = p.y + Math.sin(a) * p.orbitRadius;

    if (isSawblade) {
      // Plasma Sawblades: fast-spinning 8-tooth cyan/gold energy sawblades
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.beginPath();
      ctx.arc(ox, oy, orbR * 1.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(p.bladeSpinAngle + i * 0.6);

      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      const teeth = 8;
      for (let t = 0; t < teeth * 2; t++) {
        const ta = (t * Math.PI) / teeth;
        const tr = t % 2 === 0 ? orbR * 1.18 : orbR * 0.68;
        const tx = Math.cos(ta) * tr;
        const ty = Math.sin(ta) * tr;
        if (t === 0) ctx.moveTo(tx, ty);
        else ctx.lineTo(tx, ty);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(0, 0, orbR * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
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
}

function drawHomingMissile(ctx: CanvasRenderingContext2D, m: Missile): void {
  const angle = Math.atan2(m.vy, m.vx);

  ctx.strokeStyle = m.isEvolved ? 'rgba(250, 204, 21, 0.78)' : 'rgba(251, 146, 60, 0.55)';
  ctx.lineWidth = m.radius * (m.isEvolved ? 1.55 : 1.3);
  ctx.beginPath();
  ctx.moveTo(m.prevX, m.prevY);
  ctx.lineTo(m.x, m.y);
  ctx.stroke();

  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(angle);

  ctx.fillStyle = m.isEvolved ? '#FACC15' : '#F8FAFC';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(m.radius * 1.65, 0);
  ctx.lineTo(-m.radius * 0.9, -m.radius * 0.85);
  ctx.lineTo(-m.radius * 0.6, 0);
  ctx.lineTo(-m.radius * 0.9, m.radius * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = m.isEvolved ? '#F97316' : '#EF4444';
  ctx.beginPath();
  ctx.moveTo(m.radius * 1.55, 0);
  ctx.lineTo(m.radius * 0.2, -m.radius * 0.5);
  ctx.lineTo(m.radius * 0.2, m.radius * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawGaussSlug(ctx: CanvasRenderingContext2D, m: Missile): void {
  const angle = Math.atan2(m.vy, m.vx);

  ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(m.prevX, m.prevY);
  ctx.lineTo(m.x, m.y);
  ctx.stroke();

  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(angle);

  ctx.fillStyle = '#22D3EE';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.lineTo(-3, -4.5);
  ctx.lineTo(-9, 0);
  ctx.lineTo(-3, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-2, -2);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-2, 2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawRailgunLance(ctx: CanvasRenderingContext2D, m: Missile): void {
  const angle = Math.atan2(m.vy, m.vx);

  ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(m.prevX, m.prevY);
  ctx.lineTo(m.x, m.y);
  ctx.stroke();

  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(m.prevX, m.prevY);
  ctx.lineTo(m.x, m.y);
  ctx.stroke();

  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(angle);

  ctx.fillStyle = '#38BDF8';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-4, -5.5);
  ctx.lineTo(-14, 0);
  ctx.lineTo(-4, 5.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-3, -2.5);
  ctx.lineTo(-9, 0);
  ctx.lineTo(-3, 2.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawTurretBullet(ctx: CanvasRenderingContext2D, m: Missile): void {
  const angle = Math.atan2(m.vy, m.vx);

  ctx.strokeStyle = m.isEvolved ? 'rgba(250, 204, 21, 0.65)' : 'rgba(52, 211, 153, 0.55)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(m.prevX, m.prevY);
  ctx.lineTo(m.x, m.y);
  ctx.stroke();

  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(angle);

  ctx.fillStyle = m.isEvolved ? '#FACC15' : '#A7F3D0';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2;
  traceRoundRect(ctx, -6, -2.8, 13, 5.6, 2.5);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawTurretRocket(ctx: CanvasRenderingContext2D, m: Missile): void {
  const angle = Math.atan2(m.vy, m.vx);

  ctx.strokeStyle = 'rgba(249, 115, 22, 0.72)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(m.prevX, m.prevY);
  ctx.lineTo(m.x, m.y);
  ctx.stroke();

  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(angle);

  ctx.fillStyle = '#FACC15';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.2;
  traceRoundRect(ctx, -7, -3.5, 13, 7, 2.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.moveTo(9.5, 0);
  ctx.lineTo(3, -3.5);
  ctx.lineTo(3, 3.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawElectricTrail(ctx: CanvasRenderingContext2D, b: BeamSegment): void {
  const alpha = Math.max(0, Math.min(1, b.life / b.maxLife));
  ctx.save();

  ctx.globalAlpha = alpha * 0.36;
  ctx.strokeStyle = '#22D3EE';
  ctx.lineWidth = b.width;
  ctx.beginPath();
  ctx.moveTo(b.x1, b.y1);
  ctx.lineTo(b.x2, b.y2);
  ctx.stroke();

  // Zero-GC deterministic electric spark spine
  const dx = b.x2 - b.x1;
  const dy = b.y2 - b.y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const flicker = b.life * 28 + b.seed;

  ctx.globalAlpha = alpha * 0.92;
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(b.x1, b.y1);
  for (let s = 1; s <= 3; s++) {
    const t = s / 4;
    const jitter = Math.sin(flicker + s * 2.7) * 5.5;
    ctx.lineTo(b.x1 + dx * t + nx * jitter, b.y1 + dy * t + ny * jitter);
  }
  ctx.lineTo(b.x2, b.y2);
  ctx.stroke();

  ctx.restore();
}

function drawLightningArc(ctx: CanvasRenderingContext2D, b: BeamSegment): void {
  const alpha = Math.max(0, Math.min(1, b.life / b.maxLife));
  const dx = b.x2 - b.x1;
  const dy = b.y2 - b.y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  const steps = Math.max(4, Math.min(8, Math.round(len / 28)));
  const jitterAmp = Math.min(16, len * 0.12);
  const flicker = b.life * 45 + b.seed;

  ctx.save();

  // Outer electric cyan glow
  ctx.globalAlpha = alpha * 0.55;
  ctx.strokeStyle = b.color || '#38BDF8';
  ctx.lineWidth = b.width * 2.2;
  ctx.beginPath();
  ctx.moveTo(b.x1, b.y1);
  for (let s = 1; s < steps; s++) {
    const t = s / steps;
    const off = Math.sin(flicker + s * 3.1) * jitterAmp;
    ctx.lineTo(b.x1 + dx * t + nx * off, b.y1 + dy * t + ny * off);
  }
  ctx.lineTo(b.x2, b.y2);
  ctx.stroke();

  // Crisp bright core arc
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = Math.max(1.8, b.width * 0.7);
  ctx.beginPath();
  ctx.moveTo(b.x1, b.y1);
  for (let s = 1; s < steps; s++) {
    const t = s / steps;
    const off = Math.sin(flicker + s * 3.1) * jitterAmp;
    ctx.lineTo(b.x1 + dx * t + nx * off, b.y1 + dy * t + ny * off);
  }
  ctx.lineTo(b.x2, b.y2);
  ctx.stroke();

  ctx.restore();
}

function drawRailBeam(ctx: CanvasRenderingContext2D, b: BeamSegment): void {
  const alpha = Math.max(0, Math.min(1, b.life / b.maxLife));
  ctx.save();

  // Outer hyper-velocity cyan bloom
  ctx.globalAlpha = alpha * 0.45;
  ctx.strokeStyle = b.color || '#22D3EE';
  ctx.lineWidth = b.width * 2.5 * alpha;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(b.x1, b.y1);
  ctx.lineTo(b.x2, b.y2);
  ctx.stroke();

  // Crisp bright lance core
  ctx.globalAlpha = alpha * 0.95;
  ctx.strokeStyle = '#ECFEFF';
  ctx.lineWidth = Math.max(1.8, b.width * 0.65 * alpha);
  ctx.beginPath();
  ctx.moveTo(b.x1, b.y1);
  ctx.lineTo(b.x2, b.y2);
  ctx.stroke();

  ctx.restore();
}

function drawSentryTurret(ctx: CanvasRenderingContext2D, t: SentryTurret): void {
  const pop = t.deployAnim < 1 ? 0.55 + Math.sin(t.deployAnim * Math.PI * 0.5) * 0.45 : 1;
  const fade = t.life < 0.7 ? Math.max(0.25, t.life / 0.7) : 1;

  // Perimeter Bastion Drop ring aura for Ultimate-deployed turrets
  if (t.isUltimate) {
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 23 * pop, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Faint range/shield aura for Autonomous Bastion
  if (t.isEvolved) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.07)';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.25)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 92, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Ground shadow
  ctx.fillStyle = SHADOW_COLOR;
  ctx.beginPath();
  ctx.ellipse(t.x, t.y + 11, 16 * pop, 7 * pop, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(t.x, t.y);
  ctx.scale(pop, pop);

  // Tripod / armored base legs
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let k = 0; k < 3; k++) {
    const la = -Math.PI * 0.5 + k * ((Math.PI * 2) / 3);
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(la) * 14, Math.sin(la) * 14);
  }
  ctx.stroke();

  ctx.strokeStyle = t.isEvolved ? '#D97706' : '#475569';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let k = 0; k < 3; k++) {
    const la = -Math.PI * 0.5 + k * ((Math.PI * 2) / 3);
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(la) * 14, Math.sin(la) * 14);
  }
  ctx.stroke();

  // Base chassis pad
  ctx.fillStyle = t.isEvolved ? '#F59E0B' : '#334155';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, t.isEvolved ? 12 : 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Rotating turret head & barrel(s)
  ctx.save();
  ctx.rotate(t.aimAngle);
  const rec = -t.recoil;

  if (t.isEvolved) {
    // Twin heavy barrels
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, 4 + rec, -7.5, 16, 4.5, 1.5);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, 4 + rec, 3, 16, 4.5, 1.5);
    ctx.fill();
    ctx.stroke();

    // Side micro-rocket pods
    ctx.fillStyle = '#EF4444';
    traceRoundRect(ctx, -6, -12, 10, 4.5, 1.5);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, -6, 7.5, 10, 4.5, 1.5);
    ctx.fill();
    ctx.stroke();

    // Bastion armored dome
    ctx.fillStyle = '#FACC15';
    traceRoundRect(ctx, -9 + rec * 0.4, -8, 16, 16, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(1 + rec * 0.4, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    if (t.muzzleFlashTimer > 0) {
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(21 + rec, -5.2, 4.5, 0, Math.PI * 2);
      ctx.arc(21 + rec, 5.2, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Single rapid-fire barrel
    ctx.fillStyle = '#94A3B8';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, 4 + rec, -3, 15, 6, 2);
    ctx.fill();
    ctx.stroke();

    // Olive/emerald toy-soldier turret housing
    ctx.fillStyle = '#10B981';
    traceRoundRect(ctx, -8 + rec * 0.4, -7, 15, 14, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ECFDF5';
    ctx.beginPath();
    ctx.arc(rec * 0.4, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();

    if (t.muzzleFlashTimer > 0) {
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(21 + rec, 0, 4.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  ctx.restore();

  // Compact duration timer bar below turret
  const bw = t.isEvolved ? 30 : 24;
  const bh = 3.5;
  const bx = t.x - bw * 0.5;
  const by = t.y + 15;
  const pct = Math.max(0, Math.min(1, t.life / t.maxLife));
  ctx.fillStyle = OUTLINE_COLOR;
  ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = t.isEvolved ? '#FACC15' : '#34D399';
  ctx.fillRect(bx, by, bw * pct, bh);
}

function drawMortarGroundMarker(
  ctx: CanvasRenderingContext2D,
  m: Missile,
  theme: ThemeConfig
): void {
  ctx.strokeStyle = m.isEvolved ? '#F97316' : theme.explosions.mortarRing;
  ctx.globalAlpha = 0.25 + m.arcProgress * 0.35;
  ctx.lineWidth = m.isEvolved ? 2.5 : 2;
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

  ctx.fillStyle = m.isEvolved ? '#B91C1C' : '#334155';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = m.isEvolved ? '#FEF08A' : theme.explosions.mortarCore;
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

function drawThermalVent(ctx: CanvasRenderingContext2D, v: ThermalVent): void {
  ctx.save();
  if (v.timer > 0) {
    const progress = Math.max(0, Math.min(1, 1 - v.timer / v.maxTimer));
    const pulse = 0.14 + Math.sin(progress * Math.PI * 6) * 0.05;

    ctx.fillStyle = `rgba(249, 115, 22, ${pulse})`;
    ctx.beginPath();
    ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(251, 146, 60, 0.34)';
    ctx.beginPath();
    ctx.arc(v.x, v.y, v.radius * progress, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#EA580C';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Glowing thermal vent fissure at center
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#9A3412';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(v.x, v.y, 7 + progress * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (v.eruptTimer > 0) {
    const fade = Math.max(0, Math.min(1, v.eruptTimer / 0.45));
    ctx.globalAlpha = fade * 0.55;
    ctx.fillStyle = '#FB923C';
    ctx.beginPath();
    ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = fade * 0.85;
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(v.x, v.y, v.radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawZoneDirectionalCue(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  zh: ZoneHazardState,
  lang: LanguageCode = DEFAULT_LANGUAGE
): void {
  const isWind = zh.mechanic === 'desert_gust';
  const isTelegraph = zh.phase === 'telegraph';
  const angle = Math.atan2(zh.dirY, zh.dirX);
  const accent = isWind ? '#F59E0B' : '#38BDF8';
  const canvasTr = getTranslations(lang).canvas;
  const label = isWind
    ? isTelegraph
      ? canvasTr.sandGustInbound
      : canvasTr.sandGustActive
    : isTelegraph
      ? canvasTr.deckRollInbound
      : canvasTr.deckRollActive;

  const pulse = isTelegraph
    ? 0.55 + Math.sin((zh.timer / Math.max(0.1, zh.maxTimer)) * Math.PI * 8) * 0.3
    : 0.45 + zh.strength * 0.4;

  // Compact top-center indicator badge below HUD timer bar (uses Lalezar arcade callout face in fa)
  const boxW = lang === 'fa' ? 196 : 152;
  const boxH = lang === 'fa' ? 26 : 22;
  const cx = width * 0.5;
  const cy = Math.min(height * 0.22, 86);

  ctx.save();
  ctx.globalAlpha = Math.min(0.92, pulse + 0.2);
  ctx.fillStyle = 'rgba(9, 13, 22, 0.82)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.6;
  traceRoundRect(ctx, cx - boxW * 0.5, cy - boxH * 0.5, boxW, boxH, 6);
  ctx.fill();
  ctx.stroke();

  // Directional arrow glyph inside badge
  ctx.save();
  ctx.translate(cx - boxW * 0.5 + 16, cy);
  ctx.rotate(angle);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-4, -4.5);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-4, 4.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.font =
    lang === 'fa'
      ? getFaDisplayFont(14)
      : `700 10px ${LOCAL_MONO_FONT_STACK}`;
  ctx.fillStyle = '#F8FAFC';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, cx + 10, cy + 0.5);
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
