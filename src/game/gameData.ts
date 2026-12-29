import {
  type BadgeId,
  type PlayerStats,
  type QuestSaveState,
  defaultPlayerStats,
  defaultQuestSave,
  normalizeOwnedBadges,
  normalizePlayerStats,
  normalizeQuestSave,
  normalizeUnlockedTitles,
} from './progression';
import {
  DAILY_LOGIN_REWARDS,
  type DailyLoginClaimResult,
  type DailyLoginState,
  defaultDailyLoginState,
  evaluateDailyLogin,
  getStreakBonusMult,
  getUtcDayKey,
  normalizeDailyLoginState,
} from './dailyLogin';
import {
  defaultTurretBullets,
  defaultTurretSkins,
  normalizeTurretBullets,
  normalizeTurretSkins,
  type TurretBulletType,
} from './turretData';

export type DifficultyId = 'Normal' | 'Hard' | 'Impossible';
export type GameModeId = 'wave' | 'pvp' | 'blitz' | 'boss' | 'practice';

export const PVP_MATCH_DURATION_SEC = 600;
export const OWNER_USERNAME = 'OWNER';
export const OWNER_USERNAME_KEY = 'owner';
export const OWNER_EMAIL = 'abhiak67676@gmail.com';
export const PRIVATE_ROOM_COST = 10_000;
export const WORLDWIDE_ROOM_COST = 500_000;

export function normalizeUsernameKey(username: string): string {
  return username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
}

export interface GameModeDef {
  id: GameModeId;
  name: string;
  tagline: string;
  detail: string;
  accent: string;
  badge: string;
  internalDiff: DifficultyId;
  rewardMult: number;
}

export const GAME_MODE_ORDER: readonly GameModeId[] = ['wave', 'pvp', 'blitz', 'boss', 'practice'];

export const GAME_MODES: Record<GameModeId, GameModeDef> = {
  wave: {
    id: 'wave',
    name: 'Wave',
    tagline: 'Infinite scaling invasion',
    detail: 'Endless city waves · BR arena rises · turrets & crates',
    accent: '#f59e0b',
    badge: '∞ WAVES',
    internalDiff: 'Normal',
    rewardMult: 1.0,
  },
  pvp: {
    id: 'pvp',
    name: 'PvP 10m',
    tagline: '10-Minute Multiplayer Knife Deathmatch',
    detail: 'Stronghold Sky Arena · Real players · Most kills in 10:00 wins!',
    accent: '#38bdf8',
    badge: '10m PVP',
    internalDiff: 'Hard',
    rewardMult: 1.75,
  },
  blitz: {
    id: 'blitz',
    name: 'Blitz',
    tagline: 'Fast-paced chaos brawl',
    detail: '12 agile rivals hunting you · high-speed respawn chaos · 1.5× coins',
    accent: '#e879f9',
    badge: 'FAST CHAOS',
    internalDiff: 'Hard',
    rewardMult: 1.5,
  },
  boss: {
    id: 'boss',
    name: 'Boss Rush',
    tagline: 'Armored champion squads',
    detail: 'Heavy & elite bosses only · massive coin payouts',
    accent: '#ef4444',
    badge: '2.5× COINS',
    internalDiff: 'Impossible',
    rewardMult: 2.5,
  },
  practice: {
    id: 'practice',
    name: 'Practice',
    tagline: 'Aim training zone · running non-hostile bots',
    detail: '8 running bots never attack · practice aim, close stab & hold 100% 2× throw · no turrets',
    accent: '#22c55e',
    badge: 'AIM ZONE',
    internalDiff: 'Normal',
    rewardMult: 0,
  },
};

export type AbilityId =
  | 'blink'
  | 'flash'
  | 'frost'
  | 'smoke'
  | 'poison'
  | 'thunder'
  | 'heal'
  | 'asura'
  | 'cosmic'
  | 'windwalk'
  | 'ironwall'
  | 'shockwave'
  | 'bloodlust'
  | 'ricochet'
  | 'magnet'
  | 'berserk'
  | 'vortex'
  | 'phantom'
  | 'chain'
  | 'chrono_slow'
  | 'meteor'
  | 'overdrive'
  | 'crimson_scythe'
  | 'turret_overcharge'
  | 'phoenix'
  | 'void_rift'
  | 'dragon_breath'
  | 'celestial'
  | 'eclipse';
export type FaceKind = 'eyes' | 'visor' | 'glow_eyes';
export type AccessoryKind = 'none' | 'scarf' | 'cape' | 'crown' | 'halo' | 'arms';
export type CustomHeadKind =
  | 'spiky'
  | 'short'
  | 'shaggy'
  | 'bob'
  | 'cap'
  | 'hood'
  | 'horns'
  | 'headphones';

export type KnifePattern =
  | 'solid'
  | 'brushed'
  | 'damascus'
  | 'fade'
  | 'marble'
  | 'camo'
  | 'carbon'
  | 'web'
  | 'venom'
  | 'magma'
  | 'frost'
  | 'cosmic'
  | 'lightning'
  | 'digital'
  | 'tiger'
  | 'scales'
  | 'goldfiligree'
  | 'casehardened'
  | 'circuit'
  | 'sakura'
  | 'obsidian'
  | 'prismatic'
  | 'biohazard'
  | 'bloodmoon'
  | 'aurora';

export type KnifeFx =
  | 'none'
  | 'venom'
  | 'fire'
  | 'ice'
  | 'electric'
  | 'cosmic'
  | 'blood'
  | 'holy'
  | 'shadow'
  | 'sakura'
  | 'glitch'
  | 'plasma';

export interface DifficultyConfig {
  bots: number;
  speed: number;
  damage: number;
  cooldown: number;
  batch: number;
  interval: number;
  armorChance: number;
}

export interface KnifeType {
  name: string;
  speed: number;
  spin: number;
  gravity: number;
  damage: number;
  blade: [number, number, number];
  handle: number;
  silhouette: 'dagger' | 'push' | 'karambit' | 'butterfly' | 'throwing';
}

export interface KnifeSkin {
  name: string;
  rarity: number;
  color: string;
  secondary: string;
  accent: string;
  metal: number;
  rough: number;
  glow: number;
  pattern: KnifePattern;
  fx: KnifeFx;
  handleColor?: string;
  ringColor?: string;
  edgeColor?: string;
  clearcoat?: number;
  iridescence?: number;
}

export interface ChestDef {
  rarity: number;
  name: string;
  shortName: string;
  tagline: string;
  price: number;
  knifeOdds: readonly [number, number, number, number, number];
  accent: string;
  secondary: string;
  glow: string;
  border: string;
  bgFrom: string;
  bgTo: string;
  materialTag: string;
}

export interface PityState {
  epic: number;
  legendary: number;
  mythic: number;
  totalOpens: number;
}

export interface ChestDropResult {
  rarity: number;
  pityTriggered: 'none' | 'epic' | 'legendary' | 'mythic';
  effectiveOdds: [number, number, number, number, number];
  nextPity: PityState;
}

export interface AbilityDef {
  id: AbilityId;
  name: string;
  rarity: number;
  cooldown: number;
  desc: string;
}

export interface CharacterDef {
  name: string;
  rarity: number;
  skin: string;
  shirt: string;
  pants: string;
  face: FaceKind;
  faceColor: string;
  acc: AccessoryKind;
  accColor: string;
  glow: number;
  glowColor: string;
  customHead?: CustomHeadKind;
}

export interface InventoryEntry {
  type: number;
  skin: number;
}

export interface SaveData {
  coins: number;
  crates: number[];
  inventory: InventoryEntry[];
  equippedKnife: InventoryEntry;
  ownedAbilities: AbilityId[];
  equippedAbility: AbilityId | '';
  abilityUses: Partial<Record<AbilityId, number>>;
  ownedCharacters: string[];
  equippedCharacter: string;
  customCharacter?: CharacterDef;
  armorLevel: number;
  armorHp: number;
  damageLevel: number;
  gunLevel: number;
  skillLevel: number;
  medkits: number;
  bestDuelStreak: number;
  platinumEmperor: boolean;
  pity: PityState;
  stats: PlayerStats;
  quests: QuestSaveState;
  unlockedTitles: string[];
  equippedTitle: string;
  ownedBadges: BadgeId[];
  dailyLogin: DailyLoginState;
  turretSkins: number[];
  turretBulletTypes: TurretBulletType[];
}

export const SAVE_STORAGE_KEY = 'blade_arena_3d_save_v1';

export const RARITY_NAMES = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'] as const;

export const RARITY_COLORS = [
  '#d9d9d9', // Common
  '#4d99ff', // Rare
  '#b34dff', // Epic
  '#ffb31a', // Legendary
  '#ff3333', // Mythic
] as const;

export const RARITY_CHANCE = [64, 24.5, 9.5, 1.8, 0.2] as const;

export const PITY_LIMITS = {
  epic: 5,
  legendary: 15,
  mythicSoftStart: 450,
  mythic: 750,
} as const;

export const CHEST_DEFS: readonly ChestDef[] = [
  {
    rarity: 0,
    name: 'Supply Crate',
    shortName: 'Common',
    tagline: 'Banded pine crate with factory steel blades',
    price: 300,
    knifeOdds: [72, 21.8, 5.5, 0.6, 0.1],
    accent: '#cbd5e1',
    secondary: '#94a3b8',
    glow: 'rgba(203, 213, 225, 0.16)',
    border: 'rgba(203, 213, 225, 0.35)',
    bgFrom: '#2e261f',
    bgTo: '#1c1814',
    materialTag: 'Timber & Iron',
  },
  {
    rarity: 1,
    name: 'Tactical Case',
    shortName: 'Rare',
    tagline: 'Reinforced cobalt polymer field locker',
    price: 900,
    knifeOdds: [29, 53.7, 15, 2.0, 0.3],
    accent: '#60a5fa',
    secondary: '#2563eb',
    glow: 'rgba(59, 130, 246, 0.25)',
    border: 'rgba(96, 165, 250, 0.5)',
    bgFrom: '#172840',
    bgTo: '#0f172a',
    materialTag: 'Cobalt Alloy',
  },
  {
    rarity: 2,
    name: 'Arcane Vault',
    shortName: 'Epic',
    tagline: 'Runic amethyst chest with anodized steel',
    price: 2200,
    knifeOdds: [8, 30, 54.5, 6.5, 1.0],
    accent: '#c084fc',
    secondary: '#9333ea',
    glow: 'rgba(168, 85, 247, 0.32)',
    border: 'rgba(192, 132, 252, 0.6)',
    bgFrom: '#2c1642',
    bgTo: '#130c1f',
    materialTag: 'Amethyst Steel',
  },
  {
    rarity: 3,
    name: 'Gilded Strongbox',
    shortName: 'Legendary',
    tagline: 'Dragon-trimmed gold coffer with Fade & Doppler blades',
    price: 5500,
    knifeOdds: [0, 14, 57, 25, 4],
    accent: '#fbbf24',
    secondary: '#d97706',
    glow: 'rgba(251, 191, 36, 0.38)',
    border: 'rgba(251, 191, 36, 0.72)',
    bgFrom: '#3b280c',
    bgTo: '#191208',
    materialTag: '24K Forged Gold',
  },
  {
    rarity: 4,
    name: 'Mythic Relic Coffer',
    shortName: 'Mythic',
    tagline: 'Obsidian-crimson vault pulsing with toxic & cosmic FX',
    price: 14000,
    knifeOdds: [0, 0, 52, 36, 12],
    accent: '#ff4d4d',
    secondary: '#a3e635',
    glow: 'rgba(255, 51, 51, 0.45)',
    border: 'rgba(255, 77, 77, 0.85)',
    bgFrom: '#3a0e16',
    bgTo: '#14070d',
    materialTag: 'Obsidian Core',
  },
] as const;

/**
 * Refunds 70% of the price of the crate the player rolled the duplicate knife from.
 */
export function getDuplicateKnifeRefund(chestRarity: number): number {
  const chest = CHEST_DEFS[Math.max(0, Math.min(CHEST_DEFS.length - 1, chestRarity))] ?? CHEST_DEFS[0];
  return Math.round(chest.price * 0.7);
}

export function defaultPity(): PityState {
  return { epic: 0, legendary: 0, mythic: 0, totalOpens: 0 };
}

export function normalizePity(raw: unknown): PityState {
  if (!raw || typeof raw !== 'object') return defaultPity();
  const p = raw as Partial<PityState>;
  const clean = (v: unknown, max: number) =>
    Number.isFinite(Number(v)) ? Math.max(0, Math.min(max, Math.floor(Number(v)))) : 0;
  return {
    epic: clean(p.epic, PITY_LIMITS.epic),
    legendary: clean(p.legendary, PITY_LIMITS.legendary),
    mythic: clean(p.mythic, PITY_LIMITS.mythic),
    totalOpens: clean(p.totalOpens, 10_000_000),
  };
}

/**
 * Computes exact live drop probabilities for a given chest tier and pity state.
 * Guarantees sum === 100 and strictly honors hard & soft pity thresholds.
 */
