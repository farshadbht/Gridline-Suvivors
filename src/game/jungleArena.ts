/**
 * Single-image Jungle arena bounds, visual asset reference, offscreen-baked
 * walkable layout mask (Uint8Array), and symmetric ruin/cliff collision for
 * BOTH the player and ground enemies.
 *
 * Asset paths (100% offline relative bundling, zero external CDNs):
 * - Visual arena:  ./maps/jungle-arena.jpg
 * - Layout mask:   ./maps/jungle-layout.png (green = walkable, yellow = solid ruin/cliff,
 *                  dark red/maroon dots = non-solid spawn/anchor markers)
 *
 * getImageData() runs ONCE offscreen on map load and NEVER inside requestAnimationFrame.
 */

export const JUNGLE_MAP_SRC = './maps/jungle-arena.jpg';
export const JUNGLE_LAYOUT_MASK_SRC = './maps/jungle-layout.png';

/** Total world width & height (square 1:1 arena centered at world origin 0,0). */
export const JUNGLE_ARENA_SIZE = 4096;
export const JUNGLE_ARENA_HALF = JUNGLE_ARENA_SIZE * 0.5;
export const JUNGLE_OUTSIDE_COLOR = '#3a5324';

/** Safe inner fallback bounds inside the surrounding outer jungle canopy cliffs. */
const INNER_MIN_U = 0.06;
const INNER_MAX_U = 0.94;
const INNER_MIN_V = 0.06;
const INNER_MAX_V = 0.94;

/** Validated SW-corner fallback in case preferred/anchor spawns are obstructed. */
const SW_FALLBACK_X = -JUNGLE_ARENA_HALF * 0.78;
const SW_FALLBACK_Y = JUNGLE_ARENA_HALF * 0.78;

export function jungleNormToWorldX(u: number): number {
  return (u - 0.5) * JUNGLE_ARENA_SIZE;
}

export function jungleNormToWorldY(v: number): number {
  return (v - 0.5) * JUNGLE_ARENA_SIZE;
}

export const JUNGLE_PLAYABLE_MIN_X = jungleNormToWorldX(INNER_MIN_U);
export const JUNGLE_PLAYABLE_MAX_X = jungleNormToWorldX(INNER_MAX_U);
export const JUNGLE_PLAYABLE_MIN_Y = jungleNormToWorldY(INNER_MIN_V);
export const JUNGLE_PLAYABLE_MAX_Y = jungleNormToWorldY(INNER_MAX_V);

export interface Vec2 {
  x: number;
  y: number;
}

export interface CirclePos {
  x: number;
  y: number;
}

// ---------------------------------------------------------------------------
// Offscreen-Baked Compact Walkable Mask (512x512 Uint8Array = 256 KB)
// ---------------------------------------------------------------------------

export const JUNGLE_MASK_GRID_SIZE = 512;
const CELL_SIZE = JUNGLE_ARENA_SIZE / JUNGLE_MASK_GRID_SIZE; // 8 world px per cell

const CELL_BLOCKED = 0;
const CELL_WALKABLE = 1;
const CELL_SPAWN_ANCHOR = 2; // Dark red/maroon dots: walkable & extracted as spawn anchors

const jungleMaskGrid = new Uint8Array(JUNGLE_MASK_GRID_SIZE * JUNGLE_MASK_GRID_SIZE);
let jungleMaskSource: 'png' | 'fallback' | 'uninitialized' = 'uninitialized';
let jungleMaskLoadStarted = false;
let jungleMaskOverlayCanvas: HTMLCanvasElement | null = null;
const jungleSpawnAnchors: Vec2[] = [];

// Precomputed unit-circle sample tables for zero-GC perimeter collision sampling
const PERIMETER_SAMPLES = 12;
const PERIM_COS = new Float32Array(PERIMETER_SAMPLES);
const PERIM_SIN = new Float32Array(PERIMETER_SAMPLES);
for (let i = 0; i < PERIMETER_SAMPLES; i++) {
  const a = (i / PERIMETER_SAMPLES) * Math.PI * 2;
  PERIM_COS[i] = Math.cos(a);
  PERIM_SIN[i] = Math.sin(a);
}

const INNER_SAMPLES = 4;
const INNER_COS = new Float32Array([1, 0, -1, 0]);
const INNER_SIN = new Float32Array([0, 1, 0, -1]);

/**
 * Tolerant RGB classifier for ./maps/jungle-layout.png:
 * - Dark red / maroon dot markers -> CELL_SPAWN_ANCHOR (walkable, never solid!)
 * - Yellow border / inner ruins -> CELL_BLOCKED
 * - Green walkable corridors / clearings -> CELL_WALKABLE
 */
