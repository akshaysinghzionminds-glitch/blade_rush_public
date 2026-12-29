export interface DailyLoginState {
  streak: number;
  bestStreak: number;
  lastClaimDay: string;
  totalClaims: number;
}

export interface DailyLoginSkinReward {
  knifeType: number;
  skinIndex: number;
  duplicateBonusCoins: number;
}

export interface DailyLoginRewardDef {
  day: number; // 1..7
  label: string;
  coins: number;
  crates: number[]; // indices into RARITY_NAMES / CHEST_DEFS
  skin?: DailyLoginSkinReward;
}

export interface DailyLoginClaimResult {
  claimedDay: number; // 1..7
  newStreak: number;
  bestStreak: number;
  lastClaimDay: string;
  coinsGranted: number;
  streakBonusMult: number;
  dupSkinCoins: number;
  cratesGranted: number[];
  skinGranted: { knifeType: number; skinIndex: number; isNew: boolean } | null;
}

const UTC_DAY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * 7-day escalating consecutive login reward track.
 * Verified SKINS indices from gameData.ts (length 92):
 * - 37: Sakura Petal (Epic, rarity 2)
 * - 47: Rainbow Fade (Legendary, rarity 3)
 * - 91: Celestial Diamond (Mythic, rarity 4)
 */
export const DAILY_LOGIN_REWARDS: readonly DailyLoginRewardDef[] = [
  {
    day: 1,
    label: 'Starter Supply',
    coins: 25_000,
    crates: [0],
  },
  {
    day: 2,
    label: 'Scout Cache',
    coins: 50_000,
    crates: [1],
  },
  {
    day: 3,
    label: 'Sakura Blade',
    coins: 100_000,
    crates: [1],
    skin: { knifeType: 0, skinIndex: 37, duplicateBonusCoins: 150_000 },
  },
  {
    day: 4,
    label: 'Vanguard Crate',
    coins: 200_000,
    crates: [2],
  },
  {
    day: 5,
    label: 'Rainbow Fade',
    coins: 400_000,
    crates: [2, 2],
    skin: { knifeType: 1, skinIndex: 47, duplicateBonusCoins: 450_000 },
  },
  {
    day: 6,
    label: 'Royal Vault',
    coins: 750_000,
    crates: [3],
  },
  {
    day: 7,
    label: 'Celestial Grand',
    coins: 2_000_000,
    crates: [4],
    skin: { knifeType: 2, skinIndex: 91, duplicateBonusCoins: 1_500_000 },
  },
] as const;

export function defaultDailyLoginState(): DailyLoginState {
  return {
    streak: 0,
    bestStreak: 0,
    lastClaimDay: '',
    totalClaims: 0,
  };
}

export function normalizeDailyLoginState(raw: unknown): DailyLoginState {
  if (!raw || typeof raw !== 'object') return defaultDailyLoginState();
  const r = raw as Partial<DailyLoginState>;
  const streak = Math.max(0, Math.min(100_000, Math.floor(Number(r.streak) || 0)));
  const bestStreak = Math.max(streak, Math.min(100_000, Math.floor(Number(r.bestStreak) || 0)));
  const totalClaims = Math.max(0, Math.min(100_000, Math.floor(Number(r.totalClaims) || 0)));
  const lastClaimDay =
    typeof r.lastClaimDay === 'string' && UTC_DAY_REGEX.test(r.lastClaimDay)
      ? r.lastClaimDay
      : '';
  return { streak, bestStreak, lastClaimDay, totalClaims };
}

export function getUtcDayKey(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getUtcDayDiff(olderDay: string, newerDay: string): number {
  if (!UTC_DAY_REGEX.test(olderDay) || !UTC_DAY_REGEX.test(newerDay)) return 9999;
  const [ay, am, ad] = olderDay.split('-').map(Number);
  const [by, bm, bd] = newerDay.split('-').map(Number);
  const aMs = Date.UTC(ay, am - 1, ad);
  const bMs = Date.UTC(by, bm - 1, bd);
  return Math.round((bMs - aMs) / 86_400_000);
}

export function getNextUtcResetMs(now: Date = new Date()): number {
  const nextMidnight = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0, 0);
  return Math.max(0, nextMidnight - now.getTime());
}

/**
 * Loyalty bonus multiplier increases by +25% for each completed 7-day cycle (capped at 2.0x).
 */
export function getStreakBonusMult(streak: number): number {
  const completedCycles = Math.floor(Math.max(0, streak - 1) / 7);
  return Math.min(2.0, 1 + completedCycles * 0.25);
}

export function evaluateDailyLogin(
  rawState: DailyLoginState | undefined,
  now: Date = new Date()
): {
  state: DailyLoginState;
  todayKey: string;
  alreadyClaimedToday: boolean;
  canClaim: boolean;
  streakBroken: boolean;
  nextStreak: number;
  rewardDay: number; // 1..7 for the next (or currently claimed) day
  nextReward: DailyLoginRewardDef;
  streakBonusMult: number;
  projectedCoins: number;
  msUntilReset: number;
} {
  const state = normalizeDailyLoginState(rawState);
  const todayKey = getUtcDayKey(now);
  const msUntilReset = getNextUtcResetMs(now);

  if (state.lastClaimDay === todayKey) {
    const rewardDay = ((Math.max(1, state.streak) - 1) % 7) + 1;
    const nextReward = DAILY_LOGIN_REWARDS[rewardDay - 1];
    const streakBonusMult = getStreakBonusMult(state.streak);
    return {
      state,
      todayKey,
      alreadyClaimedToday: true,
      canClaim: false,
      streakBroken: false,
      nextStreak: state.streak,
      rewardDay,
      nextReward,
      streakBonusMult,
      projectedCoins: Math.round(nextReward.coins * streakBonusMult),
      msUntilReset,
    };
  }

  const diff = state.lastClaimDay ? getUtcDayDiff(state.lastClaimDay, todayKey) : 0;
  const isConsecutive = Boolean(state.lastClaimDay) && diff === 1;
  const streakBroken = Boolean(state.lastClaimDay) && diff > 1;
  const nextStreak = isConsecutive ? state.streak + 1 : 1;
  const rewardDay = ((nextStreak - 1) % 7) + 1;
  const nextReward = DAILY_LOGIN_REWARDS[rewardDay - 1];
  const streakBonusMult = getStreakBonusMult(nextStreak);

  return {
    state,
    todayKey,
    alreadyClaimedToday: false,
    canClaim: true,
    streakBroken,
    nextStreak,
    rewardDay,
    nextReward,
    streakBonusMult,
    projectedCoins: Math.round(nextReward.coins * streakBonusMult),
    msUntilReset,
  };
}
