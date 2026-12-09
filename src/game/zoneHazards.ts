export const ZONE_SECTOR_SIZE = 256;

export interface SectorEllipsePatch {
  active: boolean;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  rot: number;
}

export interface SectorBlockObstacle {
  active: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  horizontal: boolean;
}

export interface CirclePos {
  x: number;
  y: number;
}

const SCRATCH_ELLIPSE: SectorEllipsePatch = {
  active: false,
  cx: 0,
  cy: 0,
  rx: 0,
  ry: 0,
  rot: 0,
};

const SCRATCH_BLOCK: SectorBlockObstacle = {
  active: false,
  x: 0,
  y: 0,
  w: 0,
  h: 0,
  horizontal: true,
};

function hashSector(sxIdx: number, syIdx: number): number {
  return ((sxIdx * 73856093) ^ (syIdx * 19349663)) >>> 0;
}

/**
 * Deterministic O(1) Desert soft-sand dune patch strictly contained inside one 256x256 sector.
 * Skips (0, 0) spawn sector so initial landing zone is always clean.
 */
export function getDesertSandInSector(
  sxIdx: number,
  syIdx: number,
  out: SectorEllipsePatch
): boolean {
  if (sxIdx === 0 && syIdx === 0) {
    out.active = false;
    return false;
  }
  const hash = hashSector(sxIdx, syIdx);
  if ((hash & 7) >= 2) {
    out.active = false;
    return false;
  }

  const rx = 56 + ((hash >>> 3) % 18);
  const ry = 40 + ((hash >>> 8) % 14);
  const maxR = Math.max(rx, ry);
  const margin = maxR + 12;
  const span = Math.max(1, ZONE_SECTOR_SIZE - margin * 2);

  out.active = true;
  out.cx = sxIdx * ZONE_SECTOR_SIZE + margin + ((hash >>> 13) % span);
  out.cy = syIdx * ZONE_SECTOR_SIZE + margin + ((hash >>> 19) % span);
  out.rx = rx;
  out.ry = ry;
  out.rot = (((hash >>> 24) & 7) - 3.5) * 0.14;
  return true;
}

/**
 * Deterministic O(1) Arctic slick-ice sheet strictly contained inside one 256x256 sector.
 */
export function getArcticIceInSector(
  sxIdx: number,
  syIdx: number,
  out: SectorEllipsePatch
): boolean {
  if (sxIdx === 0 && syIdx === 0) {
    out.active = false;
    return false;
  }
  const hash = hashSector(sxIdx, syIdx);
  if ((hash & 7) > 2) {
    out.active = false;
    return false;
  }

  const rx = 62 + ((hash >>> 4) % 18);
  const ry = 44 + ((hash >>> 9) % 16);
  const maxR = Math.max(rx, ry);
  const margin = maxR + 12;
  const span = Math.max(1, ZONE_SECTOR_SIZE - margin * 2);

  out.active = true;
  out.cx = sxIdx * ZONE_SECTOR_SIZE + margin + ((hash >>> 14) % span);
  out.cy = syIdx * ZONE_SECTOR_SIZE + margin + ((hash >>> 20) % span);
  out.rx = rx;
  out.ry = ry;
  out.rot = (((hash >>> 25) & 7) - 3.5) * 0.16;
  return true;
}

/**
 * Deterministic O(1) Urban low toy-block cover obstacle strictly inset >= 56px inside a 256x256 sector.
 * Because of the >= 56px sector margin, circle collision only needs to inspect the single containing sector.
 */
export function getUrbanBlockInSector(
  sxIdx: number,
  syIdx: number,
  out: SectorBlockObstacle
): boolean {
  if (sxIdx === 0 && syIdx === 0) {
    out.active = false;
    return false;
  }
  const hash = hashSector(sxIdx, syIdx);
  if ((hash & 3) > 1) {
    out.active = false;
    return false;
  }

  const horizontal = (hash & 4) === 0;
  const w = horizontal ? 52 : 28;
  const h = horizontal ? 28 : 52;
  const baseX = sxIdx * ZONE_SECTOR_SIZE;
  const baseY = syIdx * ZONE_SECTOR_SIZE;

  out.active = true;
  out.horizontal = horizontal;
  out.w = w;
  out.h = h;
  out.x = baseX + 56 + ((hash >>> 3) % 92);
  out.y = baseY + 56 + ((hash >>> 8) % 92);
  return true;
}

export function isPointInEllipse(
  px: number,
  py: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  rot: number
): boolean {
  const dx = px - cx;
  const dy = py - cy;
  const cos = Math.cos(-rot);
  const sin = Math.sin(-rot);
  const lx = dx * cos - dy * sin;
  const ly = dx * sin + dy * cos;
  return (lx * lx) / (rx * rx) + (ly * ly) / (ry * ry) <= 1;
}

export function isPointInDesertSand(px: number, py: number): boolean {
  const sxIdx = Math.floor(px / ZONE_SECTOR_SIZE);
  const syIdx = Math.floor(py / ZONE_SECTOR_SIZE);
  if (!getDesertSandInSector(sxIdx, syIdx, SCRATCH_ELLIPSE)) {
    return false;
  }
  return isPointInEllipse(
    px,
    py,
    SCRATCH_ELLIPSE.cx,
    SCRATCH_ELLIPSE.cy,
    SCRATCH_ELLIPSE.rx,
    SCRATCH_ELLIPSE.ry,
    SCRATCH_ELLIPSE.rot
  );
}