export function getEffectiveChestOdds(
  chestRarity: number,
  pity: PityState,
  luckBoost = false
): [number, number, number, number, number] {
  const chest = CHEST_DEFS[Math.max(0, Math.min(CHEST_DEFS.length - 1, chestRarity))] ?? CHEST_DEFS[0];

  // Hard pity overrides
  if (pity.mythic >= PITY_LIMITS.mythic - 1) {
    return [0, 0, 0, 0, 100];
  }
  if (pity.legendary >= PITY_LIMITS.legendary - 1) {
    const leg = chest.knifeOdds[3];
    const myt = chest.knifeOdds[4] * (luckBoost ? 1.85 : 1);
    const sum = leg + myt;
    if (sum <= 0) return [0, 0, 0, 80, 20];
    const legPct = Math.round((leg / sum) * 1000) / 10;
    return [0, 0, 0, legPct, Math.round((100 - legPct) * 10) / 10];
  }

  const odds: [number, number, number, number, number] = [...chest.knifeOdds];

  // Platinum Emperor luck boost shifts weight toward Epic/Legendary/Mythic
  if (luckBoost) {
    const w0 = odds[0] * 0.62;
    const w1 = odds[1] * 0.8;
    const w2 = odds[2] * 1.45;
    const w3 = odds[3] * 2.2;
    const w4 = odds[4] * 3.5;
    const wSum = w0 + w1 + w2 + w3 + w4;
    if (wSum > 0) {
      odds[0] = (w0 / wSum) * 100;
      odds[1] = (w1 / wSum) * 100;
      odds[2] = (w2 / wSum) * 100;
      odds[3] = (w3 / wSum) * 100;
      odds[4] = (w4 / wSum) * 100;
    }
  }

  // Epic+ hard pity: redistribute lower rarities into Epic/Legendary/Mythic
  if (pity.epic >= PITY_LIMITS.epic - 1) {
    const lowSum = odds[0] + odds[1];
    odds[0] = 0;
    odds[1] = 0;
    if (lowSum > 0) {
      const highSum = odds[2] + odds[3] + odds[4];
      if (highSum > 0) {
        odds[2] += lowSum * (odds[2] / highSum);
        odds[3] += lowSum * (odds[3] / highSum);
        odds[4] += lowSum * (odds[4] / highSum);
      } else {
        odds[2] = 100;
      }
    }
  }

  // Mythic soft pity: +2.5% per pull from soft start shifted from lowest available tiers
  if (pity.mythic >= PITY_LIMITS.mythicSoftStart) {
    const extraSteps = pity.mythic - PITY_LIMITS.mythicSoftStart + 1;
    let boost = Math.min(100 - odds[4], extraSteps * 2.5);
    odds[4] += boost;
    for (let i = 0; i <= 3 && boost > 0; i++) {
      const take = Math.min(odds[i], boost);
      odds[i] -= take;
      boost -= take;
    }
  }

  // Round cleanly to 1 decimal while ensuring exact sum === 100
  const rounded: [number, number, number, number, number] = [
    Math.round(odds[0] * 10) / 10,
    Math.round(odds[1] * 10) / 10,
    Math.round(odds[2] * 10) / 10,
    Math.round(odds[3] * 10) / 10,
    Math.round(odds[4] * 10) / 10,
  ];
  const sum = rounded[0] + rounded[1] + rounded[2] + rounded[3] + rounded[4];
  const diff = Math.round((100 - sum) * 10) / 10;
  if (diff !== 0) {
    // Adjust the largest non-zero bucket to keep sum at exactly 100.0
    let maxIdx = 4;
    for (let i = 0; i < 5; i++) {
      if (rounded[i] > rounded[maxIdx]) maxIdx = i;
    }
    rounded[maxIdx] = Math.max(0, Math.round((rounded[maxIdx] + diff) * 10) / 10);
  }
  return rounded;
}

/**
 * Pure chest drop roller with deterministic RNG hook for unit tests.
 */
export function rollChestDrop(
  chestRarity: number,
  pity: PityState,
  rng: () => number = Math.random,
  luckBoost = false
): ChestDropResult {
  const effectiveOdds = getEffectiveChestOdds(chestRarity, pity, luckBoost);
  let pityTriggered: ChestDropResult['pityTriggered'] = 'none';
  if (pity.mythic >= PITY_LIMITS.mythic - 1) {
    pityTriggered = 'mythic';
  } else if (pity.legendary >= PITY_LIMITS.legendary - 1) {
    pityTriggered = 'legendary';
  } else if (pity.epic >= PITY_LIMITS.epic - 1) {
    pityTriggered = 'epic';
  }

  const r = Math.min(99.9999, Math.max(0, rng() * 100));
  let acc = 0;
  let picked = 4;
  for (let i = 0; i < 5; i++) {
    acc += effectiveOdds[i];
    if (r < acc) {
      picked = i;
      break;
    }
  }

  const nextPity: PityState = {
    epic: picked >= 2 ? 0 : pity.epic + 1,
    legendary: picked >= 3 ? 0 : pity.legendary + 1,
    mythic: picked >= 4 ? 0 : pity.mythic + 1,
    totalOpens: pity.totalOpens + 1,
  };

  return {
    rarity: picked,
    pityTriggered,
    effectiveOdds,
    nextPity,
  };
}

export const KILL_REWARD = 100;
export const CRATE_DROP_CHANCE = 0.08;
export const PLATINUM_EMPEROR_COST = 5_000_000_000;
export const PLATINUM_EMPEROR_COIN_MULT = 5;
export const PLATINUM_EMPEROR_CRATE_CHANCE = 0.24;
export const DUPLICATE_REFUND = 500;
export const KILLS_PER_STORM = 8;
export const STORM_RADIUS = 6.0;
export const STORM_DAMAGE = 60;
export const HEAL_HP_COST = 150;
export const MEDKIT_COST = 120;
export const MEDKIT_HEAL_AMOUNT = 60;
export const MEDKIT_DROP_CHANCE = 0.18;
export const MAX_MEDKITS = 20;
export const SKILL_MAX_USES = 10;
export const SKILL_ROLL_COST = 250;

export function getCrateDropChance(platinumEmperor = false): number {
  return platinumEmperor ? PLATINUM_EMPEROR_CRATE_CHANCE : CRATE_DROP_CHANCE;
}

export interface EnemySkinDef extends CharacterDef {
  tier: 'light' | 'heavy' | 'elite';
}

export const ENEMY_SKINS: readonly EnemySkinDef[] = [
  // Light / Unarmored wave attackers
  { name: 'Street Raider', tier: 'light', rarity: 0, skin: '#9f7f6b', shirt: '#7f1d1d', pants: '#1f2937', face: 'eyes', faceColor: '#f87171', acc: 'scarf', accColor: '#dc2626', glow: 0.25, glowColor: '#ef4444' },
  { name: 'Scrapper Punk', tier: 'light', rarity: 0, skin: '#c4a484', shirt: '#9a3412', pants: '#18181b', face: 'visor', faceColor: '#fb923c', acc: 'none', accColor: '#fb923c', glow: 0.25, glowColor: '#f97316' },
  { name: 'Neon Stalker', tier: 'light', rarity: 1, skin: '#64748b', shirt: '#0f172a', pants: '#020617', face: 'visor', faceColor: '#22d3ee', acc: 'scarf', accColor: '#06b6d4', glow: 0.55, glowColor: '#22d3ee' },
  { name: 'Venom Striker', tier: 'light', rarity: 2, skin: '#365314', shirt: '#14532d', pants: '#052e16', face: 'visor', faceColor: '#a3e635', acc: 'cape', accColor: '#65a30d', glow: 0.7, glowColor: '#84cc16' },
  { name: 'Frost Runner', tier: 'light', rarity: 1, skin: '#bae6fd', shirt: '#0369a1', pants: '#0f172a', face: 'visor', faceColor: '#7dd3fc', acc: 'scarf', accColor: '#38bdf8', glow: 0.6, glowColor: '#7dd3fc' },
  { name: 'Shadow Assassin', tier: 'light', rarity: 2, skin: '#334155', shirt: '#18181b', pants: '#09090b', face: 'eyes', faceColor: '#e879f9', acc: 'cape', accColor: '#581c87', glow: 0.75, glowColor: '#c084fc' },
  // Heavy / Armored frontline enemies
  { name: 'Riot Enforcer', tier: 'heavy', rarity: 1, skin: '#94a3b8', shirt: '#1e293b', pants: '#0f172a', face: 'visor', faceColor: '#facc15', acc: 'none', accColor: '#facc15', glow: 0.45, glowColor: '#eab308' },
  { name: 'Hazmat Trooper', tier: 'heavy', rarity: 2, skin: '#78716c', shirt: '#ca8a04', pants: '#422006', face: 'visor', faceColor: '#a3e635', acc: 'scarf', accColor: '#1f2937', glow: 0.55, glowColor: '#84cc16' },
  { name: 'Crimson Vanguard', tier: 'heavy', rarity: 3, skin: '#57534e', shirt: '#991b1b', pants: '#27272a', face: 'visor', faceColor: '#fca5a5', acc: 'cape', accColor: '#ef4444', glow: 0.85, glowColor: '#ef4444' },
  // Elite / High-wave bosses & mini-brutes
  { name: 'Magma Brute', tier: 'elite', rarity: 3, skin: '#44403c', shirt: '#7c2d12', pants: '#1c1917', face: 'eyes', faceColor: '#fde047', acc: 'arms', accColor: '#ea580c', glow: 1.0, glowColor: '#f97316' },
  { name: 'Plague Warden', tier: 'elite', rarity: 4, skin: '#1a2e05', shirt: '#052e16', pants: '#022c22', face: 'visor', faceColor: '#bef264', acc: 'halo', accColor: '#84cc16', glow: 1.1, glowColor: '#a3e635' },
  { name: 'Void Revenant', tier: 'elite', rarity: 4, skin: '#1e1b4b', shirt: '#09090b', pants: '#020617', face: 'eyes', faceColor: '#c084fc', acc: 'crown', accColor: '#a855f7', glow: 1.2, glowColor: '#a855f7' },
];

export function pickEnemySkin(wave: number, armored: boolean, seed = 0): EnemySkinDef {
  const pool =
    wave >= 4 && armored
      ? ENEMY_SKINS.filter((e) => e.tier === 'elite' || e.tier === 'heavy')
      : armored
        ? ENEMY_SKINS.filter((e) => e.tier === 'heavy')
        : ENEMY_SKINS.filter((e) => e.tier === 'light');
  const idx = Math.abs(Math.floor(seed)) % pool.length;
  return pool[idx] ?? ENEMY_SKINS[0];
}

export function formatOneInOdds(percent: number): string {
  if (!Number.isFinite(percent) || percent <= 0) return '—';
  if (percent >= 99.95) return '1 in 1';
  const denom = 100 / percent;
  if (denom < 2) {
    return `1 in ${denom.toFixed(1)}`;
  }
  if (denom < 10) {
    const rounded = Math.round(denom);
    return `1 in ${Math.max(2, rounded)}`;
  }
  return `1 in ${Math.round(denom).toLocaleString()}`;
}

export interface ChestPullOdds {
  rarityPct: number;
  oneInRarity: string;
  exactItemPct: number;
  oneInExactItem: string;
}

export function computeChestPullOdds(
  effectiveOdds: readonly number[],
  rolledRarity: number,
  knifeTypeCount: number,
  skinsInRarityCount: number
): ChestPullOdds {
  const rarityPct = Math.max(0, effectiveOdds[rolledRarity] ?? 0);
  const comboCount = Math.max(1, knifeTypeCount * Math.max(1, skinsInRarityCount));
  const exactItemPct = rarityPct / comboCount;
  return {
    rarityPct,
    oneInRarity: formatOneInOdds(rarityPct),
    exactItemPct,
    oneInExactItem: formatOneInOdds(exactItemPct),
  };
}

export interface RepairDecision {
  shouldRepairArmor: boolean;
  armorCost: number;
  shouldRepairTurrets: boolean;
  turretCost: number;
  totalCost: number;
  canAffordAll: boolean;
}

export function evaluateAutoRepair(
  coins: number,
  armorHp: number,
  armorMax: number,
  turretMissingHp: number,
  turretCostFn: (missing: number) => number
): RepairDecision {
  const safeCoins = Math.max(0, Math.floor(coins));
  const armorBrokenOrDamaged = armorMax > 0 && armorHp < armorMax;
  const armorCost = armorBrokenOrDamaged ? getArmorRepairCost(armorHp, armorMax) : 0;
  const turretCost = turretMissingHp > 0 ? turretCostFn(turretMissingHp) : 0;
  const totalCost = armorCost + turretCost;
  const canAffordAll = totalCost <= safeCoins;
  return {
    shouldRepairArmor: armorCost > 0 && safeCoins >= armorCost,
    armorCost,
    shouldRepairTurrets: turretCost > 0 && safeCoins >= turretCost,
    turretCost,
    totalCost,
    canAffordAll,
  };
}

export const MAX_COINS = 1_000_000_000_000_000; // 1 quadrillion safe integer budget

export function getArmorMax(level: number): number {
  if (level <= 0) return 0;
  return 100 + (level - 1) * 50;
}

export function getArmorUpgradeCost(level: number): number {
  if (level <= 0) return 300;
  const n = Math.max(0, level - 1);
  return Math.floor(400 + n * 280 + Math.pow(n, 1.35) * 45);
}

export function getArmorRepairCost(currentArmor: number, maxArmor: number): number {
  const missing = Math.max(0, maxArmor - currentArmor);
  if (missing <= 0) return 0;
  return Math.max(50, Math.ceil(missing * 1.1));
}

export function getDamageUpgradeCost(level: number): number {
  const n = Math.max(0, level - 1);
  return Math.floor(350 + n * 240 + Math.pow(n, 1.35) * 40);
}

export function getDamageBonus(level: number): number {
  return Math.max(0, level - 1) * 15;
}

export function getDamageScale(level: number): number {
  return 1 + Math.max(0, level - 1) * 0.15;
}

