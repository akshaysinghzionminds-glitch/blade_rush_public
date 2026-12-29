import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ABILITIES,
  AbilityId,
  CHARACTERS,
  CHEST_DEFS,
  CUSTOM_CHAR_NAME,
  DEFAULT_BALANCE_CONFIG,
  ENEMY_SKINS,
  GAME_MODES,
  GAME_MODE_ORDER,
  KNIFE_TYPES,
  PITY_LIMITS,
  PLATINUM_EMPEROR_COST,
  PVP_MATCH_DURATION_SEC,
  SKINS,
  computeChestPullOdds,
  defaultPity,
  defaultSave,
  evaluateAutoRepair,
  formatOneInOdds,
  getAccountStorageKey,
  getCharacter,
  getCrateDropChance,
  getDuplicateKnifeRefund,
  getEffectiveChestOdds,
  getSkillEvolutionInfo,
  getSkillLevelUpgradeCost,
  normalizeBalanceConfig,
  normalizeCustomCharacter,
  normalizePity,
  normalizeSaveData,
  pickEnemySkin,
  rollChestDrop,
} from './gameData';

test('includes 92 knife skins and 5 knife types with unique names and valid metadata', () => {
  assert.equal(SKINS.length, 92);
  assert.equal(KNIFE_TYPES.length, 5);
  const names = new Set<string>();
  const counts = [0, 0, 0, 0, 0];
  for (const s of SKINS) {
    assert.ok(!names.has(s.name), `Duplicate skin name: ${s.name}`);
    names.add(s.name);
    assert.ok(s.rarity >= 0 && s.rarity <= 4);
    assert.ok(s.color.startsWith('#'));
    assert.ok(s.secondary.startsWith('#'));
    assert.ok(s.accent.startsWith('#'));
    counts[s.rarity] += 1;
  }
  for (let r = 0; r < 5; r++) {
    assert.ok(counts[r] >= 8, `Expected at least 8 skins in rarity ${r}, got ${counts[r]}`);
  }
  assert.equal(SKINS[12].name, 'Poison');
  assert.equal(SKINS[12].fx, 'venom');
  assert.equal(SKINS[47].name, 'Rainbow Fade');
  assert.equal(SKINS[47].pattern, 'fade');
});

test('every chest tier has exact odds summing to 100%', () => {
  assert.equal(CHEST_DEFS.length, 5);
  for (const chest of CHEST_DEFS) {
    const baseSum = chest.knifeOdds.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(baseSum - 100) < 0.001, `${chest.name} base odds sum=${baseSum}`);
    const eff = getEffectiveChestOdds(chest.rarity, defaultPity());
    const effSum = eff.reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(effSum - 100) < 0.001, `${chest.name} effective odds sum=${effSum}`);
  }
});

test('hard and soft pity guarantee Epic+, Legendary+, and Mythic drops and reset counters', () => {
  // Epic+ hard pity at PITY_LIMITS.epic - 1 prior misses
  assert.equal(PITY_LIMITS.epic, 5);
  assert.equal(PITY_LIMITS.legendary, 15);
  assert.equal(PITY_LIMITS.mythicSoftStart, 450);
  assert.equal(PITY_LIMITS.mythic, 750);
  const epicOdds = getEffectiveChestOdds(0, { epic: PITY_LIMITS.epic - 1, legendary: 4, mythic: 4, totalOpens: 4 });
  assert.equal(epicOdds[0], 0);
  assert.equal(epicOdds[1], 0);
  const epicRes = rollChestDrop(0, { epic: PITY_LIMITS.epic - 1, legendary: 4, mythic: 4, totalOpens: 4 }, () => 0.0);
  assert.equal(epicRes.pityTriggered, 'epic');
  assert.ok(epicRes.rarity >= 2);
  assert.equal(epicRes.nextPity.epic, 0);

  // Legendary+ hard pity at PITY_LIMITS.legendary - 1 prior misses
  const legRes = rollChestDrop(0, { epic: PITY_LIMITS.epic - 1, legendary: PITY_LIMITS.legendary - 1, mythic: PITY_LIMITS.legendary - 1, totalOpens: PITY_LIMITS.legendary - 1 }, () => 0.0);
  assert.equal(legRes.pityTriggered, 'legendary');
  assert.ok(legRes.rarity >= 3);
  assert.equal(legRes.nextPity.legendary, 0);
  assert.equal(legRes.nextPity.epic, 0);

  // Mythic soft pity boosts Mythic chance starting at PITY_LIMITS.mythicSoftStart
  const baseMythic = getEffectiveChestOdds(0, defaultPity())[4];
  const softMythic = getEffectiveChestOdds(0, { epic: 2, legendary: 10, mythic: PITY_LIMITS.mythicSoftStart + 2, totalOpens: PITY_LIMITS.mythicSoftStart + 2 })[4];
  assert.ok(softMythic > baseMythic, `Expected soft pity mythic ${softMythic} > base ${baseMythic}`);

  // Mythic hard pity at PITY_LIMITS.mythic - 1 prior misses
  const mytRes = rollChestDrop(0, { epic: PITY_LIMITS.epic - 1, legendary: PITY_LIMITS.legendary - 1, mythic: PITY_LIMITS.mythic - 1, totalOpens: PITY_LIMITS.mythic - 1 }, () => 0.0);
  assert.equal(mytRes.pityTriggered, 'mythic');
  assert.equal(mytRes.rarity, 4);
  assert.equal(mytRes.effectiveOdds[4], 100);
  assert.equal(mytRes.nextPity.mythic, 0);
  assert.equal(mytRes.nextPity.legendary, 0);
  assert.equal(mytRes.nextPity.epic, 0);
});

