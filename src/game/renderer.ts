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
import { getOrbStats, getReconDroneStats } from './upgrades';
import {
  ARCTIC_ARENA_HALF,
  ARCTIC_ARENA_SIZE,
  ARCTIC_MAP_SRC,
  ARCTIC_OUTSIDE_COLOR,
  clampArcticCamera,
  ensureArcticLayoutMaskLoaded,
  getArcticMaskOverlayCanvas,
  getArcticSpawnAnchors,
  hasArcticLineOfSight,
  isArcticPointWalkable,
} from './arcticArena';
import {
  clampDesertCamera,
  DESERT_ARENA_HALF,
  DESERT_ARENA_SIZE,
  DESERT_MAP_FALLBACK_SRC,
  DESERT_MAP_SRC,
  DESERT_OUTSIDE_COLOR,
  ensureDesertLayoutMaskLoaded,
  getDesertMaskOverlayCanvas,
  getDesertSpawnAnchors,
  hasDesertLineOfSight,
  isDesertPointWalkable,
} from './desertArena';
import {
  clampJungleCamera,
  ensureJungleLayoutMaskLoaded,
  getJungleMaskOverlayCanvas,
  getJungleSpawnAnchors,
  hasJungleLineOfSight,
  isJunglePointWalkable,
  JUNGLE_ARENA_HALF,
  JUNGLE_ARENA_SIZE,
  JUNGLE_MAP_SRC,
  JUNGLE_OUTSIDE_COLOR,
} from './jungleArena';
import {
  clampNavalCamera,
  ensureNavalLayoutMaskLoaded,
  getNavalMaskOverlayCanvas,
  getNavalSpawnAnchors,
  hasNavalLineOfSight,
  isNavalPointWalkable,
  NAVAL_ARENA_HALF,
  NAVAL_ARENA_SIZE,
  NAVAL_MAP_SRC,
  NAVAL_OUTSIDE_COLOR,
} from './navalArena';
import {
  clampUrbanCamera,
  ensureUrbanLayoutMaskLoaded,
  getUrbanMaskOverlayCanvas,
  getUrbanSpawnAnchors,
  hasUrbanLineOfSight,
  isUrbanPointWalkable,
  URBAN_ARENA_HALF,
  URBAN_ARENA_SIZE,
  URBAN_MAP_SRC,
  URBAN_OUTSIDE_COLOR,
} from './urbanArena';
import {
  clampVolcanicCamera,
  ensureVolcanicLayoutMaskLoaded,
  getVolcanicMaskOverlayCanvas,
  getVolcanicSpawnAnchors,
  hasVolcanicLineOfSight,
  isVolcanicPointWalkable,
  VOLCANIC_ARENA_HALF,
  VOLCANIC_ARENA_SIZE,
  VOLCANIC_MAP_SRC,
  VOLCANIC_OUTSIDE_COLOR,
} from './volcanicArena';
import {
  BossMortarZone,
  getBossDefinitionByType,
  isBossTypeAerial,
} from './bosses';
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

let desertMapImg: HTMLImageElement | null = null;
let desertMapLoaded = false;
let desertMapLoadStarted = false;

let desertVignetteGrad: CanvasGradient | null = null;
let desertVignetteW = 0;
let desertVignetteH = 0;

let desertMapTriedFallback = false;
let arcticMapImg: HTMLImageElement | null = null;
let arcticMapLoaded = false;
let arcticMapLoadStarted = false;
let arcticVignetteGrad: CanvasGradient | null = null;
let arcticVignetteW = 0;
let arcticVignetteH = 0;
let jungleMapImg: HTMLImageElement | null = null;
let jungleMapLoaded = false;
let jungleMapLoadStarted = false;
let jungleVignetteGrad: CanvasGradient | null = null;
let jungleVignetteW = 0;
let jungleVignetteH = 0;
let navalMapImg: HTMLImageElement | null = null;
let navalMapLoaded = false;
let navalMapLoadStarted = false;
let navalVignetteGrad: CanvasGradient | null = null;
let navalVignetteW = 0;
let navalVignetteH = 0;
let urbanMapImg: HTMLImageElement | null = null;
let urbanMapLoaded = false;
let urbanMapLoadStarted = false;
let urbanVignetteGrad: CanvasGradient | null = null;
let urbanVignetteW = 0;
let urbanVignetteH = 0;
let volcanicMapImg: HTMLImageElement | null = null;
let volcanicMapLoaded = false;
let volcanicMapLoadStarted = false;
let volcanicVignetteGrad: CanvasGradient | null = null;
let volcanicVignetteW = 0;
let volcanicVignetteH = 0;
const RENDER_CAM_CLAMP_SCRATCH = { x: 0, y: 0 };

function ensureDesertMapLoaded(): HTMLImageElement | null {
  if (!desertMapLoadStarted && typeof Image !== 'undefined') {
    desertMapLoadStarted = true;
    ensureDesertLayoutMaskLoaded();
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      desertMapLoaded = true;
    };
    img.onerror = () => {
      if (!desertMapTriedFallback) {
        desertMapTriedFallback = true;
        img.src = DESERT_MAP_FALLBACK_SRC;
      } else {
        desertMapLoaded = false;
      }
    };
    img.src = DESERT_MAP_SRC;
    desertMapImg = img;
  }
  return desertMapLoaded && desertMapImg ? desertMapImg : null;
}

function ensureArcticMapLoaded(): HTMLImageElement | null {
  if (!arcticMapLoadStarted && typeof Image !== 'undefined') {
    arcticMapLoadStarted = true;
    ensureArcticLayoutMaskLoaded();
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      arcticMapLoaded = true;
    };
    img.onerror = () => {
      arcticMapLoaded = false;
    };
    img.src = ARCTIC_MAP_SRC;
    arcticMapImg = img;
  }
  return arcticMapLoaded && arcticMapImg ? arcticMapImg : null;
}

function drawArcticVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  if (!arcticVignetteGrad || arcticVignetteW !== width || arcticVignetteH !== height) {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const outerR = Math.hypot(cx, cy);
    const grad = ctx.createRadialGradient(cx, cy, outerR * 0.45, cx, cy, outerR * 1.05);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0.16)');
    arcticVignetteGrad = grad;
    arcticVignetteW = width;
    arcticVignetteH = height;
  }
  ctx.fillStyle = arcticVignetteGrad;
  ctx.fillRect(0, 0, width, height);
}

function ensureJungleMapLoaded(): HTMLImageElement | null {
  if (!jungleMapLoadStarted && typeof Image !== 'undefined') {
    jungleMapLoadStarted = true;
    ensureJungleLayoutMaskLoaded();
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      jungleMapLoaded = true;
    };
    img.onerror = () => {
      jungleMapLoaded = false;
    };
    img.src = JUNGLE_MAP_SRC;
    jungleMapImg = img;
  }
  return jungleMapLoaded && jungleMapImg ? jungleMapImg : null;
}

function drawJungleVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  if (!jungleVignetteGrad || jungleVignetteW !== width || jungleVignetteH !== height) {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const outerR = Math.hypot(cx, cy);
    const grad = ctx.createRadialGradient(cx, cy, outerR * 0.42, cx, cy, outerR * 1.05);
    grad.addColorStop(0, 'rgba(12, 20, 8, 0)');
    grad.addColorStop(1, 'rgba(12, 20, 8, 0.28)');
    jungleVignetteGrad = grad;
    jungleVignetteW = width;
    jungleVignetteH = height;
  }
  ctx.fillStyle = jungleVignetteGrad;
  ctx.fillRect(0, 0, width, height);
}

function ensureNavalMapLoaded(): HTMLImageElement | null {
  if (!navalMapLoadStarted && typeof Image !== 'undefined') {
    navalMapLoadStarted = true;
    ensureNavalLayoutMaskLoaded();
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      navalMapLoaded = true;
    };
    img.onerror = () => {
      navalMapLoaded = false;
    };
    img.src = NAVAL_MAP_SRC;
    navalMapImg = img;
  }
  return navalMapLoaded && navalMapImg ? navalMapImg : null;
}

function drawNavalVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  if (!navalVignetteGrad || navalVignetteW !== width || navalVignetteH !== height) {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const outerR = Math.hypot(cx, cy);
    const grad = ctx.createRadialGradient(cx, cy, outerR * 0.44, cx, cy, outerR * 1.05);
    grad.addColorStop(0, 'rgba(8, 15, 24, 0)');
    grad.addColorStop(1, 'rgba(8, 15, 24, 0.24)');
    navalVignetteGrad = grad;
    navalVignetteW = width;
    navalVignetteH = height;
  }
  ctx.fillStyle = navalVignetteGrad;
  ctx.fillRect(0, 0, width, height);
}

function ensureUrbanMapLoaded(): HTMLImageElement | null {
  if (!urbanMapLoadStarted && typeof Image !== 'undefined') {
    urbanMapLoadStarted = true;
    ensureUrbanLayoutMaskLoaded();
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      urbanMapLoaded = true;
    };
    img.onerror = () => {
      urbanMapLoaded = false;
    };
    img.src = URBAN_MAP_SRC;
    urbanMapImg = img;
  }
  return urbanMapLoaded && urbanMapImg ? urbanMapImg : null;
}

function drawUrbanVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  if (!urbanVignetteGrad || urbanVignetteW !== width || urbanVignetteH !== height) {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const outerR = Math.hypot(cx, cy);
    const grad = ctx.createRadialGradient(cx, cy, outerR * 0.44, cx, cy, outerR * 1.05);
    grad.addColorStop(0, 'rgba(15, 18, 22, 0)');
    grad.addColorStop(1, 'rgba(15, 18, 22, 0.24)');
    urbanVignetteGrad = grad;
    urbanVignetteW = width;
    urbanVignetteH = height;
  }
  ctx.fillStyle = urbanVignetteGrad;
  ctx.fillRect(0, 0, width, height);
}

function ensureVolcanicMapLoaded(): HTMLImageElement | null {
  if (!volcanicMapLoadStarted && typeof Image !== 'undefined') {
    volcanicMapLoadStarted = true;
    ensureVolcanicLayoutMaskLoaded();
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      volcanicMapLoaded = true;
    };
    img.onerror = () => {
      volcanicMapLoaded = false;
    };
    img.src = VOLCANIC_MAP_SRC;
    volcanicMapImg = img;
  }
  return volcanicMapLoaded && volcanicMapImg ? volcanicMapImg : null;
}

function drawVolcanicVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  if (!volcanicVignetteGrad || volcanicVignetteW !== width || volcanicVignetteH !== height) {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const outerR = Math.hypot(cx, cy);
    const grad = ctx.createRadialGradient(cx, cy, outerR * 0.42, cx, cy, outerR * 1.05);
    grad.addColorStop(0, 'rgba(20, 10, 6, 0)');
    grad.addColorStop(1, 'rgba(20, 10, 6, 0.28)');
    volcanicVignetteGrad = grad;
    volcanicVignetteW = width;
    volcanicVignetteH = height;
  }
  ctx.fillStyle = volcanicVignetteGrad;
  ctx.fillRect(0, 0, width, height);
}

function drawDesertVignette(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  if (!desertVignetteGrad || desertVignetteW !== width || desertVignetteH !== height) {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const outerR = Math.hypot(cx, cy);
    const grad = ctx.createRadialGradient(cx, cy, outerR * 0.42, cx, cy, outerR * 1.05);
    grad.addColorStop(0, 'rgba(15, 10, 6, 0)');
    grad.addColorStop(1, 'rgba(15, 10, 6, 0.28)');
    desertVignetteGrad = grad;
    desertVignetteW = width;
    desertVignetteH = height;
  }
  ctx.fillStyle = desertVignetteGrad;
  ctx.fillRect(0, 0, width, height);
}

function isThemePointWalkable(themeId: ThemeConfig['id'], x: number, y: number, r: number): boolean {
  if (themeId === 'arctic') return isArcticPointWalkable(x, y, r);
  if (themeId === 'jungle') return isJunglePointWalkable(x, y, r);
  if (themeId === 'naval') return isNavalPointWalkable(x, y, r);
  if (themeId === 'urban') return isUrbanPointWalkable(x, y, r);
  if (themeId === 'volcanic') return isVolcanicPointWalkable(x, y, r);
  return isDesertPointWalkable(x, y, r);
}