function classifyMaskPixel(r: number, g: number, b: number, a: number): number {
  if (a < 64) return CELL_BLOCKED;

  // 1. Dark red / maroon spawn/anchor markers (non-solid walkable)
  if (r >= 50 && r - g >= 28 && r - b >= 28 && g <= 110 && b <= 110) {
    return CELL_SPAWN_ANCHOR;
  }

  // 2. Yellow ruins & outer border (solid obstacles)
  if (r >= 120 && g >= 100 && r - b >= 45 && g - b >= 35 && r >= g - 28) {
    return CELL_BLOCKED;
  }

  // 3. Green walkable corridors / lanes / central clearing
  if (g >= 65 && g - r >= 16 && g - b >= 14) {
    return CELL_WALKABLE;
  }

  // 4. Dot-fringe anti-aliasing (e.g. maroon dot feathered over green corridor)
  if (b >= 80 && b > g * 0.65 && !(r >= 180 && g >= 170 && b < 100)) {
    return CELL_WALKABLE;
  }

  // 5. General anti-aliased edge fallback (favor blocking ruin edges against clipping)
  if (g > r + 6 && g > b + 12) {
    return CELL_WALKABLE;
  }
  return CELL_BLOCKED;
}

function rebuildMaskOverlayCanvas(): void {
  if (typeof document === 'undefined') return;
  const size = JUNGLE_MASK_GRID_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  for (let i = 0; i < jungleMaskGrid.length; i++) {
    const cell = jungleMaskGrid[i];
    const o = i * 4;
    if (cell === CELL_WALKABLE) {
      data[o] = 34;
      data[o + 1] = 197;
      data[o + 2] = 94;
      data[o + 3] = 88;
    } else if (cell === CELL_SPAWN_ANCHOR) {
      data[o] = 239;
      data[o + 1] = 68;
      data[o + 2] = 68;
      data[o + 3] = 225;
    } else {
      data[o] = 245;
      data[o + 1] = 158;
      data[o + 2] = 11;
      data[o + 3] = 118;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  jungleMaskOverlayCanvas = canvas;
}

function extractSpawnAnchorsFromGrid(): void {
  jungleSpawnAnchors.length = 0;
  const size = JUNGLE_MASK_GRID_SIZE;
  const visited = new Uint8Array(size * size);
  const queue = new Int32Array(2048);

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const startIdx = row * size + col;
      if (jungleMaskGrid[startIdx] !== CELL_SPAWN_ANCHOR || visited[startIdx]) continue;

      let head = 0;
      let tail = 0;
      queue[tail++] = startIdx;
      visited[startIdx] = 1;
      let sumX = 0;
      let sumY = 0;
      let count = 0;

      while (head < tail) {
        const idx = queue[head++];
        const r = Math.floor(idx / size);
        const c = idx - r * size;
        sumX += (c + 0.5) * CELL_SIZE - JUNGLE_ARENA_HALF;
        sumY += (r + 0.5) * CELL_SIZE - JUNGLE_ARENA_HALF;
        count++;

        const nIdx = [
          r > 0 ? idx - size : -1,
          r < size - 1 ? idx + size : -1,
          c > 0 ? idx - 1 : -1,
          c < size - 1 ? idx + 1 : -1,
        ];
        for (let k = 0; k < 4; k++) {
          const ni = nIdx[k];
          if (ni >= 0 && !visited[ni] && jungleMaskGrid[ni] === CELL_SPAWN_ANCHOR) {
            visited[ni] = 1;
            if (tail < queue.length) queue[tail++] = ni;
          }
        }
      }

      if (count >= 2) {
        const cx = sumX / count;
        const cy = sumY / count;
        const valid = findNearestWalkableJunglePoint(cx, cy, 18);
        jungleSpawnAnchors.push(valid);
      }
    }
  }
}

function bakeFallbackBoundsToMask(): void {
  const size = JUNGLE_MASK_GRID_SIZE;
  jungleSpawnAnchors.length = 0;
  for (let row = 0; row < size; row++) {
    const wy = (row + 0.5) * CELL_SIZE - JUNGLE_ARENA_HALF;
    const rowOff = row * size;
    for (let col = 0; col < size; col++) {
      const wx = (col + 0.5) * CELL_SIZE - JUNGLE_ARENA_HALF;
      const blocked =
        wx < JUNGLE_PLAYABLE_MIN_X ||
        wx > JUNGLE_PLAYABLE_MAX_X ||
        wy < JUNGLE_PLAYABLE_MIN_Y ||
        wy > JUNGLE_PLAYABLE_MAX_Y;
      jungleMaskGrid[rowOff + col] = blocked ? CELL_BLOCKED : CELL_WALKABLE;
    }
  }
  jungleMaskSource = 'fallback';
  rebuildValidSpawnPool();
  rebuildNavGridFromMask();
  rebuildMaskOverlayCanvas();
}

