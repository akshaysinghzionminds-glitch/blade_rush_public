export type QuestPeriod = 'daily' | 'weekly' | 'monthly';

export type QuestMetric =
  | 'kills'
  | 'bossKills'
  | 'blitzKills'
  | 'pvpKills'
  | 'wavesCleared'
  | 'cratesOpened'
  | 'skillsRolled'
  | 'abilitiesUsed'
  | 'doubleJumps'
  | 'slides'
  | 'questsClaimed';

export interface PlayerStats {
  totalKills: number;
  bossKills: number;
  blitzKills: number;
  pvpKills: number;
  wavesCleared: number;
  highestWave: number;
  cratesOpened: number;
  skillsRolled: number;
  doubleJumps: number;
  slides: number;
  abilitiesUsed: number;
  questsClaimed: number;
  totalCoinsEarned: number;
}

export interface QuestBucket {
  periodKey: string;
  progress: Partial<Record<QuestMetric, number>>;
  claimed: string[];
}

export interface QuestSaveState {
  daily: QuestBucket;
  weekly: QuestBucket;
  monthly: QuestBucket;
}

export interface QuestReward {
  coins: number;
  crates: number[];
  medkits?: number;
  skillLevels?: number;
}

export interface QuestDef {
  id: string;
  period: QuestPeriod;
  title: string;
  description: string;
  metric: QuestMetric;
  target: number;
  reward: QuestReward;
}

export interface QuestProgressView {
  def: QuestDef;
  current: number;
  completed: boolean;
  claimed: boolean;
  claimable: boolean;
}

export type TitleTier = 'common' | 'rare' | 'epic' | 'legendary' | 'mythic' | 'divine';

export const TITLE_TIER_ORDER: readonly TitleTier[] = [
  'common',
  'rare',
  'epic',
  'legendary',
  'mythic',
  'divine',
] as const;

export const TITLE_TIER_META: Record<
  TitleTier,
  { label: string; color: string; bg: string; border: string }
> = {
  common: {
    label: 'Common',
    color: '#cbd5e1',
    bg: 'rgba(148, 163, 184, 0.14)',
    border: 'rgba(203, 213, 225, 0.35)',
  },
  rare: {
    label: 'Rare',
    color: '#60a5fa',
    bg: 'rgba(59, 130, 246, 0.16)',
    border: 'rgba(96, 165, 250, 0.45)',
  },
  epic: {
    label: 'Epic',
    color: '#c084fc',
    bg: 'rgba(168, 85, 247, 0.18)',
    border: 'rgba(192, 132, 252, 0.5)',
  },
  legendary: {
    label: 'Legendary',
    color: '#fbbf24',
    bg: 'rgba(245, 158, 11, 0.18)',
    border: 'rgba(251, 191, 36, 0.55)',
  },
  mythic: {
    label: 'Mythic',
    color: '#fb7185',
    bg: 'rgba(244, 63, 94, 0.2)',
    border: 'rgba(251, 113, 133, 0.6)',
  },
  divine: {
    label: 'Divine',
    color: '#fde047',
    bg: 'rgba(250, 204, 21, 0.22)',
    border: 'rgba(253, 224, 71, 0.85)',
  },
};

export interface ProgressionEvalContext {
  coins: number;
  armorLevel: number;
  damageLevel: number;
  gunLevel: number;
  skillLevel: number;
  bestDuelStreak: number;
  uniqueSkinsOwned: number;
  totalKnivesOwned: number;
  ownedAbilitiesCount: number;
  ownedCharactersCount: number;
  platinumEmperor: boolean;
  ownedBadges: BadgeId[];
  stats: PlayerStats;
}

export type TitleRequirementKey =
  | 'totalKills'
  | 'bossKills'
  | 'blitzKills'
  | 'pvpKills'
  | 'wavesCleared'
  | 'highestWave'
  | 'cratesOpened'
  | 'skillsRolled'
  | 'doubleJumps'
  | 'slides'
  | 'abilitiesUsed'
  | 'questsClaimed'
  | 'totalCoinsEarned'
  | 'coins'
  | 'armorLevel'
  | 'damageLevel'
  | 'gunLevel'
  | 'skillLevel'
  | 'bestDuelStreak'
  | 'uniqueSkinsOwned'
  | 'totalKnivesOwned'
  | 'ownedAbilitiesCount'
  | 'ownedCharactersCount';

export interface TitleRequirement {
  key: TitleRequirementKey;
  target: number;
  label: string;
}

export interface TitleDef {
  id: string;
  name: string;
  tier: TitleTier;
  description: string;
  requirements: TitleRequirement[];
}

export type BadgeId =
  | 'iron_vanguard'
  | 'crimson_duelist'
  | 'void_collector'
  | 'astral_titan'
  | 'platinum_emperor'
  | 'celestial_omnipotent';

export interface BadgeDef {
  id: BadgeId;
  name: string;
  accent: string;
  border: string;
  cost: number;
  coinMult: number;
  damageMult: number;
  armorMult: number;
  luckBoost: boolean;
  grantsAdminPct: number;
  requiresPlatinumEmperor?: boolean;
  requiresAllDivineTitles?: boolean;
  perks: string[];
  requirements: TitleRequirement[];
}

export function defaultPlayerStats(): PlayerStats {
  return {
    totalKills: 0,
    bossKills: 0,
    blitzKills: 0,
    pvpKills: 0,
    wavesCleared: 0,
    highestWave: 0,
    cratesOpened: 0,
    skillsRolled: 0,
    doubleJumps: 0,
    slides: 0,
    abilitiesUsed: 0,
    questsClaimed: 0,
    totalCoinsEarned: 0,
  };
}

export function normalizePlayerStats(raw: unknown): PlayerStats {
  const base = defaultPlayerStats();
  if (!raw || typeof raw !== 'object') return base;
  const d = raw as Record<string, unknown>;
  const clampInt = (v: unknown, max = 1_000_000_000_000) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(0, Math.min(max, Math.floor(n))) : 0;
  };
  return {
    totalKills: clampInt(d.totalKills),
    bossKills: clampInt(d.bossKills),
    blitzKills: clampInt(d.blitzKills),
    pvpKills: clampInt(d.pvpKills),
    wavesCleared: clampInt(d.wavesCleared),
    highestWave: clampInt(d.highestWave, 10_000_000),
    cratesOpened: clampInt(d.cratesOpened),
    skillsRolled: clampInt(d.skillsRolled),
    doubleJumps: clampInt(d.doubleJumps),
    slides: clampInt(d.slides),
    abilitiesUsed: clampInt(d.abilitiesUsed),
    questsClaimed: clampInt(d.questsClaimed),
    totalCoinsEarned: clampInt(d.totalCoinsEarned, 900_000_000_000_000),
  };
}

