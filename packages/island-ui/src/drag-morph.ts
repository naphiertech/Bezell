import type { IslandEdge, IslandShape } from "@bezell/island-core";

export const DRAG_ACTIVATION_PX = 6;
export const MORPH_COMMIT_PX = 24;
export const MORPH_FLICK_MIN_PX = 12;
export const MORPH_FLICK_VELOCITY = 0.32; // px per ms

export interface ShapeDragInput {
  shape: IslandShape;
  edge: IslandEdge;
  dx: number;
  dy: number;
  elapsedMs: number;
  alreadyEngaged: boolean;
}

export interface ShapeDragEvaluation {
  engaged: boolean;
  pullDelta: number;
  offsetX: number;
  offsetY: number;
  /** 1 = full notch concave ears visible, 0 = fully detached / floating. */
  earProgress: number;
  previewShape: IslandShape;
  crossedThreshold: boolean;
  shouldCommitOnRelease: boolean;
  targetShapeOnRelease: IslandShape;
}

/**
 * Projects raw pointer delta onto the edge's perpendicular "pull away from
 * screen bezel" axis:
 * - positive `pullDelta` = pulling away from bezel (Notch -> Floating)
 * - negative `pullDelta` = pushing toward bezel (Floating -> Notch)
 */
export function projectPullDelta(
  edge: IslandEdge,
  dx: number,
  dy: number
): { pullDelta: number; crossDelta: number } {
  switch (edge) {
    case "bottom":
      return { pullDelta: -dy, crossDelta: Math.abs(dx) };
    case "left":
      return { pullDelta: dx, crossDelta: Math.abs(dy) };
    case "right":
      return { pullDelta: -dx, crossDelta: Math.abs(dy) };
    default:
      return { pullDelta: dy, crossDelta: Math.abs(dx) };
  }
}

/**
 * Requires clear perpendicular intent (>6px along the pull axis and steeper
 * than sideways drift) so fast sloppy clicks still reliably expand the island.
 */
export function shouldEngageShapeDrag(
  pullDelta: number,
  crossDelta: number
): boolean {
  const absPull = Math.abs(pullDelta);
  return absPull >= DRAG_ACTIVATION_PX && absPull >= crossDelta * 1.15;
}

/**
 * Computes damped 1:1 rubber-band displacement along the pull axis:
 * - Pulling a Notch away from the bezel stretches 1:1 up to 12px then softly
 *   rubber-bands up to ~38px so it feels tethered before detaching.
 * - Pushing a Floating pill into the bezel tracks smoothly to the edge + soft
 *   bezel compression.
 * - Over-pulling in the already-active direction gives soft rubber resistance
 *   (<=9px) and springs back cleanly on release.
 */
export function computeRubberBandDisplacement(
  shape: IslandShape,
  pullDelta: number
): number {
  const abs = Math.abs(pullDelta);
  if (shape === "notch") {
    if (pullDelta >= 0) {
      if (abs <= 12) return abs;
      return 12 + 26 * (1 - 1 / (1 + (abs - 12) / 28));
    }
    // Over-pulling into bezel while already a notch -> gentle resistance
    return -9 * (1 - 1 / (1 + abs / 24));
  }

  // shape === "floating"
  if (pullDelta <= 0) {
    // Pushing toward bezel to dock into notch
    if (abs <= 8) return -abs;
    return -(8 + 6 * (1 - 1 / (1 + (abs - 8) / 18)));
  }
  // Over-pulling further away while already floating -> gentle resistance
  return 9 * (1 - 1 / (1 + abs / 24));
}

function projectOffsetToScreen(
  edge: IslandEdge,
  axisOffset: number
): { offsetX: number; offsetY: number } {
  switch (edge) {
    case "bottom":
      return { offsetX: 0, offsetY: -axisOffset };
    case "left":
      return { offsetX: axisOffset, offsetY: 0 };
    case "right":
      return { offsetX: -axisOffset, offsetY: 0 };
    default:
      return { offsetX: 0, offsetY: axisOffset };
  }
}

export function evaluateShapeDragFrame(
  input: ShapeDragInput
): ShapeDragEvaluation {
  const { pullDelta, crossDelta } = projectPullDelta(
    input.edge,
    input.dx,
    input.dy
  );
  const engaged =
    input.alreadyEngaged || shouldEngageShapeDrag(pullDelta, crossDelta);

  if (!engaged) {
    return {
      engaged: false,
      pullDelta,
      offsetX: 0,
      offsetY: 0,
      earProgress: input.shape === "notch" ? 1 : 0,
      previewShape: input.shape,
      crossedThreshold: false,
      shouldCommitOnRelease: false,
      targetShapeOnRelease: input.shape,
    };
  }

  const axisOffset = computeRubberBandDisplacement(input.shape, pullDelta);
  const { offsetX, offsetY } = projectOffsetToScreen(input.edge, axisOffset);

  const safeElapsed = Math.max(16, input.elapsedMs);
  const velocity = Math.abs(pullDelta) / safeElapsed;

  const pullingToFloating = input.shape === "notch" && pullDelta > 0;
  const pushingToNotch = input.shape === "floating" && pullDelta < 0;

  const crossedThreshold =
    (pullingToFloating && pullDelta >= MORPH_COMMIT_PX) ||
    (pushingToNotch && Math.abs(pullDelta) >= MORPH_COMMIT_PX);

  const flickCommitted =
    ((pullingToFloating && pullDelta >= MORPH_FLICK_MIN_PX) ||
      (pushingToNotch && Math.abs(pullDelta) >= MORPH_FLICK_MIN_PX)) &&
    velocity >= MORPH_FLICK_VELOCITY;

  const shouldCommitOnRelease = crossedThreshold || flickCommitted;
  const targetShapeOnRelease: IslandShape = shouldCommitOnRelease
    ? input.shape === "notch"
      ? "floating"
      : "notch"
    : input.shape;

  const previewShape: IslandShape = crossedThreshold
    ? input.shape === "notch"
      ? "floating"
      : "notch"
    : input.shape;

  // Smoothly retract concave ears as user pulls a notch off the bezel,
  // or bloom them in as a floating pill crosses into the bezel.
  let earProgress = input.shape === "notch" ? 1 : 0;
  if (input.shape === "notch") {
    if (pullDelta > 0) {
      earProgress = Math.max(0, 1 - pullDelta / (MORPH_COMMIT_PX * 0.9));
    }
  } else if (pullDelta < 0) {
    earProgress = Math.min(1, Math.max(0, (Math.abs(pullDelta) - 8) / (MORPH_COMMIT_PX - 8)));
  }

  return {
    engaged: true,
    pullDelta,
    offsetX,
    offsetY,
    earProgress,
    previewShape,
    crossedThreshold,
    shouldCommitOnRelease,
    targetShapeOnRelease,
  };
}