function bakeImageToMask(img: HTMLImageElement): boolean {
  if (typeof document === 'undefined') return false;
  const size = JUNGLE_MASK_GRID_SIZE;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: false });
  if (!ctx) return false;

  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);
  ctx.drawImage(img, 0, 0, size, size);

  let pixels: Uint8ClampedArray;
  try {
    pixels = ctx.getImageData(0, 0, size, size).data;
  } catch {
    return false;
  }

  let walkableCount = 0;
  for (let i = 0; i < size * size; i++) {
    const o = i * 4;
    const cell = classifyMaskPixel(pixels[o], pixels[o + 1], pixels[o + 2], pixels[o + 3]);
    jungleMaskGrid[i] = cell;
    if (cell !== CELL_BLOCKED) walkableCount++;
  }

  if (walkableCount < 256) {
    return false;
  }

  for (let row = 1; row < size - 1; row++) {
    const rowOff = row * size;
    for (let col = 1; col < size - 1; col++) {
      const idx = rowOff + col;
      if (jungleMaskGrid[idx] !== CELL_BLOCKED) continue;
      const openNeighbors =
        (jungleMaskGrid[idx - 1] !== CELL_BLOCKED ? 1 : 0) +
        (jungleMaskGrid[idx + 1] !== CELL_BLOCKED ? 1 : 0) +
        (jungleMaskGrid[idx - size] !== CELL_BLOCKED ? 1 : 0) +
        (jungleMaskGrid[idx + size] !== CELL_BLOCKED ? 1 : 0);
      if (openNeighbors >= 3) {
        jungleMaskGrid[idx] = CELL_WALKABLE;
      }
    }
  }

  jungleMaskSource = 'png';
  extractSpawnAnchorsFromGrid();
  rebuildValidSpawnPool();
  rebuildNavGridFromMask();
  rebuildMaskOverlayCanvas();
  return true;
}

function ensureMaskInitialized(): void {
  if (jungleMaskSource === 'uninitialized') {
    bakeFallbackBoundsToMask();
  }
}

/**
 * Initiates one-time async load and offscreen baking of ./maps/jungle-layout.png.
 * Safe to call multiple times; never executes getImageData in requestAnimationFrame.
 */
export function ensureJungleLayoutMaskLoaded(): void {
  ensureMaskInitialized();
  if (jungleMaskLoadStarted || typeof Image === 'undefined') return;
  jungleMaskLoadStarted = true;

  const img = new Image();
  img.decoding = 'async';
  img.onload = () => {
    const ok = bakeImageToMask(img);
    if (!ok) {
      bakeFallbackBoundsToMask();
    }
  };
  img.onerror = () => {
    if (jungleMaskSource !== 'png') {
      bakeFallbackBoundsToMask();
    }
  };
  img.src = JUNGLE_LAYOUT_MASK_SRC;
}

export function getJungleMaskOverlayCanvas(): HTMLCanvasElement | null {
  ensureMaskInitialized();
  return jungleMaskOverlayCanvas;
}

export function getJungleMaskSource(): 'png' | 'fallback' | 'uninitialized' {
  return jungleMaskSource;
}

export function getJungleSpawnAnchorCount(): number {
  return jungleSpawnAnchors.length;
}

export function getJungleSpawnAnchors(): readonly Vec2[] {
  return jungleSpawnAnchors;
}

// ---------------------------------------------------------------------------
// Precomputed Validated Walkable Spawn Coordinate Pool (Zero-GC typed arrays)
// ---------------------------------------------------------------------------

const SPAWN_POOL_STRIDE = 4; // Every 4 fine cells = 32 world px
const SPAWN_CLEARANCE_RADIUS = 24; // Fits largest ground enemy (Juggernaut r=23)
const MAX_VALID_SPAWNS =
  Math.ceil(JUNGLE_MASK_GRID_SIZE / SPAWN_POOL_STRIDE) *
  Math.ceil(JUNGLE_MASK_GRID_SIZE / SPAWN_POOL_STRIDE);
const validSpawnX = new Float32Array(MAX_VALID_SPAWNS);
const validSpawnY = new Float32Array(MAX_VALID_SPAWNS);
let validSpawnCount = 0;

function rebuildValidSpawnPool(): void {
  const N = JUNGLE_MASK_GRID_SIZE;
  let count = 0;
  for (let row = SPAWN_POOL_STRIDE; row < N - SPAWN_POOL_STRIDE; row += SPAWN_POOL_STRIDE) {
    const wy = (row + 0.5) * CELL_SIZE - JUNGLE_ARENA_HALF;
    for (let col = SPAWN_POOL_STRIDE; col < N - SPAWN_POOL_STRIDE; col += SPAWN_POOL_STRIDE) {
      if (jungleMaskGrid[row * N + col] === CELL_BLOCKED) continue;
      const wx = (col + 0.5) * CELL_SIZE - JUNGLE_ARENA_HALF;
      if (isWorldPointWalkableWithRadius(wx, wy, SPAWN_CLEARANCE_RADIUS)) {
        validSpawnX[count] = wx;
        validSpawnY[count] = wy;
        count++;
      }
    }
  }
  validSpawnCount = count;
}

// ---------------------------------------------------------------------------
// Zero-Allocation World-Space Line-of-Sight & Swept Ruin-Wall Raycast
// ---------------------------------------------------------------------------

const LOS_STEP_SIZE = CELL_SIZE * 0.75; // 6 world px march step (cannot skip 8px ruin cells)

