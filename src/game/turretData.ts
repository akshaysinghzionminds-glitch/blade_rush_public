export type TurretBulletType = 'normal' | 'rare' | 'mythic';

export interface TurretBulletDef {
  id: TurretBulletType;
  name: string;
  damageMultiplier: number; // 1.0, 2.0, 4.0
  tracerColor: string;
  muzzleColor: string;
  glowColor: string;
  label: string;
  tier: string;
  description: string;
}

export const TURRET_BULLET_DEFS: Record<TurretBulletType, TurretBulletDef> = {
  normal: {
    id: 'normal',
    name: 'Normal Kinetic Bullet',
    damageMultiplier: 1.0,
    tracerColor: '#fde047',
    muzzleColor: '#fef08a',
    glowColor: '#eab308',
    label: '1× Damage',
    tier: 'Standard',
    description: 'High-velocity tungsten-tipped round dealing standard 1× base damage.',
  },
  rare: {
    id: 'rare',
    name: 'Rare Plasma Bullet',
    damageMultiplier: 2.0,
    tracerColor: '#38bdf8',
    muzzleColor: '#67e8f9',
    glowColor: '#0284c7',
    label: '2× Damage',
    tier: 'Rare Plasma',
    description: 'Cobalt ion supercharged plasma round dealing doubled 2× base damage.',
  },
  mythic: {
    id: 'mythic',
    name: 'Mythic Cosmic Bullet',
    damageMultiplier: 4.0,
    tracerColor: '#f43f5e',
    muzzleColor: '#fb7185',
    glowColor: '#e11d48',
    label: '4× Damage',
    tier: 'Mythic Cosmic',
    description: 'Antimatter cosmic singularity round dealing devastating 4× base damage.',
  },
};

export const TURRET_NAMES = [
  'Turret 1 (West Battery)',
  'Turret 2 (East Battery)',
  'Turret 3 (South-West Flank)',
  'Turret 4 (South-East Flank)',
  'Turret 5 (North Gate)',
  'Turret 6 (South Gate)',
] as const;

export interface TurretSkinDef {
  id: number;
  name: string;
  tier: 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
  rarity: number;
  bodyColor: string;
  barrelColor: string;
  ringColor: string;
  roughness: number;
  metalness: number;
}

