export interface JoystickVector {
  x: number; // -1 (left) to +1 (right)
  y: number; // -1 (up/forward) to +1 (down/back)
  magnitude: number; // 0..1
  knobX: number; // px offset for thumb knob
  knobY: number; // px offset for thumb knob
}

/**
 * Computes a circular-clamped virtual joystick vector with deadzone smoothing.
 */
export function computeJoystickVector(
  dx: number,
  dy: number,
  maxRadius: number,
  deadzone = 0.14
): JoystickVector {
  if (!Number.isFinite(dx) || !Number.isFinite(dy) || maxRadius <= 0) {
    return { x: 0, y: 0, magnitude: 0, knobX: 0, knobY: 0 };
  }
  const dist = Math.hypot(dx, dy);
  if (dist === 0) {
    return { x: 0, y: 0, magnitude: 0, knobX: 0, knobY: 0 };
  }

  const clampedDist = Math.min(dist, maxRadius);
  const nx = dx / dist;
  const ny = dy / dist;
  const knobX = nx * clampedDist;
  const knobY = ny * clampedDist;

  const rawMag = clampedDist / maxRadius;
  if (rawMag <= deadzone) {
    return { x: 0, y: 0, magnitude: 0, knobX, knobY };
  }

  const scaledMag = Math.min(1, (rawMag - deadzone) / (1 - deadzone));
  return {
    x: nx * scaledMag,
    y: ny * scaledMag,
    magnitude: scaledMag,
    knobX,
    knobY,
  };
}

/**
 * Detects whether mobile touch controls should be enabled by default.
 */
export function detectMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const hasTouch =
    'ontouchstart' in window ||
    (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0);
  const coarsePointer =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;
  const narrowScreen = window.innerWidth <= 920;
  return Boolean((hasTouch && coarsePointer) || (hasTouch && narrowScreen));
}