export function hasJungleLineOfSight(
  x0: number,
  y0: number,
  x1: number,
  y1: number
): boolean {
  ensureMaskInitialized();
  const dx = x1 - x0;
  const dy = y1 - y0;
  const distSq = dx * dx + dy * dy;
  if (distSq <= LOS_STEP_SIZE * LOS_STEP_SIZE) {
    return !isWorldPointBlocked(x1, y1);
  }
  const dist = Math.sqrt(distSq);
  const steps = Math.ceil(dist / LOS_STEP_SIZE);
  const invSteps = 1 / steps;
  const sx = dx * invSteps;
  const sy = dy * invSteps;

  let cx = x0 + sx;
  let cy = y0 + sy;
  for (let i = 1; i <= steps; i++) {
    if (isWorldPointBlocked(cx, cy)) return false;
    cx += sx;
    cy += sy;
  }
  return true;
}

export function raycastJungleWall(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  outHit: CirclePos
): boolean {
  ensureMaskInitialized();
  const dx = x1 - x0;
  const dy = y1 - y0;
  const distSq = dx * dx + dy * dy;
  if (distSq < 0.25) {
    if (isWorldPointBlocked(x1, y1)) {
      outHit.x = x1;
      outHit.y = y1;
      return true;
    }
    return false;
  }
  const dist = Math.sqrt(distSq);
  const steps = Math.max(1, Math.ceil(dist / LOS_STEP_SIZE));
  const invSteps = 1 / steps;
  const sx = dx * invSteps;
  const sy = dy * invSteps;

  let prevX = x0;
  let prevY = y0;
  let cx = x0 + sx;
  let cy = y0 + sy;
  for (let i = 1; i <= steps; i++) {
    if (isWorldPointBlocked(cx, cy)) {
      outHit.x = prevX;
      outHit.y = prevY;
      return true;
    }
    prevX = cx;
    prevY = cy;
    cx += sx;
    cy += sy;
  }
  return false;
}

// ---------------------------------------------------------------------------
// Fast World-Space Mask Lookups & Circle-vs-Mask Collision
// ---------------------------------------------------------------------------

function isWorldPointBlocked(wx: number, wy: number): boolean {
  const u = (wx + JUNGLE_ARENA_HALF) / JUNGLE_ARENA_SIZE;
  const v = (wy + JUNGLE_ARENA_HALF) / JUNGLE_ARENA_SIZE;
  if (u < 0 || u >= 1 || v < 0 || v >= 1) return true;
  const col = Math.floor(u * JUNGLE_MASK_GRID_SIZE);
  const row = Math.floor(v * JUNGLE_MASK_GRID_SIZE);
  return jungleMaskGrid[row * JUNGLE_MASK_GRID_SIZE + col] === CELL_BLOCKED;
}

function isWorldPointWalkableWithRadius(wx: number, wy: number, radius: number): boolean {
  if (isWorldPointBlocked(wx, wy)) return false;
  for (let i = 0; i < PERIMETER_SAMPLES; i++) {
    if (isWorldPointBlocked(wx + PERIM_COS[i] * radius, wy + PERIM_SIN[i] * radius)) {
      return false;
    }
  }
  return true;
}

function resolveCircleVsMask(
  entity: CirclePos,
  radius: number,
  maxPasses: number,
  outNormal?: CirclePos
): boolean {
  ensureMaskInitialized();

  const minBound = -JUNGLE_ARENA_HALF + radius;
  const maxBound = JUNGLE_ARENA_HALF - radius;
  let moved = false;
  let lastNx = 0;
  let lastNy = 0;

  for (let pass = 0; pass < maxPasses; pass++) {
    let passMoved = false;

    if (entity.x < minBound) {
      entity.x = minBound;
      lastNx = 1;
      lastNy = 0;
      passMoved = true;
    } else if (entity.x > maxBound) {
      entity.x = maxBound;
      lastNx = -1;
      lastNy = 0;
      passMoved = true;
    }
    if (entity.y < minBound) {
      entity.y = minBound;
      lastNx = 0;
      lastNy = 1;
      passMoved = true;
    } else if (entity.y > maxBound) {
      entity.y = maxBound;
      lastNx = 0;
      lastNy = -1;
      passMoved = true;
    }

    if (isWorldPointBlocked(entity.x, entity.y)) {
      let ejected = false;
      for (let dist = CELL_SIZE; dist <= CELL_SIZE * 16; dist += CELL_SIZE) {
        for (let s = 0; s < PERIMETER_SAMPLES; s++) {
          const tx = entity.x + PERIM_COS[s] * dist;
          const ty = entity.y + PERIM_SIN[s] * dist;
          if (!isWorldPointBlocked(tx, ty)) {
            entity.x = tx;
            entity.y = ty;
            lastNx = PERIM_COS[s];
            lastNy = PERIM_SIN[s];
            passMoved = true;
            ejected = true;
            break;
          }
        }
        if (ejected) break;
      }
      if (ejected) {
        moved = true;
        continue;
      }
    }

    let pushX = 0;
    let pushY = 0;
    let hitCount = 0;

    for (let i = 0; i < PERIMETER_SAMPLES; i++) {
      const sx = PERIM_COS[i];
      const sy = PERIM_SIN[i];
      if (isWorldPointBlocked(entity.x + sx * radius, entity.y + sy * radius)) {
        pushX -= sx;
        pushY -= sy;
        hitCount++;
      }
    }

    const innerR = radius * 0.55;
    for (let i = 0; i < INNER_SAMPLES; i++) {
      const sx = INNER_COS[i];
      const sy = INNER_SIN[i];
      if (isWorldPointBlocked(entity.x + sx * innerR, entity.y + sy * innerR)) {
        pushX -= sx * 1.45;
        pushY -= sy * 1.45;
        hitCount++;
      }
    }

    if (hitCount > 0) {
      const mag = Math.hypot(pushX, pushY);
      if (mag > 0.001) {
        const nx = pushX / mag;
        const ny = pushY / mag;
        const step = Math.min(radius * 0.62, Math.max(2.0, (hitCount / PERIMETER_SAMPLES) * radius * 0.95));
        entity.x += nx * step;
        entity.y += ny * step;
        lastNx = nx;
        lastNy = ny;
        passMoved = true;
      }
    }

    if (passMoved) moved = true;
    else break;
  }

  if (entity.x < minBound) entity.x = minBound;
  else if (entity.x > maxBound) entity.x = maxBound;
  if (entity.y < minBound) entity.y = minBound;
  else if (entity.y > maxBound) entity.y = maxBound;

  if (outNormal) {
    outNormal.x = lastNx;
    outNormal.y = lastNy;
  }
  return moved;
}

