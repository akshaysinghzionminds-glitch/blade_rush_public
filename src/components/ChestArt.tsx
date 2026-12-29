import { CHEST_DEFS } from '../game/gameData';

interface ChestArtProps {
  rarity: number;
  size?: number;
}

/**
 * Visually distinct chest artwork for Common, Rare, Epic, Legendary, and Mythic tiers.
 */
export function ChestArt({ rarity, size = 76 }: ChestArtProps) {
  const def = CHEST_DEFS[rarity] ?? CHEST_DEFS[0];

  if (rarity === 0) {
    // Common: Banded pine wooden supply crate
    return (
      <svg width={size} height={size * 0.8} viewBox="0 0 100 80" fill="none" aria-hidden="true">
        <rect x="10" y="22" width="80" height="50" rx="4" fill="#6b4a2f" stroke="#3b2615" strokeWidth="3" />
        <path d="M10 38H90M10 54H90" stroke="#4a311d" strokeWidth="2.5" />
        <path d="M14 24L86 70M86 24L14 70" stroke="#533720" strokeWidth="6" opacity="0.45" />
        <rect x="8" y="14" width="84" height="14" rx="3" fill="#825b39" stroke="#3b2615" strokeWidth="3" />
        <rect x="10" y="22" width="10" height="50" fill="#64748b" opacity="0.85" />
        <rect x="80" y="22" width="10" height="50" fill="#64748b" opacity="0.85" />
        <rect x="43" y="28" width="14" height="18" rx="2" fill="#94a3b8" stroke="#334155" strokeWidth="2" />
        <circle cx="50" cy="36" r="2.5" fill="#1e293b" />
      </svg>
    );
  }

  if (rarity === 1) {
    // Rare: Reinforced cobalt polymer tactical case
    return (
      <svg width={size} height={size * 0.8} viewBox="0 0 100 80" fill="none" aria-hidden="true">
        <rect x="8" y="24" width="84" height="48" rx="6" fill="#1e3a5f" stroke="#60a5fa" strokeWidth="2.8" />
        <rect x="10" y="12" width="80" height="16" rx="5" fill="#2563eb" stroke="#93c5fd" strokeWidth="2.5" />
        <path d="M22 24V72M78 24V72" stroke="#0f172a" strokeWidth="5" />
        <rect x="36" y="16" width="28" height="8" rx="2" fill="#0f172a" stroke="#60a5fa" strokeWidth="1.5" />
        <rect x="42" y="34" width="16" height="18" rx="3" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="2" />
        <circle cx="50" cy="43" r="3" fill="#0f172a" />
        <circle cx="16" cy="32" r="2" fill="#93c5fd" />
        <circle cx="84" cy="32" r="2" fill="#93c5fd" />
        <circle cx="16" cy="64" r="2" fill="#93c5fd" />
        <circle cx="84" cy="64" r="2" fill="#93c5fd" />
      </svg>
    );
  }

  if (rarity === 2) {
    // Epic: Runic amethyst arcane vault
    return (
      <svg width={size} height={size * 0.8} viewBox="0 0 100 80" fill="none" aria-hidden="true">
        <path d="M12 30L24 14H76L88 30V68C88 71 85 73 82 73H18C15 73 12 71 12 68V30Z" fill="#3b1b5c" stroke="#c084fc" strokeWidth="2.8" />
        <path d="M12 30H88" stroke="#e9d5ff" strokeWidth="3" />
        <path d="M24 14L30 30V73M76 14L70 30V73" stroke="#7e22ce" strokeWidth="4" />
        <polygon points="50,34 62,48 50,62 38,48" fill="#a855f7" stroke="#f5d0fe" strokeWidth="2.5" />
        <polygon points="50,40 56,48 50,56 44,48" fill="#f0abfc" />
        <path d="M20 46H32M68 46H80" stroke="#c084fc" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (rarity === 3) {
    // Legendary: Gilded dragon-trimmed strongbox
    return (
      <svg width={size} height={size * 0.8} viewBox="0 0 100 80" fill="none" aria-hidden="true">
        <path d="M10 30C10 14 26 10 50 10C74 10 90 14 90 30V68C90 71 87 74 84 74H16C13 74 10 71 10 68V30Z" fill="#4d2c07" stroke="#fbbf24" strokeWidth="3.2" />
        <path d="M10 31H90" stroke="#fde68a" strokeWidth="4" />
        <rect x="20" y="13" width="10" height="61" fill="#eab308" stroke="#78350f" strokeWidth="1.5" />
        <rect x="70" y="13" width="10" height="61" fill="#eab308" stroke="#78350f" strokeWidth="1.5" />
        <polygon points="50,18 66,40 50,62 34,40" fill="#f59e0b" stroke="#fef9c3" strokeWidth="2.5" />
        <circle cx="50" cy="40" r="8" fill="#fef08a" />
        <path d="M6 22L16 30M94 22L84 30" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    );
  }

  // Mythic: Obsidian-crimson glowing relic coffer with toxic venom/ember core
  return (
    <svg width={size} height={size * 0.8} viewBox="0 0 100 80" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={`mythic-core-${def.rarity}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ff4d4d" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#a3e635" />
        </linearGradient>
      </defs>
      <path d="M8 32L20 10L50 6L80 10L92 32L86 72H14L8 32Z" fill="#1a0910" stroke="#ff4d4d" strokeWidth="3.2" />
      <path d="M10 32H90" stroke="#ff8080" strokeWidth="3" />
      <path d="M22 12L30 32L24 72M78 12L70 32L76 72" stroke="#991b1b" strokeWidth="4.5" />
      <path d="M4 20L16 28L12 10Z" fill="#ef4444" stroke="#fecaca" strokeWidth="1.2" />
      <path d="M96 20L84 28L88 10Z" fill="#ef4444" stroke="#fecaca" strokeWidth="1.2" />
      <polygon points="50,18 68,42 50,66 32,42" fill={`url(#mythic-core-${def.rarity})`} stroke="#fef9c3" strokeWidth="2.5" />
      <circle cx="50" cy="42" r="7" fill="#ffffff" opacity="0.9" />
      <path d="M36 66C36 72 40 76 40 76M64 66C64 72 60 76 60 76" stroke="#a3e635" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