export function applyPlayerDamageUpgrade(baseDamage: number, level: number): number {
  return Math.round((baseDamage + getDamageBonus(level)) * (1 + Math.max(0, level - 1) * 0.1));
}

export function getDifficultyRewardMult(diff: DifficultyId): number {
  if (diff === 'Hard') return 1.5;
  if (diff === 'Impossible') return 2.0;
  return 1.0;
}

export function getWaveKillReward(diff: DifficultyId, wave: number): number {
  const mult = getDifficultyRewardMult(diff);
  return Math.round(KILL_REWARD * mult * (1 + (Math.max(1, wave) - 1) * 0.35));
}

export function getWaveClearBonus(diff: DifficultyId, wave: number): number {
  const mult = getDifficultyRewardMult(diff);
  return Math.round(250 * mult * Math.max(1, wave));
}

export function getGunUpgradeCost(level: number): number {
  const n = Math.max(0, level - 1);
  return Math.floor(400 + n * 260 + Math.pow(n, 1.35) * 42);
}

export function getBulkUpgradeCost(
  costFn: (level: number) => number,
  currentLevel: number,
  count: number
): number {
  let total = 0;
  const n = Math.max(1, Math.floor(count));
  for (let i = 0; i < n; i++) {
    total += costFn(currentLevel + i);
  }
  return total;
}

export function getGunDamage(level: number): number {
  return Math.round(24 + Math.max(0, level - 1) * 18);
}

export function getGunFireInterval(level: number): number {
  return Math.max(0.14, 0.72 * Math.pow(0.9, Math.max(0, level - 1)));
}

export function getGunRange(level: number): number {
  return Math.min(48, 22 + Math.max(0, level - 1) * 2.5);
}

export function getGunMaxHp(level: number): number {
  return 180 + Math.max(0, level - 1) * 60;
}

export function getGunRepairCost(missingHp: number): number {
  const m = Math.max(0, Math.ceil(missingHp));
  if (m <= 0) return 0;
  return Math.max(40, Math.ceil(m * 0.45));
}

export const PLAYER_MAX_HEALTH = 100;
export const PLAYER_SPEED = 6.0;
export const PLAYER_JUMP_VELOCITY = 6.5;
export const DOUBLE_JUMP_COOLDOWN = 3.5;
export const PLAYER_GRAVITY = 20.0;
export const PLAYER_SLIDE_SPEED = 10.5;
export const PLAYER_SLIDE_TIME = 0.7;
export const PLAYER_SLIDE_COOLDOWN = 1.0;
export const PLAYER_DASH_SPEED = 22.0;
export const PLAYER_DASH_TIME = 0.18;
export const PLAYER_DASH_COOLDOWN = 2.0;
export const PLAYER_THROW_COOLDOWN = 0.35;
export const PLAYER_EYE_HEIGHT = 1.6;
export const PLAYER_RADIUS = 0.42;

export interface GameBalanceConfig {
  playerSpeedMult: number;
  jumpMult: number;
  gravityMult: number;
  throwRateMult: number;
  botSpeedMult: number;
  botDamageMult: number;
  coinMult: number;
}

export const DEFAULT_BALANCE_CONFIG: GameBalanceConfig = {
  playerSpeedMult: 1.0,
  jumpMult: 1.0,
  gravityMult: 1.0,
  throwRateMult: 1.0,
  botSpeedMult: 1.0,
  botDamageMult: 1.0,
  coinMult: 1.0,
};