export function resolveJungleCliffCollision(entity: CirclePos, radius: number): boolean {
  return resolveCircleVsMask(entity, radius, 3);
}

const ENEMY_NORMAL_SCRATCH: CirclePos = { x: 0, y: 0 };

export function resolveJungleEnemyCliffCollision(
  entity: CirclePos,
  radius: number,
  targetX: number,
  targetY: number,
  slideStep: number,
  steerSign = 1
): boolean {
  const hit = resolveCircleVsMask(entity, radius, 2, ENEMY_NORMAL_SCRATCH);
  if (!hit || slideStep <= 0) return hit;

  const nx = ENEMY_NORMAL_SCRATCH.x;
  const ny = ENEMY_NORMAL_SCRATCH.y;
  if (nx === 0 && ny === 0) return true;

  const tx = -ny;
  const ty = nx;
  const toTargetX = targetX - entity.x;
  const toTargetY = targetY - entity.y;
  const tDist = Math.hypot(toTargetX, toTargetY) || 1;
  const proj = (toTargetX / tDist) * tx + (toTargetY / tDist) * ty;

  const sign = Math.abs(proj) > 0.16 ? (proj >= 0 ? 1 : -1) : steerSign >= 0 ? 1 : -1;
  const candX = entity.x + tx * sign * slideStep;
  const candY = entity.y + ty * sign * slideStep;

  if (!isWorldPointBlocked(candX, candY)) {
    entity.x = candX;
    entity.y = candY;
    resolveCircleVsMask(entity, radius, 1);
  } else {
    const altX = entity.x - tx * sign * slideStep;
    const altY = entity.y - ty * sign * slideStep;
    if (!isWorldPointBlocked(altX, altY)) {
      entity.x = altX;
      entity.y = altY;
      resolveCircleVsMask(entity, radius, 1);
    }
  }
  return true;
}

export function isJunglePointWalkable(x: number, y: number, radius: number): boolean {
  ensureMaskInitialized();
  return isWorldPointWalkableWithRadius(x, y, radius);
}

export function findNearestWalkableJunglePoint(
  originX: number,
  originY: number,
  radius: number
): Vec2 {
  ensureMaskInitialized();
  if (isWorldPointWalkableWithRadius(originX, originY, radius)) {
    return { x: originX, y: originY };
  }

  for (let dist = 24; dist <= 640; dist += 24) {
    const steps = 16;
    for (let s = 0; s < steps; s++) {
      const ang = (s / steps) * Math.PI * 2;
      const tx = originX + Math.cos(ang) * dist;
      const ty = originY + Math.sin(ang) * dist;
      if (isWorldPointWalkableWithRadius(tx, ty, radius)) {
        return { x: tx, y: ty };
      }
    }
  }

  const fallback: CirclePos = { x: originX, y: originY };
  resolveCircleVsMask(fallback, radius, 4);
  if (isWorldPointWalkableWithRadius(fallback.x, fallback.y, radius)) {
    return { x: fallback.x, y: fallback.y };
  }
  fallback.x = SW_FALLBACK_X;
  fallback.y = SW_FALLBACK_Y;
  resolveCircleVsMask(fallback, radius, 4);
  return { x: fallback.x, y: fallback.y };
}