export function isPointInArcticIce(px: number, py: number): boolean {
  const sxIdx = Math.floor(px / ZONE_SECTOR_SIZE);
  const syIdx = Math.floor(py / ZONE_SECTOR_SIZE);
  if (!getArcticIceInSector(sxIdx, syIdx, SCRATCH_ELLIPSE)) {
    return false;
  }
  return isPointInEllipse(
    px,
    py,
    SCRATCH_ELLIPSE.cx,
    SCRATCH_ELLIPSE.cy,
    SCRATCH_ELLIPSE.rx,
    SCRATCH_ELLIPSE.ry,
    SCRATCH_ELLIPSE.rot
  );
}

/**
 * Smooth circle-vs-AABB push-out against Urban toy-block obstacles.
 * Never traps entities and gently slides them along obstacle faces.
 */
export function resolveUrbanBlockCollision(entity: CirclePos, radius: number): boolean {
  const sxIdx = Math.floor(entity.x / ZONE_SECTOR_SIZE);
  const syIdx = Math.floor(entity.y / ZONE_SECTOR_SIZE);
  if (!getUrbanBlockInSector(sxIdx, syIdx, SCRATCH_BLOCK)) {
    return false;
  }

  const rx = SCRATCH_BLOCK.x;
  const ry = SCRATCH_BLOCK.y;
  const rw = SCRATCH_BLOCK.w;
  const rh = SCRATCH_BLOCK.h;

  const closestX = entity.x < rx ? rx : entity.x > rx + rw ? rx + rw : entity.x;
  const closestY = entity.y < ry ? ry : entity.y > ry + rh ? ry + rh : entity.y;
  const dx = entity.x - closestX;
  const dy = entity.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= radius * radius) {
    return false;
  }

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    const overlap = radius - dist;
    entity.x += (dx / dist) * overlap;
    entity.y += (dy / dist) * overlap;
    return true;
  }

  // Fallback if center ended up inside AABB: push out toward nearest face
  const leftPen = entity.x - rx;
  const rightPen = rx + rw - entity.x;
  const topPen = entity.y - ry;
  const bottomPen = ry + rh - entity.y;
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

  if (minPen === leftPen) {
    entity.x = rx - radius;
  } else if (minPen === rightPen) {
    entity.x = rx + rw + radius;
  } else if (minPen === topPen) {
    entity.y = ry - radius;
  } else {
    entity.y = ry + rh + radius;
  }
  return true;
}

/**
 * Smooth circle-vs-AABB push-out with tangential crowd funneling for ground enemies.
 * Prevents swarms from stalling head-on against flat Urban toy-block faces.
 */
export function resolveUrbanBlockEnemyCollision(
  entity: CirclePos,
  radius: number,
  targetX: number,
  targetY: number,
  slideStep: number
): boolean {
  const sxIdx = Math.floor(entity.x / ZONE_SECTOR_SIZE);
  const syIdx = Math.floor(entity.y / ZONE_SECTOR_SIZE);
  if (!getUrbanBlockInSector(sxIdx, syIdx, SCRATCH_BLOCK)) {
    return false;
  }

  const rx = SCRATCH_BLOCK.x;
  const ry = SCRATCH_BLOCK.y;
  const rw = SCRATCH_BLOCK.w;
  const rh = SCRATCH_BLOCK.h;

  let closestX = entity.x < rx ? rx : entity.x > rx + rw ? rx + rw : entity.x;
  let closestY = entity.y < ry ? ry : entity.y > ry + rh ? ry + rh : entity.y;
  let dx = entity.x - closestX;
  let dy = entity.y - closestY;
  let distSq = dx * dx + dy * dy;

  if (distSq >= radius * radius) {
    return false;
  }

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    const overlap = radius - dist;
    entity.x += (dx / dist) * overlap;
    entity.y += (dy / dist) * overlap;

    // Steer tangentially around the block face toward the player/nearer corner
    if (Math.abs(dy) >= Math.abs(dx)) {
      const blockCx = rx + rw * 0.5;
      const steerBias = Math.abs(targetX - blockCx) > 8 ? targetX - blockCx : entity.x - blockCx;
      const dir = steerBias >= 0 ? 1 : -1;
      entity.x += dir * slideStep;
    } else {
      const blockCy = ry + rh * 0.5;
      const steerBias = Math.abs(targetY - blockCy) > 8 ? targetY - blockCy : entity.y - blockCy;
      const dir = steerBias >= 0 ? 1 : -1;
      entity.y += dir * slideStep;
    }

    // Re-clamp after tangential nudge so entity remains outside AABB
    closestX = entity.x < rx ? rx : entity.x > rx + rw ? rx + rw : entity.x;
    closestY = entity.y < ry ? ry : entity.y > ry + rh ? ry + rh : entity.y;
    dx = entity.x - closestX;
    dy = entity.y - closestY;
    distSq = dx * dx + dy * dy;
    if (distSq > 0.0001 && distSq < radius * radius) {
      const d2 = Math.sqrt(distSq);
      const ov2 = radius - d2;
      entity.x += (dx / d2) * ov2;
      entity.y += (dy / d2) * ov2;
    }
    return true;
  }

  const leftPen = entity.x - rx;
  const rightPen = rx + rw - entity.x;
  const topPen = entity.y - ry;
  const bottomPen = ry + rh - entity.y;
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

  if (minPen === leftPen) {
    entity.x = rx - radius;
  } else if (minPen === rightPen) {
    entity.x = rx + rw + radius;
  } else if (minPen === topPen) {
    entity.y = ry - radius;
  } else {
    entity.y = ry + rh + radius;
  }
  return true;
}