export function normalizeBalanceConfig(raw: Partial<GameBalanceConfig>): GameBalanceConfig {
  const clamp = (v: unknown, min: number, max: number, def: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def;
  return {
    playerSpeedMult: clamp(raw.playerSpeedMult, 0.4, 3.0, 1.0),
    jumpMult: clamp(raw.jumpMult, 0.5, 2.5, 1.0),
    gravityMult: clamp(raw.gravityMult, 0.4, 2.5, 1.0),
    throwRateMult: clamp(raw.throwRateMult, 0.4, 3.0, 1.0),
    botSpeedMult: clamp(raw.botSpeedMult, 0.4, 2.5, 1.0),
    botDamageMult: clamp(raw.botDamageMult, 0.2, 3.0, 1.0),
    coinMult: clamp(raw.coinMult, 0.5, 20.0, 1.0),
  };
}

export type BotAbilityId = 'dash' | 'blink' | 'frost' | 'smoke' | 'poison' | 'thunder';

export type GuideDeviceId = 'pc' | 'laptop' | 'tv' | 'wii' | 'controller' | 'mobile';

export interface GuideDeviceSection {
  id: GuideDeviceId;
  label: string;
  summary: string;
  controls: ReadonlyArray<{ action: string; input: string }>;
  tips: readonly string[];
}

export const GUIDE_BEN_DEVICES: Record<GuideDeviceId, GuideDeviceSection> = {
  pc: {
    id: 'pc',
    label: 'PC (Mouse + Keyboard)',
    summary: 'Precision pointer-lock aiming with instant hotkeys and fast knife throws.',
    controls: [
      { action: 'Move', input: 'W A S D / Arrow Keys' },
      { action: 'Aim & Throw Knife', input: 'Mouse Look + Left Click' },
      { action: 'Jump & Double Jump (3.5s CD)', input: 'Space (tap again mid-air)' },
      { action: 'Slide (goes under Stronghold gates)', input: 'C' },
      { action: 'Dash (Infinite · 2s CD)', input: 'Q' },
      { action: 'Active Skill', input: 'F' },
      { action: 'Medkit / Quick Repair (Wave Turrets & Armor)', input: 'H / R' },
      { action: 'Modes / Upgrades / Talk', input: 'P / U / E' },
      { action: 'Open Guide Ben (Anywhere)', input: 'B' },
    ],
    tips: [
      'Click the arena to lock your mouse for crisp 360° flick throws.',
      'Slide [C] straight under cyan Stronghold Slide Gates to escape bot barrages.',
      'Turrets only deploy in Wave mode; PvP 10m, Blitz, and Boss Rush are pure blade-skill combat.',
    ],
  },
  laptop: {
    id: 'laptop',
    label: 'Laptop (Trackpad / Drag Look)',
    summary: 'Works smoothly with or without pointer lock — drag anywhere to aim and tap to throw.',
    controls: [
      { action: 'Move', input: 'W A S D / Arrow Keys' },
      { action: 'Aim Camera', input: 'Trackpad Move (Pointer Lock) or Click & Drag' },
      { action: 'Throw Knife', input: 'Tap Trackpad / Left Click' },
      { action: 'Jump & Double Jump (3.5s CD)', input: 'Space (press again in mid-air)' },
      { action: 'Slide Under Gates', input: 'C' },
      { action: 'Dash (2s CD) / Skill / Medkit / Repair', input: 'Q / F / H / R' },
      { action: 'Open Guide Ben / Talk', input: 'B (anywhere) or E near Ben' },
    ],
    tips: [
      'If your laptop blocks pointer lock, drag horizontally across the screen to turn quickly.',
      'Use Double Jump (3.5s cooldown) to clear barriers or dodge enemy thrown knives.',
      'Typing inside any modal input safely pauses game hotkeys so you can type freely.',
    ],
  },
  tv: {
    id: 'tv',
    label: 'Smart TV / TV Remote',
    summary: 'Overscan-safe big-screen layout with crisp D-Pad focus rings, remote Back support, and no pointer lock needed.',
    controls: [
      { action: 'Move / Navigate Menus', input: 'D-Pad Arrows (Up / Down / Left / Right)' },
      { action: 'Throw Knife / Confirm Menu', input: 'OK / Enter' },
      { action: 'Active Skill / Dash', input: '1 (Skill) / 2 (Dash) or F / Q' },
      { action: 'Pause / Close Menu / Back', input: 'Back / Return / Escape / +' },
      { action: 'Leave Active Mode to Lobby', input: 'L / - (Minus) / Leave Button' },
    ],
    tips: [
      'Bright cyan focus rings show the selected button across every menu from the couch.',
      'Pair any Bluetooth Xbox/PlayStation controller to your Smart TV for full dual-stick 360° aim.',
      'Works cleanly on Samsung Tizen, LG WebOS, Android TV, Fire TV, Apple TV, and console browsers.',
    ],
  },
  wii: {
    id: 'wii',
    label: 'Wii / Wii U / Wiimote',
    summary: 'Built-in Wiimote IR pointer-drag aiming, D-Pad movement, legacy keyCode support, and Wii Classic Controller mapping.',
    controls: [
      { action: 'Move / Navigate Menus', input: 'D-Pad Arrows or Classic Left Stick' },
      { action: 'Aim Camera', input: 'IR Pointer Drag / Wii U Touch / Right Stick' },
      { action: 'Throw Knife / Select', input: 'A (Enter) / IR Tap' },
      { action: 'Active Skill / Dash', input: 'Button 1 (Skill)  ·  Button 2 (Dash)' },
      { action: 'Pause / Modes Menu', input: '+ (Plus)' },
      { action: 'Leave Active Mode to Lobby', input: '- (Minus)' },
    ],
    tips: [
      'Pointer Lock is automatically disabled on Wii/Wii U so IR cursor and touch drag stay smooth.',
      'Legacy browser keyCodes are translated automatically for older Wii / Wii U browsers.',
      'For dual-stick aiming, plug in or pair a Wii U Pro / Classic Controller.',
    ],
  },
  controller: {
    id: 'controller',
    label: 'Controller (Xbox / PlayStation / Switch)',
    summary: 'Full Gamepad API support with D-Pad movement, precision aim, menu navigation, and instant Leave-to-Lobby button.',
    controls: [
      { action: 'Move / Navigate Menus', input: 'Left Analog Stick or D-Pad' },
      { action: 'Aim Camera (Precision Hold)', input: 'Right Analog Stick (+ LT/L2 slow aim)' },
      { action: 'Throw Knife', input: 'RT / R2 (Hold or Tap)' },
      { action: 'Jump & Double Jump (3.5s CD)', input: 'A / Cross (press again in air)' },
      { action: 'Slide Under Stronghold Gates', input: 'B / Circle (also Back in menus)' },
      { action: 'Interact / Talk to Ben / Repair', input: 'X / Square  ·  R3 Quick Repair' },
      { action: 'Active Skill / Dash (2s CD)', input: 'Y / Triangle (Skill)  ·  LB / L1 (Dash)' },
      { action: 'Medkit / Pause Menu / Leave Mode', input: 'RB / R1  ·  Start  ·  Select / Back' },
    ],
    tips: [
      'Move either stick slightly to wake controller detection — a Gamepad badge appears in the HUD.',
      'Hold LT/L2 while aiming with Right Stick for tighter long-range knife throws.',
      'Press Select / Back anytime during a match to stop the game and return to the spawn lobby.',
    ],
  },
  mobile: {
    id: 'mobile',
    label: 'Mobile / Touch',
    summary: 'Multi-touch virtual thumbstick with dedicated Jump, Slide, Dash, Skill, and Throw buttons.',
    controls: [
      { action: 'Move', input: 'Left Virtual Thumbstick' },
      { action: 'Look / Aim', input: 'Drag anywhere on the right half of screen' },
      { action: 'Throw Knife (Auto-Repeat)', input: 'Hold or Tap THROW button' },
      { action: 'Jump & Double Jump (3.5s CD)', input: 'Tap JUMP twice' },
      { action: 'Slide', input: 'Tap SLIDE button' },
      { action: 'Dash (2s CD) / Skill / Interact', input: 'DASH / SKILL / Action [E] buttons' },
    ],
    tips: [
      'You can toggle mobile touch controls anytime using the gamepad icon in the top-right bar.',
      'Pro bots dodge knives and cast skills — keep moving with the thumbstick and use Slide lanes.',
      'Buy Platinum Emperor (5B coins) in Upgrades for 5× coin payouts, boosted luck, and 15% Emperor perks.',
    ],
  },
};

export const BOT_MAX_HEALTH = 100;
export const BOT_ARMOR_HEALTH = 300;
export const BOT_ATTACK_RANGE = 1.7;

export const DIFFICULTIES: Record<DifficultyId, DifficultyConfig> = {
  Normal: { bots: 10, speed: 2.5, damage: 5, cooldown: 1.5, batch: 2, interval: 1.0, armorChance: 0.2 },
  Hard: { bots: 100, speed: 3.5, damage: 8, cooldown: 1.2, batch: 5, interval: 0.5, armorChance: 0.5 },
  Impossible: { bots: 250, speed: 4.5, damage: 12, cooldown: 0.9, batch: 10, interval: 0.3, armorChance: 0.8 },
};

export const KNIFE_TYPES: KnifeType[] = [
  { name: 'Dagger', speed: 40, spin: 10, gravity: 1.0, damage: 25, blade: [0.062, 0.024, 0.35], handle: 0.135, silhouette: 'dagger' },
  { name: 'Punch Dagger', speed: 35, spin: 6, gravity: 1.1, damage: 30, blade: [0.078, 0.026, 0.25], handle: 0.125, silhouette: 'push' },
  { name: 'Karambit', speed: 38, spin: 14, gravity: 0.9, damage: 28, blade: [0.056, 0.024, 0.26], handle: 0.155, silhouette: 'karambit' },
  { name: 'Butterfly', speed: 30, spin: 18, gravity: 1.2, damage: 22, blade: [0.056, 0.022, 0.33], handle: 0.165, silhouette: 'butterfly' },
  { name: 'Fang', speed: 55, spin: 20, gravity: 0.8, damage: 20, blade: [0.044, 0.016, 0.32], handle: 0.105, silhouette: 'throwing' },
];

export const SKINS: KnifeSkin[] = [
  // ========= Original 18 Skins (indices 0..17 preserved for save compatibility) =========
  // Common (0..2)
  { name: 'Steel', rarity: 0, color: '#c4c7ce', secondary: '#868b96', accent: '#f1f5f9', metal: 0.96, rough: 0.24, glow: 0.0, pattern: 'brushed', fx: 'none', handleColor: '#1d1f24', ringColor: '#94a3b8' },
  { name: 'Rust', rarity: 0, color: '#8f4f28', secondary: '#4d2b18', accent: '#c9783e', metal: 0.42, rough: 0.72, glow: 0.0, pattern: 'casehardened', fx: 'none', handleColor: '#3b281c', ringColor: '#6b4228' },
  { name: 'Ash', rarity: 0, color: '#52525b', secondary: '#27272a', accent: '#a1a1aa', metal: 0.68, rough: 0.46, glow: 0.0, pattern: 'brushed', fx: 'none', handleColor: '#18181b', ringColor: '#52525b' },
  // Rare (3..5)
  { name: 'Green', rarity: 1, color: '#16a34a', secondary: '#064e3b', accent: '#86efac', metal: 0.82, rough: 0.24, glow: 0.25, pattern: 'camo', fx: 'none', handleColor: '#17261d', ringColor: '#22c55e' },
  { name: 'Blue', rarity: 1, color: '#2563eb', secondary: '#1e3a8a', accent: '#93c5fd', metal: 0.92, rough: 0.2, glow: 0.22, pattern: 'brushed', fx: 'none', handleColor: '#141c2c', ringColor: '#60a5fa' },
  { name: 'Amber', rarity: 1, color: '#f59e0b', secondary: '#92400e', accent: '#fde68a', metal: 0.88, rough: 0.22, glow: 0.25, pattern: 'tiger', fx: 'none', handleColor: '#291e14', ringColor: '#f59e0b' },
  // Epic (6..8)
  { name: 'Red', rarity: 2, color: '#dc2626', secondary: '#450a0a', accent: '#fca5a5', metal: 0.88, rough: 0.2, glow: 0.45, pattern: 'web', fx: 'blood', handleColor: '#1c1415', ringColor: '#ef4444' },
  { name: 'Violet', rarity: 2, color: '#9333ea', secondary: '#3b0764', accent: '#e9d5ff', metal: 0.9, rough: 0.18, glow: 0.55, pattern: 'damascus', fx: 'none', handleColor: '#1d1626', ringColor: '#c084fc' },
  { name: 'Cyan', rarity: 2, color: '#06b6d4', secondary: '#0e4f63', accent: '#a5f3fc', metal: 0.92, rough: 0.18, glow: 0.6, pattern: 'circuit', fx: 'electric', handleColor: '#111d24', ringColor: '#22d3ee' },
  // Legendary (9..11)
  { name: 'Gold', rarity: 3, color: '#facc15', secondary: '#854d0e', accent: '#fef08a', metal: 1.0, rough: 0.14, glow: 0.45, pattern: 'goldfiligree', fx: 'holy', handleColor: '#1b1610', ringColor: '#facc15', clearcoat: 0.7 },
  { name: 'Crimson', rarity: 3, color: '#be123c', secondary: '#2f0511', accent: '#fb7185', metal: 0.96, rough: 0.16, glow: 0.55, pattern: 'web', fx: 'blood', handleColor: '#1b1114', ringColor: '#f43f5e', clearcoat: 0.8 },
  { name: 'Shadow', rarity: 3, color: '#18181b', secondary: '#09090b', accent: '#818cf8', metal: 0.92, rough: 0.16, glow: 0.4, pattern: 'obsidian', fx: 'shadow', handleColor: '#0c0c0f', ringColor: '#4f46e5', clearcoat: 0.65 },
  // Mythic (12..17)
  { name: 'Poison', rarity: 4, color: '#166534', secondary: '#052e16', accent: '#a3e635', metal: 0.84, rough: 0.14, glow: 1.15, pattern: 'venom', fx: 'venom', handleColor: '#121912', ringColor: '#84cc16', edgeColor: '#bef264', clearcoat: 1.0 },
  { name: 'Cosmic', rarity: 4, color: '#4c1d95', secondary: '#0f172a', accent: '#e879f9', metal: 0.96, rough: 0.12, glow: 1.25, pattern: 'cosmic', fx: 'cosmic', handleColor: '#120f1e', ringColor: '#a855f7', edgeColor: '#f0abfc', clearcoat: 0.9 },
  { name: 'Asura', rarity: 4, color: '#9a3412', secondary: '#1c0b05', accent: '#fb923c', metal: 0.98, rough: 0.14, glow: 1.2, pattern: 'magma', fx: 'fire', handleColor: '#1c120d', ringColor: '#f97316', edgeColor: '#fde047', clearcoat: 0.8 },
  { name: 'Void', rarity: 4, color: '#1e1b4b', secondary: '#020617', accent: '#818cf8', metal: 0.98, rough: 0.12, glow: 1.1, pattern: 'obsidian', fx: 'shadow', handleColor: '#090914', ringColor: '#6366f1', edgeColor: '#c4b5fd', clearcoat: 0.85 },
  { name: 'Inferno', rarity: 4, color: '#dc2626', secondary: '#1c0705', accent: '#fde047', metal: 0.92, rough: 0.16, glow: 1.3, pattern: 'magma', fx: 'fire', handleColor: '#17100e', ringColor: '#ef4444', edgeColor: '#fef08a', clearcoat: 0.75 },
  { name: 'Frostbite', rarity: 4, color: '#0891b2', secondary: '#0c2d48', accent: '#e0f2fe', metal: 0.95, rough: 0.12, glow: 1.15, pattern: 'frost', fx: 'ice', handleColor: '#13202a', ringColor: '#67e8f9', edgeColor: '#f0f9ff', clearcoat: 1.0 },

  // ========= 50 New Realistic Textured Skins (indices 18..67) =========
  // Common (8 new -> 18..25)
  { name: 'Brushed Titanium', rarity: 0, color: '#b8c0c8', secondary: '#7a8490', accent: '#e2e8f0', metal: 0.96, rough: 0.28, glow: 0, pattern: 'brushed', fx: 'none', handleColor: '#1f2329', ringColor: '#9aa5b1' },
  { name: 'Matte Olive', rarity: 0, color: '#556044', secondary: '#363f2a', accent: '#8d9b72', metal: 0.45, rough: 0.62, glow: 0, pattern: 'camo', fx: 'none', handleColor: '#25261f', ringColor: '#64704f' },
  { name: 'Desert Tan', rarity: 0, color: '#b69b74', secondary: '#7d6647', accent: '#dfccb0', metal: 0.48, rough: 0.58, glow: 0, pattern: 'camo', fx: 'none', handleColor: '#423626', ringColor: '#9f8560' },
  { name: 'Blued Steel', rarity: 0, color: '#455a75', secondary: '#223042', accent: '#9bb4d4', metal: 0.94, rough: 0.26, glow: 0, pattern: 'brushed', fx: 'none', handleColor: '#1a1e24', ringColor: '#566f8f' },
  { name: 'Charcoal Forged', rarity: 0, color: '#3b3b40', secondary: '#1f1f24', accent: '#757580', metal: 0.78, rough: 0.5, glow: 0, pattern: 'damascus', fx: 'none', handleColor: '#151518', ringColor: '#4d4d54' },
  { name: 'Bronze Patina', rarity: 0, color: '#8f6538', secondary: '#4d3720', accent: '#cf9b61', metal: 0.84, rough: 0.42, glow: 0, pattern: 'casehardened', fx: 'none', handleColor: '#2b2016', ringColor: '#b07d46' },
  { name: 'Slate Camo', rarity: 0, color: '#64748b', secondary: '#334155', accent: '#cbd5e1', metal: 0.62, rough: 0.48, glow: 0, pattern: 'digital', fx: 'none', handleColor: '#1e242c', ringColor: '#64748b' },
  { name: 'Gunmetal', rarity: 0, color: '#4b5563', secondary: '#1f2937', accent: '#9ca3af', metal: 0.9, rough: 0.34, glow: 0, pattern: 'brushed', fx: 'none', handleColor: '#13161c', ringColor: '#6b7280' },

  // Rare (10 new -> 26..35)
  { name: 'Digital Arctic', rarity: 1, color: '#cbd5e1', secondary: '#475569', accent: '#e0f2fe', metal: 0.78, rough: 0.32, glow: 0.12, pattern: 'digital', fx: 'none', handleColor: '#27303d', ringColor: '#94a3b8' },
  { name: 'Woodland Tiger', rarity: 1, color: '#3f6212', secondary: '#1a2e05', accent: '#a3e635', metal: 0.72, rough: 0.34, glow: 0.15, pattern: 'tiger', fx: 'none', handleColor: '#1c2414', ringColor: '#65a30d' },
  { name: 'Carbon Kevlar', rarity: 1, color: '#27272a', secondary: '#111114', accent: '#a1a1aa', metal: 0.82, rough: 0.24, glow: 0.1, pattern: 'carbon', fx: 'none', handleColor: '#101013', ringColor: '#52525b', clearcoat: 0.6 },
  { name: 'Copper Damascus', rarity: 1, color: '#b45309', secondary: '#451a03', accent: '#fdba74', metal: 0.94, rough: 0.24, glow: 0.18, pattern: 'damascus', fx: 'none', handleColor: '#241710', ringColor: '#d97706' },
  { name: 'Ocean Wave', rarity: 1, color: '#0284c7', secondary: '#082f49', accent: '#7dd3fc', metal: 0.88, rough: 0.22, glow: 0.22, pattern: 'damascus', fx: 'none', handleColor: '#111c26', ringColor: '#38bdf8' },
  { name: 'Urban Hex', rarity: 1, color: '#334155', secondary: '#0f172a', accent: '#38bdf8', metal: 0.84, rough: 0.28, glow: 0.2, pattern: 'carbon', fx: 'none', handleColor: '#131720', ringColor: '#0ea5e9' },
  { name: 'Sand Viper', rarity: 1, color: '#d9a45b', secondary: '#5c3c18', accent: '#fef3c7', metal: 0.76, rough: 0.3, glow: 0.15, pattern: 'scales', fx: 'none', handleColor: '#2b2217', ringColor: '#ca8a04' },
  { name: 'Boreal Forest', rarity: 1, color: '#14532d', secondary: '#052e16', accent: '#4ade80', metal: 0.7, rough: 0.35, glow: 0.12, pattern: 'camo', fx: 'none', handleColor: '#141f18', ringColor: '#16a34a' },
  { name: 'Cobalt Anodized', rarity: 1, color: '#1d4ed8', secondary: '#0f172a', accent: '#60a5fa', metal: 0.96, rough: 0.18, glow: 0.25, pattern: 'brushed', fx: 'none', handleColor: '#101624', ringColor: '#3b82f6', clearcoat: 0.65 },
  { name: 'Rustwave', rarity: 1, color: '#9a3412', secondary: '#27272a', accent: '#fb923c', metal: 0.74, rough: 0.42, glow: 0.18, pattern: 'damascus', fx: 'none', handleColor: '#211815', ringColor: '#ea580c' },

  // Epic (11 new -> 36..46)
  { name: 'Crimson Web', rarity: 2, color: '#991b1b', secondary: '#2a0404', accent: '#f87171', metal: 0.92, rough: 0.18, glow: 0.45, pattern: 'web', fx: 'blood', handleColor: '#140f10', ringColor: '#dc2626', clearcoat: 0.7 },
  { name: 'Sakura Petal', rarity: 2, color: '#f472b6', secondary: '#4a1530', accent: '#fce7f3', metal: 0.88, rough: 0.2, glow: 0.42, pattern: 'sakura', fx: 'sakura', handleColor: '#24151c', ringColor: '#f9a8d4', clearcoat: 0.75 },
  { name: 'Emerald Circuit', rarity: 2, color: '#065f46', secondary: '#022c22', accent: '#34d399', metal: 0.9, rough: 0.18, glow: 0.55, pattern: 'circuit', fx: 'electric', handleColor: '#0e1a16', ringColor: '#10b981' },
  { name: 'Ultraviolet', rarity: 2, color: '#18181b', secondary: '#2e1065', accent: '#c084fc', metal: 0.9, rough: 0.2, glow: 0.58, pattern: 'obsidian', fx: 'plasma', handleColor: '#120d1a', ringColor: '#a855f7', edgeColor: '#d8b4fe' },
  { name: 'Case Hardened', rarity: 2, color: '#3b82f6', secondary: '#d97706', accent: '#a855f7', metal: 0.98, rough: 0.16, glow: 0.35, pattern: 'casehardened', fx: 'none', handleColor: '#171a1f', ringColor: '#60a5fa', clearcoat: 0.85, iridescence: 0.5 },
  { name: 'Damascus Gold', rarity: 2, color: '#d4af37', secondary: '#3f3f46', accent: '#fef08a', metal: 0.98, rough: 0.18, glow: 0.38, pattern: 'damascus', fx: 'none', handleColor: '#1a1814', ringColor: '#eab308', clearcoat: 0.65 },
  { name: 'Amethyst Geode', rarity: 2, color: '#7e22ce', secondary: '#1e1b4b', accent: '#f0abfc', metal: 0.92, rough: 0.18, glow: 0.52, pattern: 'frost', fx: 'cosmic', handleColor: '#161124', ringColor: '#c084fc', clearcoat: 0.85 },
  { name: 'Bloodstained', rarity: 2, color: '#7f1d1d', secondary: '#3f3f46', accent: '#ef4444', metal: 0.9, rough: 0.22, glow: 0.4, pattern: 'marble', fx: 'blood', handleColor: '#1c1718', ringColor: '#b91c1c', clearcoat: 0.7 },
  { name: 'Neon Vapor', rarity: 2, color: '#06b6d4', secondary: '#86198f', accent: '#f472b6', metal: 0.92, rough: 0.16, glow: 0.65, pattern: 'fade', fx: 'glitch', handleColor: '#14111f', ringColor: '#22d3ee', clearcoat: 0.9 },
  { name: 'Biohazard', rarity: 2, color: '#3f6212', secondary: '#18181b', accent: '#bef264', metal: 0.86, rough: 0.18, glow: 0.72, pattern: 'biohazard', fx: 'venom', handleColor: '#141712', ringColor: '#a3e635', edgeColor: '#d9f99d', clearcoat: 0.95 },
  { name: 'Obsidian Edge', rarity: 2, color: '#111827', secondary: '#020617', accent: '#38bdf8', metal: 0.96, rough: 0.12, glow: 0.48, pattern: 'obsidian', fx: 'shadow', handleColor: '#0c0d12', ringColor: '#0284c7', edgeColor: '#7dd3fc', clearcoat: 0.9 },

  // Legendary (11 new -> 47..57)
  { name: 'Rainbow Fade', rarity: 3, color: '#d946ef', secondary: '#06b6d4', accent: '#facc15', metal: 1.0, rough: 0.12, glow: 0.42, pattern: 'fade', fx: 'none', handleColor: '#121316', ringColor: '#a855f7', edgeColor: '#e2e8f0', clearcoat: 1.0, iridescence: 1.0 },
  { name: 'Marble Fade', rarity: 3, color: '#ef4444', secondary: '#2563eb', accent: '#facc15', metal: 1.0, rough: 0.12, glow: 0.45, pattern: 'marble', fx: 'none', handleColor: '#141418', ringColor: '#eab308', edgeColor: '#f8fafc', clearcoat: 1.0, iridescence: 0.75 },
  { name: 'Tiger Tooth', rarity: 3, color: '#f59e0b', secondary: '#78350f', accent: '#fef08a', metal: 1.0, rough: 0.13, glow: 0.45, pattern: 'tiger', fx: 'holy', handleColor: '#1a1510', ringColor: '#f59e0b', edgeColor: '#fde68a', clearcoat: 0.95 },
  { name: 'Doppler Ruby', rarity: 3, color: '#dc2626', secondary: '#450a0a', accent: '#fda4af', metal: 1.0, rough: 0.1, glow: 0.65, pattern: 'marble', fx: 'blood', handleColor: '#181012', ringColor: '#ef4444', edgeColor: '#fecdd3', clearcoat: 1.0, iridescence: 0.6 },
  { name: 'Doppler Sapphire', rarity: 3, color: '#1d4ed8', secondary: '#082f49', accent: '#7dd3fc', metal: 1.0, rough: 0.1, glow: 0.65, pattern: 'marble', fx: 'ice', handleColor: '#0e1421', ringColor: '#3b82f6', edgeColor: '#bae6fd', clearcoat: 1.0, iridescence: 0.6 },
  { name: 'Dragon Scales', rarity: 3, color: '#b45309', secondary: '#2b1204', accent: '#fde047', metal: 0.98, rough: 0.16, glow: 0.52, pattern: 'scales', fx: 'fire', handleColor: '#1c120d', ringColor: '#f59e0b', clearcoat: 0.85 },
  { name: 'Black Pearl', rarity: 3, color: '#1e1b4b', secondary: '#09090b', accent: '#f472b6', metal: 1.0, rough: 0.08, glow: 0.48, pattern: 'cosmic', fx: 'shadow', handleColor: '#0d0d12', ringColor: '#8b5cf6', clearcoat: 1.0, iridescence: 1.0 },
  { name: 'Lightning Arc', rarity: 3, color: '#0ea5e9', secondary: '#0c1a33', accent: '#e0f2fe', metal: 0.96, rough: 0.14, glow: 0.78, pattern: 'lightning', fx: 'electric', handleColor: '#0e1624', ringColor: '#38bdf8', edgeColor: '#f0f9ff', clearcoat: 0.85 },
  { name: 'Gilded Royal', rarity: 3, color: '#fbbf24', secondary: '#1c1917', accent: '#fef3c7', metal: 1.0, rough: 0.12, glow: 0.42, pattern: 'goldfiligree', fx: 'holy', handleColor: '#261e16', ringColor: '#eab308', clearcoat: 0.9 },
  { name: 'Sunset Prism', rarity: 3, color: '#f97316', secondary: '#be185d', accent: '#fde047', metal: 0.98, rough: 0.12, glow: 0.55, pattern: 'prismatic', fx: 'none', handleColor: '#1a1216', ringColor: '#fb7185', clearcoat: 1.0, iridescence: 0.9 },
  { name: 'Glacial Crystal', rarity: 3, color: '#38bdf8', secondary: '#0f2942', accent: '#f0f9ff', metal: 0.95, rough: 0.1, glow: 0.65, pattern: 'frost', fx: 'ice', handleColor: '#142230', ringColor: '#7dd3fc', clearcoat: 1.0 },

  // Mythic (10 new -> 58..67)
  { name: 'Venom Hydra', rarity: 4, color: '#065f46', secondary: '#031c11', accent: '#bef264', metal: 0.9, rough: 0.11, glow: 1.25, pattern: 'venom', fx: 'venom', handleColor: '#0d1810', ringColor: '#84cc16', edgeColor: '#d9f99d', clearcoat: 1.0 },
  { name: 'Hellfire Core', rarity: 4, color: '#7f1d1d', secondary: '#140504', accent: '#fbbf24', metal: 0.96, rough: 0.12, glow: 1.35, pattern: 'magma', fx: 'fire', handleColor: '#170a08', ringColor: '#ef4444', edgeColor: '#fef08a', clearcoat: 0.85 },
  { name: 'Galaxy Rift', rarity: 4, color: '#312e81', secondary: '#050412', accent: '#38bdf8', metal: 1.0, rough: 0.1, glow: 1.3, pattern: 'cosmic', fx: 'cosmic', handleColor: '#0b0918', ringColor: '#c084fc', edgeColor: '#e0f2fe', clearcoat: 1.0, iridescence: 0.85 },
  { name: 'Cyber Glitch', rarity: 4, color: '#06b6d4', secondary: '#1e0624', accent: '#f43f5e', metal: 0.96, rough: 0.12, glow: 1.28, pattern: 'circuit', fx: 'glitch', handleColor: '#0d0d14', ringColor: '#f43f5e', edgeColor: '#22d3ee', clearcoat: 0.9 },
  { name: 'Blood Moon', rarity: 4, color: '#9f1239', secondary: '#0c0408', accent: '#fda4af', metal: 0.96, rough: 0.12, glow: 1.22, pattern: 'bloodmoon', fx: 'blood', handleColor: '#14080b', ringColor: '#e11d48', edgeColor: '#fecdd3', clearcoat: 0.95 },
  { name: 'Aurora Borealis', rarity: 4, color: '#10b981', secondary: '#1e1b4b', accent: '#67e8f9', metal: 1.0, rough: 0.1, glow: 1.2, pattern: 'aurora', fx: 'cosmic', handleColor: '#0e1620', ringColor: '#2dd4bf', edgeColor: '#a7f3d0', clearcoat: 1.0, iridescence: 1.0 },
  { name: 'Celestial Sovereign', rarity: 4, color: '#fbbf24', secondary: '#1e1b4b', accent: '#fef9c3', metal: 1.0, rough: 0.08, glow: 1.15, pattern: 'goldfiligree', fx: 'holy', handleColor: '#1b1824', ringColor: '#facc15', edgeColor: '#fffbeb', clearcoat: 1.0 },
  { name: 'Plaguebearer', rarity: 4, color: '#365314', secondary: '#0f1706', accent: '#a3e635', metal: 0.85, rough: 0.13, glow: 1.28, pattern: 'biohazard', fx: 'venom', handleColor: '#11160b', ringColor: '#65a30d', edgeColor: '#ecfccb', clearcoat: 1.0 },
  { name: 'Plasma Overdrive', rarity: 4, color: '#ec4899', secondary: '#170a2e', accent: '#22d3ee', metal: 1.0, rough: 0.1, glow: 1.38, pattern: 'prismatic', fx: 'plasma', handleColor: '#120b1f', ringColor: '#e879f9', edgeColor: '#a5f3fc', clearcoat: 1.0, iridescence: 0.9 },
  { name: 'Shadow Monarch', rarity: 4, color: '#1e1b4b', secondary: '#030308', accent: '#a855f7', metal: 0.98, rough: 0.1, glow: 1.3, pattern: 'obsidian', fx: 'shadow', handleColor: '#08080f', ringColor: '#7c3aed', edgeColor: '#c4b5fd', clearcoat: 0.95 },

  // ========= 24 Extra Skins (indices 68..91 · Total 92 Knife Skins) =========
  // Common (4 new -> 68..71)
  { name: 'Forged Slate', rarity: 0, color: '#64748b', secondary: '#334155', accent: '#cbd5e1', metal: 0.88, rough: 0.36, glow: 0, pattern: 'brushed', fx: 'none', handleColor: '#1e242b', ringColor: '#64748b' },
  { name: 'Desert Sandstorm', rarity: 0, color: '#d4a373', secondary: '#7f5539', accent: '#fefae0', metal: 0.46, rough: 0.6, glow: 0, pattern: 'tiger', fx: 'none', handleColor: '#3a2b1d', ringColor: '#b08968' },
  { name: 'Cobalt Brushed', rarity: 0, color: '#3b82f6', secondary: '#1e3a8a', accent: '#bfdbfe', metal: 0.92, rough: 0.25, glow: 0.08, pattern: 'brushed', fx: 'none', handleColor: '#111827', ringColor: '#60a5fa' },
  { name: 'Ironwood', rarity: 0, color: '#78350f', secondary: '#292524', accent: '#d6d3d1', metal: 0.65, rough: 0.48, glow: 0, pattern: 'damascus', fx: 'none', handleColor: '#1c1917', ringColor: '#a8a29e' },
  // Rare (5 new -> 72..76)
  { name: 'Arctic Viper', rarity: 1, color: '#e2e8f0', secondary: '#1e293b', accent: '#38bdf8', metal: 0.88, rough: 0.22, glow: 0.24, pattern: 'scales', fx: 'ice', handleColor: '#182230', ringColor: '#7dd3fc' },
  { name: 'Toxic Grid', rarity: 1, color: '#22c55e', secondary: '#052e16', accent: '#bef264', metal: 0.82, rough: 0.26, glow: 0.32, pattern: 'digital', fx: 'venom', handleColor: '#121c14', ringColor: '#84cc16' },
  { name: 'Crimson Tiger', rarity: 1, color: '#dc2626', secondary: '#18181b', accent: '#fca5a5', metal: 0.86, rough: 0.24, glow: 0.25, pattern: 'tiger', fx: 'none', handleColor: '#181214', ringColor: '#ef4444' },
  { name: 'Solar Damascus', rarity: 1, color: '#f59e0b', secondary: '#451a03', accent: '#fde68a', metal: 0.96, rough: 0.2, glow: 0.28, pattern: 'damascus', fx: 'none', handleColor: '#22170d', ringColor: '#fbbf24' },
  { name: 'Electric Cobalt', rarity: 1, color: '#0ea5e9', secondary: '#0c1e38', accent: '#bae6fd', metal: 0.94, rough: 0.18, glow: 0.45, pattern: 'circuit', fx: 'electric', handleColor: '#101b29', ringColor: '#38bdf8' },
  // Epic (5 new -> 77..81)
  { name: 'Sakura Storm', rarity: 2, color: '#ec4899', secondary: '#3b0764', accent: '#fbcfe8', metal: 0.92, rough: 0.18, glow: 0.56, pattern: 'sakura', fx: 'sakura', handleColor: '#1c1020', ringColor: '#f472b6', clearcoat: 0.8 },
  { name: 'Cyber Amethyst', rarity: 2, color: '#9333ea', secondary: '#0f172a', accent: '#22d3ee', metal: 0.94, rough: 0.16, glow: 0.68, pattern: 'circuit', fx: 'glitch', handleColor: '#11111c', ringColor: '#c084fc', edgeColor: '#67e8f9', clearcoat: 0.85 },
  { name: 'Molten Obsidian', rarity: 2, color: '#ea580c', secondary: '#09090b', accent: '#fde047', metal: 0.92, rough: 0.2, glow: 0.64, pattern: 'obsidian', fx: 'fire', handleColor: '#141110', ringColor: '#f97316', edgeColor: '#fed7aa' },
  { name: 'Venom Circuit', rarity: 2, color: '#15803d', secondary: '#09090b', accent: '#a3e635', metal: 0.88, rough: 0.16, glow: 0.72, pattern: 'circuit', fx: 'venom', handleColor: '#0e1711', ringColor: '#4ade80', edgeColor: '#bef264' },
  { name: 'Crimson Frost', rarity: 2, color: '#be123c', secondary: '#0c2d48', accent: '#e0f2fe', metal: 0.95, rough: 0.14, glow: 0.58, pattern: 'frost', fx: 'ice', handleColor: '#191320', ringColor: '#fb7185', clearcoat: 0.9 },
  // Legendary (5 new -> 82..86)
  { name: 'Emerald Doppler', rarity: 3, color: '#10b981', secondary: '#022c22', accent: '#a7f3d0', metal: 1.0, rough: 0.09, glow: 0.74, pattern: 'marble', fx: 'holy', handleColor: '#0c1c16', ringColor: '#34d399', edgeColor: '#d1fae5', clearcoat: 1.0, iridescence: 0.7 },
  { name: 'Prismatic Katana', rarity: 3, color: '#06b6d4', secondary: '#7c3aed', accent: '#fde047', metal: 1.0, rough: 0.1, glow: 0.66, pattern: 'prismatic', fx: 'cosmic', handleColor: '#121222', ringColor: '#a855f7', clearcoat: 1.0, iridescence: 1.0 },
  { name: 'Solar Flare', rarity: 3, color: '#f97316', secondary: '#7c2d12', accent: '#fef08a', metal: 0.98, rough: 0.13, glow: 0.82, pattern: 'magma', fx: 'fire', handleColor: '#1b110b', ringColor: '#fb923c', edgeColor: '#fef9c3', clearcoat: 0.9 },
  { name: 'Imperial Gold', rarity: 3, color: '#eab308', secondary: '#451a03', accent: '#ffffff', metal: 1.0, rough: 0.1, glow: 0.62, pattern: 'goldfiligree', fx: 'holy', handleColor: '#1c160c', ringColor: '#facc15', clearcoat: 1.0 },
  { name: 'Cyber Glitchblade', rarity: 3, color: '#0ea5e9', secondary: '#18181b', accent: '#f43f5e', metal: 0.96, rough: 0.12, glow: 0.85, pattern: 'digital', fx: 'glitch', handleColor: '#0e0f17', ringColor: '#22d3ee', edgeColor: '#fb7185', clearcoat: 0.95 },
  // Mythic (5 new -> 87..91)
  { name: 'Demon Asura', rarity: 4, color: '#991b1b', secondary: '#090205', accent: '#facc15', metal: 1.0, rough: 0.1, glow: 1.45, pattern: 'bloodmoon', fx: 'fire', handleColor: '#120608', ringColor: '#dc2626', edgeColor: '#fde047', clearcoat: 1.0, iridescence: 0.5 },
  { name: 'Chrono Singularity', rarity: 4, color: '#0ea5e9', secondary: '#0f0728', accent: '#f0abfc', metal: 1.0, rough: 0.08, glow: 1.4, pattern: 'cosmic', fx: 'cosmic', handleColor: '#0b091c', ringColor: '#38bdf8', edgeColor: '#e879f9', clearcoat: 1.0, iridescence: 1.0 },
  { name: 'Dragonfire Zenith', rarity: 4, color: '#ea580c', secondary: '#1c0505', accent: '#fef08a', metal: 0.98, rough: 0.1, glow: 1.38, pattern: 'scales', fx: 'fire', handleColor: '#170907', ringColor: '#f97316', edgeColor: '#fef9c3', clearcoat: 0.95 },
  { name: 'Void Eclipse', rarity: 4, color: '#3b0764', secondary: '#020205', accent: '#e879f9', metal: 1.0, rough: 0.09, glow: 1.36, pattern: 'obsidian', fx: 'shadow', handleColor: '#07050c', ringColor: '#a855f7', edgeColor: '#f5d0fe', clearcoat: 1.0 },
  { name: 'Celestial Diamond', rarity: 4, color: '#7dd3fc', secondary: '#1e1b4b', accent: '#fef08a', metal: 1.0, rough: 0.06, glow: 1.32, pattern: 'aurora', fx: 'holy', handleColor: '#14182a', ringColor: '#bae6fd', edgeColor: '#ffffff', clearcoat: 1.0, iridescence: 1.0 },
];

export const SKILL_EVOLVE_STEP = 50;

export const ABILITIES: Record<AbilityId, AbilityDef> = {
  // Original Skills (Dash moved to built-in [Q] key)
  blink: { id: 'blink', name: 'Blink Step', rarity: 0, cooldown: 2.0, desc: 'Instant 9m teleport forward' },
  flash: { id: 'flash', name: 'Flash', rarity: 1, cooldown: 14.0, desc: 'Blinding aura around you' },
  frost: { id: 'frost', name: 'Frost Nova', rarity: 1, cooldown: 12.0, desc: 'Chills & damages nearby enemies' },
  smoke: { id: 'smoke', name: 'Smoke Bomb', rarity: 2, cooldown: 12.0, desc: 'Blinding smoke cloud ahead' },
  poison: { id: 'poison', name: 'Poison Cloud', rarity: 2, cooldown: 14.0, desc: 'Toxic zone damaging enemies over time' },
  thunder: { id: 'thunder', name: 'Thunder Strike', rarity: 3, cooldown: 16.0, desc: 'Lightning strikes up to 8 enemies' },
  heal: { id: 'heal', name: 'Vital Surge', rarity: 3, cooldown: 20.0, desc: 'Full HP heal + 40% Armor restore' },
  asura: { id: 'asura', name: 'Asura', rarity: 4, cooldown: 60.0, desc: '10s slow-mo rampage (Lv.50+ Demon: 20s full Time Stop!)' },
  cosmic: { id: 'cosmic', name: 'Cosmic Nova', rarity: 4, cooldown: 35.0, desc: 'Huge starlight blast obliterating area' },

  // Additional Playable Skills (Total 29 Skills)
  windwalk: { id: 'windwalk', name: 'Wind Walk', rarity: 0, cooldown: 9.0, desc: '6s gale speed boost + agility surge' },
  ironwall: { id: 'ironwall', name: 'Iron Guard', rarity: 0, cooldown: 11.0, desc: 'Fortifies armor shield & knocks enemies back' },
  shockwave: { id: 'shockwave', name: 'Seismic Slam', rarity: 1, cooldown: 11.0, desc: 'Shockwave ring slams & blasts enemies outward' },
  bloodlust: { id: 'bloodlust', name: 'Bloodlust', rarity: 1, cooldown: 15.0, desc: '8s vampiric knife hits heal HP + faster throws' },
  ricochet: { id: 'ricochet', name: 'Blade Echo', rarity: 1, cooldown: 14.0, desc: '8s throws unleash twin bonus echo daggers' },
  magnet: { id: 'magnet', name: 'Coin Vortex', rarity: 1, cooldown: 16.0, desc: 'Pulls enemies inward & grants +50% coin rush' },
  berserk: { id: 'berserk', name: 'Berserk Fury', rarity: 2, cooldown: 18.0, desc: '9s double throw speed & +45% blade power' },
  vortex: { id: 'vortex', name: 'Gravity Vortex', rarity: 2, cooldown: 17.0, desc: 'Black hole field drags & crushes bots over time' },
  phantom: { id: 'phantom', name: 'Phantom Barrage', rarity: 2, cooldown: 13.0, desc: 'Fires 9 spectral piercing knives in a wide fan' },
  chain: { id: 'chain', name: 'Chain Arc', rarity: 2, cooldown: 14.0, desc: 'Volt arcs leap across up to 10 nearby enemies' },
  chrono_slow: { id: 'chrono_slow', name: 'Chrono Field', rarity: 2, cooldown: 20.0, desc: '8s stasis dome slowing bots & knives inside by 80%' },
  meteor: { id: 'meteor', name: 'Meteor Rain', rarity: 3, cooldown: 22.0, desc: 'Drops 6 blazing sky meteors blasting the arena' },
  overdrive: { id: 'overdrive', name: 'Overdrive', rarity: 3, cooldown: 18.0, desc: 'Resets mobility CDs + 10s hyper speed & throw rate' },
  crimson_scythe: { id: 'crimson_scythe', name: 'Crimson Crescent', rarity: 3, cooldown: 16.0, desc: '5 giant crimson crescent blades slice through squads' },
  turret_overcharge: { id: 'turret_overcharge', name: 'Fortress Surge', rarity: 3, cooldown: 24.0, desc: 'Repairs Wave guns + massive 2× damage aura for 10s' },
  phoenix: { id: 'phoenix', name: 'Phoenix Rebirth', rarity: 3, cooldown: 24.0, desc: 'Heals 100 HP + erupts fiery ring scorching all foes' },
  void_rift: { id: 'void_rift', name: 'Void Singularity', rarity: 4, cooldown: 32.0, desc: 'Tears open a 7s void rift crushing bots & blades' },
  dragon_breath: { id: 'dragon_breath', name: 'Dragon Tempest', rarity: 4, cooldown: 28.0, desc: 'Unleashes 14 dragonfire knives + burning cyclone' },
  celestial: { id: 'celestial', name: 'Celestial Judgment', rarity: 4, cooldown: 34.0, desc: 'Sky pillars smite 14 enemies + full heal & armor boost' },
  eclipse: { id: 'eclipse', name: 'Solar Eclipse', rarity: 4, cooldown: 36.0, desc: '10s eclipse mode: scorch aura, hyper throw & +80% dmg' },
};

export interface SkillEvolutionInfo {
  tier: number;
  tierLabel: string;
  evolvedName: string;
  evolutionPerk: string;
  nextEvolutionLevel: number;
  powerMult: number;
  radiusMult: number;
  cooldownMult: number;
  durationSec: number;
  isDemonTimeStop: boolean;
}

const EVOLVED_SKILL_PERKS: Record<AbilityId, string> = {
  blink: 'Detonates a phase plasma blast on arrival & boosts move speed',
  flash: 'Scorches blinded targets & slows their movement dramatically',
  frost: 'Deep-freezes rivals almost solid & fires radial ice shards',
  smoke: 'Toxic shadow fog deals damage over time inside the cloud',
  poison: 'Spawns twin corrosive zones with lethal blight ticks',
  thunder: 'Double lightning strikes chain across up to 14 targets',
  heal: 'Grants +35% overheal armor buffer & shaves active cooldowns',
  asura: 'DEMON TIME STOP: Freezes all enemies & incoming knives for 20s!',
  cosmic: 'Triggers twin collapsing starlight shockwaves for massive damage',
  windwalk: 'Grants triple-knife throw spread & gale speed surge',
  ironwall: 'Reflects an armored shockwave & doubles barrier defense',
  shockwave: 'Twin tectonic slam rings launch & stun nearby rivals',
  bloodlust: 'Every hit siphons +14 HP + unlocks rapid fury throws',
  ricochet: 'Every throw unleashes a 5-blade mirage dagger fan',
  magnet: 'Gold singularity crushes pulled rivals + 2× coin surge',
  berserk: 'Radiates flame nova pulses while unleashing hyper throws',
  vortex: 'Twin gravity singularities crush enemies twice as hard',
  phantom: 'Fires a 360° spectral blade ring + forward piercing volley',
  chain: 'Tesla arcs jump twice across foes & stun-shock targets',
  chrono_slow: 'Time prison freezes enemies in range & speeds up your throws',
  meteor: 'Drops double starfall meteor clusters scorching the arena',
  overdrive: 'Instantly resets ability CDs + triple-fan hyper throws',
  crimson_scythe: 'Launches twin crossing blood crescent waves + vamp heal',
  turret_overcharge: 'Calls orbital lightning bolts + maxes Wave turret fire',
  phoenix: 'Activates brief solar invulnerability + twin fire rings',
  void_rift: 'Null explosion detonates after crushing enemies inward',
  dragon_breath: 'Breathes sustained dragonfire cyclones + 18 flame blades',
  celestial: 'Smites 18 enemies with sky pillars + restores full armor',
  eclipse: 'Slows world time while firing double solar-eclipse blades',
};

const EVOLVED_SKILL_NAMES: Record<AbilityId, readonly [string, string, string, string, string]> = {
  blink: ['Blink Step', 'Phase Blink', 'Rift Walk', 'Void Warp', 'Omnipresent Step'],
  flash: ['Flash', 'Solar Flash', 'Supernova Flash', 'Blinding Halo', 'Sunburst Requiem'],
  frost: ['Frost Nova', 'Glacial Nova', 'Permafrost Zero', 'Absolute Glacier', 'Eternal Ice Age'],
  smoke: ['Smoke Bomb', 'Shadow Veil', 'Phantom Shroud', 'Abyssal Fog', 'Eclipse Mist'],
  poison: ['Poison Cloud', 'Venom Plague', 'Biohazard Storm', 'Hydra Blight', 'Venom Apocalypse'],
  thunder: ['Thunder Strike', 'Storm Judgment', 'Raijin Wrath', 'Divine Thunderbolt', 'Skybreaker'],
  heal: ['Vital Surge', 'Phoenix Pulse', 'Sacred Revival', 'Immortal Aegis', 'Divine Genesis'],
  asura: ['Asura', 'Demon Asura', 'Archdemon Asura', 'Abyssal Demon', 'Chrono Demon God'],
  cosmic: ['Cosmic Nova', 'Nebula Collapse', 'Galaxy Shatter', 'Quasar Annihilation', 'Big Bang'],
  windwalk: ['Wind Walk', 'Cyclone Stride', 'Typhoon Spirit', 'Sky Emperor Step', 'Zephyr God'],
  ironwall: ['Iron Guard', 'Titan Bastion', 'Aegis Fortress', 'Adamantine Wall', 'Unbreakable Citadel'],
  shockwave: ['Seismic Slam', 'Tectonic Break', 'Earthshatter', 'Continental Quake', 'Planet Splitter'],
  bloodlust: ['Bloodlust', 'Crimson Hunger', 'Vampire Lord', 'Scarlet Sovereign', 'Immortal Feast'],
  ricochet: ['Blade Echo', 'Twin Phantoms', 'Mirage Armory', 'Thousand Cuts', 'Infinite Blades'],
  magnet: ['Coin Vortex', 'Gold Singularity', 'Emperor Pull', 'Treasury Implosion', 'Midas Blackhole'],
  berserk: ['Berserk Fury', 'Warlord Rage', 'Blood God Frenzy', 'Carnage Trance', 'Endless Wrath'],
  vortex: ['Gravity Vortex', 'Event Horizon', 'Dark Collapse', 'Singularity Maw', 'Cosmic Crunch'],
  phantom: ['Phantom Barrage', 'Specter Volley', 'Ghost Legion', 'Wraith Storm', 'Reaper Barrage'],
  chain: ['Chain Arc', 'Tesla Tempest', 'Plasma Web', 'Storm Lattice', 'Infinite Voltage'],
  chrono_slow: ['Chrono Field', 'Time Prison', 'Stasis Domain', 'Clockwork Abyss', 'Eternity Freeze'],
  meteor: ['Meteor Rain', 'Starfall Apocalypse', 'Comet Barrage', 'Hellfire Skies', 'Astral Extinction'],
  overdrive: ['Overdrive', 'Hyperdrive', 'Reactor Meltdown', 'Quantum Surge', 'Limitless Break'],
  crimson_scythe: ['Crimson Crescent', 'Demon Slash', 'Blood Moon Arc', 'Reaper Crescent', 'Reality Cleave'],
  turret_overcharge: ['Fortress Surge', 'Orbital Battery', 'Apex Arsenal', 'Bastion Protocol', 'Omega Defense'],
  phoenix: ['Phoenix Rebirth', 'Immortal Flame', 'Sunbird Ascension', 'Solar Resurrection', 'Eternal Phoenix'],
  void_rift: ['Void Singularity', 'Abyss Tear', 'Oblivion Rift', 'Dimension Maw', 'Null Existence'],
  dragon_breath: ['Dragon Tempest', 'Wyrm Inferno', 'Elder Dragon Fury', 'Celestial Wyrm', 'Primordial Flame'],
  celestial: ['Celestial Judgment', 'Seraphim Smite', 'Heavenly Verdict', 'Archangel Decree', 'Divine Apocalypse'],
  eclipse: ['Solar Eclipse', 'Demon Eclipse', 'Blood Eclipse', 'Void Eclipse', 'Eternal Night'],
};

const BASE_SKILL_DURATIONS: Partial<Record<AbilityId, number>> = {
  flash: 5.0,
  smoke: 8.0,
  poison: 8.0,
  asura: 10.0,
  windwalk: 6.0,
  ironwall: 8.0,
  bloodlust: 8.0,
  ricochet: 8.0,
  magnet: 7.0,
  berserk: 9.0,
  vortex: 6.5,
  chrono_slow: 8.0,
  overdrive: 10.0,
  turret_overcharge: 10.0,
  void_rift: 7.0,
  eclipse: 10.0,
};

export function getSkillEvolutionTier(skillLevel: number): number {
  const safe = Math.max(1, Math.floor(Number.isFinite(skillLevel) ? skillLevel : 1));
  return Math.floor(safe / SKILL_EVOLVE_STEP);
}

export function getSkillEvolutionTierLabel(tier: number): string {
  if (tier <= 0) return 'Base Form';
  if (tier === 1) return 'Demon / Evolved (Lv.50+)';
  if (tier === 2) return 'Arch-Evolved (Lv.100+)';
  if (tier === 3) return 'Mythic Form (Lv.150+)';
  return `Eternal Form (Lv.${tier * SKILL_EVOLVE_STEP}+)`;
}

export function getSkillEvolutionInfo(abilityId: AbilityId, skillLevel = 1): SkillEvolutionInfo {
  const safeLevel = Math.max(1, Math.floor(Number.isFinite(skillLevel) ? skillLevel : 1));
  const tier = getSkillEvolutionTier(safeLevel);
  const names = EVOLVED_SKILL_NAMES[abilityId];
  const evolvedName = names[Math.min(names.length - 1, tier)] ?? ABILITIES[abilityId].name;
  const evolutionPerk = EVOLVED_SKILL_PERKS[abilityId];
  const nextEvolutionLevel = (tier + 1) * SKILL_EVOLVE_STEP;
  const isDemonTimeStop = abilityId === 'asura' && tier >= 1;
  const baseDur = BASE_SKILL_DURATIONS[abilityId] ?? 6.0;
  const durationSec =
    abilityId === 'asura'
      ? tier >= 1
        ? 20 + (tier - 1) * 3
        : 10.0
      : Math.round((baseDur + tier * 2.5) * 10) / 10;

  return {
    tier,
    tierLabel: getSkillEvolutionTierLabel(tier),
    evolvedName,
    evolutionPerk,
    nextEvolutionLevel,
    powerMult: Math.round((1 + tier * 0.75) * 100) / 100,
    radiusMult: Math.round((1 + Math.min(4, tier) * 0.25) * 100) / 100,
    cooldownMult: Math.max(0.4, Math.round((1 - tier * 0.12) * 100) / 100),
    durationSec,
    isDemonTimeStop,
  };
}

export function getSkillLevelUpgradeCost(level: number): number {
  const n = Math.max(0, level - 1);
  return Math.floor(420 + n * 260 + Math.pow(n, 1.32) * 38);
}

function makeChar(
  name: string,
  rarity: number,
  skin: string,
  shirt: string,
  pants: string,
  overrides: Partial<CharacterDef> = {}
): CharacterDef {
  return {
    name,
    rarity,
    skin,
    shirt,
    pants,
    face: 'eyes',
    faceColor: '#111111',
    acc: 'none',
    accColor: '#ffffff',
    glow: 0,
    glowColor: '#ffffff',
    ...overrides,
  };
}

export const CHARACTERS: CharacterDef[] = [
  makeChar('Rookie', 0, '#ffd933', '#3373ff', '#338c4d'),
  makeChar('Desert Scout', 0, '#d99966', '#c2a873', '#594d33', { acc: 'cape', accColor: '#99804d' }),
  makeChar('Ranger', 1, '#b3e680', '#4d6633', '#594026', { acc: 'scarf', accColor: '#ff801a' }),
  makeChar('Sky Pilot', 1, '#f2f2f7', '#3399e6', '#80808c', { face: 'visor', faceColor: '#4de6ff' }),
  makeChar('Frost Warden', 2, '#99d9ff', '#e6f2ff', '#6699d9', {
    face: 'visor',
    faceColor: '#80ffff',
    acc: 'crown',
    accColor: '#b3f2ff',
    glow: 0.4,
    glowColor: '#80e6ff',
  }),
  makeChar('Inferno Monk', 2, '#ff801a', '#cc1a1a', '#1a1a1a', {
    acc: 'halo',
    accColor: '#ff991a',
    glow: 0.5,
    glowColor: '#ff661a',
  }),
  makeChar('Shadow Ninja', 3, '#1a1a1f', '#0d0d12', '#14141a', {
    face: 'glow_eyes',
    faceColor: '#ff1a1a',
    acc: 'scarf',
    accColor: '#cc0d0d',
  }),
  makeChar('Storm Duelist', 3, '#f2f2f2', '#f2f2ff', '#1a1a1f', {
    face: 'glow_eyes',
    faceColor: '#4dccff',
    acc: 'cape',
    accColor: '#0d0d14',
    glow: 0.3,
    glowColor: '#4dccff',
  }),
  // 8 New Hero Character Skins (Total 16 Heroes)
  makeChar('Cyber Scout', 1, '#94a3b8', '#0f172a', '#020617', {
    face: 'visor',
    faceColor: '#22d3ee',
    acc: 'scarf',
    accColor: '#06b6d4',
    glow: 0.4,
    glowColor: '#22d3ee',
  }),
  makeChar('Jade Ronin', 1, '#d9f99d', '#14532d', '#052e16', {
    face: 'eyes',
    faceColor: '#bef264',
    acc: 'scarf',
    accColor: '#22c55e',
    glow: 0.35,
    glowColor: '#4ade80',
  }),
  makeChar('Chrono Mage', 2, '#e0f2fe', '#312e81', '#1e1b4b', {
    face: 'glow_eyes',
    faceColor: '#38bdf8',
    acc: 'cape',
    accColor: '#6366f1',
    glow: 0.65,
    glowColor: '#38bdf8',
  }),
  makeChar('Crimson Knight', 2, '#475569', '#7f1d1d', '#18181b', {
    face: 'visor',
    faceColor: '#f87171',
    acc: 'cape',
    accColor: '#dc2626',
    glow: 0.55,
    glowColor: '#ef4444',
  }),
  makeChar('Void Walker', 3, '#1e1b4b', '#09090b', '#030308', {
    face: 'glow_eyes',
    faceColor: '#e879f9',
    acc: 'arms',
    accColor: '#a855f7',
    glow: 0.8,
    glowColor: '#c084fc',
  }),
  makeChar('Solar Paladin', 3, '#fde68a', '#b45309', '#451a03', {
    face: 'visor',
    faceColor: '#fef08a',
    acc: 'halo',
    accColor: '#facc15',
    glow: 0.75,
    glowColor: '#fbbf24',
  }),
  makeChar('Demon Overlord', 4, '#7f1d1d', '#1c0505', '#090205', {
    face: 'glow_eyes',
    faceColor: '#fde047',
    acc: 'arms',
    accColor: '#dc2626',
    glow: 1.0,
    glowColor: '#ef4444',
  }),
  makeChar('Celestial Seraph', 4, '#f8fafc', '#0284c7', '#1e293b', {
    face: 'glow_eyes',
    faceColor: '#bae6fd',
    acc: 'crown',
    accColor: '#facc15',
    glow: 0.95,
    glowColor: '#38bdf8',
  }),
];

export const CUSTOM_CHAR_NAME = 'Custom Hero';

export const CUSTOM_HEAD_OPTIONS: readonly { id: CustomHeadKind; label: string }[] = [
  { id: 'spiky', label: 'Spiky' },
  { id: 'short', label: 'Short' },
  { id: 'shaggy', label: 'Shaggy' },
  { id: 'bob', label: 'Bob' },
  { id: 'cap', label: 'Cap' },
  { id: 'hood', label: 'Hood' },
  { id: 'horns', label: 'Horns' },
  { id: 'headphones', label: 'DJ Cans' },
];

export function defaultCustomCharacter(): CharacterDef {
  return {
    name: CUSTOM_CHAR_NAME,
    rarity: 4,
    skin: '#ffd933',
    shirt: '#0ea5e9',
    pants: '#1e293b',
    face: 'visor',
    faceColor: '#38bdf8',
    acc: 'cape',
    accColor: '#f59e0b',
    glow: 0.45,
    glowColor: '#38bdf8',
    customHead: 'spiky',
  };
}

export function normalizeCustomCharacter(raw: unknown): CharacterDef {
  const base = defaultCustomCharacter();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<CharacterDef>;
  const validFaces: FaceKind[] = ['eyes', 'visor', 'glow_eyes'];
  const validAccs: AccessoryKind[] = ['none', 'scarf', 'cape', 'crown', 'halo', 'arms'];
  const validHeads: CustomHeadKind[] = CUSTOM_HEAD_OPTIONS.map((o) => o.id);
  const hex = (v: unknown, fallback: string) =>
    typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v) ? v : fallback;
  return {
    name: CUSTOM_CHAR_NAME,
    rarity: 4,
    skin: hex(r.skin, base.skin),
    shirt: hex(r.shirt, base.shirt),
    pants: hex(r.pants, base.pants),
    face: validFaces.includes(r.face as FaceKind) ? (r.face as FaceKind) : base.face,
    faceColor: hex(r.faceColor, base.faceColor),
    acc: validAccs.includes(r.acc as AccessoryKind) ? (r.acc as AccessoryKind) : base.acc,
    accColor: hex(r.accColor, base.accColor),
    glow: typeof r.glow === 'number' && Number.isFinite(r.glow) ? Math.max(0, Math.min(1, r.glow)) : base.glow,
    glowColor: hex(r.glowColor, base.glowColor),
    customHead: validHeads.includes(r.customHead as CustomHeadKind)
      ? (r.customHead as CustomHeadKind)
      : base.customHead,
  };
}