export function getJungleEnemySpawnPoint(
  preferredX: number,
  preferredY: number,
  playerX: number,
  playerY: number,
  radius: number,
  out: CirclePos,
  camX = playerX,
  camY = playerY,
  viewHalfW = 0,
  viewHalfH = 0
): void {
  ensureMaskInitialized();

  const minPlayerDistSq = 250 * 250;
  const relaxedMinDistSq = 185 * 185;
  const maxAnchorDistSq = 1250 * 1250;

  if (jungleSpawnAnchors.length > 0) {
    let bestScore = Infinity;
    let bestAnchor: Vec2 | null = null;
    for (let i = 0; i < jungleSpawnAnchors.length; i++) {
      const a = jungleSpawnAnchors[i];
      const pdSq = (a.x - playerX) * (a.x - playerX) + (a.y - playerY) * (a.y - playerY);
      if (pdSq < minPlayerDistSq || pdSq > maxAnchorDistSq) continue;
      if (viewHalfW > 0 && viewHalfH > 0) {
        if (Math.abs(a.x - camX) <= viewHalfW && Math.abs(a.y - camY) <= viewHalfH) continue;
      }
      const score = (a.x - preferredX) * (a.x - preferredX) + (a.y - preferredY) * (a.y - preferredY);
      if (score < bestScore) {
        bestScore = score;
        bestAnchor = a;
      }
    }
    if (bestAnchor && bestScore < 520 * 520) {
      out.x = bestAnchor.x;
      out.y = bestAnchor.y;
      if (!isWorldPointWalkableWithRadius(out.x, out.y, radius)) {
        resolveCircleVsMask(out, radius, 3);
      }
      return;
    }
  }

  if (validSpawnCount > 0) {
    const stride = validSpawnCount > 1200 ? 7 : validSpawnCount > 600 ? 5 : 3;
    const startOffset = (Math.random() * stride) | 0;

    let bestOffscreenScore = Infinity;
    let bestOffscreenIdx = -1;
    let bestRelaxedScore = Infinity;
    let bestRelaxedIdx = -1;
    let farthestDistSq = -1;
    let farthestIdx = 0;

    for (let i = startOffset; i < validSpawnCount; i += stride) {
      const sx = validSpawnX[i];
      const sy = validSpawnY[i];
      const pdx = sx - playerX;
      const pdy = sy - playerY;
      const pdSq = pdx * pdx + pdy * pdy;

      if (pdSq > farthestDistSq) {
        farthestDistSq = pdSq;
        farthestIdx = i;
      }
      if (pdSq < relaxedMinDistSq || pdSq > 1400 * 1400) continue;

      const sdx = sx - preferredX;
      const sdy = sy - preferredY;
      const score = sdx * sdx + sdy * sdy;

      if (pdSq >= minPlayerDistSq) {
        const isOffscreen =
          viewHalfW <= 0 ||
          viewHalfH <= 0 ||
          Math.abs(sx - camX) > viewHalfW ||
          Math.abs(sy - camY) > viewHalfH;
        if (isOffscreen && score < bestOffscreenScore) {
          bestOffscreenScore = score;
          bestOffscreenIdx = i;
        }
      }
      if (score < bestRelaxedScore) {
        bestRelaxedScore = score;
        bestRelaxedIdx = i;
      }
    }

    const chosenIdx =
      bestOffscreenIdx >= 0
        ? bestOffscreenIdx
        : bestRelaxedIdx >= 0
          ? bestRelaxedIdx
          : farthestIdx;

    out.x = validSpawnX[chosenIdx];
    out.y = validSpawnY[chosenIdx];
    if (!isWorldPointWalkableWithRadius(out.x, out.y, radius)) {
      resolveCircleVsMask(out, radius, 2);
    }
    return;
  }

  out.x = SW_FALLBACK_X;
  out.y = SW_FALLBACK_Y;
  resolveCircleVsMask(out, radius, 4);
}

// ---------------------------------------------------------------------------
// Coarse 80x80 Navigation Grid & Throttled Zero-GC BFS Flow Field
// ---------------------------------------------------------------------------

export const JUNGLE_NAV_GRID_SIZE = 80;
const NAV_TOTAL = JUNGLE_NAV_GRID_SIZE * JUNGLE_NAV_GRID_SIZE;
const NAV_CELL_SIZE = JUNGLE_ARENA_SIZE / JUNGLE_NAV_GRID_SIZE; // 51.2 world px
const NAV_INF = 0x3fffffff;

const navWalkable = new Uint8Array(NAV_TOTAL);
const navDist = new Int32Array(NAV_TOTAL);
const navDirX = new Float32Array(NAV_TOTAL);
const navDirY = new Float32Array(NAV_TOTAL);
const navQueue = new Int32Array(NAV_TOTAL);

let flowFieldValid = false;
let lastFlowPlayerCol = -1;
let lastFlowPlayerRow = -1;
let lastFlowUpdateMs = -1000;

const FLOW_MIN_INTERVAL_MS = 160; // ~6.25 Hz cap

const NAV_DC = new Int8Array([1, -1, 0, 0, 1, -1, 1, -1]);
const NAV_DR = new Int8Array([0, 0, 1, -1, 1, 1, -1, -1]);

