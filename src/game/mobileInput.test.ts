import assert from 'node:assert/strict';
import test from 'node:test';
import { computeJoystickVector } from './mobileInput.ts';

test('computeJoystickVector applies deadzone and returns zero at center', () => {
  const center = computeJoystickVector(0, 0, 50);
  assert.equal(center.x, 0);
  assert.equal(center.y, 0);
  assert.equal(center.magnitude, 0);

  const tiny = computeJoystickVector(3, 2, 50, 0.14);
  assert.equal(tiny.x, 0);
  assert.equal(tiny.y, 0);
  assert.equal(tiny.magnitude, 0);
});

test('computeJoystickVector clamps knob radius and scales full diagonal to unit circle', () => {
  const right = computeJoystickVector(120, 0, 50, 0.14);
  assert.ok(Math.abs(right.x - 1) < 1e-6);
  assert.ok(Math.abs(right.y) < 1e-6);
  assert.equal(right.knobX, 50);
  assert.equal(right.knobY, 0);

  const diag = computeJoystickVector(100, -100, 50, 0.14);
  assert.ok(Math.abs(diag.magnitude - 1) < 1e-6);
  assert.ok(Math.abs(Math.hypot(diag.knobX, diag.knobY) - 50) < 1e-6);
  assert.ok(diag.x > 0 && diag.y < 0);
});

test('computeJoystickVector handles invalid inputs safely', () => {
  const bad = computeJoystickVector(Number.NaN, 10, 0);
  assert.equal(bad.x, 0);
  assert.equal(bad.y, 0);
  assert.equal(bad.magnitude, 0);
});