export const TRAINER_LINES = [
  'Keep your wrist loose. Release on the throw, not before.',
  'Armored bots take a lot more hits. Aim for the body after the armor breaks.',
  'Press [F] to trigger your equipped Active Skill and [Q] for a fast Dash.',
  'Open the Locker (B) for crates, knives, skills, and your custom hero skin.',
] as const;

export function getCharacter(name: string, customChar?: CharacterDef): CharacterDef {
  if (name === CUSTOM_CHAR_NAME) {
    return customChar ? { ...customChar, name: CUSTOM_CHAR_NAME } : defaultCustomCharacter();
  }
  return CHARACTERS.find((c) => c.name === name) ?? CHARACTERS[0];
}

export function randomCharacter(): CharacterDef {
  return CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)];
}

export function abilityForRarity(rarity: number): AbilityId | '' {
  const matches = (Object.keys(ABILITIES) as AbilityId[]).filter((id) => ABILITIES[id].rarity === rarity);
  if (matches.length === 0) return '';
  return matches[Math.floor(Math.random() * matches.length)];
}

export function rollRarity(luckBoost = false): number {
  const table: readonly number[] = luckBoost ? [38, 28, 21, 10, 3] : RARITY_CHANCE;
  const r = Math.random() * 100;
  let acc = 0;
  for (let i = 0; i < table.length; i++) {
    acc += table[i];
    if (r < acc) return i;
  }
  return 0;
}