export function getQuestPeriodKey(period: QuestPeriod, now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  if (period === 'daily') return `${y}-${m}-${d}`;
  if (period === 'monthly') return `${y}-${m}`;

  // ISO week (UTC)
  const utc = new Date(Date.UTC(y, now.getUTCMonth(), now.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utc.getTime() - yearStart.getTime()) / 86_400_000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getQuestResetLabel(period: QuestPeriod, now: Date = new Date()): string {
  let targetMs: number;
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  const d = now.getUTCDate();
  if (period === 'daily') {
    targetMs = Date.UTC(y, m, d + 1);
  } else if (period === 'monthly') {
    targetMs = Date.UTC(y, m + 1, 1);
  } else {
    const dayNum = now.getUTCDay() || 7;
    const daysLeft = 8 - dayNum;
    targetMs = Date.UTC(y, m, d + daysLeft);
  }
  const diffSec = Math.max(0, Math.floor((targetMs - now.getTime()) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  if (days > 0) return `Resets in ${days}d ${hours}h`;
  return `Resets in ${hours}h ${mins}m`;
}

export function defaultQuestBucket(period: QuestPeriod, now: Date = new Date()): QuestBucket {
  return {
    periodKey: getQuestPeriodKey(period, now),
    progress: {},
    claimed: [],
  };
}

export function defaultQuestSave(now: Date = new Date()): QuestSaveState {
  return {
    daily: defaultQuestBucket('daily', now),
    weekly: defaultQuestBucket('weekly', now),
    monthly: defaultQuestBucket('monthly', now),
  };
}

export const QUEST_DEFS: readonly QuestDef[] = [
  // Daily (6)
  {
    id: 'd_kills_15',
    period: 'daily',
    title: 'Warmup Blades',
    description: 'Eliminate 15 enemies in any mode',
    metric: 'kills',
    target: 15,
    reward: { coins: 2_000, crates: [0] },
  },
  {
    id: 'd_waves_2',
    period: 'daily',
    title: 'Line Holder',
    description: 'Clear 2 waves today',
    metric: 'wavesCleared',
    target: 2,
    reward: { coins: 3_500, crates: [1] },
  },
  {
    id: 'd_double_jump_10',
    period: 'daily',
    title: 'Air Dancer',
    description: 'Perform 10 double jumps',
    metric: 'doubleJumps',
    target: 10,
    reward: { coins: 1_500, crates: [], medkits: 1 },
  },
  {
    id: 'd_slides_15',
    period: 'daily',
    title: 'Low Profile',
    description: 'Slide 15 times during combat',
    metric: 'slides',
    target: 15,
    reward: { coins: 1_800, crates: [0] },
  },
  {
    id: 'd_crate_1',
    period: 'daily',
    title: 'Daily Unbox',
    description: 'Open 1 crate today',
    metric: 'cratesOpened',
    target: 1,
    reward: { coins: 2_500, crates: [0] },
  },
  {
    id: 'd_skill_5',
    period: 'daily',
    title: 'Ability Surge',
    description: 'Activate your equipped skill 5 times',
    metric: 'abilitiesUsed',
    target: 5,
    reward: { coins: 3_000, crates: [1] },
  },

  // Weekly (6)
  {
    id: 'w_kills_200',
    period: 'weekly',
    title: 'Weekly Reaper',
    description: 'Eliminate 200 enemies this week',
    metric: 'kills',
    target: 200,
    reward: { coins: 40_000, crates: [2], skillLevels: 1 },
  },
  {
    id: 'w_waves_15',
    period: 'weekly',
    title: 'Stronghold Sentinel',
    description: 'Clear 15 waves this week',
    metric: 'wavesCleared',
    target: 15,
    reward: { coins: 65_000, crates: [2, 1], medkits: 2 },
  },
  {
    id: 'w_boss_5',
    period: 'weekly',
    title: 'Boss Breaker',
    description: 'Eliminate 5 enemies in Boss Rush',
    metric: 'bossKills',
    target: 5,
    reward: { coins: 85_000, crates: [2] },
  },
  {
    id: 'w_pvp_10',
    period: 'weekly',
    title: 'Arena Challenger',
    description: 'Score 10 kills in 10m PvP',
    metric: 'pvpKills',
    target: 10,
    reward: { coins: 120_000, crates: [3] },
  },
  {
    id: 'w_crates_10',
    period: 'weekly',
    title: 'Vault Hunter',
    description: 'Open 10 crates this week',
    metric: 'cratesOpened',
    target: 10,
    reward: { coins: 50_000, crates: [2] },
  },
  {
    id: 'w_skills_5',
    period: 'weekly',
    title: 'Skill Seeker',
    description: 'Roll 5 skills this week',
    metric: 'skillsRolled',
    target: 5,
    reward: { coins: 75_000, crates: [2], skillLevels: 2 },
  },

  // Monthly (6)
  {
    id: 'm_kills_1500',
    period: 'monthly',
    title: 'Monthly Warlord',
    description: 'Eliminate 1,500 enemies this month',
    metric: 'kills',
    target: 1_500,
    reward: { coins: 600_000, crates: [3, 3], skillLevels: 3 },
  },
  {
    id: 'm_waves_75',
    period: 'monthly',
    title: 'City Guardian',
    description: 'Clear 75 waves this month',
    metric: 'wavesCleared',
    target: 75,
    reward: { coins: 900_000, crates: [3, 2], skillLevels: 3 },
  },
  {
    id: 'm_boss_30',
    period: 'monthly',
    title: 'Giant Slayer',
    description: 'Eliminate 30 Boss Rush targets this month',
    metric: 'bossKills',
    target: 30,
    reward: { coins: 1_250_000, crates: [4] },
  },
  {
    id: 'm_pvp_50',
    period: 'monthly',
    title: 'Monthly Champion',
    description: 'Score 50 PvP kills this month',
    metric: 'pvpKills',
    target: 50,
    reward: { coins: 1_500_000, crates: [4], skillLevels: 4 },
  },
  {
    id: 'm_crates_40',
    period: 'monthly',
    title: 'Treasure Sovereign',
    description: 'Open 40 crates this month',
    metric: 'cratesOpened',
    target: 40,
    reward: { coins: 750_000, crates: [3, 3] },
  },
  {
    id: 'm_quests_25',
    period: 'monthly',
    title: 'Dedicated Champion',
    description: 'Claim 25 Daily or Weekly quests this month',
    metric: 'questsClaimed',
    target: 25,
    reward: { coins: 2_000_000, crates: [4, 3], skillLevels: 5 },
  },
] as const;

const VALID_METRICS = new Set<string>([
  'kills',
  'bossKills',
  'blitzKills',
  'pvpKills',
  'wavesCleared',
  'cratesOpened',
  'skillsRolled',
  'abilitiesUsed',
  'doubleJumps',
  'slides',
  'questsClaimed',
]);

const VALID_QUEST_IDS = new Set<string>(QUEST_DEFS.map((q) => q.id));

function normalizeQuestBucket(raw: unknown, period: QuestPeriod, now: Date): QuestBucket {
  const currentKey = getQuestPeriodKey(period, now);
  if (!raw || typeof raw !== 'object') return defaultQuestBucket(period, now);
  const d = raw as Record<string, unknown>;
  if (d.periodKey !== currentKey) {
    return defaultQuestBucket(period, now);
  }
  const progress: Partial<Record<QuestMetric, number>> = {};
  if (d.progress && typeof d.progress === 'object') {
    for (const [k, v] of Object.entries(d.progress as Record<string, unknown>)) {
      if (VALID_METRICS.has(k)) {
        const n = Number(v);
        if (Number.isFinite(n) && n > 0) {
          progress[k as QuestMetric] = Math.min(1_000_000_000, Math.floor(n));
        }
      }
    }
  }
  const claimed = Array.isArray(d.claimed)
    ? d.claimed
        .map(String)
        .filter((id, idx, arr) => VALID_QUEST_IDS.has(id) && arr.indexOf(id) === idx)
    : [];
  return {
    periodKey: currentKey,
    progress,
    claimed,
  };
}

export function normalizeQuestSave(raw: unknown, now: Date = new Date()): QuestSaveState {
  if (!raw || typeof raw !== 'object') return defaultQuestSave(now);
  const d = raw as Record<string, unknown>;
  return {
    daily: normalizeQuestBucket(d.daily, 'daily', now),
    weekly: normalizeQuestBucket(d.weekly, 'weekly', now),
    monthly: normalizeQuestBucket(d.monthly, 'monthly', now),
  };
}

export function syncQuestPeriods(quests: QuestSaveState, now: Date = new Date()): QuestSaveState {
  return {
    daily:
      quests.daily.periodKey === getQuestPeriodKey('daily', now)
        ? quests.daily
        : defaultQuestBucket('daily', now),
    weekly:
      quests.weekly.periodKey === getQuestPeriodKey('weekly', now)
        ? quests.weekly
        : defaultQuestBucket('weekly', now),
    monthly:
      quests.monthly.periodKey === getQuestPeriodKey('monthly', now)
        ? quests.monthly
        : defaultQuestBucket('monthly', now),
  };
}

export function recordQuestProgress(
  quests: QuestSaveState,
  metric: QuestMetric,
  amount = 1,
  now: Date = new Date()
): void {
  const inc = Math.max(0, Math.floor(amount));
  if (inc <= 0) return;
  const synced = syncQuestPeriods(quests, now);
  quests.daily = synced.daily;
  quests.weekly = synced.weekly;
  quests.monthly = synced.monthly;

  for (const period of ['daily', 'weekly', 'monthly'] as const) {
    const bucket = quests[period];
    bucket.progress[metric] = Math.min(
      1_000_000_000,
      (bucket.progress[metric] ?? 0) + inc
    );
  }
}

export function getQuestProgressList(
  quests: QuestSaveState,
  period: QuestPeriod,
  now: Date = new Date()
): QuestProgressView[] {
  const synced = syncQuestPeriods(quests, now);
  const bucket = synced[period];
  return QUEST_DEFS.filter((q) => q.period === period).map((def) => {
    const current = Math.min(def.target, bucket.progress[def.metric] ?? 0);
    const completed = (bucket.progress[def.metric] ?? 0) >= def.target;
    const claimed = bucket.claimed.includes(def.id);
    return {
      def,
      current,
      completed,
      claimed,
      claimable: completed && !claimed,
    };
  });
}

export function countClaimableQuests(quests: QuestSaveState, now: Date = new Date()): number {
  let count = 0;
  for (const period of ['daily', 'weekly', 'monthly'] as const) {
    for (const item of getQuestProgressList(quests, period, now)) {
      if (item.claimable) count += 1;
    }
  }
  return count;
}

// --- 100 Unique Titles (20 Common, 20 Rare, 20 Epic, 18 Legendary, 14 Mythic, 8 Divine) ---
export const TITLE_DEFS: readonly TitleDef[] = [
  // Common (20) — Easy starter goals
  { id: 'c_first_blood', name: 'First Blood', tier: 'common', description: 'Score your very first kill', requirements: [{ key: 'totalKills', target: 1, label: '1 Kill' }] },
  { id: 'c_rookie_blade', name: 'Rookie Blade', tier: 'common', description: 'Eliminate 5 enemies', requirements: [{ key: 'totalKills', target: 5, label: '5 Kills' }] },
  { id: 'c_street_fighter', name: 'Street Fighter', tier: 'common', description: 'Eliminate 15 enemies', requirements: [{ key: 'totalKills', target: 15, label: '15 Kills' }] },
  { id: 'c_city_scout', name: 'City Scout', tier: 'common', description: 'Eliminate 30 enemies', requirements: [{ key: 'totalKills', target: 30, label: '30 Kills' }] },
  { id: 'c_wave_rookie', name: 'Wave Rookie', tier: 'common', description: 'Reach Wave 1', requirements: [{ key: 'highestWave', target: 1, label: 'Wave 1' }] },
  { id: 'c_wave_runner', name: 'Wave Runner', tier: 'common', description: 'Clear 2 waves', requirements: [{ key: 'wavesCleared', target: 2, label: '2 Waves' }] },
  { id: 'c_double_hopper', name: 'Double Hopper', tier: 'common', description: 'Use double jump 3 times', requirements: [{ key: 'doubleJumps', target: 3, label: '3 Double Jumps' }] },
  { id: 'c_cloud_stepper', name: 'Cloud Stepper', tier: 'common', description: 'Use double jump 10 times', requirements: [{ key: 'doubleJumps', target: 10, label: '10 Double Jumps' }] },
  { id: 'c_turf_slider', name: 'Turf Slider', tier: 'common', description: 'Slide 5 times', requirements: [{ key: 'slides', target: 5, label: '5 Slides' }] },
  { id: 'c_drift_runner', name: 'Drift Runner', tier: 'common', description: 'Slide 15 times', requirements: [{ key: 'slides', target: 15, label: '15 Slides' }] },
  { id: 'c_box_breaker', name: 'Box Breaker', tier: 'common', description: 'Open your first crate', requirements: [{ key: 'cratesOpened', target: 1, label: '1 Crate' }] },
  { id: 'c_crate_curious', name: 'Crate Curious', tier: 'common', description: 'Open 3 crates', requirements: [{ key: 'cratesOpened', target: 3, label: '3 Crates' }] },
  { id: 'c_skill_spark', name: 'Skill Spark', tier: 'common', description: 'Use an ability 3 times', requirements: [{ key: 'abilitiesUsed', target: 3, label: '3 Skills Used' }] },
  { id: 'c_dice_beginner', name: 'Luck Seeker', tier: 'common', description: 'Roll 1 skill', requirements: [{ key: 'skillsRolled', target: 1, label: '1 Skill Roll' }] },
  { id: 'c_pocket_change', name: 'Pocket Change', tier: 'common', description: 'Earn 1,000 lifetime coins', requirements: [{ key: 'totalCoinsEarned', target: 1_000, label: '1K Coins Earned' }] },
  { id: 'c_coin_gatherer', name: 'Coin Gatherer', tier: 'common', description: 'Earn 5,000 lifetime coins', requirements: [{ key: 'totalCoinsEarned', target: 5_000, label: '5K Coins Earned' }] },
  { id: 'c_blade_collector', name: 'Blade Collector', tier: 'common', description: 'Own 2 knife skins', requirements: [{ key: 'uniqueSkinsOwned', target: 2, label: '2 Skins' }] },
  { id: 'c_fresh_armor', name: 'Padded Up', tier: 'common', description: 'Upgrade Armor to Lv.1', requirements: [{ key: 'armorLevel', target: 1, label: 'Armor Lv.1' }] },
  { id: 'c_sharp_edge', name: 'Sharp Edge', tier: 'common', description: 'Upgrade Damage to Lv.2', requirements: [{ key: 'damageLevel', target: 2, label: 'Damage Lv.2' }] },
  { id: 'c_task_starter', name: 'Task Starter', tier: 'common', description: 'Claim your first quest', requirements: [{ key: 'questsClaimed', target: 1, label: '1 Quest' }] },

  // Rare (20) — Early-to-mid progress
  { id: 'r_dagger_hunter', name: 'Dagger Hunter', tier: 'rare', description: 'Eliminate 75 enemies', requirements: [{ key: 'totalKills', target: 75, label: '75 Kills' }] },
  { id: 'r_shadow_slayer', name: 'Shadow Slayer', tier: 'rare', description: 'Eliminate 150 enemies', requirements: [{ key: 'totalKills', target: 150, label: '150 Kills' }] },
  { id: 'r_alley_veteran', name: 'Alley Veteran', tier: 'rare', description: 'Eliminate 300 enemies', requirements: [{ key: 'totalKills', target: 300, label: '300 Kills' }] },
  { id: 'r_wave_defender', name: 'Wave Defender', tier: 'rare', description: 'Reach Wave 5', requirements: [{ key: 'highestWave', target: 5, label: 'Wave 5' }] },
  { id: 'r_bastion_guard', name: 'Bastion Guard', tier: 'rare', description: 'Reach Wave 10', requirements: [{ key: 'highestWave', target: 10, label: 'Wave 10' }] },
  { id: 'r_wave_grinder', name: 'Wave Grinder', tier: 'rare', description: 'Clear 15 waves', requirements: [{ key: 'wavesCleared', target: 15, label: '15 Waves' }] },
  { id: 'r_boss_challenger', name: 'Boss Challenger', tier: 'rare', description: 'Defeat 3 Boss Rush targets', requirements: [{ key: 'bossKills', target: 3, label: '3 Boss Kills' }] },
  { id: 'r_blitz_sprinter', name: 'Blitz Sprinter', tier: 'rare', description: 'Get 25 Blitz kills', requirements: [{ key: 'blitzKills', target: 25, label: '25 Blitz Kills' }] },
  { id: 'r_pvp_contender', name: 'PvP Contender', tier: 'rare', description: 'Score 5 PvP kills', requirements: [{ key: 'pvpKills', target: 5, label: '5 PvP Kills' }] },
  { id: 'r_sky_acrobat', name: 'Sky Acrobat', tier: 'rare', description: 'Perform 50 double jumps', requirements: [{ key: 'doubleJumps', target: 50, label: '50 Double Jumps' }] },
  { id: 'r_slide_tactician', name: 'Slide Tactician', tier: 'rare', description: 'Slide 75 times', requirements: [{ key: 'slides', target: 75, label: '75 Slides' }] },
  { id: 'r_crate_fanatic', name: 'Crate Fanatic', tier: 'rare', description: 'Open 10 crates', requirements: [{ key: 'cratesOpened', target: 10, label: '10 Crates' }] },
  { id: 'r_skill_adept', name: 'Skill Adept', tier: 'rare', description: 'Use abilities 30 times', requirements: [{ key: 'abilitiesUsed', target: 30, label: '30 Skills Used' }] },
  { id: 'r_fate_roller', name: 'Fate Roller', tier: 'rare', description: 'Roll 5 skills', requirements: [{ key: 'skillsRolled', target: 5, label: '5 Skill Rolls' }] },
  { id: 'r_skin_enthusiast', name: 'Skin Enthusiast', tier: 'rare', description: 'Own 10 unique knife skins', requirements: [{ key: 'uniqueSkinsOwned', target: 10, label: '10 Skins' }] },
  { id: 'r_ability_collector', name: 'Ability Collector', tier: 'rare', description: 'Own 5 different skills', requirements: [{ key: 'ownedAbilitiesCount', target: 5, label: '5 Skills' }] },
  { id: 'r_turret_engineer', name: 'Turret Engineer', tier: 'rare', description: 'Upgrade Guns to Lv.5', requirements: [{ key: 'gunLevel', target: 5, label: 'Gun Lv.5' }] },
  { id: 'r_armored_knight', name: 'Armored Knight', tier: 'rare', description: 'Upgrade Armor to Lv.5', requirements: [{ key: 'armorLevel', target: 5, label: 'Armor Lv.5' }] },
  { id: 'r_hustler', name: 'Arena Hustler', tier: 'rare', description: 'Earn 50,000 lifetime coins', requirements: [{ key: 'totalCoinsEarned', target: 50_000, label: '50K Coins Earned' }] },
  { id: 'r_quest_regular', name: 'Quest Regular', tier: 'rare', description: 'Claim 5 quests', requirements: [{ key: 'questsClaimed', target: 5, label: '5 Quests' }] },

  // Epic (20) — Committed mid-game
  { id: 'e_blade_reaper', name: 'Blade Reaper', tier: 'epic', description: 'Eliminate 750 enemies', requirements: [{ key: 'totalKills', target: 750, label: '750 Kills' }] },
  { id: 'e_night_stalker', name: 'Night Stalker', tier: 'epic', description: 'Eliminate 1,500 enemies', requirements: [{ key: 'totalKills', target: 1_500, label: '1,500 Kills' }] },
  { id: 'e_crimson_storm', name: 'Crimson Storm', tier: 'epic', description: 'Reach a 20 kill streak', requirements: [{ key: 'bestDuelStreak', target: 20, label: '20 Streak' }] },
  { id: 'e_stronghold_captain', name: 'Stronghold Captain', tier: 'epic', description: 'Reach Wave 25', requirements: [{ key: 'highestWave', target: 25, label: 'Wave 25' }] },
  { id: 'e_steel_wall', name: 'Steel Wall', tier: 'epic', description: 'Reach Wave 40', requirements: [{ key: 'highestWave', target: 40, label: 'Wave 40' }] },
  { id: 'e_wave_vet', name: 'Wave Veteran', tier: 'epic', description: 'Clear 50 waves', requirements: [{ key: 'wavesCleared', target: 50, label: '50 Waves' }] },
  { id: 'e_boss_hunter', name: 'Boss Hunter', tier: 'epic', description: 'Defeat 25 Boss Rush targets', requirements: [{ key: 'bossKills', target: 25, label: '25 Boss Kills' }] },
  { id: 'e_blitz_phantom', name: 'Blitz Phantom', tier: 'epic', description: 'Get 150 Blitz kills', requirements: [{ key: 'blitzKills', target: 150, label: '150 Blitz Kills' }] },
  { id: 'e_pvp_gladiator', name: 'PvP Gladiator', tier: 'epic', description: 'Score 25 PvP kills', requirements: [{ key: 'pvpKills', target: 25, label: '25 PvP Kills' }] },
  { id: 'e_aerial_viper', name: 'Aerial Viper', tier: 'epic', description: 'Perform 200 double jumps', requirements: [{ key: 'doubleJumps', target: 200, label: '200 Double Jumps' }] },
  { id: 'e_shadow_glider', name: 'Shadow Glider', tier: 'epic', description: 'Slide 250 times', requirements: [{ key: 'slides', target: 250, label: '250 Slides' }] },
  { id: 'e_vault_raider', name: 'Vault Raider', tier: 'epic', description: 'Open 40 crates', requirements: [{ key: 'cratesOpened', target: 40, label: '40 Crates' }] },
  { id: 'e_skill_evoker', name: 'Skill Evoker', tier: 'epic', description: 'Reach Skill Mastery Lv.50 (First Evolution!)', requirements: [{ key: 'skillLevel', target: 50, label: 'Skill Lv.50' }] },
  { id: 'e_arcane_caster', name: 'Arcane Caster', tier: 'epic', description: 'Use abilities 150 times', requirements: [{ key: 'abilitiesUsed', target: 150, label: '150 Skills Used' }] },
  { id: 'e_skin_curator', name: 'Skin Curator', tier: 'epic', description: 'Own 25 unique knife skins', requirements: [{ key: 'uniqueSkinsOwned', target: 25, label: '25 Skins' }] },
  { id: 'e_skill_arsenal', name: 'Skill Arsenal', tier: 'epic', description: 'Own 12 different skills', requirements: [{ key: 'ownedAbilitiesCount', target: 12, label: '12 Skills' }] },
  { id: 'e_heavy_caliber', name: 'Heavy Caliber', tier: 'epic', description: 'Upgrade Damage to Lv.25', requirements: [{ key: 'damageLevel', target: 25, label: 'Damage Lv.25' }] },
  { id: 'e_bastion_armor', name: 'Bastion Armor', tier: 'epic', description: 'Upgrade Armor to Lv.25', requirements: [{ key: 'armorLevel', target: 25, label: 'Armor Lv.25' }] },
  { id: 'e_millionaire', name: 'Millionaire', tier: 'epic', description: 'Earn 1,000,000 lifetime coins', requirements: [{ key: 'totalCoinsEarned', target: 1_000_000, label: '1M Coins Earned' }] },
  { id: 'e_quest_master', name: 'Quest Tracker', tier: 'epic', description: 'Claim 20 quests', requirements: [{ key: 'questsClaimed', target: 20, label: '20 Quests' }] },

  // Legendary (18) — Hard prestige tasks
  { id: 'l_phantom_butcher', name: 'Phantom Butcher', tier: 'legendary', description: 'Eliminate 5,000 enemies', requirements: [{ key: 'totalKills', target: 5_000, label: '5K Kills' }] },
  { id: 'l_war_machine', name: 'War Machine', tier: 'legendary', description: 'Eliminate 15,000 enemies', requirements: [{ key: 'totalKills', target: 15_000, label: '15K Kills' }] },
  { id: 'l_unstoppable', name: 'Unstoppable', tier: 'legendary', description: 'Reach a 75 kill streak', requirements: [{ key: 'bestDuelStreak', target: 75, label: '75 Streak' }] },
  { id: 'l_citadel_king', name: 'Citadel King', tier: 'legendary', description: 'Reach Wave 75', requirements: [{ key: 'highestWave', target: 75, label: 'Wave 75' }] },
  { id: 'l_century_survivor', name: 'Century Survivor', tier: 'legendary', description: 'Reach Wave 125', requirements: [{ key: 'highestWave', target: 125, label: 'Wave 125' }] },
  { id: 'l_wave_legend', name: 'Wave Legend', tier: 'legendary', description: 'Clear 200 waves', requirements: [{ key: 'wavesCleared', target: 200, label: '200 Waves' }] },
  { id: 'l_boss_executioner', name: 'Boss Executioner', tier: 'legendary', description: 'Defeat 100 Boss Rush targets', requirements: [{ key: 'bossKills', target: 100, label: '100 Boss Kills' }] },
  { id: 'l_blitz_emperor', name: 'Blitz Emperor', tier: 'legendary', description: 'Get 750 Blitz kills', requirements: [{ key: 'blitzKills', target: 750, label: '750 Blitz Kills' }] },
  { id: 'l_pvp_champion', name: 'PvP Champion', tier: 'legendary', description: 'Score 100 PvP kills', requirements: [{ key: 'pvpKills', target: 100, label: '100 PvP Kills' }] },
  { id: 'l_crate_baron', name: 'Crate Baron', tier: 'legendary', description: 'Open 150 crates', requirements: [{ key: 'cratesOpened', target: 150, label: '150 Crates' }] },
  { id: 'l_demon_tamer', name: 'Demon Tamer', tier: 'legendary', description: 'Reach Skill Mastery Lv.150', requirements: [{ key: 'skillLevel', target: 150, label: 'Skill Lv.150' }] },
  { id: 'l_skill_tempest', name: 'Skill Tempest', tier: 'legendary', description: 'Use abilities 600 times', requirements: [{ key: 'abilitiesUsed', target: 600, label: '600 Skills Used' }] },
  { id: 'l_master_collector', name: 'Master Collector', tier: 'legendary', description: 'Own 50 unique knife skins', requirements: [{ key: 'uniqueSkinsOwned', target: 50, label: '50 Skins' }] },
  { id: 'l_power_broker', name: 'Power Broker', tier: 'legendary', description: 'Own 22 different skills', requirements: [{ key: 'ownedAbilitiesCount', target: 22, label: '22 Skills' }] },
  { id: 'l_hero_commander', name: 'Hero Commander', tier: 'legendary', description: 'Unlock 10 different heroes', requirements: [{ key: 'ownedCharactersCount', target: 10, label: '10 Heroes' }] },
  { id: 'l_iron_forged', name: 'Iron Forged', tier: 'legendary', description: 'Reach Damage & Armor Lv.100', requirements: [{ key: 'damageLevel', target: 100, label: 'Damage Lv.100' }, { key: 'armorLevel', target: 100, label: 'Armor Lv.100' }] },
  { id: 'l_hundred_million', name: 'Golden Tycoon', tier: 'legendary', description: 'Earn 100M lifetime coins', requirements: [{ key: 'totalCoinsEarned', target: 100_000_000, label: '100M Coins Earned' }] },
  { id: 'l_quest_legend', name: 'Quest Legend', tier: 'legendary', description: 'Claim 50 quests', requirements: [{ key: 'questsClaimed', target: 50, label: '50 Quests' }] },

  // Mythic (14) — Brutal endgame mastery
  { id: 'm_annihilator', name: 'World Annihilator', tier: 'mythic', description: 'Eliminate 50,000 enemies', requirements: [{ key: 'totalKills', target: 50_000, label: '50K Kills' }] },
  { id: 'm_blood_sovereign', name: 'Blood Sovereign', tier: 'mythic', description: 'Eliminate 150,000 enemies', requirements: [{ key: 'totalKills', target: 150_000, label: '150K Kills' }] },
  { id: 'm_immortal_streak', name: 'Immortal Streak', tier: 'mythic', description: 'Reach a 250 kill streak', requirements: [{ key: 'bestDuelStreak', target: 250, label: '250 Streak' }] },
  { id: 'm_sky_citadel', name: 'Horizon Breaker', tier: 'mythic', description: 'Reach Wave 300', requirements: [{ key: 'highestWave', target: 300, label: 'Wave 300' }] },
  { id: 'm_eternal_defender', name: 'Eternal Defender', tier: 'mythic', description: 'Reach Wave 600', requirements: [{ key: 'highestWave', target: 600, label: 'Wave 600' }] },
  { id: 'm_boss_nemesis', name: 'Boss Nemesis', tier: 'mythic', description: 'Defeat 400 Boss Rush targets', requirements: [{ key: 'bossKills', target: 400, label: '400 Boss Kills' }] },
  { id: 'm_pvp_overlord', name: 'PvP Overlord', tier: 'mythic', description: 'Score 400 PvP kills', requirements: [{ key: 'pvpKills', target: 400, label: '400 PvP Kills' }] },
  { id: 'm_blitz_god', name: 'Blitz Apex', tier: 'mythic', description: 'Get 3,000 Blitz kills', requirements: [{ key: 'blitzKills', target: 3_000, label: '3K Blitz Kills' }] },
  { id: 'm_mythic_unboxer', name: 'Mythic Unboxer', tier: 'mythic', description: 'Open 500 crates', requirements: [{ key: 'cratesOpened', target: 500, label: '500 Crates' }] },
  { id: 'm_grand_archon', name: 'Skill Archon', tier: 'mythic', description: 'Reach Skill Mastery Lv.500', requirements: [{ key: 'skillLevel', target: 500, label: 'Skill Lv.500' }] },
  { id: 'm_armory_god', name: 'Armory Deity', tier: 'mythic', description: 'Own 75 unique knife skins', requirements: [{ key: 'uniqueSkinsOwned', target: 75, label: '75 Skins' }] },
  { id: 'm_all_skills', name: 'Master of All Arts', tier: 'mythic', description: 'Own all 30 evolving skills', requirements: [{ key: 'ownedAbilitiesCount', target: 30, label: '30 Skills' }] },
  { id: 'm_billionaire', name: 'Billionaire Blade', tier: 'mythic', description: 'Earn 1B lifetime coins', requirements: [{ key: 'totalCoinsEarned', target: 1_000_000_000, label: '1B Coins Earned' }] },
  { id: 'm_quest_paragon', name: 'Quest Paragon', tier: 'mythic', description: 'Claim 120 quests', requirements: [{ key: 'questsClaimed', target: 120, label: '120 Quests' }] },

  // Divine (8) — Near-impossible endgame trials (ALL 8 + Platinum Emperor unlock Tester 25%!)
  { id: 'div_eternal_reaper', name: 'Eternal Reaper', tier: 'divine', description: 'Claim 500,000 total eliminations across all modes', requirements: [{ key: 'totalKills', target: 500_000, label: '500K Kills' }] },
  { id: 'div_abyss_conqueror', name: 'Abyss Conqueror', tier: 'divine', description: 'Survive and reach Wave 1,500', requirements: [{ key: 'highestWave', target: 1_500, label: 'Wave 1,500' }] },
  { id: 'div_pvp_sovereign', name: 'PvP Sovereign', tier: 'divine', description: 'Achieve 2,500 kills in multiplayer PvP', requirements: [{ key: 'pvpKills', target: 2_500, label: '2,500 PvP Kills' }] },
  { id: 'div_titan_slayer', name: 'Titan Slayer', tier: 'divine', description: 'Destroy 2,000 Boss Rush targets', requirements: [{ key: 'bossKills', target: 2_000, label: '2,000 Boss Kills' }] },
  { id: 'div_grand_collector', name: 'Grand Collector', tier: 'divine', description: 'Own 90+ unique knife skins and all 30 skills', requirements: [{ key: 'uniqueSkinsOwned', target: 90, label: '90 Skins' }, { key: 'ownedAbilitiesCount', target: 30, label: '30 Skills' }] },
  { id: 'div_crate_monarch', name: 'Crate Monarch', tier: 'divine', description: 'Open 2,000 crates', requirements: [{ key: 'cratesOpened', target: 2_000, label: '2,000 Crates' }] },
  { id: 'div_ascendant_master', name: 'Ascendant Master', tier: 'divine', description: 'Reach Skill Lv.2,500 and Damage Lv.2,500', requirements: [{ key: 'skillLevel', target: 2_500, label: 'Skill Lv.2,500' }, { key: 'damageLevel', target: 2_500, label: 'Damage Lv.2,500' }] },
  { id: 'div_quest_immortal', name: 'Quest Immortal', tier: 'divine', description: 'Claim 250 quests and earn 50B lifetime coins', requirements: [{ key: 'questsClaimed', target: 250, label: '250 Quests' }, { key: 'totalCoinsEarned', target: 50_000_000_000, label: '50B Coins Earned' }] },
] as const;

export const DIVINE_TITLE_IDS: readonly string[] = TITLE_DEFS.filter((t) => t.tier === 'divine').map(
  (t) => t.id
);

const VALID_TITLE_IDS = new Set<string>(TITLE_DEFS.map((t) => t.id));

export const BADGE_DEFS: readonly BadgeDef[] = [
  {
    id: 'iron_vanguard',
    name: 'Iron Vanguard',
    accent: '#cbd5e1',
    border: 'rgba(203, 213, 225, 0.5)',
    cost: 50_000,
    coinMult: 1.25,
    damageMult: 1.1,
    armorMult: 1.0,
    luckBoost: false,
    grantsAdminPct: 0,
    perks: ['1.25× Coin Multiplier', '+10% Knife & Storm Damage'],
    requirements: [
      { key: 'totalKills', target: 100, label: '100 Total Kills' },
      { key: 'highestWave', target: 5, label: 'Reach Wave 5' },
    ],
  },
  {
    id: 'crimson_duelist',
    name: 'Crimson Duelist',
    accent: '#f87171',
    border: 'rgba(248, 113, 113, 0.55)',
    cost: 2_500_000,
    coinMult: 1.5,
    damageMult: 1.15,
    armorMult: 1.0,
    luckBoost: false,
    grantsAdminPct: 0,
    perks: ['1.5× Coin Multiplier', '+15% Knife & Storm Damage'],
    requirements: [
      { key: 'pvpKills', target: 25, label: '25 PvP Kills' },
      { key: 'bossKills', target: 10, label: '10 Boss Kills' },
    ],
  },
  {
    id: 'void_collector',
    name: 'Void Collector',
    accent: '#c084fc',
    border: 'rgba(192, 132, 252, 0.6)',
    cost: 50_000_000,
    coinMult: 2.0,
    damageMult: 1.0,
    armorMult: 1.0,
    luckBoost: true,
    grantsAdminPct: 0,
    perks: ['2× Coin Multiplier', 'Boosted Luck & Crate Drops'],
    requirements: [
      { key: 'uniqueSkinsOwned', target: 25, label: '25 Knife Skins' },
      { key: 'ownedAbilitiesCount', target: 10, label: '10 Skills Owned' },
      { key: 'cratesOpened', target: 25, label: '25 Crates Opened' },
    ],
  },
  {
    id: 'astral_titan',
    name: 'Astral Titan',
    accent: '#38bdf8',
    border: 'rgba(56, 189, 248, 0.6)',
    cost: 500_000_000,
    coinMult: 3.0,
    damageMult: 1.2,
    armorMult: 1.25,
    luckBoost: false,
    grantsAdminPct: 0,
    perks: ['3× Coin Multiplier', '+20% Damage · +25% Max Armor'],
    requirements: [
      { key: 'highestWave', target: 100, label: 'Reach Wave 100' },
      { key: 'bossKills', target: 250, label: '250 Boss Kills' },
      { key: 'armorLevel', target: 100, label: 'Armor Lv.100' },
    ],
  },
  {
    id: 'platinum_emperor',
    name: 'Platinum Emperor',
    accent: '#e2e8f0',
    border: 'rgba(226, 232, 240, 0.8)',
    cost: 5_000_000_000,
    coinMult: 5.0,
    damageMult: 1.0,
    armorMult: 1.0,
    luckBoost: true,
    grantsAdminPct: 15,
    perks: [
      '5× Coin Multiplier',
      'Emperor Luck & 24% Crate Drops',
      '15% Admin (Coins/Repair) · Tester (25%) with ALL 8 Divine Titles',
    ],
    requirements: [
      { key: 'totalKills', target: 2_500, label: '2,500 Total Kills' },
      { key: 'highestWave', target: 50, label: 'Reach Wave 50' },
      { key: 'cratesOpened', target: 100, label: '100 Crates Opened' },
      { key: 'skillLevel', target: 50, label: 'Skill Lv.50' },
    ],
  },
  {
    id: 'celestial_omnipotent',
    name: 'Celestial Omnipotent',
    accent: '#fde047',
    border: 'rgba(253, 224, 71, 0.9)',
    cost: 25_000_000_000,
    coinMult: 8.0,
    damageMult: 1.5,
    armorMult: 1.5,
    luckBoost: true,
    grantsAdminPct: 25,
    requiresPlatinumEmperor: true,
    requiresAllDivineTitles: true,
    perks: [
      '8× Coin Multiplier',
      '+50% Damage & +50% Max Armor',
      'Tester (25%) Power (Coins, Crates, Repair)',
    ],
    requirements: [
      { key: 'questsClaimed', target: 100, label: '100 Quests Claimed' },
    ],
  },
] as const;

const VALID_BADGE_IDS = new Set<string>(BADGE_DEFS.map((b) => b.id));

export function normalizeOwnedBadges(raw: unknown, platinumEmperorFlag: boolean): BadgeId[] {
  const out = new Set<BadgeId>();
  if (Array.isArray(raw)) {
    for (const item of raw) {
      if (typeof item === 'string' && VALID_BADGE_IDS.has(item)) {
        out.add(item as BadgeId);
      }
    }
  }
  if (platinumEmperorFlag) {
    out.add('platinum_emperor');
  }
  return Array.from(out);
}

export function normalizeUnlockedTitles(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out = new Set<string>();
  for (const item of raw) {
    if (typeof item === 'string' && VALID_TITLE_IDS.has(item)) {
      out.add(item);
    }
  }
  return Array.from(out);
}

export function readEvalMetric(key: TitleRequirementKey, ctx: ProgressionEvalContext): number {
  switch (key) {
    case 'totalKills': return ctx.stats.totalKills;
    case 'bossKills': return ctx.stats.bossKills;
    case 'blitzKills': return ctx.stats.blitzKills;
    case 'pvpKills': return ctx.stats.pvpKills;
    case 'wavesCleared': return ctx.stats.wavesCleared;
    case 'highestWave': return ctx.stats.highestWave;
    case 'cratesOpened': return ctx.stats.cratesOpened;
    case 'skillsRolled': return ctx.stats.skillsRolled;
    case 'doubleJumps': return ctx.stats.doubleJumps;
    case 'slides': return ctx.stats.slides;
    case 'abilitiesUsed': return ctx.stats.abilitiesUsed;
    case 'questsClaimed': return ctx.stats.questsClaimed;
    case 'totalCoinsEarned': return ctx.stats.totalCoinsEarned;
    case 'coins': return ctx.coins;
    case 'armorLevel': return ctx.armorLevel;
    case 'damageLevel': return ctx.damageLevel;
    case 'gunLevel': return ctx.gunLevel;
    case 'skillLevel': return ctx.skillLevel;
    case 'bestDuelStreak': return ctx.bestDuelStreak;
    case 'uniqueSkinsOwned': return ctx.uniqueSkinsOwned;
    case 'totalKnivesOwned': return ctx.totalKnivesOwned;
    case 'ownedAbilitiesCount': return ctx.ownedAbilitiesCount;
    case 'ownedCharactersCount': return ctx.ownedCharactersCount;
  }
}

export function evaluateTitleProgress(
  title: TitleDef,
  ctx: ProgressionEvalContext,
  unlockedSet?: Set<string>
): {
  unlocked: boolean;
  reqs: Array<{ label: string; current: number; target: number; met: boolean }>;
} {
  const reqs = title.requirements.map((r) => {
    const current = Math.min(r.target, readEvalMetric(r.key, ctx));
    return { label: r.label, current, target: r.target, met: readEvalMetric(r.key, ctx) >= r.target };
  });
  const allMet = reqs.every((r) => r.met);
  return {
    unlocked: allMet || Boolean(unlockedSet?.has(title.id)),
    reqs,
  };
}

export function getNewlyUnlockedTitles(
  alreadyUnlocked: string[],
  ctx: ProgressionEvalContext
): TitleDef[] {
  const set = new Set(alreadyUnlocked);
  const newly: TitleDef[] = [];
  for (const t of TITLE_DEFS) {
    if (set.has(t.id)) continue;
    if (evaluateTitleProgress(t, ctx).unlocked) {
      newly.push(t);
    }
  }
  return newly;
}

export function getDivineProgress(
  unlockedTitles: string[],
  ctx: ProgressionEvalContext,
  strict = false
): { unlocked: number; total: number; allUnlocked: boolean } {
  const set = strict ? undefined : new Set(unlockedTitles);
  let unlocked = 0;
  for (const id of DIVINE_TITLE_IDS) {
    const def = TITLE_DEFS.find((t) => t.id === id);
    if (def && evaluateTitleProgress(def, ctx, set).unlocked) {
      unlocked += 1;
    }
  }
  return {
    unlocked,
    total: DIVINE_TITLE_IDS.length,
    allUnlocked: unlocked >= DIVINE_TITLE_IDS.length,
  };
}

export function hasAllDivineTitles(
  unlockedTitles: string[],
  ctx: ProgressionEvalContext,
  strict = false
): boolean {
  return getDivineProgress(unlockedTitles, ctx, strict).allUnlocked;
}

export function getTitleById(id: string): TitleDef | null {
  if (!id) return null;
  return TITLE_DEFS.find((t) => t.id === id) ?? null;
}

export function getBadgeById(id: BadgeId): BadgeDef {
  return BADGE_DEFS.find((b) => b.id === id) ?? BADGE_DEFS[0];
}

export function getBadgeStatus(
  badge: BadgeDef,
  unlockedTitles: string[],
  ctx: ProgressionEvalContext
): {
  owned: boolean;
  canAfford: boolean;
  requirementsMet: boolean;
  reqs: Array<{ label: string; current: number; target: number; met: boolean }>;
} {
  const owned =
    ctx.ownedBadges.includes(badge.id) ||
    (badge.id === 'platinum_emperor' && ctx.platinumEmperor);
  const reqs = badge.requirements.map((r) => {
    const val = readEvalMetric(r.key, ctx);
    return { label: r.label, current: Math.min(r.target, val), target: r.target, met: val >= r.target };
  });
  if (badge.requiresPlatinumEmperor) {
    const hasPlat = ctx.platinumEmperor || ctx.ownedBadges.includes('platinum_emperor');
    reqs.push({
      label: 'Own Platinum Emperor Badge',
      current: hasPlat ? 1 : 0,
      target: 1,
      met: hasPlat,
    });
  }
  if (badge.requiresAllDivineTitles) {
    const div = getDivineProgress(unlockedTitles, ctx);
    reqs.push({
      label: `All ${div.total} Divine Titles`,
      current: div.unlocked,
      target: div.total,
      met: div.allUnlocked,
    });
  }
  return {
    owned,
    canAfford: ctx.coins >= badge.cost,
    requirementsMet: reqs.every((r) => r.met),
    reqs,
  };
}

export function getBadgeMultipliers(ownedBadges: BadgeId[], platinumEmperor = false): {
  coinMult: number;
  damageMult: number;
  armorMult: number;
  luckBoost: boolean;
} {
  let coinMult = platinumEmperor ? 5.0 : 1.0;
  let damageMult = 1.0;
  let armorMult = 1.0;
  let luckBoost = platinumEmperor;

  for (const id of ownedBadges) {
    const b = BADGE_DEFS.find((def) => def.id === id);
    if (!b) continue;
    coinMult = Math.max(coinMult, b.coinMult);
    damageMult = Math.max(damageMult, b.damageMult);
    armorMult = Math.max(armorMult, b.armorMult);
    if (b.luckBoost) luckBoost = true;
  }

  return { coinMult, damageMult, armorMult, luckBoost };
}
