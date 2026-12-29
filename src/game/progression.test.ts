import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultSave, normalizeSaveData } from './gameData';
import {
  BADGE_DEFS,
  DIVINE_TITLE_IDS,
  QUEST_DEFS,
  TITLE_DEFS,
  type ProgressionEvalContext,
  countClaimableQuests,
  defaultPlayerStats,
  defaultQuestSave,
  getBadgeMultipliers,
  getBadgeStatus,
  getDivineProgress,
  getQuestPeriodKey,
  getQuestProgressList,
  hasAllDivineTitles,
  recordQuestProgress,
  syncQuestPeriods,
} from './progression';

function baseCtx(overrides: Partial<ProgressionEvalContext> = {}): ProgressionEvalContext {
  return {
    coins: 0,
    armorLevel: 0,
    damageLevel: 1,
    gunLevel: 1,
    skillLevel: 1,
    bestDuelStreak: 0,
    uniqueSkinsOwned: 1,
    totalKnivesOwned: 1,
    ownedAbilitiesCount: 1,
    ownedCharactersCount: 1,
    platinumEmperor: false,
    ownedBadges: [],
    stats: defaultPlayerStats(),
    ...overrides,
  };
}

test('contains exactly 100 unique titles with expected tier distribution', () => {
  assert.equal(TITLE_DEFS.length, 100);
  const ids = new Set(TITLE_DEFS.map((t) => t.id));
  assert.equal(ids.size, 100);

  const counts = TITLE_DEFS.reduce<Record<string, number>>((acc, t) => {
    acc[t.tier] = (acc[t.tier] ?? 0) + 1;
    return acc;
  }, {});

  assert.equal(counts.common, 20);
  assert.equal(counts.rare, 20);
  assert.equal(counts.epic, 20);
  assert.equal(counts.legendary, 18);
  assert.equal(counts.mythic, 14);
  assert.equal(counts.divine, 8);
  assert.equal(DIVINE_TITLE_IDS.length, 8);
});

test('contains 18 quests (6 daily, 6 weekly, 6 monthly) and resets by UTC period', () => {
  assert.equal(QUEST_DEFS.length, 18);
  assert.equal(QUEST_DEFS.filter((q) => q.period === 'daily').length, 6);
  assert.equal(QUEST_DEFS.filter((q) => q.period === 'weekly').length, 6);
  assert.equal(QUEST_DEFS.filter((q) => q.period === 'monthly').length, 6);

  const day1 = new Date('2026-12-28T10:00:00.000Z');
  const day2 = new Date('2026-12-29T10:00:00.000Z');
  const quests = defaultQuestSave(day1);

  assert.notEqual(getQuestPeriodKey('daily', day1), getQuestPeriodKey('daily', day2));
  assert.equal(getQuestPeriodKey('monthly', day1), getQuestPeriodKey('monthly', day2));

  recordQuestProgress(quests, 'kills', 15, day1);
  const dailyList = getQuestProgressList(quests, 'daily', day1);
  const warmup = dailyList.find((q) => q.def.id === 'd_kills_15');
  assert.ok(warmup?.claimable);
  assert.equal(countClaimableQuests(quests, day1), 1);

  const rolled = syncQuestPeriods(quests, day2);
  assert.equal(countClaimableQuests(rolled, day2), 0);
  assert.equal(rolled.monthly.progress.kills, 15);
});

test('all 6 badges require both money and gameplay milestones', () => {
  assert.equal(BADGE_DEFS.length, 6);
  const richBeginner = baseCtx({ coins: 999_999_999_999 });

  for (const badge of BADGE_DEFS) {
    const status = getBadgeStatus(badge, [], richBeginner);
    assert.equal(status.canAfford, true);
    assert.equal(status.requirementsMet, false, `Badge ${badge.id} should require gameplay milestones`);
  }
});

test('strict Divine check requires real stats for all 8 Divine titles', () => {
  const forged = [...DIVINE_TITLE_IDS];
  const emptyCtx = baseCtx();

  assert.equal(hasAllDivineTitles(forged, emptyCtx, false), true);
  assert.equal(hasAllDivineTitles(forged, emptyCtx, true), false);

  const realDivineCtx = baseCtx({
    uniqueSkinsOwned: 92,
    ownedAbilitiesCount: 30,
    skillLevel: 2500,
    damageLevel: 2500,
    stats: {
      ...defaultPlayerStats(),
      totalKills: 500_000,
      highestWave: 1_500,
      pvpKills: 2_500,
      bossKills: 2_000,
      cratesOpened: 2_000,
      questsClaimed: 250,
      totalCoinsEarned: 50_000_000_000,
    },
  });

  const prog = getDivineProgress([], realDivineCtx, true);
  assert.equal(prog.unlocked, 8);
  assert.equal(prog.total, 8);
  assert.equal(prog.allUnlocked, true);
  assert.equal(hasAllDivineTitles([], realDivineCtx, true), true);
});

test('legacy save migration preserves platinumEmperor as owned badge and stacks multipliers', () => {
  const legacy = {
    ...defaultSave(),
    platinumEmperor: true,
    ownedBadges: undefined,
    stats: undefined,
    quests: undefined,
    unlockedTitles: undefined,
    equippedTitle: 'div_eternal_reaper',
  };
  const migrated = normalizeSaveData(legacy);
  assert.equal(migrated.platinumEmperor, true);
  assert.ok(migrated.ownedBadges.includes('platinum_emperor'));
  assert.equal(migrated.equippedTitle, '');
  assert.equal(migrated.stats.totalKills, 0);

  const mults = getBadgeMultipliers(['iron_vanguard', 'platinum_emperor'], true);
  assert.equal(mults.coinMult, 5.0);
  assert.equal(mults.damageMult, 1.1);
  assert.equal(mults.luckBoost, true);
});