export function rollRandomAbility(luckBoost = false): AbilityId {
  const rarity = rollRarity(luckBoost);
  const pick = abilityForRarity(rarity);
  return pick || 'blink';
}

export function knifeName(entry: InventoryEntry): string {
  const t = KNIFE_TYPES[entry.type] ?? KNIFE_TYPES[0];
  const s = SKINS[entry.skin] ?? SKINS[0];
  return `${s.name} ${t.name}`;
}

export function sameKnife(a: InventoryEntry, b: InventoryEntry): boolean {
  return a.type === b.type && a.skin === b.skin;
}

export function skinGradientCss(s: KnifeSkin): string {
  if (s.pattern === 'fade') {
    return 'linear-gradient(125deg, #facc15 0%, #f472b6 32%, #a855f7 56%, #06b6d4 82%, #10b981 100%)';
  }
  if (s.pattern === 'marble') {
    return `linear-gradient(125deg, ${s.color} 0%, ${s.accent} 45%, ${s.secondary} 100%)`;
  }
  if (s.pattern === 'aurora') {
    return 'linear-gradient(135deg, #10b981 0%, #22d3ee 40%, #8b5cf6 78%, #1e1b4b 100%)';
  }
  return `linear-gradient(135deg, ${s.secondary} 0%, ${s.color} 52%, ${s.accent} 100%)`;
}

