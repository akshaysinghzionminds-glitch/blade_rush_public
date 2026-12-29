import assert from 'node:assert/strict';
import test from 'node:test';
import { detectDevicePlatform, resolveInputCode } from './deviceCompat';

test('detects TV, Wii, Wii U, Mobile, and Desktop user agents accurately', () => {
  assert.equal(detectDevicePlatform('Mozilla/5.0 (Nintendo WiiU) AppleWebKit/536.30', false), 'wii');
  assert.equal(detectDevicePlatform('Opera/9.30 (Nintendo Wii; U; ; 3642; en)', false), 'wii');
  assert.equal(detectDevicePlatform('Mozilla/5.0 (SMART-TV; Linux; Tizen 6.5) AppleWebKit/537.36', false), 'tv');
  assert.equal(detectDevicePlatform('Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36', false), 'tv');
  assert.equal(detectDevicePlatform('Mozilla/5.0 (Linux; Android 11; AFTMM) AppleWebKit/537.36', false), 'tv');
  assert.equal(detectDevicePlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)', true), 'mobile');
  assert.equal(detectDevicePlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0', false), 'desktop');
});

test('resolves modern KeyboardEvent.code and legacy TV/Wii keyCodes', () => {
  assert.equal(resolveInputCode({ code: 'KeyQ', key: 'q', keyCode: 81 }), 'KeyQ');
  assert.equal(resolveInputCode({ code: '', key: 'Up', keyCode: 38 }), 'ArrowUp');
  assert.equal(resolveInputCode({ code: '', key: '', keyCode: 461 }), 'Backspace'); // LG WebOS Back
  assert.equal(resolveInputCode({ code: '', key: '', keyCode: 10009 }), 'Backspace'); // Samsung Tizen Return
  assert.equal(resolveInputCode({ code: '', key: '', keyCode: 49 }), 'Digit1'); // Wii 1
  assert.equal(resolveInputCode({ code: '', key: '', keyCode: 50 }), 'Digit2'); // Wii 2
  assert.equal(resolveInputCode({ code: '', key: '', keyCode: 13 }), 'Enter'); // TV OK / Wii A
});