function rebuildNavGridFromMask(): void {
  const fineN = JUNGLE_MASK_GRID_SIZE;
  const coarseN = JUNGLE_NAV_GRID_SIZE;
  const scale = fineN / coarseN;

  for (let gr = 0; gr < coarseN; gr++) {
    const r0 = Math.floor(gr * scale);
    const r1 = Math.min(fineN, Math.ceil((gr + 1) * scale));
    const coarseRowOff = gr * coarseN;
    for (let gc = 0; gc < coarseN; gc++) {
      const c0 = Math.floor(gc * scale);
      const c1 = Math.min(fineN, Math.ceil((gc + 1) * scale));
      let open = 0;
      let total = 0;
      for (let fr = r0; fr < r1; fr++) {
        const fineRowOff = fr * fineN;
        for (let fc = c0; fc < c1; fc++) {
          total++;
          if (jungleMaskGrid[fineRowOff + fc] !== CELL_BLOCKED) {
            open++;
          }
        }
      }
      navWalkable[coarseRowOff + gc] = total > 0 && open / total >= 0.28 ? 1 : 0;
    }
  }

  flowFieldValid = false;
  lastFlowPlayerCol = -1;
  lastFlowPlayerRow = -1;
}

function findNearestWalkableNavCell(col: number, row: number): number {
  const N = JUNGLE_NAV_GRID_SIZE;
  const cClamped = col < 0 ? 0 : col >= N ? N - 1 : col;
  const rClamped = row < 0 ? 0 : row >= N ? N - 1 : row;
  const startIdx = rClamped * N + cClamped;
  if (navWalkable[startIdx]) return startIdx;

  for (let rad = 1; rad <= 4; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      const rr = rClamped + dr;
      if (rr < 0 || rr >= N) continue;
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.abs(dc) !== rad && Math.abs(dr) !== rad) continue;
        const cc = cClamped + dc;
        if (cc < 0 || cc >= N) continue;
        const idx = rr * N + cc;
        if (navWalkable[idx]) return idx;
      }
    }
  }
  return -1;
}

export function updateJungleFlowField(
  playerX: number,
  playerY: number,
  nowMs: number
): void {
  ensureMaskInitialized();

  const N = JUNGLE_NAV_GRID_SIZE;
  const rawCol = Math.floor(((playerX + JUNGLE_ARENA_HALF) / JUNGLE_ARENA_SIZE) * N);
  const rawRow = Math.floor(((playerY + JUNGLE_ARENA_HALF) / JUNGLE_ARENA_SIZE) * N);
  const targetIdx = findNearestWalkableNavCell(rawCol, rawRow);
  if (targetIdx < 0) return;

  const targetRow = Math.floor(targetIdx / N);
  const targetCol = targetIdx - targetRow * N;

  if (
    flowFieldValid &&
    targetCol === lastFlowPlayerCol &&
    targetRow === lastFlowPlayerRow
  ) {
    return;
  }
  if (flowFieldValid && nowMs - lastFlowUpdateMs < FLOW_MIN_INTERVAL_MS) {
    return;
  }

  lastFlowPlayerCol = targetCol;
  lastFlowPlayerRow = targetRow;
  lastFlowUpdateMs = nowMs;

  navDist.fill(NAV_INF);
  navDirX.fill(0);
  navDirY.fill(0);

  let head = 0;
  let tail = 0;
  navDist[targetIdx] = 0;
  navQueue[tail++] = targetIdx;

  while (head < tail) {
    const idx = navQueue[head++];
    const r = Math.floor(idx / N);
    const c = idx - r * N;
    const nextDist = navDist[idx] + 1;

    for (let k = 0; k < 8; k++) {
      const dc = NAV_DC[k];
      const dr = NAV_DR[k];
      const nc = c + dc;
      const nr = r + dr;
      if (nc < 0 || nc >= N || nr < 0 || nr >= N) continue;
      const nIdx = nr * N + nc;
      if (!navWalkable[nIdx] || navDist[nIdx] !== NAV_INF) continue;

      if (k >= 4) {
        if (!navWalkable[r * N + nc] || !navWalkable[nr * N + c]) continue;
      }

      navDist[nIdx] = nextDist;
      navQueue[tail++] = nIdx;
    }
  }

  for (let r = 0; r < N; r++) {
    const rowOff = r * N;
    for (let c = 0; c < N; c++) {
      const idx = rowOff + c;
      const d = navDist[idx];
      if (d === 0 || d === NAV_INF) continue;

      const dLeft = c > 0 && navDist[idx - 1] < NAV_INF ? navDist[idx - 1] : d;
      const dRight = c < N - 1 && navDist[idx + 1] < NAV_INF ? navDist[idx + 1] : d;
      const dUp = r > 0 && navDist[idx - N] < NAV_INF ? navDist[idx - N] : d;
      const dDown = r < N - 1 && navDist[idx + N] < NAV_INF ? navDist[idx + N] : d;

      let gx = dLeft - dRight;
      let gy = dUp - dDown;

      if (gx === 0 && gy === 0) {
        let bestD = d;
        for (let k = 0; k < 8; k++) {
          const dc = NAV_DC[k];
          const dr = NAV_DR[k];
          const nc = c + dc;
          const nr = r + dr;
          if (nc < 0 || nc >= N || nr < 0 || nr >= N) continue;
          const nIdx = nr * N + nc;
          if (k >= 4 && (!navWalkable[r * N + nc] || !navWalkable[nr * N + c])) continue;
          const nd = navDist[nIdx];
          if (nd < bestD) {
            bestD = nd;
            gx = dc;
            gy = dr;
          }
        }
      }

      const len = Math.hypot(gx, gy);
      if (len > 0.0001) {
        navDirX[idx] = gx / len;
        navDirY[idx] = gy / len;
      }
    }
  }

  flowFieldValid = true;
}