test('normalizePity clamps corrupt values cleanly', () => {
  const n = normalizePity({ epic: -3, legendary: 999, mythic: '12', totalOpens: NaN });
  assert.equal(n.epic, 0);
  assert.equal(n.legendary, PITY_LIMITS.legendary);
  assert.equal(n.mythic, 12);
  assert.equal(n.totalOpens, 0);
});

test('enemy skins are unique and tier-matched to wave & armor', () => {
  assert.ok(ENEMY_SKINS.length >= 12);
  const names = new Set(ENEMY_SKINS.map((e) => e.name));
  assert.equal(names.size, ENEMY_SKINS.length);
  assert.equal(pickEnemySkin(1, false, 0).tier, 'light');
  assert.equal(pickEnemySkin(1, true, 0).tier, 'heavy');
  const elitePool = new Set([0, 1, 2, 3, 4, 5].map((seed) => pickEnemySkin(5, true, seed).tier));
  assert.ok(elitePool.has('elite'));
});

test('formats 1-in-X odds and computes exact item chances accurately', () => {
  assert.equal(formatOneInOdds(68), '1 in 1.5');
  assert.equal(formatOneInOdds(33.33), '1 in 3');
  assert.equal(formatOneInOdds(50), '1 in 2');
  assert.equal(formatOneInOdds(0.5), '1 in 200');
  assert.equal(formatOneInOdds(100), '1 in 1');
  assert.equal(formatOneInOdds(0), '—');

  const pull = computeChestPullOdds([68, 22, 7.5, 2, 0.5], 4, 5, 16);
  assert.equal(pull.rarityPct, 0.5);
  assert.equal(pull.oneInRarity, '1 in 200');
  assert.equal(pull.oneInExactItem, '1 in 16,000');
});

test('evaluateAutoRepair handles affordable, partial, and full states', () => {
  const full = evaluateAutoRepair(500, 100, 100, 0, () => 0);
  assert.equal(full.shouldRepairArmor, false);
  assert.equal(full.shouldRepairTurrets, false);

  const broke = evaluateAutoRepair(50, 0, 100, 100, (m) => m);
  assert.equal(broke.shouldRepairArmor, false);
  assert.equal(broke.shouldRepairTurrets, false);
  assert.equal(broke.canAffordAll, false);

  const rich = evaluateAutoRepair(5000, 0, 100, 100, (m) => m);
  assert.equal(rich.shouldRepairArmor, true);
  assert.equal(rich.shouldRepairTurrets, true);
  assert.equal(rich.canAffordAll, true);
});

test('custom character normalizes colors/options and resolves via getCharacter', () => {
  const custom = normalizeCustomCharacter({
    skin: '#ff8800',
    shirt: 'not-a-color',
    pants: '#112233',
    accColor: '#aabbcc',
    face: 'glow_eyes',
    acc: 'crown',
    customHead: 'horns',
    glow: 5,
  });
  assert.equal(custom.name, CUSTOM_CHAR_NAME);
  assert.equal(custom.skin, '#ff8800');
  assert.equal(custom.shirt, '#0ea5e9');
  assert.equal(custom.pants, '#112233');
  assert.equal(custom.face, 'glow_eyes');
  assert.equal(custom.acc, 'crown');
  assert.equal(custom.customHead, 'horns');
  assert.equal(custom.glow, 1);

  const resolved = getCharacter(CUSTOM_CHAR_NAME, custom);
  assert.equal(resolved.name, CUSTOM_CHAR_NAME);
  assert.equal(resolved.customHead, 'horns');
  assert.equal(resolved.acc, 'crown');
});

test('defines 5 game modes (including 10m PvP and Practice) and refunds exactly 70% of crate price on duplicate knives', () => {
  assert.equal(GAME_MODE_ORDER.length, 5);
  assert.deepEqual([...GAME_MODE_ORDER], ['wave', 'pvp', 'blitz', 'boss', 'practice']);
  assert.equal(PVP_MATCH_DURATION_SEC, 600);
  for (const id of GAME_MODE_ORDER) {
    assert.ok(GAME_MODES[id].name.length > 0);
  }
  assert.equal(getDuplicateKnifeRefund(0), Math.round(CHEST_DEFS[0].price * 0.7)); // 210
  assert.equal(getDuplicateKnifeRefund(1), Math.round(CHEST_DEFS[1].price * 0.7)); // 630
  assert.equal(getDuplicateKnifeRefund(2), Math.round(CHEST_DEFS[2].price * 0.7)); // 1540
  assert.equal(getDuplicateKnifeRefund(3), Math.round(CHEST_DEFS[3].price * 0.7)); // 3850
  assert.equal(getDuplicateKnifeRefund(4), Math.round(CHEST_DEFS[4].price * 0.7)); // 9800
});