export function defaultSave(): SaveData {
  return {
    coins: 0,
    crates: [0],
    inventory: [{ type: 0, skin: 0 }],
    equippedKnife: { type: 0, skin: 0 },
    ownedAbilities: ['blink'],
    equippedAbility: 'blink',
    abilityUses: { blink: SKILL_MAX_USES },
    ownedCharacters: ['Rookie'],
    equippedCharacter: 'Rookie',
    customCharacter: defaultCustomCharacter(),
    armorLevel: 0,
    armorHp: 0,
    damageLevel: 1,
    gunLevel: 1,
    skillLevel: 1,
    medkits: 1,
    bestDuelStreak: 0,
    platinumEmperor: false,
    pity: defaultPity(),
    stats: defaultPlayerStats(),
    quests: defaultQuestSave(),
    unlockedTitles: [],
    equippedTitle: '',
    ownedBadges: [],
    dailyLogin: defaultDailyLoginState(),
    turretSkins: defaultTurretSkins(),
    turretBulletTypes: defaultTurretBullets(),
  };
}

export function normalizeSaveData(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') return defaultSave();
  const d = raw as Partial<SaveData>;

  const inventory: InventoryEntry[] = Array.isArray(d.inventory)
    ? d.inventory
        .map((e) => ({
          type: Math.max(0, Math.min(KNIFE_TYPES.length - 1, Number(e?.type) || 0)),
          skin: Math.max(0, Math.min(SKINS.length - 1, Number(e?.skin) || 0)),
        }))
    : [{ type: 0, skin: 0 }];

  if (inventory.length === 0) inventory.push({ type: 0, skin: 0 });

  const crates = Array.isArray(d.crates)
    ? d.crates.map((c) => Math.max(0, Math.min(RARITY_NAMES.length - 1, Number(c) || 0)))
    : [];

  const validAbilities = Object.keys(ABILITIES) as AbilityId[];
  const ownedAbilities = Array.isArray(d.ownedAbilities)
    ? d.ownedAbilities.filter((a): a is AbilityId => validAbilities.includes(a as AbilityId))
    : [];

  const equippedAbility: AbilityId | '' =
    d.equippedAbility && validAbilities.includes(d.equippedAbility as AbilityId)
      ? (d.equippedAbility as AbilityId)
      : '';

  const rawUses = (d.abilityUses && typeof d.abilityUses === 'object' ? d.abilityUses : {}) as Partial<Record<AbilityId, unknown>>;
  const abilityUses: Partial<Record<AbilityId, number>> = {};
  for (const ab of ownedAbilities) {
    const val = Number(rawUses[ab]);
    abilityUses[ab] = Number.isFinite(val)
      ? Math.max(0, Math.min(SKILL_MAX_USES, Math.floor(val)))
      : SKILL_MAX_USES;
  }

  const ownedCharacters = Array.isArray(d.ownedCharacters) && d.ownedCharacters.length > 0
    ? d.ownedCharacters.map(String).filter((name) => name !== 'Asura')
    : ['Rookie'];
  if (ownedCharacters.length === 0) ownedCharacters.push('Rookie');

  const equippedCharacter =
    typeof d.equippedCharacter === 'string' && d.equippedCharacter && d.equippedCharacter !== 'Asura'
      ? d.equippedCharacter
      : 'Rookie';

  const ek = d.equippedKnife ?? { type: 0, skin: 0 };
  const equippedKnife: InventoryEntry = {
    type: Math.max(0, Math.min(KNIFE_TYPES.length - 1, Number(ek.type) || 0)),
    skin: Math.max(0, Math.min(SKINS.length - 1, Number(ek.skin) || 0)),
  };

  const armorLevel = Math.max(0, Math.floor(Number(d.armorLevel) || 0));
  const maxArm = getArmorMax(armorLevel);
  const rawArmorHp = Number(d.armorHp);
  const armorHp = armorLevel <= 0
    ? 0
    : Math.max(0, Math.min(maxArm, Number.isFinite(rawArmorHp) ? rawArmorHp : maxArm));
  const damageLevel = Math.max(1, Math.min(1_000_000, Math.floor(Number(d.damageLevel) || 1)));
  const gunLevel = Math.max(1, Math.min(1_000_000, Math.floor(Number(d.gunLevel) || 1)));
  const skillLevel = Math.max(1, Math.min(1_000_000, Math.floor(Number(d.skillLevel) || 1)));
  const rawMedkits = Number(d.medkits);
  const medkits = Number.isFinite(rawMedkits)
    ? Math.max(0, Math.min(MAX_MEDKITS, Math.floor(rawMedkits)))
    : 1;

  const rawCoins = Number(d.coins);
  const coins = Number.isFinite(rawCoins)
    ? Math.max(0, Math.min(MAX_COINS, Math.floor(rawCoins)))
    : 0;

  return {
    coins,
    crates,
    inventory,
    equippedKnife,
    ownedAbilities,
    equippedAbility,
    abilityUses,
    ownedCharacters,
    equippedCharacter,
    customCharacter: normalizeCustomCharacter(d.customCharacter),
    armorLevel,
    armorHp,
    damageLevel,
    gunLevel,
    skillLevel,
    medkits,
    bestDuelStreak: Math.max(0, Math.floor(Number(d.bestDuelStreak) || 0)),
    platinumEmperor: Boolean(d.platinumEmperor) || (Array.isArray(d.ownedBadges) && d.ownedBadges.includes('platinum_emperor')),
    pity: normalizePity(d.pity),
    stats: normalizePlayerStats(d.stats),
    quests: normalizeQuestSave(d.quests),
    unlockedTitles: normalizeUnlockedTitles(d.unlockedTitles),
    equippedTitle: (() => {
      const unlocked = normalizeUnlockedTitles(d.unlockedTitles);
      const eq = typeof d.equippedTitle === 'string' ? d.equippedTitle : '';
      return eq && unlocked.includes(eq) ? eq : '';
    })(),
    ownedBadges: normalizeOwnedBadges(d.ownedBadges, Boolean(d.platinumEmperor)),
    dailyLogin: normalizeDailyLoginState(d.dailyLogin),
    turretSkins: normalizeTurretSkins(d.turretSkins),
    turretBulletTypes: normalizeTurretBullets(d.turretBulletTypes),
  };
}