export function getJungleFlowDirection(
  ex: number,
  ey: number,
  targetX: number,
  targetY: number,
  outDir: CirclePos
): boolean {
  const dx = targetX - ex;
  const dy = targetY - ey;
  const distSq = dx * dx + dy * dy;
  if (distSq <= 1) {
    outDir.x = 0;
    outDir.y = 0;
    return false;
  }

  const dist = Math.sqrt(distSq);
  const directX = dx / dist;
  const directY = dy / dist;

  if (distSq < 155 * 155) {
    if (
      !isWorldPointBlocked(ex + dx * 0.25, ey + dy * 0.25) &&
      !isWorldPointBlocked(ex + dx * 0.5, ey + dy * 0.5) &&
      !isWorldPointBlocked(ex + dx * 0.75, ey + dy * 0.75)
    ) {
      outDir.x = directX;
      outDir.y = directY;
      return true;
    }
  }

  if (!flowFieldValid) {
    outDir.x = directX;
    outDir.y = directY;
    return false;
  }

  const N = JUNGLE_NAV_GRID_SIZE;
  const col = Math.floor(((ex + JUNGLE_ARENA_HALF) / JUNGLE_ARENA_SIZE) * N);
  const row = Math.floor(((ey + JUNGLE_ARENA_HALF) / JUNGLE_ARENA_SIZE) * N);
  const clampedC = col < 0 ? 0 : col >= N ? N - 1 : col;
  const clampedR = row < 0 ? 0 : row >= N ? N - 1 : row;
  const idx = clampedR * N + clampedC;

  const fx = navDirX[idx];
  const fy = navDirY[idx];
  if (navDist[idx] < NAV_INF && (fx !== 0 || fy !== 0)) {
    outDir.x = fx;
    outDir.y = fy;
    return true;
  }

  let bestD = NAV_INF;
  let bestIdx = -1;
  for (let k = 0; k < 8; k++) {
    const nc = clampedC + NAV_DC[k];
    const nr = clampedR + NAV_DR[k];
    if (nc < 0 || nc >= N || nr < 0 || nr >= N) continue;
    const nIdx = nr * N + nc;
    const nd = navDist[nIdx];
    if (nd < bestD) {
      bestD = nd;
      bestIdx = nIdx;
    }
  }

  if (bestIdx >= 0) {
    const br = Math.floor(bestIdx / N);
    const bc = bestIdx - br * N;
    const wx = (bc + 0.5) * NAV_CELL_SIZE - JUNGLE_ARENA_HALF;
    const wy = (br + 0.5) * NAV_CELL_SIZE - JUNGLE_ARENA_HALF;
    const nx = wx - ex;
    const ny = wy - ey;
    const nLen = Math.hypot(nx, ny);
    if (nLen > 0.001) {
      outDir.x = nx / nLen;
      outDir.y = ny / nLen;
      return true;
    }
  }

  outDir.x = directX;
  outDir.y = directY;
  return false;
}

export function clampJungleCamera(
  camX: number,
  camY: number,
  viewWidth: number,
  viewHeight: number,
  cameraZoom: number,
  out: CirclePos
): void {
  const zoom = Math.max(0.4, Math.min(1.5, cameraZoom || 0.65));
  const viewWorldW = viewWidth / zoom;
  const viewWorldH = viewHeight / zoom;
  const halfViewW = viewWorldW * 0.5;
  const halfViewH = viewWorldH * 0.5;

  let cx = camX;
  let cy = camY;

  if (viewWorldW >= JUNGLE_ARENA_SIZE) {
    cx = 0;
  } else {
    const minX = -JUNGLE_ARENA_HALF + halfViewW;
    const maxX = JUNGLE_ARENA_HALF - halfViewW;
    if (cx < minX) cx = minX;
    else if (cx > maxX) cx = maxX;
  }

  if (viewWorldH >= JUNGLE_ARENA_SIZE) {
    cy = 0;
  } else {
    const minY = -JUNGLE_ARENA_HALF + halfViewH;
    const maxY = JUNGLE_ARENA_HALF - halfViewH;
    if (cy < minY) cy = minY;
    else if (cy > maxY) cy = maxY;
  }

  out.x = cx;
  out.y = cy;
}