test('Platinum Emperor boosts luck odds, crate drop chance, and balance config clamps cleanly', () => {
  assert.equal(PLATINUM_EMPEROR_COST, 5_000_000_000);
  assert.equal(defaultSave().platinumEmperor, false);
  assert.ok(getCrateDropChance(true) > getCrateDropChance(false));

  const baseOdds = getEffectiveChestOdds(2, defaultPity(), false);
  const luckOdds = getEffectiveChestOdds(2, defaultPity(), true);
  assert.ok(Math.abs(luckOdds.reduce((a, b) => a + b, 0) - 100) < 0.001);
  assert.ok(luckOdds[4] > baseOdds[4]);
  assert.ok(luckOdds[3] > baseOdds[3]);

  const clamped = normalizeBalanceConfig({
    playerSpeedMult: 99,
    jumpMult: -5,
    coinMult: 50,
  });
  assert.equal(clamped.playerSpeedMult, 3.0);
  assert.equal(clamped.jumpMult, 0.5);
  assert.equal(clamped.coinMult, 20.0);
  assert.equal(clamped.gravityMult, DEFAULT_BALANCE_CONFIG.gravityMult);
});

test('per-account save keys isolate accounts and normalizeSaveData clamps corrupt fields', () => {
  const ownerKey = getAccountStorageKey('Owner');
  const guestKey = getAccountStorageKey('Ninja_Guest1');
  assert.notEqual(ownerKey, guestKey);
  assert.equal(ownerKey, 'blade_arena_3d_save_v2_owner');

  const normalized = normalizeSaveData({
    coins: -500,
    armorLevel: -2,
    damageLevel: 0,
    gunLevel: 0,
    medkits: 999,
    ownedAbilities: ['blink', 'invalid_skill'],
    equippedAbility: 'invalid_skill',
    inventory: [{ type: 999, skin: -3 }],
    platinumEmperor: true,
  });
  assert.equal(normalized.coins, 0);
  assert.equal(normalized.armorLevel, 0);
  assert.equal(normalized.damageLevel, 1);
  assert.equal(normalized.gunLevel, 1);
  assert.equal(normalized.medkits, 20);
  assert.deepEqual(normalized.ownedAbilities, ['blink']);
  assert.equal(normalized.equippedAbility, '');
  assert.equal(normalized.inventory[0].type, KNIFE_TYPES.length - 1);
  assert.equal(normalized.inventory[0].skin, 0);
  assert.equal(normalized.platinumEmperor, true);
});

test('includes 29 evolving skills, 16 heroes, and Demon Asura 20s Time Stop at Lv.50+', () => {
  const abilityIds = Object.keys(ABILITIES) as AbilityId[];
  assert.equal(abilityIds.length, 29);
  assert.ok(CHARACTERS.length >= 16);

  const asuraBase = getSkillEvolutionInfo('asura', 1);
  assert.equal(asuraBase.tier, 0);
  assert.equal(asuraBase.evolvedName, 'Asura');
  assert.equal(asuraBase.isDemonTimeStop, false);

  const demonAsura = getSkillEvolutionInfo('asura', 50);
  assert.equal(demonAsura.tier, 1);
  assert.equal(demonAsura.evolvedName, 'Demon Asura');
  assert.equal(demonAsura.isDemonTimeStop, true);
  assert.equal(demonAsura.durationSec, 20);

  const archdemonAsura = getSkillEvolutionInfo('asura', 100);
  assert.equal(archdemonAsura.tier, 2);
  assert.equal(archdemonAsura.evolvedName, 'Archdemon Asura');
  assert.equal(archdemonAsura.isDemonTimeStop, true);
  assert.equal(archdemonAsura.durationSec, 23);

  for (const id of abilityIds) {
    const evolved = getSkillEvolutionInfo(id, 50);
    assert.ok(evolved.tier >= 1, `Expected ${id} to evolve at Lv.50`);
    assert.ok(evolved.evolutionPerk.length > 10, `Expected non-empty evolutionPerk for ${id}`);
  }

  assert.equal(getSkillLevelUpgradeCost(1), 420);
  assert.ok(getSkillLevelUpgradeCost(50) > getSkillLevelUpgradeCost(1));
  assert.equal(normalizeSaveData({ skillLevel: 50 }).skillLevel, 50);
  assert.equal(normalizeSaveData({ skillLevel: -5 }).skillLevel, 1);
});