export function applyDailyLoginClaim(
  save: SaveData,
  now: Date = new Date()
): { nextSave: SaveData; claim: DailyLoginClaimResult } | null {
  const base = normalizeSaveData(save);
  const evalResult = evaluateDailyLogin(base.dailyLogin, now);
  if (!evalResult.canClaim) return null;

  const reward = evalResult.nextReward;
  const baseCoins = Math.round(reward.coins * evalResult.streakBonusMult);
  let dupSkinCoins = 0;
  let skinGranted: DailyLoginClaimResult['skinGranted'] = null;
  const inventory = base.inventory.slice();

  if (reward.skin) {
    const knifeType = Math.max(0, Math.min(KNIFE_TYPES.length - 1, reward.skin.knifeType));
    const skinIndex = Math.max(0, Math.min(SKINS.length - 1, reward.skin.skinIndex));
    const entry: InventoryEntry = { type: knifeType, skin: skinIndex };
    const alreadyOwned = inventory.some((e) => sameKnife(e, entry));
    if (alreadyOwned) {
      dupSkinCoins = Math.round(reward.skin.duplicateBonusCoins * evalResult.streakBonusMult);
    } else {
      inventory.push(entry);
    }
    skinGranted = { knifeType, skinIndex, isNew: !alreadyOwned };
  }

  const totalCoinsGranted = baseCoins + dupSkinCoins;
  const nextCoins = Math.min(MAX_COINS, base.coins + totalCoinsGranted);
  const cratesGranted = [...reward.crates];
  const nextCrates = [...base.crates, ...cratesGranted];
  const newBestStreak = Math.max(base.dailyLogin.bestStreak, evalResult.nextStreak);

  const nextSave: SaveData = {
    ...base,
    coins: nextCoins,
    crates: nextCrates,
    inventory,
    stats: {
      ...base.stats,
      totalCoinsEarned: base.stats.totalCoinsEarned + totalCoinsGranted,
    },
    dailyLogin: {
      streak: evalResult.nextStreak,
      bestStreak: newBestStreak,
      lastClaimDay: evalResult.todayKey,
      totalClaims: base.dailyLogin.totalClaims + 1,
    },
  };

  return {
    nextSave,
    claim: {
      claimedDay: evalResult.rewardDay,
      newStreak: evalResult.nextStreak,
      bestStreak: newBestStreak,
      lastClaimDay: evalResult.todayKey,
      coinsGranted: totalCoinsGranted,
      streakBonusMult: evalResult.streakBonusMult,
      dupSkinCoins,
      cratesGranted,
      skinGranted,
    },
  };
}

export function buyNextDayReward(
  save: SaveData,
  now: Date = new Date()
): { nextSave: SaveData; claim: DailyLoginClaimResult } | null {
  const base = normalizeSaveData(save);
  const nextStreak = base.dailyLogin.streak + 1;
  const rewardDay = ((nextStreak - 1) % 7) + 1;
  const reward = DAILY_LOGIN_REWARDS[rewardDay - 1];
  const streakBonusMult = getStreakBonusMult(nextStreak);
  const cost = rewardDay === 7 ? 1_000_000_000 : 100_000_000;

  if (base.coins < cost) return null;

  const baseCoins = Math.round(reward.coins * streakBonusMult);
  let dupSkinCoins = 0;
  let skinGranted: DailyLoginClaimResult['skinGranted'] = null;
  const inventory = base.inventory.slice();

  if (reward.skin) {
    const knifeType = Math.max(0, Math.min(KNIFE_TYPES.length - 1, reward.skin.knifeType));
    const skinIndex = Math.max(0, Math.min(SKINS.length - 1, reward.skin.skinIndex));
    const entry: InventoryEntry = { type: knifeType, skin: skinIndex };
    const alreadyOwned = inventory.some((e) => sameKnife(e, entry));
    if (alreadyOwned) {
      dupSkinCoins = Math.round(reward.skin.duplicateBonusCoins * streakBonusMult);
    } else {
      inventory.push(entry);
    }
    skinGranted = { knifeType, skinIndex, isNew: !alreadyOwned };
  }

  const totalCoinsGranted = baseCoins + dupSkinCoins;
  const nextCoins = Math.max(0, base.coins - cost + totalCoinsGranted);
  const cratesGranted = [...reward.crates];
  const nextCrates = [...base.crates, ...cratesGranted];
  const newBestStreak = Math.max(base.dailyLogin.bestStreak, nextStreak);
  const todayKey = getUtcDayKey(now);

  const nextSave: SaveData = {
    ...base,
    coins: nextCoins,
    crates: nextCrates,
    inventory,
    stats: {
      ...base.stats,
      totalCoinsEarned: base.stats.totalCoinsEarned + totalCoinsGranted,
    },
    dailyLogin: {
      streak: nextStreak,
      bestStreak: newBestStreak,
      lastClaimDay: todayKey,
      totalClaims: base.dailyLogin.totalClaims + 1,
    },
  };

  return {
    nextSave,
    claim: {
      claimedDay: rewardDay,
      newStreak: nextStreak,
      bestStreak: newBestStreak,
      lastClaimDay: todayKey,
      coinsGranted: totalCoinsGranted,
      streakBonusMult,
      dupSkinCoins,
      cratesGranted,
      skinGranted,
    },
  };
}

export function getAccountStorageKey(accountKey?: string | null): string {
  const clean = typeof accountKey === 'string'
    ? accountKey.trim().toLowerCase().replace(/[^a-z0-9_]/g, '')
    : '';
  return clean ? `blade_arena_3d_save_v2_${clean}` : SAVE_STORAGE_KEY;
}

export function loadSave(accountKey?: string | null): SaveData {
  try {
    if (typeof localStorage === 'undefined') return defaultSave();
    const raw = localStorage.getItem(getAccountStorageKey(accountKey));
    if (!raw) return defaultSave();
    return normalizeSaveData(JSON.parse(raw));
  } catch {
    return defaultSave();
  }
}

export function persistSave(data: SaveData, accountKey?: string | null): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(getAccountStorageKey(accountKey), JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