// 100 Unique Handcrafted Turret Skins (Common: 0-24, Rare: 25-49, Epic: 50-74, Legendary: 75-89, Mythic: 90-99)
export const TURRET_SKINS: readonly TurretSkinDef[] = [
  // --- Common Tiers (0-24) ---
  { id: 0, name: 'Tactical Steel', tier: 'common', rarity: 0, bodyColor: '#334155', barrelColor: '#0f172a', ringColor: '#94a3b8', roughness: 0.42, metalness: 0.78 },
  { id: 1, name: 'Desert Camo', tier: 'common', rarity: 0, bodyColor: '#78593a', barrelColor: '#45321f', ringColor: '#d4b996', roughness: 0.65, metalness: 0.35 },
  { id: 2, name: 'Urban Grey', tier: 'common', rarity: 0, bodyColor: '#475569', barrelColor: '#1e293b', ringColor: '#cbd5e1', roughness: 0.48, metalness: 0.65 },
  { id: 3, name: 'Olive Drab', tier: 'common', rarity: 0, bodyColor: '#3f4f34', barrelColor: '#20281b', ringColor: '#a3b19b', roughness: 0.58, metalness: 0.45 },
  { id: 4, name: 'Rust Iron', tier: 'common', rarity: 0, bodyColor: '#7c3f25', barrelColor: '#3d1f12', ringColor: '#f97316', roughness: 0.72, metalness: 0.52 },
  { id: 5, name: 'Slate Matte', tier: 'common', rarity: 0, bodyColor: '#1e293b', barrelColor: '#0f172a', ringColor: '#64748b', roughness: 0.82, metalness: 0.25 },
  { id: 6, name: 'Arctic White', tier: 'common', rarity: 0, bodyColor: '#e2e8f0', barrelColor: '#94a3b8', ringColor: '#38bdf8', roughness: 0.35, metalness: 0.72 },
  { id: 7, name: 'Midnight Black', tier: 'common', rarity: 0, bodyColor: '#090d16', barrelColor: '#020617', ringColor: '#475569', roughness: 0.38, metalness: 0.88 },
  { id: 8, name: 'Bronze Plate', tier: 'common', rarity: 0, bodyColor: '#784d28', barrelColor: '#452b14', ringColor: '#d97706', roughness: 0.32, metalness: 0.85 },
  { id: 9, name: 'Industrial Safety', tier: 'common', rarity: 0, bodyColor: '#ca8a04', barrelColor: '#18181b', ringColor: '#fef08a', roughness: 0.45, metalness: 0.6 },
  { id: 10, name: 'Carbon Fiber', tier: 'common', rarity: 0, bodyColor: '#18181b', barrelColor: '#27272a', ringColor: '#71717a', roughness: 0.25, metalness: 0.9 },
  { id: 11, name: 'Gunmetal Blue', tier: 'common', rarity: 0, bodyColor: '#1e3a5f', barrelColor: '#0f172a', ringColor: '#60a5fa', roughness: 0.35, metalness: 0.82 },
  { id: 12, name: 'Police Navy', tier: 'common', rarity: 0, bodyColor: '#172554', barrelColor: '#0f172a', ringColor: '#3b82f6', roughness: 0.38, metalness: 0.75 },
  { id: 13, name: 'Forest Camo', tier: 'common', rarity: 0, bodyColor: '#2d4a22', barrelColor: '#14240f', ringColor: '#86efac', roughness: 0.62, metalness: 0.38 },
  { id: 14, name: 'Sandstorm Ochre', tier: 'common', rarity: 0, bodyColor: '#854d0e', barrelColor: '#422506', ringColor: '#fde047', roughness: 0.68, metalness: 0.42 },
  { id: 15, name: 'Chrome Silver', tier: 'common', rarity: 0, bodyColor: '#cbd5e1', barrelColor: '#64748b', ringColor: '#f8fafc', roughness: 0.15, metalness: 0.95 },
  { id: 16, name: 'Brushed Aluminum', tier: 'common', rarity: 0, bodyColor: '#94a3b8', barrelColor: '#475569', ringColor: '#e2e8f0', roughness: 0.28, metalness: 0.88 },
  { id: 17, name: 'Cobalt Sentry', tier: 'common', rarity: 0, bodyColor: '#1d4ed8', barrelColor: '#1e3a8a', ringColor: '#93c5fd', roughness: 0.34, metalness: 0.78 },
  { id: 18, name: 'Hazard Stripe', tier: 'common', rarity: 0, bodyColor: '#eab308', barrelColor: '#18181b', ringColor: '#facc15', roughness: 0.42, metalness: 0.58 },
  { id: 19, name: 'Heavy Cast Iron', tier: 'common', rarity: 0, bodyColor: '#292524', barrelColor: '#1c1917', ringColor: '#78716c', roughness: 0.78, metalness: 0.62 },
  { id: 20, name: 'Combat Khaki', tier: 'common', rarity: 0, bodyColor: '#715c3e', barrelColor: '#382e1e', ringColor: '#d6c7a7', roughness: 0.55, metalness: 0.44 },
  { id: 21, name: 'Marine Teal', tier: 'common', rarity: 0, bodyColor: '#0f766e', barrelColor: '#134e4a', ringColor: '#5eead4', roughness: 0.36, metalness: 0.76 },
  { id: 22, name: 'Steel Guard', tier: 'common', rarity: 0, bodyColor: '#52525b', barrelColor: '#27272a', ringColor: '#a1a1aa', roughness: 0.45, metalness: 0.75 },
  { id: 23, name: 'Base Titanium', tier: 'common', rarity: 0, bodyColor: '#64748b', barrelColor: '#334155', ringColor: '#94a3b8', roughness: 0.25, metalness: 0.85 },
  { id: 24, name: 'Reinforced Iron', tier: 'common', rarity: 0, bodyColor: '#3f3f46', barrelColor: '#18181b', ringColor: '#d4d4d8', roughness: 0.48, metalness: 0.8 },

  // --- Rare Tiers (25-49) ---
  { id: 25, name: 'Neon Blue', tier: 'rare', rarity: 1, bodyColor: '#0284c7', barrelColor: '#0c4a6e', ringColor: '#38bdf8', roughness: 0.22, metalness: 0.85 },
  { id: 26, name: 'Plasma Cyan', tier: 'rare', rarity: 1, bodyColor: '#0891b2', barrelColor: '#164e63', ringColor: '#22d3ee', roughness: 0.18, metalness: 0.88 },
  { id: 27, name: 'Acid Green', tier: 'rare', rarity: 1, bodyColor: '#4d7c0f', barrelColor: '#1a2e05', ringColor: '#a3e635', roughness: 0.32, metalness: 0.72 },
  { id: 28, name: 'Blaze Orange', tier: 'rare', rarity: 1, bodyColor: '#ea580c', barrelColor: '#7c2d12', ringColor: '#fb923c', roughness: 0.28, metalness: 0.8 },
  { id: 29, name: 'Amethyst Purple', tier: 'rare', rarity: 1, bodyColor: '#7e22ce', barrelColor: '#3b0764', ringColor: '#c084fc', roughness: 0.25, metalness: 0.82 },
  { id: 30, name: 'Frostbite Shimmer', tier: 'rare', rarity: 1, bodyColor: '#38bdf8', barrelColor: '#0369a1', ringColor: '#bae6fd', roughness: 0.15, metalness: 0.92 },
  { id: 31, name: 'Crimson Flare', tier: 'rare', rarity: 1, bodyColor: '#b91c1c', barrelColor: '#450a0a', ringColor: '#f87171', roughness: 0.3, metalness: 0.8 },
  { id: 32, name: 'Viper Green', tier: 'rare', rarity: 1, bodyColor: '#15803d', barrelColor: '#052e16', ringColor: '#4ade80', roughness: 0.25, metalness: 0.82 },
  { id: 33, name: 'Solar Yellow', tier: 'rare', rarity: 1, bodyColor: '#ca8a04', barrelColor: '#713f12', ringColor: '#fde047', roughness: 0.24, metalness: 0.84 },
  { id: 34, name: 'Royal Indigo', tier: 'rare', rarity: 1, bodyColor: '#4338ca', barrelColor: '#1e1b4b', ringColor: '#818cf8', roughness: 0.26, metalness: 0.85 },
  { id: 35, name: 'Electric Lime', tier: 'rare', rarity: 1, bodyColor: '#65a30d', barrelColor: '#1a2e05', ringColor: '#84cc16', roughness: 0.2, metalness: 0.86 },
  { id: 36, name: 'Biohazard Amber', tier: 'rare', rarity: 1, bodyColor: '#d97706', barrelColor: '#451a03', ringColor: '#fbbf24', roughness: 0.34, metalness: 0.78 },
  { id: 37, name: 'Thunder Blue', tier: 'rare', rarity: 1, bodyColor: '#2563eb', barrelColor: '#172554', ringColor: '#60a5fa', roughness: 0.22, metalness: 0.88 },
  { id: 38, name: 'Magma Red', tier: 'rare', rarity: 1, bodyColor: '#dc2626', barrelColor: '#7f1d1d', ringColor: '#ef4444', roughness: 0.28, metalness: 0.82 },
  { id: 39, name: 'Jade Dragon', tier: 'rare', rarity: 1, bodyColor: '#047857', barrelColor: '#064e3b', ringColor: '#34d399', roughness: 0.2, metalness: 0.85 },
  { id: 40, name: 'Quicksilver Mirror', tier: 'rare', rarity: 1, bodyColor: '#94a3b8', barrelColor: '#334155', ringColor: '#e0f2fe', roughness: 0.12, metalness: 0.98 },
  { id: 41, name: 'Deep Ocean Trench', tier: 'rare', rarity: 1, bodyColor: '#0369a1', barrelColor: '#082f49', ringColor: '#38bdf8', roughness: 0.22, metalness: 0.86 },
  { id: 42, name: 'Desert Mirage', tier: 'rare', rarity: 1, bodyColor: '#b45309', barrelColor: '#451a03', ringColor: '#fef08a', roughness: 0.35, metalness: 0.75 },
  { id: 43, name: 'Cyberpunk Magenta', tier: 'rare', rarity: 1, bodyColor: '#c026d3', barrelColor: '#4a044e', ringColor: '#f472b6', roughness: 0.18, metalness: 0.9 },
  { id: 44, name: 'Stealth Shadow', tier: 'rare', rarity: 1, bodyColor: '#111827', barrelColor: '#030712', ringColor: '#06b6d4', roughness: 0.24, metalness: 0.92 },
  { id: 45, name: 'Laser Ruby', tier: 'rare', rarity: 1, bodyColor: '#be123c', barrelColor: '#4c0519', ringColor: '#fb7185', roughness: 0.16, metalness: 0.9 },
  { id: 46, name: 'Titan Alloy Plated', tier: 'rare', rarity: 1, bodyColor: '#475569', barrelColor: '#0f172a', ringColor: '#38bdf8', roughness: 0.2, metalness: 0.92 },
  { id: 47, name: 'Toxic Slime', tier: 'rare', rarity: 1, bodyColor: '#3f6212', barrelColor: '#14532d', ringColor: '#22c55e', roughness: 0.32, metalness: 0.7 },
  { id: 48, name: 'Glacial Ice', tier: 'rare', rarity: 1, bodyColor: '#0284c7', barrelColor: '#082f49', ringColor: '#7dd3fc', roughness: 0.14, metalness: 0.94 },
  { id: 49, name: 'Cobalt Surge', tier: 'rare', rarity: 1, bodyColor: '#1e40af', barrelColor: '#1e1b4b', ringColor: '#93c5fd', roughness: 0.22, metalness: 0.88 },

  // --- Epic Tiers (50-74) ---
  { id: 50, name: 'Hyperdrive Neon', tier: 'epic', rarity: 2, bodyColor: '#9333ea', barrelColor: '#3b0764', ringColor: '#a855f7', roughness: 0.16, metalness: 0.92 },
  { id: 51, name: 'Dark Matter Void', tier: 'epic', rarity: 2, bodyColor: '#0a0a0f', barrelColor: '#1e1b4b', ringColor: '#8b5cf6', roughness: 0.15, metalness: 0.95 },
  { id: 52, name: 'Violet Void Surge', tier: 'epic', rarity: 2, bodyColor: '#6b21a8', barrelColor: '#2e1065', ringColor: '#d8b4fe', roughness: 0.18, metalness: 0.9 },
  { id: 53, name: 'Gold Trim Royal', tier: 'epic', rarity: 2, bodyColor: '#18181b', barrelColor: '#b45309', ringColor: '#facc15', roughness: 0.2, metalness: 0.95 },
  { id: 54, name: 'Emerald Prism', tier: 'epic', rarity: 2, bodyColor: '#065f46', barrelColor: '#022c22', ringColor: '#34d399', roughness: 0.14, metalness: 0.92 },
  { id: 55, name: 'Sakura Blossom', tier: 'epic', rarity: 2, bodyColor: '#db2777', barrelColor: '#500724', ringColor: '#fbcfe8', roughness: 0.22, metalness: 0.8 },
  { id: 56, name: 'Nebula Mist', tier: 'epic', rarity: 2, bodyColor: '#4f46e5', barrelColor: '#1e1b4b', ringColor: '#c084fc', roughness: 0.15, metalness: 0.94 },
  { id: 57, name: 'Phoenix Flame', tier: 'epic', rarity: 2, bodyColor: '#c2410c', barrelColor: '#431407', ringColor: '#f97316', roughness: 0.24, metalness: 0.85 },
  { id: 58, name: 'Quantum Shift', tier: 'epic', rarity: 2, bodyColor: '#059669', barrelColor: '#064e3b', ringColor: '#6ee7b7', roughness: 0.16, metalness: 0.9 },
  { id: 59, name: 'Vaporwave Sunset', tier: 'epic', rarity: 2, bodyColor: '#d946ef', barrelColor: '#4a044e', ringColor: '#06b6d4', roughness: 0.18, metalness: 0.88 },
  { id: 60, name: 'Aurora Borealis', tier: 'epic', rarity: 2, bodyColor: '#0d9488', barrelColor: '#134e4a', ringColor: '#a7f3d0', roughness: 0.12, metalness: 0.95 },
  { id: 61, name: 'Cyber Samurai', tier: 'epic', rarity: 2, bodyColor: '#e11d48', barrelColor: '#18181b', ringColor: '#fda4af', roughness: 0.2, metalness: 0.9 },
  { id: 62, name: 'Molten Core', tier: 'epic', rarity: 2, bodyColor: '#991b1b', barrelColor: '#450a0a', ringColor: '#fdba74', roughness: 0.25, metalness: 0.88 },
  { id: 63, name: 'Dragon Scale', tier: 'epic', rarity: 2, bodyColor: '#155e75', barrelColor: '#083344', ringColor: '#22d3ee', roughness: 0.18, metalness: 0.9 },
  { id: 64, name: 'Solar Eclipse', tier: 'epic', rarity: 2, bodyColor: '#09090b', barrelColor: '#78350f', ringColor: '#f59e0b', roughness: 0.14, metalness: 0.96 },
  { id: 65, name: 'Starlight Radiance', tier: 'epic', rarity: 2, bodyColor: '#e0e7ff', barrelColor: '#3730a3', ringColor: '#818cf8', roughness: 0.12, metalness: 0.95 },
  { id: 66, name: 'Blood Moon', tier: 'epic', rarity: 2, bodyColor: '#881337', barrelColor: '#4c0519', ringColor: '#f43f5e', roughness: 0.22, metalness: 0.85 },
  { id: 67, name: 'Holographic Matrix', tier: 'epic', rarity: 2, bodyColor: '#06b6d4', barrelColor: '#164e63', ringColor: '#e879f9', roughness: 0.1, metalness: 0.98 },
  { id: 68, name: 'Obsidian Prism', tier: 'epic', rarity: 2, bodyColor: '#1c1917', barrelColor: '#0c0a09', ringColor: '#a855f7', roughness: 0.12, metalness: 0.96 },
  { id: 69, name: 'Toxic Glow Sentinel', tier: 'epic', rarity: 2, bodyColor: '#365314', barrelColor: '#14532d', ringColor: '#4ade80', roughness: 0.2, metalness: 0.86 },
  { id: 70, name: 'Synthwave 80s', tier: 'epic', rarity: 2, bodyColor: '#831843', barrelColor: '#371b58', ringColor: '#38bdf8', roughness: 0.18, metalness: 0.9 },
  { id: 71, name: 'Chrono Gold', tier: 'epic', rarity: 2, bodyColor: '#854d0e', barrelColor: '#422006', ringColor: '#fef08a', roughness: 0.16, metalness: 0.94 },
  { id: 72, name: 'Arcane Runic Ward', tier: 'epic', rarity: 2, bodyColor: '#312e81', barrelColor: '#1e1b4b', ringColor: '#818cf8', roughness: 0.15, metalness: 0.92 },
  { id: 73, name: 'Supernova Burst', tier: 'epic', rarity: 2, bodyColor: '#ea580c', barrelColor: '#7c2d12', ringColor: '#fef08a', roughness: 0.2, metalness: 0.9 },
  { id: 74, name: 'Phantom Spectre', tier: 'epic', rarity: 2, bodyColor: '#1e293b', barrelColor: '#0f172a', ringColor: '#67e8f9', roughness: 0.14, metalness: 0.94 },

  // --- Legendary Tiers (75-89) ---
  { id: 75, name: 'Golden Emperor', tier: 'legendary', rarity: 3, bodyColor: '#eab308', barrelColor: '#713f12', ringColor: '#fef9c3', roughness: 0.12, metalness: 0.98 },
  { id: 76, name: 'Celestial Dragon', tier: 'legendary', rarity: 3, bodyColor: '#0284c7', barrelColor: '#ca8a04', ringColor: '#fde047', roughness: 0.1, metalness: 0.96 },
  { id: 77, name: 'Rainbow Prism Fade', tier: 'legendary', rarity: 3, bodyColor: '#c026d3', barrelColor: '#0ea5e9', ringColor: '#facc15', roughness: 0.08, metalness: 0.99 },
  { id: 78, name: 'Sovereign Aegis', tier: 'legendary', rarity: 3, bodyColor: '#e2e8f0', barrelColor: '#b45309', ringColor: '#fde047', roughness: 0.1, metalness: 0.98 },
  { id: 79, name: 'Sun God Ra', tier: 'legendary', rarity: 3, bodyColor: '#f59e0b', barrelColor: '#78350f', ringColor: '#fffbeb', roughness: 0.12, metalness: 0.97 },
  { id: 80, name: 'Asura Wrath Fire', tier: 'legendary', rarity: 3, bodyColor: '#b91c1c', barrelColor: '#450a0a', ringColor: '#f97316', roughness: 0.16, metalness: 0.92 },
  { id: 81, name: 'Diamond Encrusted', tier: 'legendary', rarity: 3, bodyColor: '#e0f2fe', barrelColor: '#0284c7', ringColor: '#ffffff', roughness: 0.05, metalness: 0.99 },
  { id: 82, name: 'Void Walker Eclipse', tier: 'legendary', rarity: 3, bodyColor: '#030712', barrelColor: '#3b0764', ringColor: '#a855f7', roughness: 0.1, metalness: 0.98 },
  { id: 83, name: 'Galaxy Ripple', tier: 'legendary', rarity: 3, bodyColor: '#312e81', barrelColor: '#4a044e', ringColor: '#38bdf8', roughness: 0.08, metalness: 0.98 },
  { id: 84, name: 'Divine Radiance', tier: 'legendary', rarity: 3, bodyColor: '#fef08a', barrelColor: '#ca8a04', ringColor: '#ffffff', roughness: 0.06, metalness: 0.99 },
  { id: 85, name: 'Valkyrie Wing Silver', tier: 'legendary', rarity: 3, bodyColor: '#f1f5f9', barrelColor: '#0284c7', ringColor: '#bae6fd', roughness: 0.08, metalness: 0.98 },
  { id: 86, name: 'Apex Predator Neon', tier: 'legendary', rarity: 3, bodyColor: '#dc2626', barrelColor: '#172554', ringColor: '#38bdf8', roughness: 0.14, metalness: 0.94 },
  { id: 87, name: 'Titan Overlord Core', tier: 'legendary', rarity: 3, bodyColor: '#1e293b', barrelColor: '#991b1b', ringColor: '#ef4444', roughness: 0.12, metalness: 0.96 },
  { id: 88, name: 'Infernal Demon Flame', tier: 'legendary', rarity: 3, bodyColor: '#7f1d1d', barrelColor: '#18181b', ringColor: '#ea580c', roughness: 0.15, metalness: 0.93 },
  { id: 89, name: 'Platinum Aegis Fortress', tier: 'legendary', rarity: 3, bodyColor: '#f8fafc', barrelColor: '#475569', ringColor: '#e2e8f0', roughness: 0.07, metalness: 0.99 },

  // --- Mythic Tiers (90-99) ---
  { id: 90, name: 'Omnipotent God Battery', tier: 'mythic', rarity: 4, bodyColor: '#fef08a', barrelColor: '#7e22ce', ringColor: '#ffffff', roughness: 0.04, metalness: 1.0 },
  { id: 91, name: 'Multiverse Singularity', tier: 'mythic', rarity: 4, bodyColor: '#581c87', barrelColor: '#0f172a', ringColor: '#f43f5e', roughness: 0.05, metalness: 0.99 },
  { id: 92, name: 'Eternal Singularity Core', tier: 'mythic', rarity: 4, bodyColor: '#020617', barrelColor: '#1e1b4b', ringColor: '#38bdf8', roughness: 0.03, metalness: 1.0 },
  { id: 93, name: 'God of Blades Throne', tier: 'mythic', rarity: 4, bodyColor: '#fbbf24', barrelColor: '#dc2626', ringColor: '#fef9c3', roughness: 0.04, metalness: 1.0 },
  { id: 94, name: 'Celestial Diamond Sovereign', tier: 'mythic', rarity: 4, bodyColor: '#e0f2fe', barrelColor: '#7dd3fc', ringColor: '#ffffff', roughness: 0.02, metalness: 1.0 },
  { id: 95, name: 'Infinity Reactor Omega', tier: 'mythic', rarity: 4, bodyColor: '#059669', barrelColor: '#064e3b', ringColor: '#6ee7b7', roughness: 0.05, metalness: 0.98 },
  { id: 96, name: 'Cosmic Oblivion Pulse', tier: 'mythic', rarity: 4, bodyColor: '#18181b', barrelColor: '#be123c', ringColor: '#f43f5e', roughness: 0.04, metalness: 1.0 },
  { id: 97, name: 'Genesis Primordial Core', tier: 'mythic', rarity: 4, bodyColor: '#0ea5e9', barrelColor: '#0369a1', ringColor: '#facc15', roughness: 0.04, metalness: 1.0 },
  { id: 98, name: 'Absolute Zero Supercluster', tier: 'mythic', rarity: 4, bodyColor: '#bae6fd', barrelColor: '#0284c7', ringColor: '#f0f9ff', roughness: 0.02, metalness: 1.0 },
  { id: 99, name: 'Divine Sovereign Apex', tier: 'mythic', rarity: 4, bodyColor: '#ffd700', barrelColor: '#4a044e', ringColor: '#ffffff', roughness: 0.03, metalness: 1.0 },
] as const;

export function getTurretSkinById(id: number): TurretSkinDef {
  const safe = Math.max(0, Math.min(TURRET_SKINS.length - 1, Math.floor(id)));
  return TURRET_SKINS[safe] ?? TURRET_SKINS[0];
}

export function defaultTurretSkins(): number[] {
  return [0, 0, 0, 0, 0, 0];
}

export function defaultTurretBullets(): TurretBulletType[] {
  return ['normal', 'normal', 'normal', 'normal', 'normal', 'normal'];
}

export function normalizeTurretSkins(raw: unknown): number[] {
  if (!Array.isArray(raw)) return defaultTurretSkins();
  const res: number[] = [];
  for (let i = 0; i < 6; i++) {
    const val = Number(raw[i]);
    res.push(Number.isFinite(val) ? Math.max(0, Math.min(TURRET_SKINS.length - 1, Math.floor(val))) : 0);
  }
  return res;
}

export function normalizeTurretBullets(raw: unknown): TurretBulletType[] {
  if (!Array.isArray(raw)) return defaultTurretBullets();
  const res: TurretBulletType[] = [];
  for (let i = 0; i < 6; i++) {
    const val = raw[i];
    res.push(val === 'rare' || val === 'mythic' ? val : 'normal');
  }
  return res;
}
