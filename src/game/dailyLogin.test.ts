import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DAILY_LOGIN_REWARDS,
  evaluateDailyLogin,
  getStreakBonusMult,
  getUtcDayKey,
} from './dailyLogin';
import {
  SKINS,
  applyDailyLoginClaim,
  defaultSave,
  normalizeSaveData,
} from './gameData';

test('daily login defines 7 escalating days with valid crate tiers and premium knife skins', () => {
  assert.equal(DAILY_LOGIN_REWARDS.length, 7);
  for (let i = 0; i < 7; i++) {
    const r = DAILY_LOGIN_REWARDS[i];
    assert.equal(r.day, i + 1);
    assert.ok(r.coins > 0);
    assert.ok(r.crates.length >= 1);
    if (r.skin) {
      assert.ok(r.skin.skinIndex >= 0 && r.skin.skinIndex < SKINS.length);
      assert.ok(SKINS[r.skin.skinIndex].rarity >= 2, 'daily reward skins must be Epic or higher');
    }
  }
  assert.ok(DAILY_LOGIN_REWARDS[2].skin);
  assert.ok(DAILY_LOGIN_REWARDS[4].skin);
  assert.ok(DAILY_LOGIN_REWARDS[6].skin);
});

test('daily login increments streak on consecutive UTC days and blocks double claim', () => {
  let save = defaultSave();
  const d1 = new Date('2026-12-01T12:00:00Z');
  const d2 = new Date('2026-12-02T00:05:00Z');
  const d3 = new Date('2026-12-03T23:55:00Z');

  const c1 = applyDailyLoginClaim(save, d1);
  assert.ok(c1);
  assert.equal(c1.claim.claimedDay, 1);
  assert.equal(c1.claim.newStreak, 1);
  assert.equal(c1.claim.lastClaimDay, getUtcDayKey(d1));
  save = c1.nextSave;

  // Same UTC day cannot claim twice
  assert.equal(applyDailyLoginClaim(save, new Date('2026-12-01T23:59:59Z')), null);

  // Day 2 consecutive
  const c2 = applyDailyLoginClaim(save, d2);
  assert.ok(c2);
  assert.equal(c2.claim.claimedDay, 2);
  assert.equal(c2.claim.newStreak, 2);
  save = c2.nextSave;

  // Day 3 grants Sakura Petal skin
  const c3 = applyDailyLoginClaim(save, d3);
  assert.ok(c3);
  assert.equal(c3.claim.claimedDay, 3);
  assert.equal(c3.claim.skinGranted?.skinIndex, 37);
  assert.equal(c3.claim.skinGranted?.isNew, true);
  assert.ok(c3.nextSave.inventory.some((k) => k.skin === 37 && k.type === 0));
});

test('daily login resets streak after missing a day and converts owned skins to bonus coins', () => {
  let save = defaultSave();
  save.inventory.push({ type: 0, skin: 37 });
  save.dailyLogin = {
    streak: 2,
    bestStreak: 6,
    lastClaimDay: '2026-12-01',
    totalClaims: 2,
  };

  // Next consecutive day (Day 3) detects duplicate skin and pays bonus coins
  const c3 = applyDailyLoginClaim(save, new Date('2026-12-02T10:00:00Z'));
  assert.ok(c3);
  assert.equal(c3.claim.skinGranted?.isNew, false);
  assert.ok(c3.claim.dupSkinCoins > 0);
  assert.equal(c3.claim.bestStreak, 6);

  // Skipping a full day resets streak back to 1
  const evalAfterGap = evaluateDailyLogin(c3.nextSave.dailyLogin, new Date('2026-12-05T10:00:00Z'));
  assert.equal(evalAfterGap.streakBroken, true);
  assert.equal(evalAfterGap.nextStreak, 1);
  assert.equal(evalAfterGap.rewardDay, 1);
});

test('streak cycle loyalty multiplier scales up to 2.0x and normalizeSaveData clamps corrupt fields', () => {
  assert.equal(getStreakBonusMult(1), 1.0);
  assert.equal(getStreakBonusMult(7), 1.0);
  assert.equal(getStreakBonusMult(8), 1.25);
  assert.equal(getStreakBonusMult(15), 1.5);
  assert.equal(getStreakBonusMult(50), 2.0);

  const normalized = normalizeSaveData({
    dailyLogin: { streak: -5, bestStreak: 12, lastClaimDay: 'not-a-date', totalClaims: 'oops' },
  });
  assert.equal(normalized.dailyLogin.streak, 0);
  assert.equal(normalized.dailyLogin.bestStreak, 12);
  assert.equal(normalized.dailyLogin.lastClaimDay, '');
  assert.equal(normalized.dailyLogin.totalClaims, 0);
});