function drawWalkabilityDebugChecks(
  ctx: CanvasRenderingContext2D,
  themeId: ThemeConfig['id'],
  enemies: ObjectPool<Enemy>,
  pickups: ObjectPool<Pickup>,
  crates: ObjectPool<SupplyCrate>,
  mapEvent: ActiveMapEvent
): void {
  ctx.save();
  ctx.lineWidth = 2.2;

  // Pickups walkability verification rings (green = walkable, red = blocked)
  for (let i = 0; i < pickups.activeCount; i++) {
    const pk = pickups.items[i];
    const ok = isThemePointWalkable(themeId, pk.x, pk.y, pk.radius + 2);
    ctx.strokeStyle = ok ? 'rgba(74, 222, 128, 0.9)' : 'rgba(244, 63, 94, 0.95)';
    ctx.beginPath();
    ctx.arc(pk.x, pk.y, pk.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    if (!ok) {
      ctx.beginPath();
      ctx.moveTo(pk.x - 8, pk.y - 8);
      ctx.lineTo(pk.x + 8, pk.y + 8);
      ctx.moveTo(pk.x + 8, pk.y - 8);
      ctx.lineTo(pk.x - 8, pk.y + 8);
      ctx.stroke();
    }
  }

  // Supply crates walkability verification rings
  for (let i = 0; i < crates.activeCount; i++) {
    const c = crates.items[i];
    const ok = isThemePointWalkable(themeId, c.x, c.y, c.radius + 2);
    ctx.strokeStyle = ok ? 'rgba(56, 189, 248, 0.85)' : 'rgba(244, 63, 94, 0.95)';
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.radius + 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Active signal relay capture zone walkability snap check
  if (mapEvent.active && mapEvent.type === 'signal_relay') {
    const ok = isThemePointWalkable(themeId, mapEvent.targetX, mapEvent.targetY, 28);
    ctx.strokeStyle = ok ? 'rgba(74, 222, 128, 0.95)' : 'rgba(244, 63, 94, 0.95)';
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(mapEvent.targetX, mapEvent.targetY, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = ok ? 'rgba(74, 222, 128, 0.95)' : 'rgba(244, 63, 94, 0.95)';
    ctx.beginPath();
    ctx.arc(mapEvent.targetX, mapEvent.targetY, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Obstacle-bypassing boss indicator (cyan diamond ring)
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.92)';
  ctx.setLineDash([6, 4]);
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind !== EnemyKind.BOSS_JET) continue;
    const r = e.radius + 8;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y - r);
    ctx.lineTo(e.x + r, e.y);
    ctx.lineTo(e.x, e.y + r);
    ctx.lineTo(e.x - r, e.y);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

function drawDesertColliderDebug(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  enemies: ObjectPool<Enemy>
): void {
  ctx.save();

  // Pre-baked walkable/blocked/spawn-anchor mask overlay (low alpha, single drawImage)
  const overlay = getDesertMaskOverlayCanvas();
  if (overlay) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      overlay,
      -DESERT_ARENA_HALF,
      -DESERT_ARENA_HALF,
      DESERT_ARENA_SIZE,
      DESERT_ARENA_SIZE
    );
    ctx.imageSmoothingEnabled = true;
  }

  // Outer single-image arena bounds (0..1 -> world coordinates)
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.95)';
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 10]);
  ctx.strokeRect(-DESERT_ARENA_HALF, -DESERT_ARENA_HALF, DESERT_ARENA_SIZE, DESERT_ARENA_SIZE);
  ctx.setLineDash([]);

  // Ground enemy collision circles (verify symmetric obstacle containment)
  ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind === EnemyKind.DRONE) continue;
    if (e.kind === EnemyKind.BOSS_JET && isBossTypeAerial(e.bossType)) continue;
    ctx.moveTo(e.x + e.radius, e.y);
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
  }
  ctx.stroke();

  // Verified spawn anchor rings (maroon markers from layout mask)
  const anchors = getDesertSpawnAnchors();
  if (anchors.length > 0) {
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      ctx.moveTo(a.x + 28, a.y);
      ctx.arc(a.x, a.y, 28, 0, Math.PI * 2);
    }
    ctx.stroke();
  }

  // Faint Line-of-Sight target rays from player to up to 16 nearby enemies
  const rayLimit = Math.min(enemies.activeCount, 16);
  const maxRayDistSq = 620 * 620;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < rayLimit; i++) {
    const e = enemies.items[i];
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    if (dx * dx + dy * dy > maxRayDistSq) continue;
    const clear = hasDesertLineOfSight(player.x, player.y, e.x, e.y);
    ctx.strokeStyle = clear
      ? 'rgba(74, 222, 128, 0.5)'
      : 'rgba(248, 113, 113, 0.42)';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(e.x, e.y);
    ctx.stroke();
  }

  // Player collision circle
  ctx.strokeStyle = '#84CC16';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawArcticColliderDebug(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  enemies: ObjectPool<Enemy>
): void {
  ctx.save();

  const overlay = getArcticMaskOverlayCanvas();
  if (overlay) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      overlay,
      -ARCTIC_ARENA_HALF,
      -ARCTIC_ARENA_HALF,
      ARCTIC_ARENA_SIZE,
      ARCTIC_ARENA_SIZE
    );
    ctx.imageSmoothingEnabled = true;
  }

  ctx.strokeStyle = 'rgba(250, 204, 21, 0.95)';
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 10]);
  ctx.strokeRect(-ARCTIC_ARENA_HALF, -ARCTIC_ARENA_HALF, ARCTIC_ARENA_SIZE, ARCTIC_ARENA_SIZE);
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind === EnemyKind.DRONE) continue;
    if (e.kind === EnemyKind.BOSS_JET && isBossTypeAerial(e.bossType)) continue;
    ctx.moveTo(e.x + e.radius, e.y);
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
  }
  ctx.stroke();

  const anchors = getArcticSpawnAnchors();
  if (anchors.length > 0) {
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      ctx.moveTo(a.x + 28, a.y);
      ctx.arc(a.x, a.y, 28, 0, Math.PI * 2);
    }
    ctx.stroke();
  }

  const rayLimit = Math.min(enemies.activeCount, 16);
  const maxRayDistSq = 620 * 620;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < rayLimit; i++) {
    const e = enemies.items[i];
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    if (dx * dx + dy * dy > maxRayDistSq) continue;
    const clear = hasArcticLineOfSight(player.x, player.y, e.x, e.y);
    ctx.strokeStyle = clear
      ? 'rgba(74, 222, 128, 0.5)'
      : 'rgba(248, 113, 113, 0.42)';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(e.x, e.y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawJungleColliderDebug(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  enemies: ObjectPool<Enemy>
): void {
  ctx.save();

  const overlay = getJungleMaskOverlayCanvas();
  if (overlay) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      overlay,
      -JUNGLE_ARENA_HALF,
      -JUNGLE_ARENA_HALF,
      JUNGLE_ARENA_SIZE,
      JUNGLE_ARENA_SIZE
    );
    ctx.imageSmoothingEnabled = true;
  }

  ctx.strokeStyle = 'rgba(250, 204, 21, 0.95)';
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 10]);
  ctx.strokeRect(-JUNGLE_ARENA_HALF, -JUNGLE_ARENA_HALF, JUNGLE_ARENA_SIZE, JUNGLE_ARENA_SIZE);
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind === EnemyKind.DRONE) continue;
    if (e.kind === EnemyKind.BOSS_JET && isBossTypeAerial(e.bossType)) continue;
    ctx.moveTo(e.x + e.radius, e.y);
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
  }
  ctx.stroke();

  const anchors = getJungleSpawnAnchors();
  if (anchors.length > 0) {
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      ctx.moveTo(a.x + 28, a.y);
      ctx.arc(a.x, a.y, 28, 0, Math.PI * 2);
    }
    ctx.stroke();
  }

  const rayLimit = Math.min(enemies.activeCount, 16);
  const maxRayDistSq = 620 * 620;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < rayLimit; i++) {
    const e = enemies.items[i];
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    if (dx * dx + dy * dy > maxRayDistSq) continue;
    const clear = hasJungleLineOfSight(player.x, player.y, e.x, e.y);
    ctx.strokeStyle = clear
      ? 'rgba(74, 222, 128, 0.5)'
      : 'rgba(248, 113, 113, 0.42)';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(e.x, e.y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#A3E635';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawNavalColliderDebug(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  enemies: ObjectPool<Enemy>
): void {
  ctx.save();

  const overlay = getNavalMaskOverlayCanvas();
  if (overlay) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      overlay,
      -NAVAL_ARENA_HALF,
      -NAVAL_ARENA_HALF,
      NAVAL_ARENA_SIZE,
      NAVAL_ARENA_SIZE
    );
    ctx.imageSmoothingEnabled = true;
  }

  ctx.strokeStyle = 'rgba(250, 204, 21, 0.95)';
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 10]);
  ctx.strokeRect(-NAVAL_ARENA_HALF, -NAVAL_ARENA_HALF, NAVAL_ARENA_SIZE, NAVAL_ARENA_SIZE);
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind === EnemyKind.DRONE) continue;
    if (e.kind === EnemyKind.BOSS_JET && isBossTypeAerial(e.bossType)) continue;
    ctx.moveTo(e.x + e.radius, e.y);
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
  }
  ctx.stroke();

  const anchors = getNavalSpawnAnchors();
  if (anchors.length > 0) {
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      ctx.moveTo(a.x + 28, a.y);
      ctx.arc(a.x, a.y, 28, 0, Math.PI * 2);
    }
    ctx.stroke();
  }

  const rayLimit = Math.min(enemies.activeCount, 16);
  const maxRayDistSq = 620 * 620;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < rayLimit; i++) {
    const e = enemies.items[i];
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    if (dx * dx + dy * dy > maxRayDistSq) continue;
    const clear = hasNavalLineOfSight(player.x, player.y, e.x, e.y);
    ctx.strokeStyle = clear
      ? 'rgba(74, 222, 128, 0.5)'
      : 'rgba(248, 113, 113, 0.42)';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(e.x, e.y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawUrbanColliderDebug(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  enemies: ObjectPool<Enemy>
): void {
  ctx.save();

  const overlay = getUrbanMaskOverlayCanvas();
  if (overlay) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      overlay,
      -URBAN_ARENA_HALF,
      -URBAN_ARENA_HALF,
      URBAN_ARENA_SIZE,
      URBAN_ARENA_SIZE
    );
    ctx.imageSmoothingEnabled = true;
  }

  ctx.strokeStyle = 'rgba(250, 204, 21, 0.95)';
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 10]);
  ctx.strokeRect(-URBAN_ARENA_HALF, -URBAN_ARENA_HALF, URBAN_ARENA_SIZE, URBAN_ARENA_SIZE);
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind === EnemyKind.DRONE) continue;
    if (e.kind === EnemyKind.BOSS_JET && isBossTypeAerial(e.bossType)) continue;
    ctx.moveTo(e.x + e.radius, e.y);
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
  }
  ctx.stroke();

  const anchors = getUrbanSpawnAnchors();
  if (anchors.length > 0) {
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      ctx.moveTo(a.x + 28, a.y);
      ctx.arc(a.x, a.y, 28, 0, Math.PI * 2);
    }
    ctx.stroke();
  }

  const rayLimit = Math.min(enemies.activeCount, 16);
  const maxRayDistSq = 620 * 620;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < rayLimit; i++) {
    const e = enemies.items[i];
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    if (dx * dx + dy * dy > maxRayDistSq) continue;
    const clear = hasUrbanLineOfSight(player.x, player.y, e.x, e.y);
    ctx.strokeStyle = clear
      ? 'rgba(74, 222, 128, 0.5)'
      : 'rgba(248, 113, 113, 0.42)';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(e.x, e.y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawVolcanicColliderDebug(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  enemies: ObjectPool<Enemy>
): void {
  ctx.save();

  const overlay = getVolcanicMaskOverlayCanvas();
  if (overlay) {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(
      overlay,
      -VOLCANIC_ARENA_HALF,
      -VOLCANIC_ARENA_HALF,
      VOLCANIC_ARENA_SIZE,
      VOLCANIC_ARENA_SIZE
    );
    ctx.imageSmoothingEnabled = true;
  }

  ctx.strokeStyle = 'rgba(250, 204, 21, 0.95)';
  ctx.lineWidth = 4;
  ctx.setLineDash([18, 10]);
  ctx.strokeRect(-VOLCANIC_ARENA_HALF, -VOLCANIC_ARENA_HALF, VOLCANIC_ARENA_SIZE, VOLCANIC_ARENA_SIZE);
  ctx.setLineDash([]);

  ctx.strokeStyle = 'rgba(251, 113, 133, 0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind === EnemyKind.DRONE) continue;
    if (e.kind === EnemyKind.BOSS_JET && isBossTypeAerial(e.bossType)) continue;
    ctx.moveTo(e.x + e.radius, e.y);
    ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
  }
  ctx.stroke();

  const anchors = getVolcanicSpawnAnchors();
  if (anchors.length > 0) {
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < anchors.length; i++) {
      const a = anchors[i];
      ctx.moveTo(a.x + 28, a.y);
      ctx.arc(a.x, a.y, 28, 0, Math.PI * 2);
    }
    ctx.stroke();
  }

  const rayLimit = Math.min(enemies.activeCount, 16);
  const maxRayDistSq = 620 * 620;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < rayLimit; i++) {
    const e = enemies.items[i];
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    if (dx * dx + dy * dy > maxRayDistSq) continue;
    const clear = hasVolcanicLineOfSight(player.x, player.y, e.x, e.y);
    ctx.strokeStyle = clear
      ? 'rgba(74, 222, 128, 0.5)'
      : 'rgba(248, 113, 113, 0.42)';
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(e.x, e.y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#FB923C';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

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
  bossMortars?: BossMortarZone[];
  language?: LanguageCode;
  debugDesertColliders?: boolean;
  debugArcticColliders?: boolean;
  debugJungleColliders?: boolean;
  debugNavalColliders?: boolean;
  debugUrbanColliders?: boolean;
  debugVolcanicColliders?: boolean;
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
  let viewCamX = camX - shakeX;
  let viewCamY = camY - shakeY;
  if (theme.id === 'desert') {
    clampDesertCamera(viewCamX, viewCamY, width, height, zoom, RENDER_CAM_CLAMP_SCRATCH);
    viewCamX = RENDER_CAM_CLAMP_SCRATCH.x;
    viewCamY = RENDER_CAM_CLAMP_SCRATCH.y;
  } else if (theme.id === 'arctic') {
    clampArcticCamera(viewCamX, viewCamY, width, height, zoom, RENDER_CAM_CLAMP_SCRATCH);
    viewCamX = RENDER_CAM_CLAMP_SCRATCH.x;
    viewCamY = RENDER_CAM_CLAMP_SCRATCH.y;
  } else if (theme.id === 'jungle') {
    clampJungleCamera(viewCamX, viewCamY, width, height, zoom, RENDER_CAM_CLAMP_SCRATCH);
    viewCamX = RENDER_CAM_CLAMP_SCRATCH.x;
    viewCamY = RENDER_CAM_CLAMP_SCRATCH.y;
  } else if (theme.id === 'naval') {
    clampNavalCamera(viewCamX, viewCamY, width, height, zoom, RENDER_CAM_CLAMP_SCRATCH);
    viewCamX = RENDER_CAM_CLAMP_SCRATCH.x;
    viewCamY = RENDER_CAM_CLAMP_SCRATCH.y;
  } else if (theme.id === 'urban') {
    clampUrbanCamera(viewCamX, viewCamY, width, height, zoom, RENDER_CAM_CLAMP_SCRATCH);
    viewCamX = RENDER_CAM_CLAMP_SCRATCH.x;
    viewCamY = RENDER_CAM_CLAMP_SCRATCH.y;
  } else if (theme.id === 'volcanic') {
    clampVolcanicCamera(viewCamX, viewCamY, width, height, zoom, RENDER_CAM_CLAMP_SCRATCH);
    viewCamX = RENDER_CAM_CLAMP_SCRATCH.x;
    viewCamY = RENDER_CAM_CLAMP_SCRATCH.y;
  }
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
  const viewLeft = viewCamX - halfViewW - 90;
  const viewRight = viewCamX + halfViewW + 90;
  const viewTop = viewCamY - halfViewH - 90;
  const viewBottom = viewCamY + halfViewH + 90;

  // 2. Telegraphed Boss Lanes, Shockwave Rings & Mortar Impact Zones (ground layer)
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind !== EnemyKind.BOSS_JET || e.bossState < 1) continue;
    if (e.bossType === 2) {
      drawAirstrikeLane(ctx, e);
    } else if (e.bossTelegraphRadius > 0 && e.bossState === 1) {
      drawBossShockwaveTelegraph(ctx, e);
    } else if (e.bossState === 1 || e.bossState === 2) {
      if (e.laneX1 !== e.laneX2 || e.laneY1 !== e.laneY2) {
        drawBossChargeLane(ctx, e);
      }
    }
  }

  const bossMortars = rc.bossMortars;
  if (bossMortars) {
    for (let i = 0; i < bossMortars.length; i++) {
      const bm = bossMortars[i];
      if (!bm.active) continue;
      drawBossMortarZone(ctx, bm);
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
    if (m.kind === MissileKind.MORTAR || m.kind === MissileKind.SPRING_MORTAR) {
      drawMortarGroundMarker(ctx, m, theme);
    } else if (m.kind === MissileKind.TOY_MINE) {
      if (m.x < viewLeft - 40 || m.x > viewRight + 40 || m.y < viewTop - 40 || m.y > viewBottom + 40) {
        continue;
      }
      drawToyMine(ctx, m);
    }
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

  // 6. Ground Enemies (Trooper, Drone, Juggernaut, Ground Bosses) & Armored Supply Convoy
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind === EnemyKind.BOSS_JET) {
      if (!isBossTypeAerial(e.bossType)) {
        drawGroundBoss(ctx, e, theme);
      }
      continue;
    }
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

  // 8. Orbiting Isotope Orbs & Paperclip Recon Drones
  if (player.ranks.isotope_orbs > 0) {
    drawOrbitingIsotopes(ctx, player);
  }
  if (player.ranks.recon_drone > 0) {
    drawReconDrones(ctx, player);
  }

  // 9. Missiles, Gauss Slugs, Railgun Lances, Turret Rounds, New Arsenal & Arcing Mortar Shells
  for (let i = 0; i < missiles.activeCount; i++) {
    const m = missiles.items[i];
    if (m.kind === MissileKind.TOY_MINE) continue;
    if (m.kind === MissileKind.MORTAR) {
      drawMortarShell(ctx, m, theme);
    } else if (m.kind === MissileKind.SPRING_MORTAR) {
      drawSpringMortarShell(ctx, m);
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
      } else if (m.kind === MissileKind.RICOCHET_DISC) {
        drawRicochetDisc(ctx, m);
      } else if (m.kind === MissileKind.DRONE_DART) {
        drawDroneDart(ctx, m);
      } else if (m.kind === MissileKind.FLAK_PELLET) {
        drawFlakPellet(ctx, m);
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

  // 10. Aerial Boss (Air Marshal Paperclip) & In-Flight Boss Mortar Shells
  if (bossMortars) {
    for (let i = 0; i < bossMortars.length; i++) {
      const bm = bossMortars[i];
      if (!bm.active) continue;
      drawBossMortarShell(ctx, bm);
    }
  }

  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind === EnemyKind.BOSS_JET && isBossTypeAerial(e.bossType)) {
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

  let debugOverlayActive = false;
  if (theme.id === 'desert' && rc.debugDesertColliders) {
    drawDesertColliderDebug(ctx, player, enemies);
    debugOverlayActive = true;
  } else if (theme.id === 'arctic' && rc.debugArcticColliders) {
    drawArcticColliderDebug(ctx, player, enemies);
    debugOverlayActive = true;
  } else if (theme.id === 'jungle' && rc.debugJungleColliders) {
    drawJungleColliderDebug(ctx, player, enemies);
    debugOverlayActive = true;
  } else if (theme.id === 'naval' && rc.debugNavalColliders) {
    drawNavalColliderDebug(ctx, player, enemies);
    debugOverlayActive = true;
  } else if (theme.id === 'urban' && rc.debugUrbanColliders) {
    drawUrbanColliderDebug(ctx, player, enemies);
    debugOverlayActive = true;
  } else if (theme.id === 'volcanic' && rc.debugVolcanicColliders) {
    drawVolcanicColliderDebug(ctx, player, enemies);
    debugOverlayActive = true;
  }
  if (debugOverlayActive) {
    drawWalkabilityDebugChecks(ctx, theme.id, enemies, pickups, crates, mapEvent);
  }

  ctx.restore();

  // 13. Off-screen Edge Indicator Arrows (Bosses, Supply Crates, Boss Supply Drop)
  for (let i = 0; i < enemies.activeCount; i++) {
    const e = enemies.items[i];
    if (e.kind !== EnemyKind.BOSS_JET) continue;
    const sx = (e.x - viewCamX) * zoom + width * 0.5;
    const sy = (e.y - viewCamY) * zoom + height * 0.5;
    if (sx < 0 || sx > width || sy < 0 || sy > height) {
      const bossDef = getBossDefinitionByType(e.bossType);
      drawEdgeIndicator(ctx, width, height, sx, sy, bossDef.accentColor, 1);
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

  // 13b. Subtle tabletop depth vignette on Desert illustrated arena backdrop
  if (theme.id === 'desert') {
    drawDesertVignette(ctx, width, height);
  } else if (theme.id === 'arctic') {
    drawArcticVignette(ctx, width, height);
  } else if (theme.id === 'jungle') {
    drawJungleVignette(ctx, width, height);
  } else if (theme.id === 'naval') {
    drawNavalVignette(ctx, width, height);
  } else if (theme.id === 'urban') {
    drawUrbanVignette(ctx, width, height);
  } else if (theme.id === 'volcanic') {
    drawVolcanicVignette(ctx, width, height);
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

  // Single non-tiled Desert arena image with viewport source-region culling
  const desertImg = theme.id === 'desert' ? ensureDesertMapLoaded() : null;
  if (desertImg) {
    // Seamless sandstone fill outside the square canyon bounds
    ctx.fillStyle = DESERT_OUTSIDE_COLOR;
    ctx.fillRect(left - 2, top - 2, worldW + 4, worldH + 4);

    const arenaLeft = -DESERT_ARENA_HALF;
    const arenaTop = -DESERT_ARENA_HALF;
    const arenaRight = DESERT_ARENA_HALF;
    const arenaBottom = DESERT_ARENA_HALF;

    const visLeft = Math.max(arenaLeft, left);
    const visTop = Math.max(arenaTop, top);
    const visRight = Math.min(arenaRight, right);
    const visBottom = Math.min(arenaBottom, bottom);

    if (visRight > visLeft && visBottom > visTop) {
      const natW = desertImg.naturalWidth || 1024;
      const natH = desertImg.naturalHeight || 1024;
      const sx = ((visLeft - arenaLeft) / DESERT_ARENA_SIZE) * natW;
      const sy = ((visTop - arenaTop) / DESERT_ARENA_SIZE) * natH;
      const sw = ((visRight - visLeft) / DESERT_ARENA_SIZE) * natW;
      const sh = ((visBottom - visTop) / DESERT_ARENA_SIZE) * natH;
      ctx.drawImage(desertImg, sx, sy, sw, sh, visLeft, visTop, visRight - visLeft, visBottom - visTop);
    }

    // Subtle contrast glaze so heroes, zombie enemies, projectiles, and gems stay crisp
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.fillRect(left - 2, top - 2, worldW + 4, worldH + 4);

    // Subtle faint tactical grid overlay clipped to arena bounds
    if (visRight > visLeft && visBottom > visTop) {
      const startTileX = Math.floor(visLeft / GRID_TILE);
      const endTileX = Math.ceil(visRight / GRID_TILE);
      const startTileY = Math.floor(visTop / GRID_TILE);
      const endTileY = Math.ceil(visBottom / GRID_TILE);
      ctx.strokeStyle = 'rgba(120, 82, 34, 0.10)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let tx = startTileX; tx <= endTileX; tx++) {
        const wx = tx * GRID_TILE;
        if (wx < visLeft || wx > visRight) continue;
        ctx.moveTo(wx, visTop);
        ctx.lineTo(wx, visBottom);
      }
      for (let ty = startTileY; ty <= endTileY; ty++) {
        const wy = ty * GRID_TILE;
        if (wy < visTop || wy > visBottom) continue;
        ctx.moveTo(visLeft, wy);
        ctx.lineTo(visRight, wy);
      }
      ctx.stroke();

      const startSecX = Math.floor(visLeft / SECTOR_SIZE);
      const endSecX = Math.ceil(visRight / SECTOR_SIZE);
      const startSecY = Math.floor(visTop / SECTOR_SIZE);
      const endSecY = Math.ceil(visBottom / SECTOR_SIZE);
      ctx.strokeStyle = 'rgba(120, 82, 34, 0.16)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
        const wx = sxIdx * SECTOR_SIZE;
        if (wx < visLeft || wx > visRight) continue;
        ctx.moveTo(wx, visTop);
        ctx.lineTo(wx, visBottom);
      }
      for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
        const wy = syIdx * SECTOR_SIZE;
        if (wy < visTop || wy > visBottom) continue;
        ctx.moveTo(visLeft, wy);
        ctx.lineTo(visRight, wy);
      }
      ctx.stroke();

      // Keep Desert slow-sand hazard ellipses clearly legible on top of the painted dunes
      for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
        for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
          if (!getDesertSandInSector(sxIdx, syIdx, RENDER_PATCH_SCRATCH)) continue;
          const { cx, cy, rx, ry, rot } = RENDER_PATCH_SCRATCH;
          if (
            cx + rx < arenaLeft ||
            cx - rx > arenaRight ||
            cy + ry < arenaTop ||
            cy - ry > arenaBottom
          ) {
            continue;
          }
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);
          ctx.fillStyle = 'rgba(160, 108, 44, 0.24)';
          ctx.strokeStyle = 'rgba(250, 204, 21, 0.28)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    return;
  }

  // Single non-tiled Arctic arena image with viewport source-region culling
  const arcticImg = theme.id === 'arctic' ? ensureArcticMapLoaded() : null;
  if (arcticImg) {
    ctx.fillStyle = ARCTIC_OUTSIDE_COLOR;
    ctx.fillRect(left - 2, top - 2, worldW + 4, worldH + 4);

    const arenaLeft = -ARCTIC_ARENA_HALF;
    const arenaTop = -ARCTIC_ARENA_HALF;
    const arenaRight = ARCTIC_ARENA_HALF;
    const arenaBottom = ARCTIC_ARENA_HALF;

    const visLeft = Math.max(arenaLeft, left);
    const visTop = Math.max(arenaTop, top);
    const visRight = Math.min(arenaRight, right);
    const visBottom = Math.min(arenaBottom, bottom);

    if (visRight > visLeft && visBottom > visTop) {
      const natW = arcticImg.naturalWidth || 1024;
      const natH = arcticImg.naturalHeight || 1024;
      const sx = ((visLeft - arenaLeft) / ARCTIC_ARENA_SIZE) * natW;
      const sy = ((visTop - arenaTop) / ARCTIC_ARENA_SIZE) * natH;
      const sw = ((visRight - visLeft) / ARCTIC_ARENA_SIZE) * natW;
      const sh = ((visBottom - visTop) / ARCTIC_ARENA_SIZE) * natH;
      ctx.drawImage(arcticImg, sx, sy, sw, sh, visLeft, visTop, visRight - visLeft, visBottom - visTop);
    }

    // Subtle cool contrast glaze so projectiles, heroes, and gems pop cleanly over white snow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.06)';
    ctx.fillRect(left - 2, top - 2, worldW + 4, worldH + 4);

    if (visRight > visLeft && visBottom > visTop) {
      const startTileX = Math.floor(visLeft / GRID_TILE);
      const endTileX = Math.ceil(visRight / GRID_TILE);
      const startTileY = Math.floor(visTop / GRID_TILE);
      const endTileY = Math.ceil(visBottom / GRID_TILE);
      ctx.strokeStyle = 'rgba(56, 132, 199, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let tx = startTileX; tx <= endTileX; tx++) {
        const wx = tx * GRID_TILE;
        if (wx < visLeft || wx > visRight) continue;
        ctx.moveTo(wx, visTop);
        ctx.lineTo(wx, visBottom);
      }
      for (let ty = startTileY; ty <= endTileY; ty++) {
        const wy = ty * GRID_TILE;
        if (wy < visTop || wy > visBottom) continue;
        ctx.moveTo(visLeft, wy);
        ctx.lineTo(visRight, wy);
      }
      ctx.stroke();

      const startSecX = Math.floor(visLeft / SECTOR_SIZE);
      const endSecX = Math.ceil(visRight / SECTOR_SIZE);
      const startSecY = Math.floor(visTop / SECTOR_SIZE);
      const endSecY = Math.ceil(visBottom / SECTOR_SIZE);
      ctx.strokeStyle = 'rgba(56, 132, 199, 0.14)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
        const wx = sxIdx * SECTOR_SIZE;
        if (wx < visLeft || wx > visRight) continue;
        ctx.moveTo(wx, visTop);
        ctx.lineTo(wx, visBottom);
      }
      for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
        const wy = syIdx * SECTOR_SIZE;
        if (wy < visTop || wy > visBottom) continue;
        ctx.moveTo(visLeft, wy);
        ctx.lineTo(visRight, wy);
      }
      ctx.stroke();

      // Keep Arctic slippery ice patch zones legible on top of the painted snow arena
      for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
        for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
          if (!getArcticIceInSector(sxIdx, syIdx, RENDER_PATCH_SCRATCH)) continue;
          const { cx, cy, rx, ry, rot } = RENDER_PATCH_SCRATCH;
          if (
            cx + rx < arenaLeft ||
            cx - rx > arenaRight ||
            cy + ry < arenaTop ||
            cy - ry > arenaBottom
          ) {
            continue;
          }
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);
          ctx.fillStyle = 'rgba(125, 211, 252, 0.24)';
          ctx.strokeStyle = 'rgba(14, 165, 233, 0.34)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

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
    return;
  }

  // Single non-tiled Jungle arena image with viewport source-region culling
  const jungleImg = theme.id === 'jungle' ? ensureJungleMapLoaded() : null;
  if (jungleImg) {
    ctx.fillStyle = JUNGLE_OUTSIDE_COLOR;
    ctx.fillRect(left - 2, top - 2, worldW + 4, worldH + 4);

    const arenaLeft = -JUNGLE_ARENA_HALF;
    const arenaTop = -JUNGLE_ARENA_HALF;
    const arenaRight = JUNGLE_ARENA_HALF;
    const arenaBottom = JUNGLE_ARENA_HALF;

    const visLeft = Math.max(arenaLeft, left);
    const visTop = Math.max(arenaTop, top);
    const visRight = Math.min(arenaRight, right);
    const visBottom = Math.min(arenaBottom, bottom);

    if (visRight > visLeft && visBottom > visTop) {
      const natW = jungleImg.naturalWidth || 1024;
      const natH = jungleImg.naturalHeight || 1024;
      const sx = ((visLeft - arenaLeft) / JUNGLE_ARENA_SIZE) * natW;
      const sy = ((visTop - arenaTop) / JUNGLE_ARENA_SIZE) * natH;
      const sw = ((visRight - visLeft) / JUNGLE_ARENA_SIZE) * natW;
      const sh = ((visBottom - visTop) / JUNGLE_ARENA_SIZE) * natH;
      ctx.drawImage(jungleImg, sx, sy, sw, sh, visLeft, visTop, visRight - visLeft, visBottom - visTop);
    }

    // Subtle canopy contrast glaze so projectiles, heroes, and gems stay crisp
    ctx.fillStyle = 'rgba(10, 18, 8, 0.14)';
    ctx.fillRect(left - 2, top - 2, worldW + 4, worldH + 4);

    if (visRight > visLeft && visBottom > visTop) {
      const startTileX = Math.floor(visLeft / GRID_TILE);
      const endTileX = Math.ceil(visRight / GRID_TILE);
      const startTileY = Math.floor(visTop / GRID_TILE);
      const endTileY = Math.ceil(visBottom / GRID_TILE);
      ctx.strokeStyle = 'rgba(190, 242, 100, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let tx = startTileX; tx <= endTileX; tx++) {
        const wx = tx * GRID_TILE;
        if (wx < visLeft || wx > visRight) continue;
        ctx.moveTo(wx, visTop);
        ctx.lineTo(wx, visBottom);
      }
      for (let ty = startTileY; ty <= endTileY; ty++) {
        const wy = ty * GRID_TILE;
        if (wy < visTop || wy > visBottom) continue;
        ctx.moveTo(visLeft, wy);
        ctx.lineTo(visRight, wy);
      }
      ctx.stroke();

      const startSecX = Math.floor(visLeft / SECTOR_SIZE);
      const endSecX = Math.ceil(visRight / SECTOR_SIZE);
      const startSecY = Math.floor(visTop / SECTOR_SIZE);
      const endSecY = Math.ceil(visBottom / SECTOR_SIZE);
      ctx.strokeStyle = 'rgba(190, 242, 100, 0.11)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
        const wx = sxIdx * SECTOR_SIZE;
        if (wx < visLeft || wx > visRight) continue;
        ctx.moveTo(wx, visTop);
        ctx.lineTo(wx, visBottom);
      }
      for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
        const wy = syIdx * SECTOR_SIZE;
        if (wy < visTop || wy > visBottom) continue;
        ctx.moveTo(visLeft, wy);
        ctx.lineTo(visRight, wy);
      }
      ctx.stroke();
    }
    return;
  }

  // Single non-tiled Naval Carrier Deck arena image with viewport source-region culling
  const navalImg = theme.id === 'naval' ? ensureNavalMapLoaded() : null;
  if (navalImg) {
    ctx.fillStyle = NAVAL_OUTSIDE_COLOR;
    ctx.fillRect(left - 2, top - 2, worldW + 4, worldH + 4);

    const arenaLeft = -NAVAL_ARENA_HALF;
    const arenaTop = -NAVAL_ARENA_HALF;
    const arenaRight = NAVAL_ARENA_HALF;
    const arenaBottom = NAVAL_ARENA_HALF;

    const visLeft = Math.max(arenaLeft, left);
    const visTop = Math.max(arenaTop, top);
    const visRight = Math.min(arenaRight, right);
    const visBottom = Math.min(arenaBottom, bottom);

    if (visRight > visLeft && visBottom > visTop) {
      const natW = navalImg.naturalWidth || 1024;
      const natH = navalImg.naturalHeight || 1024;
      const sx = ((visLeft - arenaLeft) / NAVAL_ARENA_SIZE) * natW;
      const sy = ((visTop - arenaTop) / NAVAL_ARENA_SIZE) * natH;
      const sw = ((visRight - visLeft) / NAVAL_ARENA_SIZE) * natW;
      const sh = ((visBottom - visTop) / NAVAL_ARENA_SIZE) * natH;
      ctx.drawImage(navalImg, sx, sy, sw, sh, visLeft, visTop, visRight - visLeft, visBottom - visTop);
    }

    // Subtle steel-deck contrast glaze so projectiles, heroes, and gems stay crisp
    ctx.fillStyle = 'rgba(8, 15, 24, 0.12)';
    ctx.fillRect(left - 2, top - 2, worldW + 4, worldH + 4);

    if (visRight > visLeft && visBottom > visTop) {
      const startTileX = Math.floor(visLeft / GRID_TILE);
      const endTileX = Math.ceil(visRight / GRID_TILE);
      const startTileY = Math.floor(visTop / GRID_TILE);
      const endTileY = Math.ceil(visBottom / GRID_TILE);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let tx = startTileX; tx <= endTileX; tx++) {
        const wx = tx * GRID_TILE;
        if (wx < visLeft || wx > visRight) continue;
        ctx.moveTo(wx, visTop);
        ctx.lineTo(wx, visBottom);
      }
      for (let ty = startTileY; ty <= endTileY; ty++) {
        const wy = ty * GRID_TILE;
        if (wy < visTop || wy > visBottom) continue;
        ctx.moveTo(visLeft, wy);
        ctx.lineTo(visRight, wy);
      }
      ctx.stroke();

      const startSecX = Math.floor(visLeft / SECTOR_SIZE);
      const endSecX = Math.ceil(visRight / SECTOR_SIZE);
      const startSecY = Math.floor(visTop / SECTOR_SIZE);
      const endSecY = Math.ceil(visBottom / SECTOR_SIZE);
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.10)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
        const wx = sxIdx * SECTOR_SIZE;
        if (wx < visLeft || wx > visRight) continue;
        ctx.moveTo(wx, visTop);
        ctx.lineTo(wx, visBottom);
      }
      for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
        const wy = syIdx * SECTOR_SIZE;
        if (wy < visTop || wy > visBottom) continue;
        ctx.moveTo(visLeft, wy);
        ctx.lineTo(visRight, wy);
      }
      ctx.stroke();
    }
    return;
  }

  // Single non-tiled Urban Proving Ground arena image with viewport source-region culling
  const urbanImg = theme.id === 'urban' ? ensureUrbanMapLoaded() : null;
  if (urbanImg) {
    ctx.fillStyle = URBAN_OUTSIDE_COLOR;
    ctx.fillRect(left - 2, top - 2, worldW + 4, worldH + 4);

    const arenaLeft = -URBAN_ARENA_HALF;
    const arenaTop = -URBAN_ARENA_HALF;
    const arenaRight = URBAN_ARENA_HALF;
    const arenaBottom = URBAN_ARENA_HALF;

    const visLeft = Math.max(arenaLeft, left);
    const visTop = Math.max(arenaTop, top);
    const visRight = Math.min(arenaRight, right);
    const visBottom = Math.min(arenaBottom, bottom);

    if (visRight > visLeft && visBottom > visTop) {
      const natW = urbanImg.naturalWidth || 1024;
      const natH = urbanImg.naturalHeight || 1024;
      const sx = ((visLeft - arenaLeft) / URBAN_ARENA_SIZE) * natW;
      const sy = ((visTop - arenaTop) / URBAN_ARENA_SIZE) * natH;
      const sw = ((visRight - visLeft) / URBAN_ARENA_SIZE) * natW;
      const sh = ((visBottom - visTop) / URBAN_ARENA_SIZE) * natH;
      ctx.drawImage(urbanImg, sx, sy, sw, sh, visLeft, visTop, visRight - visLeft, visBottom - visTop);
    }

    // Subtle asphalt contrast glaze so projectiles, heroes, and gems stay crisp
    ctx.fillStyle = 'rgba(15, 18, 22, 0.12)';
    ctx.fillRect(left - 2, top - 2, worldW + 4, worldH + 4);

    if (visRight > visLeft && visBottom > visTop) {
      const startTileX = Math.floor(visLeft / GRID_TILE);
      const endTileX = Math.ceil(visRight / GRID_TILE);
      const startTileY = Math.floor(visTop / GRID_TILE);
      const endTileY = Math.ceil(visBottom / GRID_TILE);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.04)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let tx = startTileX; tx <= endTileX; tx++) {
        const wx = tx * GRID_TILE;
        if (wx < visLeft || wx > visRight) continue;
        ctx.moveTo(wx, visTop);
        ctx.lineTo(wx, visBottom);
      }
      for (let ty = startTileY; ty <= endTileY; ty++) {
        const wy = ty * GRID_TILE;
        if (wy < visTop || wy > visBottom) continue;
        ctx.moveTo(visLeft, wy);
        ctx.lineTo(visRight, wy);
      }
      ctx.stroke();

      const startSecX = Math.floor(visLeft / SECTOR_SIZE);
      const endSecX = Math.ceil(visRight / SECTOR_SIZE);
      const startSecY = Math.floor(visTop / SECTOR_SIZE);
      const endSecY = Math.ceil(visBottom / SECTOR_SIZE);
      ctx.strokeStyle = 'rgba(253, 224, 71, 0.08)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
        const wx = sxIdx * SECTOR_SIZE;
        if (wx < visLeft || wx > visRight) continue;
        ctx.moveTo(wx, visTop);
        ctx.lineTo(wx, visBottom);
      }
      for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
        const wy = syIdx * SECTOR_SIZE;
        if (wy < visTop || wy > visBottom) continue;
        ctx.moveTo(visLeft, wy);
        ctx.lineTo(visRight, wy);
      }
      ctx.stroke();
    }
    return;
  }

  // Single non-tiled Volcanic Test Crater arena image with viewport source-region culling
  const volcanicImg = theme.id === 'volcanic' ? ensureVolcanicMapLoaded() : null;
  if (volcanicImg) {
    ctx.fillStyle = VOLCANIC_OUTSIDE_COLOR;
    ctx.fillRect(left - 2, top - 2, worldW + 4, worldH + 4);

    const arenaLeft = -VOLCANIC_ARENA_HALF;
    const arenaTop = -VOLCANIC_ARENA_HALF;
    const arenaRight = VOLCANIC_ARENA_HALF;
    const arenaBottom = VOLCANIC_ARENA_HALF;

    const visLeft = Math.max(arenaLeft, left);
    const visTop = Math.max(arenaTop, top);
    const visRight = Math.min(arenaRight, right);
    const visBottom = Math.min(arenaBottom, bottom);

    if (visRight > visLeft && visBottom > visTop) {
      const natW = volcanicImg.naturalWidth || 1024;
      const natH = volcanicImg.naturalHeight || 1024;
      const sx = ((visLeft - arenaLeft) / VOLCANIC_ARENA_SIZE) * natW;
      const sy = ((visTop - arenaTop) / VOLCANIC_ARENA_SIZE) * natH;
      const sw = ((visRight - visLeft) / VOLCANIC_ARENA_SIZE) * natW;
      const sh = ((visBottom - visTop) / VOLCANIC_ARENA_SIZE) * natH;
      ctx.drawImage(volcanicImg, sx, sy, sw, sh, visLeft, visTop, visRight - visLeft, visBottom - visTop);
    }

    // Subtle ember-char contrast glaze so projectiles, heroes, and gems stay crisp
    ctx.fillStyle = 'rgba(20, 10, 6, 0.14)';
    ctx.fillRect(left - 2, top - 2, worldW + 4, worldH + 4);

    if (visRight > visLeft && visBottom > visTop) {
      const startTileX = Math.floor(visLeft / GRID_TILE);
      const endTileX = Math.ceil(visRight / GRID_TILE);
      const startTileY = Math.floor(visTop / GRID_TILE);
      const endTileY = Math.ceil(visBottom / GRID_TILE);
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.05)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let tx = startTileX; tx <= endTileX; tx++) {
        const wx = tx * GRID_TILE;
        if (wx < visLeft || wx > visRight) continue;
        ctx.moveTo(wx, visTop);
        ctx.lineTo(wx, visBottom);
      }
      for (let ty = startTileY; ty <= endTileY; ty++) {
        const wy = ty * GRID_TILE;
        if (wy < visTop || wy > visBottom) continue;
        ctx.moveTo(visLeft, wy);
        ctx.lineTo(visRight, wy);
      }
      ctx.stroke();

      const startSecX = Math.floor(visLeft / SECTOR_SIZE);
      const endSecX = Math.ceil(visRight / SECTOR_SIZE);
      const startSecY = Math.floor(visTop / SECTOR_SIZE);
      const endSecY = Math.ceil(visBottom / SECTOR_SIZE);
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.10)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let sxIdx = startSecX; sxIdx <= endSecX; sxIdx++) {
        const wx = sxIdx * SECTOR_SIZE;
        if (wx < visLeft || wx > visRight) continue;
        ctx.moveTo(wx, visTop);
        ctx.lineTo(wx, visBottom);
      }
      for (let syIdx = startSecY; syIdx <= endSecY; syIdx++) {
        const wy = syIdx * SECTOR_SIZE;
        if (wy < visTop || wy > visBottom) continue;
        ctx.moveTo(visLeft, wy);
        ctx.lineTo(visRight, wy);
      }
      ctx.stroke();
    }
    return;
  }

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

function drawEnemyWindupKey(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  phase: number,
  bodyColor: string,
  glowColor: string,
  isFlashing: boolean
): void {
  const spinScale = 0.62 + 0.38 * Math.abs(Math.sin(phase * 1.6));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  if (!isFlashing) {
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 3.2;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.arc(-5, -4.5 * spinScale, 3.6, 0, Math.PI * 2);
    ctx.arc(-5, 4.5 * spinScale, 3.6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Key shaft
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(-4.8, 0);
  ctx.stroke();
  ctx.strokeStyle = isFlashing ? '#FFFFFF' : bodyColor;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(2, 0);
  ctx.lineTo(-4.8, 0);
  ctx.stroke();

  // Twin key loops
  ctx.fillStyle = isFlashing ? '#FFFFFF' : bodyColor;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(-6.2, -4.2 * spinScale, 3.2, 2.7 * Math.max(0.45, spinScale), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(-6.2, 4.2 * spinScale, 3.2, 2.7 * Math.max(0.45, spinScale), 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

let enemyHitFlashing = false;
function ef(color: string): string {
  return enemyHitFlashing ? '#FFFFFF' : color;
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy, _theme: ThemeConfig): void {
  const r = e.radius;
  const wobble = 1 + Math.sin(e.wobblePhase) * 0.055;
  const stride = Math.sin(e.wobblePhase) * 3.6;
  const isFlashing = e.hitFlash > 0;
  enemyHitFlashing = isFlashing;

  // Ground drop shadow
  ctx.fillStyle = SHADOW_COLOR;
  ctx.beginPath();
  ctx.ellipse(e.x, e.y + r * 0.85, r * 0.98, r * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(e.x, e.y);

  if (e.kind === EnemyKind.DRONE) {
    // 2. Micro-Motorized Scout (Fast Swarm): Purple-skinned zombie pilot in aviator helmet
    // & goggles riding a tiny olive hover-trike with glowing blue rear thrusters & orange-tip SMG
    ctx.rotate(e.facingAngle);
    const thrustPulse = 0.72 + Math.sin(e.rotorPhase * 0.9) * 0.28;

    // Twin glowing cyan-blue rear thruster plumes
    if (!isFlashing) {
      for (const ty of [-r * 0.62, r * 0.62]) {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(-r * 0.72, ty - 3.6);
        ctx.lineTo(-r * (1.28 + thrustPulse * 0.42), ty);
        ctx.lineTo(-r * 0.72, ty + 3.6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#E0F2FE';
        ctx.beginPath();
        ctx.moveTo(-r * 0.72, ty - 1.8);
        ctx.lineTo(-r * (1.02 + thrustPulse * 0.22), ty);
        ctx.lineTo(-r * 0.72, ty + 1.8);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Rear hover pods
    ctx.fillStyle = ef('#475569');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    for (const ty of [-r * 0.62, r * 0.62]) {
      ctx.beginPath();
      ctx.ellipse(-r * 0.56, ty, 5.8, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (!isFlashing) {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(-r * 0.78, ty, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#475569';
      }
    }

    // Tiny olive hover-trike body
    ctx.fillStyle = ef('#657B45');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    traceRoundRect(ctx, -r * 0.62, -r * 0.46, r * 1.48, r * 0.92, 4.5);
    ctx.fill();
    ctx.stroke();

    // Front turbine wheel pod
    ctx.fillStyle = ef('#334155');
    ctx.beginPath();
    ctx.ellipse(r * 0.72, 0, 5.4, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isFlashing) {
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(r * 0.85, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Stubby SMG with orange tip on right side (+Y)
    ctx.fillStyle = ef('#334155');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    traceRoundRect(ctx, r * 0.15, 5.2, r * 0.95, 4.4, 1.8);
    ctx.fill();
    ctx.stroke();
    if (!isFlashing) {
      ctx.fillStyle = '#F97316';
      ctx.fillRect(r * 0.98, 5.6, 3.5, 3.6);
    }

    // Purple zombie pilot shoulders + aviator jacket
    ctx.fillStyle = ef('#8E6F4E');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.ellipse(-1.5, 0, r * 0.45, r * 0.66, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Purple zombie face rim peeking forward (+X)
    ctx.fillStyle = ef('#9B72B0');
    ctx.beginPath();
    ctx.arc(1.2, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Brown leather aviator helmet + silver/cyan goggles
    ctx.fillStyle = ef('#8A5A3A');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-1, 0, r * 0.54, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isFlashing) {
      ctx.fillStyle = '#E0F2FE';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(4.2, -3.4, 2.8, 0, Math.PI * 2);
      ctx.arc(4.2, 3.4, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (e.kind === EnemyKind.SHIELD_BEARER) {
    // 7. Riot Blockade (Shield): Heavy olive riot armor zombie, visor helmet,
    // glowing blue shock baton, large olive riot shield with transparent window & tucked pistol
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.rotate(e.facingAngle);

    // Subtle feet peek behind
    ctx.fillStyle = ef('#2B302C');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-4 + stride * 0.45, -7.5, 4.2, 0, Math.PI * 2);
    ctx.arc(-4 - stride * 0.45, 7.5, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Right arm with glowing blue shock baton (+Y)
    ctx.fillStyle = ef('#4E5A44');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.3;
    traceRoundRect(ctx, -3, 9.5, 11.5, 5.8, 2.6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ef('#1E293B');
    traceRoundRect(ctx, 6, 10.2, 5.5, 4.2, 1.5);
    ctx.fill();
    ctx.stroke();
    // Glowing blue shock baton blade
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#38BDF8';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.8;
    traceRoundRect(ctx, 10.5, 10.6, 14.5, 3.6, 1.8);
    ctx.fill();
    ctx.stroke();
    if (!isFlashing) {
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(12, 11.6, 11.5, 1.4);
    }

    // Heavy olive riot-armor torso & rounded shoulder pads
    ctx.fillStyle = ef('#56614A');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(-2.5, 0, r * 0.65, r * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ef('#3F4838');
    ctx.lineWidth = 2.2;
    traceRoundRect(ctx, -7, -r * 0.92, 9.5, 6.2, 2.6);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, -7, r * 0.92 - 6.2, 9.5, 6.2, 2.6);
    ctx.fill();
    ctx.stroke();

    // Riot helmet + transparent cyan visor over green zombie face
    ctx.fillStyle = ef('#606A52');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-1.8, 0, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isFlashing) {
      ctx.fillStyle = '#7AA86E';
      ctx.beginPath();
      ctx.arc(3.4, 0, r * 0.34, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.fill();
      ctx.fillStyle = 'rgba(125, 211, 252, 0.55)';
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 1.6;
      traceRoundRect(ctx, 2.5, -7.8, 5.2, 15.6, 2.4);
      ctx.fill();
      ctx.stroke();
    }

    // Large olive tactical riot shield blocking front arc (+X)
    const shieldX = r * 0.72;
    ctx.fillStyle = e.shieldFlash > 0 ? '#7DD3FC' : ef('#6F785A');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3.2;
    traceRoundRect(ctx, shieldX - 3.6, -r * 0.96, 8.2, r * 1.92, 3.8);
    ctx.fill();
    ctx.stroke();

    if (!isFlashing) {
      // Transparent ballistic window on shield
      ctx.fillStyle = e.shieldFlash > 0 ? '#E0F2FE' : 'rgba(186, 230, 253, 0.78)';
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 1.6;
      traceRoundRect(ctx, shieldX - 2.2, -r * 0.52, 5.4, r * 1.04, 1.8);
      ctx.fill();
      ctx.stroke();

      // Small pistol tucked on lower left side of shield (-Y)
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 1.6;
      traceRoundRect(ctx, shieldX + 1.6, -r * 0.85, 8.5, 4, 1.2);
      ctx.fill();
      ctx.stroke();
    }

    if (e.shieldFlash > 0) {
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.92)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.18, -1.04, 1.04);
      ctx.stroke();
    }
  } else if (e.kind === EnemyKind.FLANKER_RAIDER) {
    // 5. Sizzling Firecracker (Kamikaze/Rush): Panicked green zombie with dented helmet,
    // sparkling lit fuse, red dynamite bundle & ticking clock dial on chest, white gloves
    if (e.elitePhase === 1) {
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.rotate(e.facingAngle);

    if (e.elitePhase === 1) {
      ctx.strokeStyle = 'rgba(251, 113, 133, 0.78)';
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
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.9)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, -r * 0.55);
      ctx.lineTo(-r * 1.78, -r * 0.72);
      ctx.moveTo(-r * 0.7, r * 0.55);
      ctx.lineTo(-r * 1.78, r * 0.72);
      ctx.stroke();
    }

    // Wind-up key on back (-X)
    drawEnemyWindupKey(ctx, -r * 0.56, 0, 0.85, e.wobblePhase * 1.8, '#B8894B', '#F97316', isFlashing);

    // Flailing arms + crisp white cartoon gloves
    const armWave = Math.sin(e.wobblePhase * 1.8) * 3.8;
    ctx.fillStyle = ef('#7C7648');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.2;
    traceRoundRect(ctx, -2, -r * 1.02 + armWave * 0.4, 11.5, 5.2, 2.5);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, -2, r * 0.65 - armWave * 0.4, 11.5, 5.2, 2.5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ef('#F8FAFC');
    ctx.beginPath();
    ctx.arc(10.2, -r * 0.82 + armWave * 0.4, 3.8, 0, Math.PI * 2);
    ctx.arc(10.2, r * 0.82 - armWave * 0.4, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Olive uniform torso
    ctx.fillStyle = ef('#7C7648');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.62, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Red dynamite bundle & ticking white clock dial strapped to forward chest (+X)
    if (!isFlashing) {
      ctx.fillStyle = '#DC2626';
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 1.6;
      traceRoundRect(ctx, 3.2, -7.2, 5.2, 4.4, 1.4);
      ctx.fill();
      ctx.stroke();
      traceRoundRect(ctx, 3.2, 2.8, 5.2, 4.4, 1.4);
      ctx.fill();
      ctx.stroke();
      // White ticking clock face
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(6.6, 0, 4.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const handAng = e.wobblePhase * 1.4;
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(6.6, 0);
      ctx.lineTo(6.6 + Math.cos(handAng) * 2.8, Math.sin(handAng) * 2.8);
      ctx.stroke();
    }

    // Panicked green zombie rim + dented olive-brown helmet
    ctx.fillStyle = ef('#80AE6E');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(2.8, 0, r * 0.44, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = ef('#73634B');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-0.8, 0, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Sparkling lit fuse waving from helmet crown
    if (!isFlashing) {
      const sparkR = (e.elitePhase >= 1 ? 6.2 : 4.2) + Math.sin(e.wobblePhase * 3) * 1.5;
      ctx.strokeStyle = '#D4AF37';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-2, -1);
      ctx.quadraticCurveTo(-8.5, -5.5, -10.2, -1.5);
      ctx.stroke();

      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.arc(-10.8, -1.5, sparkR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(-10.8, -1.5, sparkR * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (e.kind === EnemyKind.JUGGERNAUT) {
    ctx.rotate(e.facingAngle);
    ctx.scale(wobble, 2 - wobble);

    if (e.strafeSign === 2) {
      // 8. Toybox Commando (Elite Mini-Boss): Red bandana with trailing tails,
      // cyan & red glowing eyes, camo vest with grenades, backpack + antenna + wind-up key,
      // heavy assault rifle with blue glow and orange tip
      // Backpack with tall radio antenna & wind-up key
      ctx.fillStyle = ef('#475569');
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 2.6;
      traceRoundRect(ctx, -r * 0.88, -r * 0.5, r * 0.56, r, 3);
      ctx.fill();
      ctx.stroke();

      drawEnemyWindupKey(ctx, -r * 0.86, 4, 1.05, e.wobblePhase, '#B2CA62', '#84CC16', isFlashing);

      // Tall backpack antenna (-Y)
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.42);
      ctx.lineTo(-r * 1.15, -r * 0.82);
      ctx.stroke();
      if (!isFlashing) {
        ctx.fillStyle = '#F8FAFC';
        ctx.beginPath();
        ctx.arc(-r * 1.15, -r * 0.82, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Heavy assault rifle with glowing blue barrel & orange tip (+Y)
      ctx.fillStyle = ef('#334155');
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 2.6;
      traceRoundRect(ctx, r * 0.15, 7.5, r * 1.25, 7.5, 2.6);
      ctx.fill();
      ctx.stroke();
      if (!isFlashing) {
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(r * 0.66, 9, r * 0.42, 4.5);
        ctx.fillStyle = '#F97316';
        ctx.fillRect(r * 1.28, 8.6, 5, 5.4);
      }

      // Broad olive/camo commando torso & vest with grenades
      ctx.fillStyle = ef('#65704C');
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.68, r * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (!isFlashing) {
        // Two green grenades strapped on forward vest rim
        ctx.fillStyle = '#4D7C0F';
        ctx.strokeStyle = OUTLINE_COLOR;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(r * 0.48, -9, 3.8, 0, Math.PI * 2);
        ctx.arc(r * 0.56, -1.5, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Trailing crimson bandana tails fluttering behind (-X)
      const tailWave = Math.sin(e.wobblePhase * 1.7) * 4;
      ctx.fillStyle = ef('#DC2626');
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.45, -3);
      ctx.lineTo(-r * 1.05, -10.5 + tailWave * 0.5);
      ctx.lineTo(-r * 0.85, -1.5 + tailWave * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Zombie commando head + rugged brown hair + red bandana
      ctx.fillStyle = ef('#8DA376');
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(1.5, 0, r * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Spiky dark-brown hair
      ctx.fillStyle = ef('#5C4033');
      ctx.beginPath();
      ctx.arc(-1.8, 0, r * 0.52, Math.PI * 0.4, Math.PI * 1.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Crimson red bandana strap wrapping forehead
      ctx.strokeStyle = ef('#DC2626');
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(1.5, 0, r * 0.52, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();

      // Iconic asymmetric glowing eyes: blue left (-Y), red right (+Y)
      if (!isFlashing) {
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(r * 0.48, -4.5, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(r * 0.48, 4.5, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // 3. Die-Cast Juggernaut (Heavy Tank): Bulky riveted dark-green armored tank trooper,
      // green glowing visor slit, wind-up key on shoulder, green slime drips,
      // dual-barrel heavy machine gun with blue glow, orange tips & ammo belt
      drawEnemyWindupKey(ctx, -r * 0.72, -r * 0.68, 1.15, e.wobblePhase, '#B2CA62', '#4ADE80', isFlashing);

      // Dual-barrel heavy machine gun on right side (+Y)
      ctx.fillStyle = ef('#475569');
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 2.6;
      traceRoundRect(ctx, -2, r * 0.46, r * 1.38, 11.2, 3);
      ctx.fill();
      ctx.stroke();
      if (!isFlashing) {
        // Brass ammo belt curve feeding into receiver
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 4;
        ctx.setLineDash([2.5, 2]);
        ctx.beginPath();
        ctx.moveTo(4, r * 0.3);
        ctx.lineTo(6, r * 0.96);
        ctx.stroke();
        ctx.setLineDash([]);
        // Glowing blue plasma coil sleeves + orange tips
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(r * 0.56, r * 0.55, r * 0.52, 3.6);
        ctx.fillRect(r * 0.56, r * 0.78, r * 0.52, 3.6);
        ctx.fillStyle = '#F97316';
        ctx.fillRect(r * 1.16, r * 0.52, 4.6, 4.1);
        ctx.fillRect(r * 1.16, r * 0.75, 4.6, 4.1);
      }

      // Bulky riveted dark-green armor hull
      ctx.fillStyle = ef('#4F6047');
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 3.4;
      traceRoundRect(ctx, -r * 0.96, -r * 0.94, r * 1.92, r * 1.88, 9);
      ctx.fill();
      ctx.stroke();

      // Heavy rounded riveted shoulder plates
      ctx.fillStyle = ef('#5B6E52');
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(-2, -r * 0.74, r * 0.58, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-2, r * 0.74, r * 0.58, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (!isFlashing) {
        // Toxic lime slime drips clinging along armor
        ctx.fillStyle = '#84CC16';
        ctx.beginPath();
        ctx.arc(-8, -r * 0.85, 3.2, 0, Math.PI * 2);
        ctx.arc(-14, r * 0.48, 2.8, 0, Math.PI * 2);
        ctx.arc(8, -r * 0.62, 2.6, 0, Math.PI * 2);
        ctx.fill();
        // Corner rivets
        ctx.fillStyle = '#273024';
        ctx.beginPath();
        ctx.arc(-r * 0.7, -r * 0.68, 1.8, 0, Math.PI * 2);
        ctx.arc(r * 0.65, -r * 0.68, 1.8, 0, Math.PI * 2);
        ctx.arc(-r * 0.7, r * 0.68, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Armored dome helmet + glowing lime-green visor slit (+X)
      ctx.fillStyle = ef('#44523E');
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (!isFlashing) {
        ctx.fillStyle = '#86EFAC';
        ctx.strokeStyle = OUTLINE_COLOR;
        ctx.lineWidth = 2;
        traceRoundRect(ctx, r * 0.24, -r * 0.36, 6.2, r * 0.72, 2.4);
        ctx.fill();
        ctx.stroke();
      }
    }
  } else if (e.kind === EnemyKind.TROOPER && e.strafeSign === 2) {
    // 4. Plastic Marksman (Sniper): Leafy molded camo ghillie suit, boonie hat with twigs,
    // sunglasses with glowing blue magnifying scope lens, long slender sniper rifle with orange tip
    ctx.rotate(e.facingAngle);
    ctx.scale(wobble, 2 - wobble);

    // Leafy molded ghillie fringe around shoulders
    ctx.fillStyle = ef('#586B3A');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const rad = i % 2 === 0 ? r * 1.05 : r * 0.76;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Long slender sniper rifle extending forward (+X)
    ctx.fillStyle = ef('#334155');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.2;
    traceRoundRect(ctx, 2, 5.2, r * 1.65, 4.2, 1.8);
    ctx.fill();
    ctx.stroke();
    // Scope cylinder on top of rifle
    ctx.fillStyle = ef('#1E293B');
    traceRoundRect(ctx, 6, 3.6, 10.5, 4.8, 2);
    ctx.fill();
    ctx.stroke();
    if (!isFlashing) {
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(14.8, 4.4, 2.5, 3.2);
      ctx.fillStyle = '#F97316';
      ctx.fillRect(r * 1.56, 5.5, 3.8, 3.6);
    }

    // Camo boonie hat with twigs
    ctx.fillStyle = ef('#6D7A48');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ef('#525E35');
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isFlashing) {
      // Twigs jutting from boonie hat
      ctx.strokeStyle = '#6B4F3A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-4, -9.5);
      ctx.lineTo(-9.5, -14.2);
      ctx.moveTo(-3, 9.5);
      ctx.lineTo(-8.5, 13.8);
      ctx.stroke();
      // Glowing cyan magnifying scope lens over right eye
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(r * 0.44, -3.5, 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(r * 0.34, 1.8, 3.8, 4.4);
    }
  } else if (e.kind === EnemyKind.TROOPER && e.strafeSign === 3) {
    // 6. Megaphone Sergeant (Support Buffer): Purple zombie officer, green mustache,
    // oversized red-and-gold cap, camo uniform, glowing blue baton, yellow/red megaphone w/ green sound waves
    const wavePulse = (e.wobblePhase * 0.45) % 1;
    if (!isFlashing) {
      ctx.strokeStyle = `rgba(132, 204, 22, ${0.42 * (1 - wavePulse)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r + 5 + wavePulse * 14, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.rotate(e.facingAngle);

    // Left arm with glowing cyan baton (-Y)
    ctx.fillStyle = ef('#656E42');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.2;
    traceRoundRect(ctx, -2, -14.2, 10, 5.2, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#38BDF8';
    ctx.lineWidth = 1.6;
    traceRoundRect(ctx, 6.5, -13.2, 12.5, 3.2, 1.6);
    ctx.fill();
    ctx.stroke();

    // Right arm holding yellow-and-red megaphone (+Y)
    ctx.fillStyle = ef('#656E42');
    ctx.lineWidth = 2.2;
    traceRoundRect(ctx, -2, 8.8, 10, 5.2, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ef('#DC2626');
    ctx.beginPath();
    ctx.moveTo(6.8, 11.4);
    ctx.lineTo(15.5, 5.5);
    ctx.lineTo(15.5, 17.3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (!isFlashing) {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(14.5, 5.8, 3.2, 11.2);
      // Animated green acoustic wave arcs
      ctx.strokeStyle = '#84CC16';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(17.5, 11.4, 4.5 + wavePulse * 6, -0.55, 0.55);
      ctx.stroke();
    }

    // Camo uniform torso + gold fringed epaulettes
    ctx.fillStyle = ef('#656E42');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.62, r * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isFlashing) {
      ctx.fillStyle = '#FACC15';
      traceRoundRect(ctx, -3.5, -12.6, 7, 4.5, 1.5);
      ctx.fill();
      traceRoundRect(ctx, -3.5, 8.1, 7, 4.5, 1.5);
      ctx.fill();
    }

    // Purple zombie head rim + bright green mustache
    ctx.fillStyle = ef('#9B72B0');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(3.5, 0, r * 0.42, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.fill();
    ctx.stroke();
    if (!isFlashing) {
      ctx.fillStyle = '#4ADE80';
      ctx.beginPath();
      ctx.ellipse(7.2, -3.4, 2.2, 4.2, -0.2, 0, Math.PI * 2);
      ctx.ellipse(7.2, 3.4, 2.2, 4.2, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Oversized red-and-gold peaked officer cap
    ctx.fillStyle = ef('#DC2626');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(-1.2, 0, r * 0.72, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (!isFlashing) {
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.ellipse(5.5, 0, 5.2, r * 0.58, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(4.8, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else {
    // 1. Clockwork Conscript (Basic Grunt): Green zombie toy soldier,
    // cracked olive helmet, glowing green brass wind-up key on back,
    // stubby rifle with blue energy glow and orange tip
    ctx.rotate(e.facingAngle);
    ctx.scale(wobble, 2 - wobble);

    // Glowing brass wind-up key behind back (-X)
    drawEnemyWindupKey(ctx, -r * 0.62, 0, 0.92, e.wobblePhase, '#C4D46D', '#4ADE80', isFlashing);

    // Stubby rifle with blue energy glow & orange tip (+Y)
    ctx.fillStyle = ef('#334155');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.2;
    traceRoundRect(ctx, 1.5, 5.5, r * 1.15, 5, 2);
    ctx.fill();
    ctx.stroke();
    if (!isFlashing) {
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(r * 0.55, 6.4, r * 0.45, 3.2);
      ctx.fillStyle = '#F97316';
      ctx.fillRect(r * 1.06, 5.9, 3.8, 4.2);
    }

    // Olive uniform shoulders
    ctx.fillStyle = ef('#7D8A55');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.56, r * 0.86, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Green zombie face rim peeking forward (+X)
    ctx.fillStyle = ef('#80AE6E');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(3.5, 0, r * 0.44, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.fill();
    ctx.stroke();

    // Cracked olive helmet dome
    ctx.fillStyle = ef('#657543');
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.arc(-0.8, 0, r * 0.66, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!isFlashing) {
      // Crisp dark crack across helmet + tiny highlight dot
      ctx.strokeStyle = '#090D16';
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.moveTo(2.5, -6.5);
      ctx.lineTo(0.8, -2.5);
      ctx.lineTo(3.8, 0.2);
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
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(bx, by, bw * pct, bh);
}

function drawBossShockwaveTelegraph(ctx: CanvasRenderingContext2D, e: Enemy): void {
  const maxR = e.bossTelegraphRadius;
  const progress =
    e.bossMaxTimer > 0 ? Math.max(0, Math.min(1, 1 - e.bossTimer / e.bossMaxTimer)) : 0.5;
  const accent = e.bossType === 4 ? '#E11D48' : '#F59E0B';

  ctx.save();
  ctx.fillStyle =
    e.bossType === 4
      ? `rgba(225, 29, 72, ${0.1 + progress * 0.16})`
      : `rgba(245, 158, 11, ${0.1 + progress * 0.16})`;
  ctx.beginPath();
  ctx.arc(e.x, e.y, maxR * progress, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 3.5;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(e.x, e.y, maxR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(e.x, e.y, maxR * progress, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBossChargeLane(ctx: CanvasRenderingContext2D, e: Enemy): void {
  const dx = e.laneX2 - e.laneX1;
  const dy = e.laneY2 - e.laneY1;
  const len = Math.hypot(dx, dy);
  if (len < 1) return;
  const nx = dx / len;
  const ny = dy / len;
  const width = e.radius * 1.9;
  const accent = e.bossType === 4 ? '#E11D48' : '#EA580C';

  ctx.save();
  ctx.strokeStyle = e.bossType === 4 ? 'rgba(225, 29, 72, 0.24)' : 'rgba(234, 88, 12, 0.26)';
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(e.laneX1, e.laneY1);
  ctx.lineTo(e.laneX2, e.laneY2);
  ctx.stroke();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.moveTo(e.laneX1, e.laneY1);
  ctx.lineTo(e.laneX2, e.laneY2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Chevron direction markers along charge corridor
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2.8;
  const step = 76;
  const perpX = -ny;
  const perpY = nx;
  for (let d = step; d < len - 24; d += step) {
    const cx = e.laneX1 + nx * d;
    const cy = e.laneY1 + ny * d;
    ctx.beginPath();
    ctx.moveTo(cx - nx * 12 + perpX * 14, cy - ny * 12 + perpY * 14);
    ctx.lineTo(cx + nx * 10, cy + ny * 10);
    ctx.lineTo(cx - nx * 12 - perpX * 14, cy - ny * 12 - perpY * 14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBossMortarZone(ctx: CanvasRenderingContext2D, bm: BossMortarZone): void {
  const progress = bm.maxTimer > 0 ? Math.max(0, Math.min(1, 1 - bm.timer / bm.maxTimer)) : 1;
  ctx.save();
  ctx.fillStyle = `rgba(16, 185, 129, ${0.09 + progress * 0.16})`;
  ctx.beginPath();
  ctx.arc(bm.x, bm.y, bm.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = progress > 0.72 ? '#EF4444' : '#10B981';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(bm.x, bm.y, bm.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = progress > 0.72 ? '#FCA5A5' : '#6EE7B7';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(bm.x, bm.y, bm.radius * progress, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawBossMortarShell(ctx: CanvasRenderingContext2D, bm: BossMortarZone): void {
  const progress = bm.maxTimer > 0 ? Math.max(0, Math.min(1, 1 - bm.timer / bm.maxTimer)) : 1;
  const gx = bm.startX + (bm.x - bm.startX) * progress;
  const gy = bm.startY + (bm.y - bm.startY) * progress;
  const lift = Math.sin(progress * Math.PI) * 95;

  ctx.save();
  // Ground shadow
  ctx.fillStyle = 'rgba(9, 13, 22, 0.25)';
  ctx.beginPath();
  ctx.ellipse(gx, gy, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Arcing mortar canister
  ctx.fillStyle = '#10B981';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(gx, gy - lift, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(gx - 2, gy - lift - 2, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGroundBoss(ctx: CanvasRenderingContext2D, e: Enemy, _theme: ThemeConfig): void {
  const def = getBossDefinitionByType(e.bossType);
  const isFlashing = e.hitFlash > 0;
  const r = e.radius;
  const isOverheat = e.bossType === 0 && e.bossState === 3;
  const isStunned = (e.bossType === 1 || e.bossType === 4) && e.bossState === 3 && e.stunTimer > 0;

  // Ground drop shadow
  ctx.fillStyle = 'rgba(9, 13, 22, 0.36)';
  ctx.beginPath();
  ctx.ellipse(e.x, e.y + r * 0.45, r * 1.08, r * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Vulnerable aura when overheated or cliff-stunned
  if (isOverheat || isStunned) {
    ctx.strokeStyle = isOverheat ? '#FACC15' : '#38BDF8';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(e.x, e.y, r + 9, e.wobblePhase * 1.5, e.wobblePhase * 1.5 + Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Phase 2/3 power aura ring on Commander
  if (e.bossType === 4 && e.bossPhase >= 2) {
    ctx.strokeStyle = e.bossPhase >= 3 ? 'rgba(250, 204, 21, 0.72)' : 'rgba(225, 29, 72, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(e.x, e.y, r + 5 + Math.sin(e.wobblePhase * 3) * 2.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(e.facingAngle);

  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 3.4;

  if (e.bossType === 0) {
    // Col. Wind-Up Titan: riveted olive/brass walker with spinning wind-up key
    const walkBob = Math.sin(e.wobblePhase * 4) * 3;
    // Heavy shoulders
    ctx.fillStyle = isFlashing ? '#FFFFFF' : isOverheat ? '#F97316' : '#65A30D';
    ctx.beginPath();
    ctx.roundRect(-r * 0.62, -r * 0.88, r * 1.24, r * 1.76, 12);
    ctx.fill();
    ctx.stroke();

    // Twin cannon gauntlets
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#3F6212';
    ctx.beginPath();
    ctx.roundRect(r * 0.1, -r * 1.02 + walkBob, r * 0.92, r * 0.42, 6);
    ctx.roundRect(r * 0.1, r * 0.6 - walkBob, r * 0.92, r * 0.42, 6);
    ctx.fill();
    ctx.stroke();

    // Brass armored dome head & visor
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#B45309';
    ctx.beginPath();
    ctx.arc(2, 0, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isOverheat ? '#FEF08A' : '#38BDF8';
    ctx.beginPath();
    ctx.roundRect(r * 0.16, -r * 0.28, r * 0.24, r * 0.56, 4);
    ctx.fill();
    ctx.stroke();

    // Spinning golden wind-up key on back
    const keySpan = Math.max(4, Math.abs(Math.cos(e.wobblePhase * 3.5)) * 16);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.roundRect(-r * 1.15, -4, r * 0.56, 8, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(-r * 1.15, -keySpan * 0.55, 7, Math.max(3, keySpan * 0.5), 0, 0, Math.PI * 2);
    ctx.ellipse(-r * 1.15, keySpan * 0.55, 7, Math.max(3, keySpan * 0.5), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (e.bossType === 1) {
    // Baron Brickwall: heavy brick-armored rammer with steel plow shield
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#C2410C';
    ctx.beginPath();
    ctx.roundRect(-r * 0.78, -r * 0.8, r * 1.56, r * 1.6, 8);
    ctx.fill();
    ctx.stroke();

    // Subtle mortar brick lines
    if (!isFlashing) {
      ctx.strokeStyle = 'rgba(255, 237, 213, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.74, -r * 0.26);
      ctx.lineTo(r * 0.48, -r * 0.26);
      ctx.moveTo(-r * 0.74, r * 0.26);
      ctx.lineTo(r * 0.48, r * 0.26);
      ctx.stroke();
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 3.4;
    }

    // Front steel battering plow
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#94A3B8';
    ctx.beginPath();
    ctx.moveTo(r * 0.56, -r * 0.96);
    ctx.lineTo(r * 1.05, -r * 0.55);
    ctx.lineTo(r * 1.05, r * 0.55);
    ctx.lineTo(r * 0.56, r * 0.96);
    ctx.lineTo(r * 0.42, r * 0.72);
    ctx.lineTo(r * 0.42, -r * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Helmet turret
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#475569';
    ctx.beginPath();
    ctx.arc(-4, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isStunned ? '#38BDF8' : '#EF4444';
    ctx.beginPath();
    ctx.arc(4, -6, 3.2, 0, Math.PI * 2);
    ctx.arc(4, 6, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.bossType === 3) {
    // Quartermaster Mortar-Crate: chunky reinforced supply crate with brass mortar tube
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#065F46';
    ctx.beginPath();
    ctx.roundRect(-r * 0.85, -r * 0.78, r * 1.7, r * 1.56, 7);
    ctx.fill();
    ctx.stroke();

    // Wooden/metal corner straps
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#10B981';
    ctx.beginPath();
    ctx.roundRect(-r * 0.72, -r * 0.64, r * 1.44, r * 0.24, 3);
    ctx.roundRect(-r * 0.72, r * 0.4, r * 1.44, r * 0.24, 3);
    ctx.fill();
    ctx.stroke();

    // Mounted mortar barrel ring
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#1E293B';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#D97706';
    ctx.beginPath();
    ctx.roundRect(-4, -r * 0.22, r * 0.92, r * 0.44, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(r * 0.82, 0, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Overclocked Toybox Commander: crowned crimson/gold command mech
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#9F1239';
    ctx.beginPath();
    ctx.roundRect(-r * 0.7, -r * 0.9, r * 1.4, r * 1.8, 14);
    ctx.fill();
    ctx.stroke();

    // Twin overclocked shoulder pods
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#FACC15';
    ctx.beginPath();
    ctx.roundRect(-r * 0.18, -r * 1.06, r * 0.76, r * 0.38, 6);
    ctx.roundRect(-r * 0.18, r * 0.68, r * 0.76, r * 0.38, 6);
    ctx.fill();
    ctx.stroke();

    // Command turret core
    ctx.fillStyle = isFlashing ? '#FFFFFF' : '#1E293B';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing overclock core visor
    ctx.fillStyle = e.bossPhase >= 3 ? '#FACC15' : '#FB7185';
    ctx.beginPath();
    ctx.arc(r * 0.14, 0, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crown spikes on crest
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -10);
    ctx.lineTo(-r * 0.85, -14);
    ctx.lineTo(-r * 0.55, -2);
    ctx.lineTo(-r * 0.92, 0);
    ctx.lineTo(-r * 0.55, 2);
    ctx.lineTo(-r * 0.85, 14);
    ctx.lineTo(-r * 0.55, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Prominent Boss HP Bar above the unit
  const bw = 78;
  const bh = 7;
  const bx = e.x - bw * 0.5;
  const by = e.y - r - 18;
  const pct = Math.max(0, Math.min(1, e.hp / Math.max(1, e.maxHp)));

  ctx.fillStyle = OUTLINE_COLOR;
  ctx.fillRect(bx - 1.5, by - 1.5, bw + 3, bh + 3);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(bx, by, bw, bh);
  ctx.fillStyle = isOverheat ? '#FACC15' : isStunned ? '#38BDF8' : def.accentColor;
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

function drawSplitLowerBody(
  ctx: CanvasRenderingContext2D,
  r: number,
  lowerAngle: number,
  moving: boolean,
  walkPhase: number,
  trouserColor: string,
  bootColor: string,
  beltColor: string,
  buckleColor: string,
  stripeColor?: string,
  kneePadColor?: string
): void {
  const legStride = moving ? Math.sin(walkPhase) * 6.5 : 0;
  const leftX = moving ? legStride : 2.2;
  const rightX = moving ? -legStride : -2.2;

  ctx.save();
  ctx.rotate(lowerAngle);

  // Left trouser leg
  ctx.fillStyle = trouserColor;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.4;
  traceRoundRect(ctx, leftX - 4.8, -11.5, 10, 6.2, 3);
  ctx.fill();
  ctx.stroke();

  if (stripeColor) {
    ctx.strokeStyle = stripeColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(leftX - 3.2, -11);
    ctx.lineTo(leftX + 3.8, -11);
    ctx.stroke();
  }

  // Left boot
  ctx.fillStyle = bootColor;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.2;
  traceRoundRect(ctx, leftX + 0.6, -12, 8.4, 6.5, 3.1);
  ctx.fill();
  ctx.stroke();

  if (kneePadColor) {
    ctx.fillStyle = kneePadColor;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.6;
    traceRoundRect(ctx, leftX - 1.5, -11.7, 4.6, 4.8, 1.5);
    ctx.fill();
    ctx.stroke();
  }

  // Right trouser leg
  ctx.fillStyle = trouserColor;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.4;
  traceRoundRect(ctx, rightX - 4.8, 5.3, 10, 6.2, 3);
  ctx.fill();
  ctx.stroke();

  if (stripeColor) {
    ctx.strokeStyle = stripeColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rightX - 3.2, 11);
    ctx.lineTo(rightX + 3.8, 11);
    ctx.stroke();
  }

  // Right boot
  ctx.fillStyle = bootColor;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.2;
  traceRoundRect(ctx, rightX + 0.6, 5.5, 8.4, 6.5, 3.1);
  ctx.fill();
  ctx.stroke();

  if (kneePadColor) {
    ctx.fillStyle = kneePadColor;
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.6;
    traceRoundRect(ctx, rightX - 1.5, 6.9, 4.6, 4.8, 1.5);
    ctx.fill();
    ctx.stroke();
  }

  // Waist / belt ring grounding the independent torso twist
  ctx.fillStyle = beltColor;
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.56, r * 0.72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = buckleColor;
  ctx.fillRect(r * 0.42, -3.2, 3.2, 6.4);

  ctx.restore();
}

function drawHeroMuzzleFlash(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  timer: number,
  outerColor: string,
  midColor: string,
  size = 1
): void {
  if (timer <= 0) return;
  const flashScale = (0.72 + Math.min(1, timer / 0.085) * 0.5) * size;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flashScale, flashScale);

  ctx.fillStyle = outerColor;
  ctx.beginPath();
  ctx.moveTo(0, -3.5);
  ctx.lineTo(13, 0);
  ctx.lineTo(0, 3.5);
  ctx.lineTo(2.4, 7.2);
  ctx.lineTo(-1, 2.5);
  ctx.lineTo(-1, -2.5);
  ctx.lineTo(2.4, -7.2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = midColor;
  ctx.beginPath();
  ctx.moveTo(0, -2.2);
  ctx.lineTo(9.2, 0);
  ctx.lineTo(0, 2.2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(2.4, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();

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

  if (p.characterId === 'supreme_leader') {
    // Split-body rig:
    // 1) Lower body snaps to 8 movement directions (retaining last walk heading while idle)
    const eightDirStep = Math.PI / 4;
    const rawMoveAngle = p.moveAngle ?? 0;
    const lowerAngle = Math.round(rawMoveAngle / eightDirStep) * eightDirStep;
    const legStride = moving ? Math.sin(p.walkPhase) * 6.8 : 0;
    const capeSway = moving ? Math.sin(p.walkPhase * 1.15) * 3.8 : Math.sin(p.orbitAngle * 1.5) * 0.9;
    const recoil = p.muzzleFlashTimer > 0 ? Math.min(1, p.muzzleFlashTimer / 0.085) * 4.2 : 0;

    // --- LAYER 1: Lower Body (8-direction movement aligned) ---
    ctx.save();
    ctx.rotate(lowerAngle);

    // Trailing crimson cape behind back (-X)
    ctx.fillStyle = '#C82333';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -10.5);
    ctx.lineTo(-r * 1.18 - Math.abs(capeSway) * 0.25, -13.5 + capeSway * 0.65);
    ctx.quadraticCurveTo(-r * 0.95, capeSway * 0.55, -r * 1.18 - Math.abs(capeSway) * 0.25, 13.5 + capeSway * 0.65);
    ctx.lineTo(-4, 10.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner cape shadow fold
    ctx.strokeStyle = '#8F1622';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-7, -5.5);
    ctx.lineTo(-r * 1.02, -7.2 + capeSway * 0.5);
    ctx.moveTo(-7, 5.5);
    ctx.lineTo(-r * 1.02, 7.2 + capeSway * 0.5);
    ctx.stroke();

    // Left & right legs + dark laced combat boots aligned to walk direction (+X forward)
    const leftX = moving ? legStride : 2.2;
    const rightX = moving ? -legStride : -2.2;

    // Left trouser leg + gold outer stripe
    ctx.fillStyle = '#3F4D50';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, leftX - 4.8, -11.6, 10.2, 6.2, 3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(leftX - 3.5, -11.1);
    ctx.lineTo(leftX + 4, -11.1);
    ctx.stroke();

    // Left combat boot
    ctx.fillStyle = '#2B2B2F';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.3;
    traceRoundRect(ctx, leftX + 0.5, -12.1, 8.6, 6.6, 3.2);
    ctx.fill();
    ctx.stroke();

    // Right trouser leg + gold outer stripe
    ctx.fillStyle = '#3F4D50';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, rightX - 4.8, 5.4, 10.2, 6.2, 3);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rightX - 3.5, 11.1);
    ctx.lineTo(rightX + 4, 11.1);
    ctx.stroke();

    // Right combat boot
    ctx.fillStyle = '#2B2B2F';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.3;
    traceRoundRect(ctx, rightX + 0.5, 5.5, 8.6, 6.6, 3.2);
    ctx.fill();
    ctx.stroke();

    // Hip / belt ring grounding the torso twist
    ctx.fillStyle = '#262220';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.58, r * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.fillRect(r * 0.44, -3.2, 3.2, 6.4);

    ctx.restore();

    // --- LAYER 2: Upper Body & Toy SMG (independent aimAngle) ---
    ctx.save();
    ctx.rotate(p.aimAngle);

    // Subtle torso kick on recoil
    ctx.translate(-recoil * 0.25, 0);

    // Crimson shoulder mantle bridging cape seamlessly across any aim twist
    ctx.fillStyle = '#C82333';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-4.2, 0, r * 0.68, Math.PI * 0.42, Math.PI * 1.58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Left arm & toy SMG side (-Y in local space is character's left side)
    ctx.save();
    ctx.translate(-recoil, 0);

    // Left sleeve + gold cuff band
    ctx.fillStyle = '#3F4D50';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, -1, -14.8, 12.2, 6.2, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(7.4, -14.4, 2.2, 5.4);

    // Right bracing sleeve + gold cuff band (reaching slightly forward on +Y)
    ctx.fillStyle = '#3F4D50';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, -1, 7.6, 10.6, 6.2, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(5.8, 8, 2.2, 5.4);

    // Compact Toy SMG/sidearm held in left white-gloved hand
    const gunY = -10.8;
    // Side magazine stub peeking outward
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    traceRoundRect(ctx, r * 0.68, gunY - 6.6, 5.2, 5.5, 1.5);
    ctx.fill();
    ctx.stroke();
    // Receiver
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, r * 0.42, gunY - 3.6, r * 0.92, 7.2, 2.4);
    ctx.fill();
    ctx.stroke();
    // Gold/brass top rail trim
    ctx.fillStyle = '#FACC15';
    traceRoundRect(ctx, r * 0.52, gunY - 1.5, r * 0.58, 3, 1);
    ctx.fill();
    // Playful safety-orange toy muzzle ring
    ctx.fillStyle = '#F97316';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    traceRoundRect(ctx, r * 1.24, gunY - 2.6, 5.2, 5.2, 1.4);
    ctx.fill();
    ctx.stroke();

    // Stylized muzzle flash burst
    if (p.muzzleFlashTimer > 0) {
      const flashScale = 0.72 + Math.min(1, p.muzzleFlashTimer / 0.085) * 0.48;
      const mx = r * 1.56 + 1.5;
      ctx.save();
      ctx.translate(mx, gunY);
      ctx.scale(flashScale, flashScale);
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(0, -3.5);
      ctx.lineTo(13, 0);
      ctx.lineTo(0, 3.5);
      ctx.lineTo(2.5, 7.5);
      ctx.lineTo(-1, 2.5);
      ctx.lineTo(-1, -2.5);
      ctx.lineTo(2.5, -7.5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(0, -2.2);
      ctx.lineTo(9.2, 0);
      ctx.lineTo(0, 2.2);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(2.4, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Left white-gloved hand on grip
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(r * 0.64, -10.8, 3.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Right white-gloved hand (relaxed fist / support balance)
    ctx.beginPath();
    ctx.arc(r * 0.56, 10.6, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    // Charcoal-slate military shoulders / torso
    ctx.fillStyle = '#3F4D50';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.62, r * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // White collar & dark tie peek at forward neckline (+X)
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(4.2, -3.5);
    ctx.lineTo(9.2, 0);
    ctx.lineTo(4.2, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(5.2, -1.1, 3.8, 2.2);
    // Tiny double-breasted gold buttons
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(8.2, -3.8, 1.15, 0, Math.PI * 2);
    ctx.arc(8.2, 3.8, 1.15, 0, Math.PI * 2);
    ctx.fill();

    // Chunky gold tasseled epaulettes on both shoulders (±Y)
    for (const side of [-1, 1]) {
      const ey = side * 12.6;
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 2.2;
      traceRoundRect(ctx, -5.2, ey - 3.6, 9.6, 7.2, 3);
      ctx.fill();
      ctx.stroke();
      // Vertical fringe ticks
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-2.6, ey + side * 0.8);
      ctx.lineTo(-2.6, ey + side * 3.1);
      ctx.moveTo(-0.2, ey + side * 0.8);
      ctx.lineTo(-0.2, ey + side * 3.1);
      ctx.moveTo(2.2, ey + side * 0.8);
      ctx.lineTo(2.2, ey + side * 3.1);
      ctx.stroke();
    }

    // Head (chibi proportions, aligned with aimAngle so he stares downrange)
    const headX = 1.2;
    // Small ears
    ctx.fillStyle = '#F3C7A1';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(headX - 0.5, -10.8, 2.6, 0, Math.PI * 2);
    ctx.arc(headX - 0.5, 10.8, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Base head sphere
    ctx.fillStyle = '#F3C7A1';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(headX, 0, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Swoopy espresso-charcoal pompadour (swept over top & back -X)
    ctx.fillStyle = '#2E2724';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(headX + 3.2, -9.2);
    ctx.quadraticCurveTo(headX - 10.5, -11.8, headX - 11.8, -1);
    ctx.quadraticCurveTo(headX - 11.5, 10.2, headX + 2.8, 9.2);
    ctx.quadraticCurveTo(headX + 5.8, 2.5, headX + 6.4, -1.6);
    ctx.quadraticCurveTo(headX + 5.2, -6.5, headX + 3.2, -9.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pompadour glossy highlight ridge
    ctx.strokeStyle = '#4A403A';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(headX - 6.8, -6.5);
    ctx.quadraticCurveTo(headX - 1.5, -8.5, headX + 3.6, -4.6);
    ctx.stroke();

    // Oversized gold-rimmed aviator sunglasses along forward face (+X)
    ctx.fillStyle = '#3B2818';
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.9;
    traceRoundRect(ctx, headX + 4.4, -8.8, 6.2, 7.6, 2.4);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, headX + 4.4, 1.2, 6.2, 7.6, 2.4);
    ctx.fill();
    ctx.stroke();
    // Double gold nose bridge
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(headX + 6.2, -1.3);
    ctx.lineTo(headX + 6.2, 1.3);
    ctx.moveTo(headX + 8.6, -1.2);
    ctx.lineTo(headX + 8.6, 1.2);
    ctx.stroke();
    // Crisp white diagonal lens shines
    ctx.strokeStyle = '#FEF3C7';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(headX + 6.2, -6.8);
    ctx.lineTo(headX + 8.8, -3.5);
    ctx.moveTo(headX + 6.2, 3.2);
    ctx.lineTo(headX + 8.8, 6.5);
    ctx.stroke();

    ctx.restore();
  } else if (p.characterId === 'field_marshal') {
    // Sgt. Tinplate (Hero 2): Olive officer uniform, gold/blue/silver medals,
    // white handlebar mustache, peaked olive cap, chunky brass/olive mortar blaster
    const lowerAngle = Math.round((p.moveAngle ?? 0) / (Math.PI / 4)) * (Math.PI / 4);
    const recoil = p.muzzleFlashTimer > 0 ? Math.min(1, p.muzzleFlashTimer / 0.085) * 4.4 : 0;

    // Layer 1: Lower body aligned to 8 movement directions
    drawSplitLowerBody(ctx, r, lowerAngle, moving, p.walkPhase, '#5C613D', '#373626', '#2E2A1E', '#EAB308');

    // Layer 2: Upper body & weapon independently aligned to aimAngle
    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.translate(-recoil * 0.25, 0);

    // Arms & chunky brass-trimmed olive mortar/blaster on right side (+Y)
    ctx.save();
    ctx.translate(-recoil, 0);

    // Left fist (relaxed sturdy posture)
    ctx.fillStyle = '#5C613D';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, -1, -14.2, 10.2, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F3C7A1';
    ctx.beginPath();
    ctx.arc(9.8, -11.2, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Right arm holding compact mortar blaster
    ctx.fillStyle = '#5C613D';
    traceRoundRect(ctx, -1, 8, 11.8, 6.2, 3);
    ctx.fill();
    ctx.stroke();

    // Compact olive/brass toy mortar launcher
    ctx.fillStyle = '#4A4E2F';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, r * 0.34, 5.5, r * 0.96, 10.2, 3.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#D97706';
    ctx.fillRect(r * 0.96, 6.6, 3.8, 8);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(r * 1.18, 7.2, 3, 6.8);
    drawHeroMuzzleFlash(ctx, r * 1.44, 10.6, p.muzzleFlashTimer, '#F97316', '#FEF08A', 1.12);

    ctx.fillStyle = '#F3C7A1';
    ctx.beginPath();
    ctx.arc(r * 0.56, 10.8, 3.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Olive-drab officer torso
    ctx.fillStyle = '#6B7046';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.66, r * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Shoulder star straps
    ctx.fillStyle = '#4E5233';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.6;
    traceRoundRect(ctx, -3.5, -14.8, 7, 4.4, 1.5);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, -3.5, 10.4, 7, 4.4, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, -12.6, 1.5, 0, Math.PI * 2);
    ctx.arc(0, 12.6, 1.5, 0, Math.PI * 2);
    ctx.fill();

    // Medal row gleaming on forward chest (+X)
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(8.2, -5.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(9.4, -1.6, 2.5, 0, Math.PI * 2);
    ctx.arc(9.4, 2.8, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(8.2, 6.4, 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Face rim & grey sideburns
    ctx.fillStyle = '#F3C7A1';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(1.4, 0, r * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Iconic fluffy white handlebar mustache projecting forward
    ctx.fillStyle = '#F1F5F9';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(7.5, 0);
    ctx.quadraticCurveTo(9.5, -9, 4.2, -10.4);
    ctx.quadraticCurveTo(12.2, -6.4, 11.2, 0);
    ctx.quadraticCurveTo(12.2, 6.4, 4.2, 10.4);
    ctx.quadraticCurveTo(9.5, 9, 7.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Oversized olive peaked officer cap
    ctx.fillStyle = '#6B7046';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(-1.4, 0, r * 0.72, r * 0.84, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Dark cap band & glossy curved visor (+X)
    ctx.fillStyle = '#2B2B20';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.ellipse(5.5, 0, 5.8, r * 0.66, 0, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold cap emblem badge
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(5.4, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  } else if (p.characterId === 'nuclear_scientist') {
    // Prof. Sparkplug (Hero 3): Wild spiky white hair, glowing green goggles,
    // white lab coat with sky-blue lapels, sparkling lime plasma gloves
    const lowerAngle = Math.round((p.moveAngle ?? 0) / (Math.PI / 4)) * (Math.PI / 4);
    const coatSway = moving ? Math.sin(p.walkPhase * 1.15) * 3.2 : 0;
    const sparkPulse = 0.5 + 0.5 * Math.sin(p.orbitAngle * 9 + p.walkPhase * 2);
    const recoil = p.muzzleFlashTimer > 0 ? Math.min(1, p.muzzleFlashTimer / 0.085) * 3.4 : 0;

    // Layer 1: Flowing lab coat tails + 8-direction legs
    ctx.save();
    ctx.rotate(lowerAngle);
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-3, -10.5);
    ctx.lineTo(-r * 1.1, -12.5 + coatSway * 0.55);
    ctx.quadraticCurveTo(-r * 0.9, coatSway * 0.5, -r * 1.1, 12.5 + coatSway * 0.55);
    ctx.lineTo(-3, 10.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawSplitLowerBody(ctx, r, lowerAngle, moving, p.walkPhase, '#334155', '#27272A', '#1E293B', '#94A3B8');

    // Layer 2: Upper body & crackling energy hands aimed independently
    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.translate(-recoil * 0.2, 0);

    // Extended white-coated arms projecting crackling lime sparks
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, -1, -14.8, 12.5, 6.2, 3);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, -1, 8.6, 12.5, 6.2, 3);
    ctx.fill();
    ctx.stroke();

    // Glowing lime energy crackles around both gloved hands
    for (const side of [-1, 1]) {
      const hy = side * 11.7;
      ctx.fillStyle = p.muzzleFlashTimer > 0 ? '#D9F99D' : '#84CC16';
      ctx.globalAlpha = 0.72 + sparkPulse * 0.24;
      ctx.beginPath();
      ctx.arc(13.2, hy, (p.muzzleFlashTimer > 0 ? 5.8 : 4.2) + sparkPulse * 1.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = '#E2E8F0';
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.arc(12.2, hy, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    drawHeroMuzzleFlash(ctx, 16.5, 0, p.muzzleFlashTimer, '#4ADE80', '#ECFCCB', 0.95);

    // Lab coat torso with sky-blue lapels
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.62, r * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#7DD3FC';
    ctx.beginPath();
    ctx.moveTo(4, -7.5);
    ctx.lineTo(9.8, -1.8);
    ctx.lineTo(5, 0);
    ctx.lineTo(9.8, 1.8);
    ctx.lineTo(4, 7.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(5.2, -1.2, 4.4, 2.4);

    // Head base
    ctx.fillStyle = '#F3C7A1';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(1.2, 0, r * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Wild spiky white hair fanning out around back & sides (-X)
    ctx.fillStyle = '#E2E8F0';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.38 + (i * (Math.PI * 1.24)) / 10;
      const rad = i % 2 === 0 ? r * 1.05 : r * 0.62;
      const hx = -1.2 + Math.cos(a) * rad;
      const hy = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(hx, hy);
      else ctx.lineTo(hx, hy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Oversized olive-rimmed glowing lime-green goggles (+X)
    ctx.fillStyle = '#4ADE80';
    ctx.strokeStyle = '#3F6212';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(7.8, -5.2, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(7.8, 5.2, 4.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Goggle highlights
    ctx.fillStyle = '#ECFCCB';
    ctx.beginPath();
    ctx.arc(8.8, -6.4, 1.5, 0, Math.PI * 2);
    ctx.arc(8.8, 4.0, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  } else if (p.characterId === 'admiral') {
    // Commodore Tubboat (Hero 4): Navy coat, fringed gold epaulettes, yellow rubber ducky
    // on left shoulder, giant slate binoculars, crisp white/navy captain's cap
    const lowerAngle = Math.round((p.moveAngle ?? 0) / (Math.PI / 4)) * (Math.PI / 4);
    const recoil = p.muzzleFlashTimer > 0 ? Math.min(1, p.muzzleFlashTimer / 0.085) * 3.8 : 0;
    const duckBob = Math.sin(p.walkPhase * 1.3) * 1.4;

    // Layer 1: Lower body aligned to 8 movement directions
    drawSplitLowerBody(ctx, r, lowerAngle, moving, p.walkPhase, '#1E3A5F', '#18181B', '#0F172A', '#FACC15');

    // Layer 2: Upper body & giant binoculars aligned to aimAngle
    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.translate(-recoil * 0.2, 0);

    // Arms & giant binoculars held forward along aimAngle
    ctx.save();
    ctx.translate(-recoil, 0);

    ctx.fillStyle = '#1E3A5F';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, -1, -13.6, 12.2, 6, 3);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, -1, 7.6, 12.2, 6, 3);
    ctx.fill();
    ctx.stroke();
    // Double gold navy cuff rings
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(7.4, -13.2, 2.2, 5.2);
    ctx.fillRect(7.4, 8, 2.2, 5.2);

    // Giant dual binoculars
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.3;
    traceRoundRect(ctx, r * 0.42, -8.8, r * 0.78, 7.2, 2.5);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, r * 0.42, 1.6, r * 0.78, 7.2, 2.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(r * 1.04, -7.2, 3.2, 4);
    ctx.fillRect(r * 1.04, 3.2, 3.2, 4);
    drawHeroMuzzleFlash(ctx, r * 1.34, 0, p.muzzleFlashTimer, '#38BDF8', '#E0F2FE', 1.05);

    // Hands gripping binoculars
    ctx.fillStyle = '#F3C7A1';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r * 0.62, -9.2, 3.3, 0, Math.PI * 2);
    ctx.arc(r * 0.62, 9.2, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Navy commodore double-breasted coat
    ctx.fillStyle = '#1E3A5F';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.62, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // White collar & dark tie
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(4.2, -3.5);
    ctx.lineTo(9.2, 0);
    ctx.lineTo(4.2, 3.5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(8.2, -4, 1.2, 0, Math.PI * 2);
    ctx.arc(8.2, 4, 1.2, 0, Math.PI * 2);
    ctx.fill();

    // Fringed gold epaulettes on both shoulders
    for (const side of [-1, 1]) {
      const ey = side * 12.6;
      ctx.fillStyle = '#FACC15';
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 2.1;
      traceRoundRect(ctx, -4.8, ey - 3.6, 9.2, 7.2, 2.8);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-2, ey + side * 0.9);
      ctx.lineTo(-2, ey + side * 3);
      ctx.moveTo(0.8, ey + side * 0.9);
      ctx.lineTo(0.8, ey + side * 3);
      ctx.stroke();
    }

    // Rubber ducky perched on left shoulder (-Y)
    ctx.save();
    ctx.translate(-1.5 + duckBob * 0.4, -12.8);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2, 4.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(2.5, 0, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(5.6, -1.6);
    ctx.lineTo(8.8, 0);
    ctx.lineTo(5.6, 1.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Head base + brown hair peeking behind
    ctx.fillStyle = '#5C4033';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-1, 0, r * 0.56, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crisp white & navy captain's peaked cap
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(-1.4, 0, r * 0.72, r * 0.84, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Navy cap band & glossy black brim
    ctx.fillStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(5.8, 0, 5.4, r * 0.62, 0, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold chin band & crest badge
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(2.6, 0, 7.6, -Math.PI * 0.36, Math.PI * 0.36);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(5.4, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  } else if (p.characterId === 'artillery_ace') {
    // Capt. Triggerfinger (Hero 6): Bright orange flak vest, ammo bandolier,
    // orange earmuffs, slate dome helmet, brass goggles, mortar launcher
    const lowerAngle = Math.round((p.moveAngle ?? 0) / (Math.PI / 4)) * (Math.PI / 4);
    const recoil = p.muzzleFlashTimer > 0 ? Math.min(1, p.muzzleFlashTimer / 0.085) * 4.5 : 0;

    // Layer 1: Lower body aligned to 8 movement directions
    drawSplitLowerBody(ctx, r, lowerAngle, moving, p.walkPhase, '#475569', '#27272A', '#334155', '#CBD5E1');

    // Layer 2: Upper body & orange mortar blaster aligned to aimAngle
    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.translate(-recoil * 0.25, 0);

    // Arms & orange flak mortar tube
    ctx.save();
    ctx.translate(-recoil, 0);

    ctx.fillStyle = '#475569';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, -1, -14.2, 10.2, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F3C7A1';
    ctx.beginPath();
    ctx.arc(9.8, -11.2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#475569';
    traceRoundRect(ctx, -1, 7.6, 11.4, 6.2, 3);
    ctx.fill();
    ctx.stroke();

    // Stubby orange/slate mortar blaster
    ctx.fillStyle = '#EA580C';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, r * 0.3, 5.2, r * 0.96, 10.2, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(r * 0.98, 6.3, 3.6, 8);
    drawHeroMuzzleFlash(ctx, r * 1.4, 10.3, p.muzzleFlashTimer, '#F97316', '#FEF08A', 1.15);

    ctx.fillStyle = '#F3C7A1';
    ctx.beginPath();
    ctx.arc(r * 0.52, 10.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Bright orange tactical flak vest
    ctx.fillStyle = '#F97316';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.64, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Diagonal brass ammo bandolier across shoulders
    ctx.strokeStyle = '#78350F';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-6, -10.5);
    ctx.lineTo(8, 10.5);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(1 + i * 2.8, i * 4.1, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Heavy orange earmuffs on both sides (±Y)
    ctx.fillStyle = '#EA580C';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.2;
    traceRoundRect(ctx, -3.5, -15, 7.6, 5.4, 2.5);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, -3.5, 9.6, 7.6, 5.4, 2.5);
    ctx.fill();
    ctx.stroke();

    // Matte slate-grey rounded dome helmet
    ctx.fillStyle = '#526067';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.arc(0.4, 0, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Helmet rivets
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(-4.5, -6, 1.3, 0, Math.PI * 2);
    ctx.arc(-4.5, 6, 1.3, 0, Math.PI * 2);
    ctx.arc(0.5, -8, 1.3, 0, Math.PI * 2);
    ctx.arc(0.5, 8, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Chunky brass pilot goggles with sky-blue lenses (+X)
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#CA8A04';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(8.2, -4.6, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8.2, 4.6, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath();
    ctx.arc(9.2, -5.6, 1.2, 0, Math.PI * 2);
    ctx.arc(9.2, 3.6, 1.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  } else if (p.characterId === 'cyber_commando') {
    // Lt. Glitchbyte (Hero 7): Dark slate & violet cyber armor, glowing cyan core,
    // full-face helmet with purple crest, glowing cyan visor & left antenna
    const lowerAngle = Math.round((p.moveAngle ?? 0) / (Math.PI / 4)) * (Math.PI / 4);
    const recoil = p.muzzleFlashTimer > 0 ? Math.min(1, p.muzzleFlashTimer / 0.085) * 3.8 : 0;

    // Layer 1: Lower body with purple knee pads aligned to 8 movement directions
    drawSplitLowerBody(ctx, r, lowerAngle, moving, p.walkPhase, '#1E293B', '#111827', '#334155', '#94A3B8', undefined, '#8B5CF6');

    // Layer 2: Upper body & cyan EMP pulse emitter aimed independently
    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.translate(-recoil * 0.2, 0);

    // Arms & dark-purple/cyan energy pulse emitter
    ctx.save();
    ctx.translate(-recoil, 0);

    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.3;
    traceRoundRect(ctx, -1, -14.2, 10.8, 6, 3);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, -1, 7.6, 11.4, 6, 3);
    ctx.fill();
    ctx.stroke();

    // Violet forearm bracers
    ctx.fillStyle = '#8B5CF6';
    ctx.fillRect(4, -13.6, 4.6, 4.8);
    ctx.fillRect(4.4, 8.2, 4.6, 4.8);

    // Compact cyber pulse emitter forward (+X)
    ctx.fillStyle = '#312E81';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, r * 0.36, -5.2, r * 0.88, 10.4, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(r * 0.96, -3.2, 3.8, 6.4);
    drawHeroMuzzleFlash(ctx, r * 1.38, 0, p.muzzleFlashTimer, '#22D3EE', '#ECFEFF', 1.1);

    ctx.restore();

    // Cyber armored torso
    ctx.fillStyle = '#312E81';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.64, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing cyan chest core peek
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.arc(8.6, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Violet armored pauldrons
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#9333EA';
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 2.2;
      traceRoundRect(ctx, -5, side * 12.2 - 4, 10, 8, 3.2);
      ctx.fill();
      ctx.stroke();
    }

    // High-tech dark slate helmet
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.arc(0.8, 0, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Purple central mohawk crest
    ctx.fillStyle = '#A855F7';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    traceRoundRect(ctx, -9.8, -3.1, 14.5, 6.2, 2.2);
    ctx.fill();
    ctx.stroke();

    // Wide glowing cyan tactical visor (+X)
    ctx.fillStyle = '#22D3EE';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    traceRoundRect(ctx, 5.2, -8.2, 5.8, 16.4, 2.8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#CFFAFE';
    ctx.fillRect(6.8, -5.6, 2.2, 4.5);
    ctx.fillRect(6.8, 1.4, 2.2, 4.5);

    // Left-side glowing cyan antenna (-Y)
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(-1, -10.5);
    ctx.lineTo(-9.5, -13.5);
    ctx.stroke();
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.arc(-9.8, -13.6, 2.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  } else if (p.characterId === 'ballistics_engineer') {
    // Eng. Ricochet (Hero 8): Teal tactical fatigues, grey armor vest with cyan strip,
    // long cyan coil rail-carbine, grey helmet with gold top rail & glowing dual cyan visor
    const lowerAngle = Math.round((p.moveAngle ?? 0) / (Math.PI / 4)) * (Math.PI / 4);
    const recoil = p.muzzleFlashTimer > 0 ? Math.min(1, p.muzzleFlashTimer / 0.085) * 4.6 : 0;

    // Layer 1: Lower body with slate knee pads aligned to 8 movement directions
    drawSplitLowerBody(ctx, r, lowerAngle, moving, p.walkPhase, '#1F7A82', '#2B2B2F', '#334155', '#94A3B8', undefined, '#64748B');

    // Layer 2: Upper body & long coil rail-carbine aimed independently
    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.translate(-recoil * 0.25, 0);

    // Arms & sleek coil railgun carbine
    ctx.save();
    ctx.translate(-recoil, 0);

    // Left support sleeve
    ctx.fillStyle = '#1F7A82';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.3;
    traceRoundRect(ctx, -1, -13.6, 14.5, 5.8, 2.8);
    ctx.fill();
    ctx.stroke();
    // Right trigger sleeve
    traceRoundRect(ctx, -1, 7.6, 11.4, 5.8, 2.8);
    ctx.fill();
    ctx.stroke();

    // Long slate & glowing-cyan coil rail-carbine angled cleanly along +X
    const railY = 3.5;
    ctx.fillStyle = '#334155';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.4;
    traceRoundRect(ctx, r * 0.16, railY - 3.8, r * 1.48, 7.6, 2.4);
    ctx.fill();
    ctx.stroke();
    // Glowing cyan electromagnetic coils
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(r * 0.72, railY - 2.3, 3.2, 4.6);
    ctx.fillRect(r * 1.02, railY - 2.3, 3.2, 4.6);
    ctx.fillRect(r * 1.32, railY - 2.3, 2.8, 4.6);
    drawHeroMuzzleFlash(ctx, r * 1.72, railY, p.muzzleFlashTimer, '#22D3EE', '#ECFEFF', 1.15);

    // Brown tactical gloves gripping carbine
    ctx.fillStyle = '#785A40';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r * 0.92, railY - 3.8, 3.2, 0, Math.PI * 2);
    ctx.arc(r * 0.42, railY + 4.8, 3.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Teal jacket + dark slate tactical armor vest
    ctx.fillStyle = '#1F7A82';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.62, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#475569';
    ctx.lineWidth = 2;
    traceRoundRect(ctx, -6, -8.5, 13, 17, 3.5);
    ctx.fill();
    ctx.stroke();

    // Glowing cyan chest conduit strip
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(5.8, -5.5);
    ctx.lineTo(8.5, -1.5);
    ctx.stroke();

    // Grey shoulder armor pads
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#64748B';
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 2.1;
      traceRoundRect(ctx, -4.5, side * 12.2 - 3.6, 8.8, 7.2, 2.8);
      ctx.fill();
      ctx.stroke();
    }

    // Slate tactical dome helmet
    ctx.fillStyle = '#52636D';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.arc(0.6, 0, r * 0.68, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Gold center rail & front NVG mount
    ctx.fillStyle = '#CA8A04';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.8;
    traceRoundRect(ctx, -8.6, -2.8, 16.2, 5.6, 1.8);
    ctx.fill();
    ctx.stroke();

    // Dual glowing cyan visor optics (+X)
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    traceRoundRect(ctx, 5.2, -8, 5.6, 16, 2.4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22D3EE';
    traceRoundRect(ctx, 6.8, -6.2, 2.8, 4.8, 1);
    ctx.fill();
    traceRoundRect(ctx, 6.8, 1.4, 2.8, 4.8, 1);
    ctx.fill();

    ctx.restore();
  } else if (p.characterId === 'fortification_officer') {
    // Corp. Sandbag (Hero 9): Forest-green vest, metallic shoulder pads,
    // amber-yellow hard-hat with front badge, olive headset & boom mic, green-tipped walkie-talkie
    const lowerAngle = Math.round((p.moveAngle ?? 0) / (Math.PI / 4)) * (Math.PI / 4);
    const recoil = p.muzzleFlashTimer > 0 ? Math.min(1, p.muzzleFlashTimer / 0.085) * 3.2 : 0;

    // Layer 1: Lower body with olive-brown knee pads aligned to 8 movement directions
    drawSplitLowerBody(ctx, r, lowerAngle, moving, p.walkPhase, '#2F5E41', '#3B342D', '#4A4338', '#94A3B8', undefined, '#6B624C');

    // Layer 2: Upper body & turret-deployer radio transceiver aimed independently
    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.translate(-recoil * 0.18, 0);

    // Arms & handheld walkie-talkie / turret beacon (-Y left hand)
    ctx.save();
    ctx.translate(-recoil, 0);

    ctx.fillStyle = '#536E48';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.3;
    traceRoundRect(ctx, -1, -14.2, 11.8, 6, 3);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, -1, 8.2, 10.2, 6, 3);
    ctx.fill();
    ctx.stroke();

    // Right hand
    ctx.fillStyle = '#F3C7A1';
    ctx.beginPath();
    ctx.arc(9.8, 11.2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Slate walkie-talkie / deployer transceiver with glowing green antenna tip
    ctx.fillStyle = '#475569';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.3;
    traceRoundRect(ctx, r * 0.42, -14.5, 8.8, 10.5, 2.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#A7F3D0';
    ctx.fillRect(r * 0.56, -12.6, 5.6, 3.4);
    // Glowing green radio antenna extending forward
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(r * 0.94, -10.8);
    ctx.lineTo(r * 1.32, -10.8);
    ctx.stroke();
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.arc(r * 1.36, -10.8, 2.7, 0, Math.PI * 2);
    ctx.fill();
    drawHeroMuzzleFlash(ctx, r * 1.48, -10.8, p.muzzleFlashTimer, '#34D399', '#D1FAE5', 0.85);

    // Left hand gripping radio
    ctx.fillStyle = '#F3C7A1';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(r * 0.54, -9.8, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Olive-green utility vest torso
    ctx.fillStyle = '#5B754E';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.62, r * 0.9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Metallic grey shoulder pads
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#8B949E';
      ctx.strokeStyle = OUTLINE_COLOR;
      ctx.lineWidth = 2.2;
      traceRoundRect(ctx, -4.8, side * 12.2 - 3.8, 9.2, 7.6, 2.8);
      ctx.fill();
      ctx.stroke();
    }

    // Dark olive headset earcups & boom mic
    ctx.fillStyle = '#5B5941';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.1;
    traceRoundRect(ctx, -2.5, -13.8, 6.2, 4.4, 2);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, -2.5, 9.4, 6.2, 4.4, 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(3.2, -11.6);
    ctx.quadraticCurveTo(9.8, -10.2, 10.6, -2.5);
    ctx.stroke();

    // Iconic glossy amber-yellow hard-hat with front ridge & chevron badge
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(0.4, 0, r * 0.72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Front brim extending along +X
    ctx.fillStyle = '#FBBF24';
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.ellipse(6.5, 0, 5.2, r * 0.56, 0, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Central ridge crest + glossy specular highlight
    ctx.fillStyle = '#FDE047';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.8;
    traceRoundRect(ctx, -9.2, -3.2, 18.6, 6.4, 2.2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  } else {
    // Quartermaster Crate (Hero 5): Khaki-tan cargo vest with orange pockets,
    // steel-blue baseball cap with gold shield badge, steaming coffee mug & wooden clipboard
    const lowerAngle = Math.round((p.moveAngle ?? 0) / (Math.PI / 4)) * (Math.PI / 4);
    const recoil = p.muzzleFlashTimer > 0 ? Math.min(1, p.muzzleFlashTimer / 0.085) * 3.4 : 0;

    // Layer 1: Khaki-tan cargo trousers with orange pocket flaps aligned to 8 movement directions
    drawSplitLowerBody(ctx, r, lowerAngle, moving, p.walkPhase, '#B5A17E', '#3A3531', '#52525B', '#CBD5E1', '#D97706');

    // Layer 2: Upper body, clipboard & steaming coffee mug aimed independently
    ctx.save();
    ctx.rotate(p.aimAngle);
    ctx.translate(-recoil * 0.2, 0);

    // Arms & dual props
    ctx.save();
    ctx.translate(-recoil, 0);

    // Slate-grey sleeves
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.3;
    traceRoundRect(ctx, -1, -14.2, 11.2, 6, 3);
    ctx.fill();
    ctx.stroke();
    traceRoundRect(ctx, -1, 8.2, 11.2, 6, 3);
    ctx.fill();
    ctx.stroke();

    // Wooden clipboard held forward-left (-Y)
    ctx.fillStyle = '#925F3A';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.2;
    traceRoundRect(ctx, r * 0.36, -13.6, r * 0.68, 12.2, 2.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(r * 0.48, -11.8, r * 0.46, 8.6);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(r * 0.38, -9.2, 2.6, 3.6);

    // Steaming white coffee mug on right side (+Y)
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(r * 0.72, 10.6, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#5C3A21';
    ctx.beginPath();
    ctx.arc(r * 0.72, 10.6, 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Subtle steam wisp
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(r * 0.72, 10.6);
    ctx.quadraticCurveTo(r * 0.72 + Math.sin(p.orbitAngle * 5) * 2.5, 7, r * 0.72, 4.2);
    ctx.stroke();

    drawHeroMuzzleFlash(ctx, r * 1.18, -2, p.muzzleFlashTimer, '#F59E0B', '#FEF08A', 0.92);
    ctx.restore();

    // Slate shirt under khaki-tan utility vest
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.7;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.62, r * 0.88, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#C2AE8A';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.1;
    traceRoundRect(ctx, -6, -9.2, 12.6, 18.4, 3.5);
    ctx.fill();
    ctx.stroke();

    // Orange-tan vest cargo pockets
    ctx.fillStyle = '#D98E38';
    ctx.fillRect(2, -7.8, 4, 4.5);
    ctx.fillRect(2, 3.3, 4, 4.5);

    // Friendly head base with brown hair
    ctx.fillStyle = '#F3C7A1';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(1.2, 0, r * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6B4F3A';
    ctx.beginPath();
    ctx.arc(-1.8, 0, r * 0.56, Math.PI * 0.45, Math.PI * 1.55);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Steel-blue baseball cap with forward visor & gold shield badge
    ctx.fillStyle = '#5B89B0';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(-0.4, 0, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#4A7396';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(6.8, 0, 6.2, r * 0.48, 0, -Math.PI * 0.48, Math.PI * 0.48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gold shield badge on front crown
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(5.2, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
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

function drawReconDrones(ctx: CanvasRenderingContext2D, p: PlayerState): void {
  const evolved = p.evolutions.sky_squadron;
  const stats = getReconDroneStats(p.ranks.recon_drone, evolved);
  const orbitR = evolved ? 56 : 48;
  for (let i = 0; i < stats.droneCount; i++) {
    const a = p.orbitAngle * 1.15 + (i * Math.PI * 2) / stats.droneCount;
    const dx = p.x + Math.cos(a) * orbitR;
    const dy = p.y + Math.sin(a) * orbitR;
    const facing = a + Math.PI * 0.5;

    ctx.save();
    // Soft elevated ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(dx, dy + 16, 10, 4.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(dx, dy);
    ctx.rotate(facing);

    // Paperclip delta-wing body
    ctx.fillStyle = evolved ? '#FACC15' : '#60A5FA';
    ctx.strokeStyle = OUTLINE_COLOR;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-9, -10);
    ctx.lineTo(-5, 0);
    ctx.lineTo(-9, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner fold highlight
    ctx.fillStyle = evolved ? '#FEF08A' : '#E0F2FE';
    ctx.beginPath();
    ctx.moveTo(8, 0);
    ctx.lineTo(-5, -4);
    ctx.lineTo(-3, 0);
    ctx.lineTo(-5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawSpringMortarShell(ctx: CanvasRenderingContext2D, m: Missile): void {
  const scale = 1 + Math.sin(m.arcProgress * Math.PI) * 0.35;
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.scale(scale, scale);

  // Coiled brass spring under shell
  ctx.strokeStyle = m.isEvolved ? '#FEF08A' : '#D97706';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-4, 7);
  ctx.lineTo(4, 5);
  ctx.lineTo(-4, 2.5);
  ctx.lineTo(4, 0);
  ctx.stroke();

  // Toy mortar bulb
  ctx.fillStyle = m.isEvolved ? '#FACC15' : '#FB923C';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, -2, m.radius * 0.85, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(-2.5, -4.5, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawToyMine(ctx: CanvasRenderingContext2D, m: Missile): void {
  const armed = m.trailTimer <= 0;
  const blink = armed && Math.sin(m.life * 14) > 0;
  ctx.save();
  ctx.translate(m.x, m.y);

  // Subtle trigger perimeter hint
  ctx.strokeStyle = m.isEvolved ? 'rgba(249, 115, 22, 0.25)' : 'rgba(251, 146, 60, 0.2)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, Math.min(28, m.radius * 0.68), 0, Math.PI * 2);
  ctx.stroke();

  // Chunky octagonal plastic mine body
  ctx.fillStyle = m.isEvolved ? '#991B1B' : '#334155';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, m.isEvolved ? 11.5 : 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Hazard collar ring
  ctx.strokeStyle = m.isEvolved ? '#FACC15' : '#FB923C';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, m.isEvolved ? 7.2 : 6, 0, Math.PI * 2);
  ctx.stroke();

  // Blinking LED center
  ctx.fillStyle = armed ? (blink ? '#FEF08A' : '#EF4444') : '#64748B';
  ctx.beginPath();
  ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawRicochetDisc(ctx: CanvasRenderingContext2D, m: Missile): void {
  const spin = m.life * 18;
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(spin);

  ctx.fillStyle = m.isEvolved ? '#FACC15' : '#38BDF8';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cross notches / chakram fins
  ctx.strokeStyle = m.isEvolved ? '#F97316' : '#E0F2FE';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-m.radius + 2, 0);
  ctx.lineTo(m.radius - 2, 0);
  ctx.moveTo(0, -m.radius + 2);
  ctx.lineTo(0, m.radius - 2);
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDroneDart(ctx: CanvasRenderingContext2D, m: Missile): void {
  const angle = Math.atan2(m.vy, m.vx);
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.rotate(angle);

  ctx.fillStyle = m.isEvolved ? '#FACC15' : '#7DD3FC';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(9, 0);
  ctx.lineTo(-6, -4);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-6, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawFlakPellet(ctx: CanvasRenderingContext2D, m: Missile): void {
  ctx.save();
  ctx.translate(m.x, m.y);
  ctx.fillStyle = m.isEvolved ? '#F43F5E' : '#FBBF24';
  ctx.strokeStyle = OUTLINE_COLOR;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, m.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(-1.6, -1.6, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

