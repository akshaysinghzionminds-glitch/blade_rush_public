import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Dices,
  Droplets,
  Flame,
  Lock,
  Package,
  Play,
  Snowflake,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { HudSnapshot, KnifeArenaEngine } from '../game/engine';
import {
  ABILITIES,
  AccessoryKind,
  CHEST_DEFS,
  CUSTOM_CHAR_NAME,
  CUSTOM_HEAD_OPTIONS,
  CharacterDef,
  CustomHeadKind,
  FaceKind,
  KNIFE_TYPES,
  PITY_LIMITS,
  RARITY_COLORS,
  RARITY_NAMES,
  SKILL_EVOLVE_STEP,
  SKILL_MAX_USES,
  SKILL_ROLL_COST,
  SKINS,
  defaultCustomCharacter,
  formatOneInOdds,
  getCharacter,
  getEffectiveChestOdds,
  getSkillEvolutionInfo,
  getSkillEvolutionTier,
  getSkillEvolutionTierLabel,
  knifeName,
  sameKnife,
  skinGradientCss,
} from '../game/gameData';
import {
  TURRET_BULLET_DEFS,
  TURRET_NAMES,
  TURRET_SKINS,
  getTurretSkinById,
  type TurretBulletType,
} from '../game/turretData';
import { ChestArt } from './ChestArt';
import { KnifePreview3D } from './KnifePreview3D';
import { CharacterPreview3D } from './CharacterPreview3D';

interface LockerModalProps {
  hud: HudSnapshot;
  engine: KnifeArenaEngine | null;
  initialTab?: LockerTab;
}

type LockerTab = 'chests' | 'skins' | 'loadout' | 'turrets';

function fxBadgeLabel(fx: string): { label: string; color: string } | null {
  switch (fx) {
    case 'venom':
      return { label: 'Dripping Venom', color: '#a3e635' };
    case 'fire':
      return { label: 'Molten Embers', color: '#fb923c' };
    case 'ice':
      return { label: 'Frost Shards', color: '#7dd3fc' };
    case 'electric':
      return { label: 'Shock Arcs', color: '#38bdf8' };
    case 'cosmic':
      return { label: 'Starlight Aura', color: '#c084fc' };
    case 'blood':
      return { label: 'Crimson Drip', color: '#f87171' };
    case 'holy':
      return { label: 'Solar Gleam', color: '#fde047' };
    case 'shadow':
      return { label: 'Void Wisps', color: '#818cf8' };
    case 'sakura':
      return { label: 'Falling Petals', color: '#f9a8d4' };
    case 'glitch':
      return { label: 'Cyber Glitch', color: '#22d3ee' };
    case 'plasma':
      return { label: 'Plasma Pulse', color: '#e879f9' };
    default:
      return null;
  }
}

export function LockerModal({ hud, engine, initialTab }: LockerModalProps) {
  const [tab, setTab] = useState<LockerTab>(initialTab ?? 'chests');
  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);
  const [previewType, setPreviewType] = useState<number>(2); // Default showcase: sculpted Karambit
  const [previewSkin, setPreviewSkin] = useState<number>(47); // Default showcase: Rainbow Fade
  const [rarityFilter, setRarityFilter] = useState<number | 'all'>('all');
  const [fastCrateMode, setFastCrateMode] = useState<boolean>(false);
  const [lastSeenTimestamp, setLastSeenTimestamp] = useState<number>(0);
  const [customDraft, setCustomDraft] = useState<CharacterDef>(
    () => hud.save.customCharacter ?? defaultCustomCharacter()
  );
  const [selectedTurret, setSelectedTurret] = useState<number>(0);
  const [turretTierFilter, setTurretTierFilter] = useState<'all' | 'common' | 'rare' | 'epic' | 'legendary' | 'mythic'>('all');
  const [turretSearch, setTurretSearch] = useState<string>('');

  // Sync draft when saved custom character updates
  useEffect(() => {
    if (hud.save.customCharacter) {
      setCustomDraft(hud.save.customCharacter);
    }
  }, [
    hud.save.customCharacter?.skin,
    hud.save.customCharacter?.shirt,
    hud.save.customCharacter?.pants,
    hud.save.customCharacter?.accColor,
    hud.save.customCharacter?.face,
    hud.save.customCharacter?.faceColor,
    hud.save.customCharacter?.acc,
    hud.save.customCharacter?.glow,
    hud.save.customCharacter?.glowColor,
    hud.save.customCharacter?.customHead,
  ]);

  // Auto-preview newly unboxed knife
  useEffect(() => {
    const u = hud.lastUnboxedKnife;
    if (u && u.timestamp !== lastSeenTimestamp) {
      setLastSeenTimestamp(u.timestamp);
      setPreviewType(u.entry.type);
      setPreviewSkin(u.entry.skin);
    }
  }, [hud.lastUnboxedKnife, lastSeenTimestamp]);

  const chestCounts = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    for (const c of hud.save.crates) {
      if (c >= 0 && c < 5) counts[c] += 1;
    }
    return counts;
  }, [hud.save.crates]);

  const ownedSkinSet = useMemo(() => {
    const set = new Set<string>();
    for (const entry of hud.save.inventory) {
      set.add(`${entry.type}:${entry.skin}`);
    }
    return set;
  }, [hud.save.inventory]);

  const filteredSkins = useMemo(() => {
    return SKINS.map((s, idx) => ({ skin: s, idx })).filter(
      ({ skin }) => rarityFilter === 'all' || skin.rarity === rarityFilter
    );
  }, [rarityFilter]);

  const activeKnifeDef = KNIFE_TYPES[previewType] ?? KNIFE_TYPES[0];
  const activeSkinDef = SKINS[previewSkin] ?? SKINS[0];
  const fxInfo = fxBadgeLabel(activeSkinDef.fx);
  const ownedEntryIdx = hud.save.inventory.findIndex(
    (e) => e.type === previewType && e.skin === previewSkin
  );
  const isEquipped = sameKnife(hud.save.equippedKnife, { type: previewType, skin: previewSkin });

  const pity = hud.save.pity;
  const mythicPct = Math.min(100, (pity.mythic / PITY_LIMITS.mythic) * 100);
  const legPct = Math.min(100, (pity.legendary / PITY_LIMITS.legendary) * 100);
  const epicPct = Math.min(100, (pity.epic / PITY_LIMITS.epic) * 100);
  const mythicSoftActive = pity.mythic >= PITY_LIMITS.mythicSoftStart;
  const mythicGuaranteed = pity.mythic >= PITY_LIMITS.mythic - 1;
  const legGuaranteed = pity.legendary >= PITY_LIMITS.legendary - 1;
  const epicGuaranteed = pity.epic >= PITY_LIMITS.epic - 1;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/70 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Chests and Weapon Locker"
    >
      <div className="w-full max-w-6xl max-h-[92vh] flex flex-col rounded-2xl bg-slate-950/96 border border-white/15 p-4 sm:p-5 text-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-wide text-white leading-tight">
              Chests & Weapon Locker
            </h2>
            <p className="text-xs text-slate-400 font-mono-num">
              {hud.coins.toLocaleString()} coins · {hud.save.crates.length} chest(s) ready ·{' '}
              {SKINS.length} finishes × {KNIFE_TYPES.length} blade shapes · {hud.save.inventory.length} owned
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg bg-slate-900 border border-white/10 p-0.5 text-xs font-semibold">
              {(
                [
                  { id: 'chests', label: `Chests & Odds (${hud.save.crates.length})` },
                  { id: 'skins', label: `Skins (${SKINS.length})` },
                  { id: 'loadout', label: 'Skills & Heroes' },
                  { id: 'turrets', label: `Turrets (${TURRET_SKINS.length})` },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`px-3 py-1.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    tab === item.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => engine?.closeLocker()}
              className="p-2 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Close locker"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Status / Unbox Result Bar */}
        {hud.lockerInfo && (
          <div className="mt-3 px-3.5 py-2 rounded-lg bg-slate-900/90 border border-amber-400/30 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="text-slate-100 whitespace-pre-line leading-snug">{hud.lockerInfo}</div>
            {hud.lastUnboxedKnife && (
              <button
                type="button"
                onClick={() => {
                  const u = hud.lastUnboxedKnife!;
                  setPreviewType(u.entry.type);
                  setPreviewSkin(u.entry.skin);
                  setTab('skins');
                }}
                className="px-2.5 py-1 rounded bg-white/10 hover:bg-white/20 text-amber-300 font-semibold text-xs whitespace-nowrap cursor-pointer"
              >
                Inspect {knifeName(hud.lastUnboxedKnife.entry)} in 3D
              </button>
            )}
          </div>
        )}

        {/* TAB 1: CHESTS, ODDS & PITY */}
        {tab === 'chests' && (
          <div className="locker-scroll overflow-y-auto flex-1 min-h-0 mt-3 pr-1 space-y-4">
            {/* Pity Progress Tracker */}
            <div
              className="rounded-xl bg-slate-900/90 border border-amber-400/25 p-3.5"
              data-testid="pity-tracker"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <h3 className="font-display text-base font-bold tracking-wide text-amber-200">
                    Guaranteed Drop Pity System
                  </h3>
                  {hud.save.platinumEmperor && (
                    <span className="px-2 py-0.5 rounded bg-slate-200/15 border border-slate-200/50 text-[10px] font-bold uppercase tracking-wider text-slate-100">
                      Emperor Luck Boost ON
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="toggle-fast-crate-btn"
                    onClick={() => setFastCrateMode((prev) => !prev)}
                    className={`px-2.5 py-1 rounded-lg border text-xs font-bold transition-colors cursor-pointer ${
                      fastCrateMode
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-800 text-slate-200 border-white/15 hover:bg-slate-700'
                    }`}
                  >
                    {fastCrateMode ? '⚡ Fast Crates: ON' : '⚡ Fast Crates: OFF'}
                  </button>
                  <span className="text-xs font-mono-num text-slate-400">
                    Total Opened: {pity.totalOpens}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* Mythic Pity */}
                <div className="rounded-lg bg-slate-950/75 border border-red-500/35 p-2.5">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-red-400">Mythic Pity</span>
                    <span className="font-mono-num text-white font-semibold">
                      {pity.mythic} / {PITY_LIMITS.mythic}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-red-600 via-orange-500 to-lime-400 transition-[width] duration-300"
                      style={{ width: `${mythicPct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 font-mono-num">
                    {mythicGuaranteed
                      ? 'NEXT OPEN: 100% MYTHIC!'
                      : mythicSoftActive
                        ? `Soft pity ON (+${(pity.mythic - PITY_LIMITS.mythicSoftStart + 1) * 2}% Mythic)`
                        : `Soft pity at ${PITY_LIMITS.mythicSoftStart} · Hard at ${PITY_LIMITS.mythic}`}
                  </div>
                </div>

                {/* Legendary Pity */}
                <div className="rounded-lg bg-slate-950/75 border border-amber-400/35 p-2.5">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-amber-400">Legendary+ Pity</span>
                    <span className="font-mono-num text-white font-semibold">
                      {pity.legendary} / {PITY_LIMITS.legendary}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-amber-600 to-yellow-300 transition-[width] duration-300"
                      style={{ width: `${legPct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 font-mono-num">
                    {legGuaranteed
                      ? 'NEXT OPEN: 100% LEGENDARY+!'
                      : `${PITY_LIMITS.legendary - pity.legendary} open(s) until guaranteed Legendary+`}
                  </div>
                </div>

                {/* Epic Pity */}
                <div className="rounded-lg bg-slate-950/75 border border-purple-400/35 p-2.5">
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-bold text-purple-300">Epic+ Pity</span>
                    <span className="font-mono-num text-white font-semibold">
                      {pity.epic} / {PITY_LIMITS.epic}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-purple-600 to-fuchsia-300 transition-[width] duration-300"
                      style={{ width: `${epicPct}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 font-mono-num">
                    {epicGuaranteed
                      ? 'NEXT OPEN: 100% EPIC+!'
                      : `${PITY_LIMITS.epic - pity.epic} open(s) until guaranteed Epic+`}
                  </div>
                </div>
              </div>
            </div>

            {/* 5 Distinct Chest Cards with Live Odds */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {CHEST_DEFS.map((chest) => {
                const owned = chestCounts[chest.rarity] ?? 0;
                const liveOdds = getEffectiveChestOdds(chest.rarity, pity, hud.save.platinumEmperor);
                const canBuy = hud.coins >= chest.price;
                return (
                  <div
                    key={chest.name}
                    data-testid={`chest-card-${chest.shortName.toLowerCase()}`}
                    className="rounded-xl p-3 flex flex-col justify-between gap-2.5 border transition-transform hover:-translate-y-0.5"
                    style={{
                      background: `linear-gradient(160deg, ${chest.bgFrom} 0%, ${chest.bgTo} 100%)`,
                      borderColor: chest.border,
                      boxShadow: `0 8px 24px -10px ${chest.glow}`,
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span
                          className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/45 border"
                          style={{ color: chest.accent, borderColor: chest.border }}
                        >
                          {chest.shortName}
                        </span>
                        <span className="text-xs font-mono-num font-bold text-white">
                          ×{owned}
                        </span>
                      </div>

                      <div className="flex justify-center py-1.5">
                        <ChestArt rarity={chest.rarity} size={86} />
                      </div>

                      <h4 className="font-display text-base font-bold text-center leading-tight text-white">
                        {chest.name}
                      </h4>
                      <div
                        className="text-[10px] text-center font-medium uppercase tracking-wider mt-0.5"
                        style={{ color: chest.accent }}
                      >
                        {chest.materialTag}
                      </div>
                      <p className="text-[11px] text-slate-300/90 text-center leading-snug mt-1 min-h-[30px]">
                        {chest.tagline}
                      </p>

                      {/* Transparent Live Drop Chances */}
                      <div className="mt-2 pt-2 border-t border-white/10 space-y-1">
                        <div className="text-[10px] font-semibold text-slate-300 uppercase tracking-wider flex justify-between">
                          <span>Knife Drop Odds</span>
                          {(mythicGuaranteed || legGuaranteed || epicGuaranteed || mythicSoftActive) && (
                            <span className="text-lime-300">Pity Active</span>
                          )}
                        </div>
                        {RARITY_NAMES.map((rName, rIdx) => {
                          const chance = liveOdds[rIdx];
                          const oneIn = chance > 0 && chance < 100 ? formatOneInOdds(chance) : '';
                          return (
                            <div key={rName} className="space-y-0.5">
                              <div className="flex items-center gap-1.5 text-[11px]">
                                <span
                                  className="w-16 shrink-0 truncate font-medium"
                                  style={{ color: RARITY_COLORS[rIdx] }}
                                >
                                  {rName}
                                </span>
                                <div className="flex-1 h-1.5 rounded-full bg-black/45 overflow-hidden">
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${chance}%`,
                                      backgroundColor: RARITY_COLORS[rIdx],
                                    }}
                                  />
                                </div>
                                <span className="w-11 text-right font-mono-num text-white shrink-0">
                                  {chance.toFixed(chance % 1 === 0 ? 0 : 1)}%
                                </span>
                              </div>
                              {oneIn && (
                                <div className="text-[10px] font-mono-num text-slate-300/80 text-right leading-none">
                                  {oneIn}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 pt-1">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          disabled={owned <= 0}
                          onClick={() => engine?.openChest(chest.rarity, fastCrateMode)}
                          className={`flex-1 py-2 rounded-lg font-display text-sm font-bold transition-colors flex items-center justify-center gap-1 ${
                            owned > 0
                              ? 'bg-white text-slate-950 hover:bg-amber-300 cursor-pointer'
                              : 'bg-white/5 text-slate-500 border border-white/10 cursor-not-allowed'
                          }`}
                        >
                          <Package className="w-3.5 h-3.5" />
                          <span>{owned > 0 ? `Open (${owned})` : 'Empty'}</span>
                        </button>
                        {owned >= 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              engine?.openMultipleChests(chest.rarity, Math.min(5, owned), true)
                            }
                            className="px-2.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-xs font-bold cursor-pointer shrink-0"
                            title="Fast-open up to 5 chests at once"
                          >
                            ×{Math.min(5, owned)}
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!canBuy}
                        onClick={() => engine?.buyChest(chest.rarity)}
                        className={`w-full py-1.5 rounded-lg font-mono-num text-xs font-semibold transition-colors border ${
                          canBuy
                            ? 'bg-black/45 hover:bg-black/70 text-amber-300 border-amber-400/40 cursor-pointer'
                            : 'bg-black/25 text-slate-500 border-white/5 cursor-not-allowed'
                        }`}
                      >
                        Buy · {chest.price.toLocaleString()} coins
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: 3D KNIFE INSPECTOR + ALL 68 REALISTIC SKINS */}
        {tab === 'skins' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0 mt-3 overflow-hidden">
            {/* Left: Interactive 3D Knife Turntable */}
            <div className="lg:col-span-5 flex flex-col rounded-xl bg-gradient-to-b from-slate-900 to-slate-950 border border-white/15 p-3 min-h-0">
              <div className="flex items-start justify-between gap-2 mb-1">
                <div>
                  <div
                    className="text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: RARITY_COLORS[activeSkinDef.rarity] }}
                  >
                    {RARITY_NAMES[activeSkinDef.rarity]} · {activeSkinDef.pattern.toUpperCase()} FINISH
                  </div>
                  <h3 className="font-display text-xl font-bold text-white leading-tight">
                    {activeSkinDef.name} {activeKnifeDef.name}
                  </h3>
                </div>
                {fxInfo && (
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/50 border border-white/15 text-[11px] font-semibold shrink-0"
                    style={{ color: fxInfo.color }}
                  >
                    {activeSkinDef.fx === 'venom' || activeSkinDef.fx === 'blood' ? (
                      <Droplets className="w-3 h-3" />
                    ) : activeSkinDef.fx === 'fire' ? (
                      <Flame className="w-3 h-3" />
                    ) : activeSkinDef.fx === 'ice' ? (
                      <Snowflake className="w-3 h-3" />
                    ) : (
                      <Zap className="w-3 h-3" />
                    )}
                    <span>{fxInfo.label}</span>
                  </span>
                )}
              </div>

              <div className="relative rounded-lg overflow-hidden border border-white/10 bg-[radial-gradient(circle_at_50%_40%,rgba(51,65,85,0.65),rgba(2,6,23,0.98))]">
                <KnifePreview3D typeIndex={previewType} skinIndex={previewSkin} height={240} />
                <div className="absolute bottom-2 right-2 text-[10px] text-slate-300/80 bg-black/50 px-2 py-0.5 rounded pointer-events-none">
                  Drag to rotate 3D
                </div>
              </div>

              {/* Knife Shape Selector (5 distinct sculpted silhouettes) */}
              <div className="mt-2.5">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1">
                  Blade Shape
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {KNIFE_TYPES.map((kt, idx) => (
                    <button
                      key={kt.name}
                      type="button"
                      onClick={() => setPreviewType(idx)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                        previewType === idx
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-800 text-slate-200 border-white/10 hover:bg-slate-700'
                      }`}
                    >
                      {kt.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Equip / Quick Showcase Actions */}
              <div className="mt-3 flex flex-wrap gap-2">
                {ownedEntryIdx >= 0 ? (
                  <button
                    type="button"
                    disabled={isEquipped}
                    onClick={() => engine?.equipKnife(ownedEntryIdx)}
                    className={`flex-1 py-2 rounded-lg font-display text-sm font-bold flex items-center justify-center gap-1.5 transition-colors ${
                      isEquipped
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 cursor-default'
                        : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                    }`}
                  >
                    <Check className="w-4 h-4" />
                    <span>{isEquipped ? 'Equipped' : 'Equip Knife'}</span>
                  </button>
                ) : (
                  <div className="flex-1 py-2 px-3 rounded-lg bg-slate-800/80 border border-white/10 text-xs text-slate-300 flex items-center justify-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-amber-300" />
                    <span>Locked — Open a {RARITY_NAMES[activeSkinDef.rarity]} chest to unlock</span>
                  </div>
                )}
              </div>

              {/* Quick Highlights */}
              <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewType(2);
                    setPreviewSkin(47);
                  }}
                  className="px-2 py-1 rounded bg-white/5 hover:bg-white/15 text-fuchsia-300 border border-fuchsia-400/30 cursor-pointer"
                >
                  Rainbow Fade Karambit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewType(1);
                    setPreviewSkin(12);
                  }}
                  className="px-2 py-1 rounded bg-white/5 hover:bg-white/15 text-lime-300 border border-lime-400/30 cursor-pointer"
                >
                  Poison Punch Dagger
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewType(3);
                    setPreviewSkin(60);
                  }}
                  className="px-2 py-1 rounded bg-white/5 hover:bg-white/15 text-sky-300 border border-sky-400/30 cursor-pointer"
                >
                  Galaxy Rift Butterfly
                </button>
              </div>
            </div>

            {/* Right: Filterable Grid of all 68 Realistic Skins */}
            <div className="lg:col-span-7 flex flex-col min-h-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => setRarityFilter('all')}
                    className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                      rarityFilter === 'all'
                        ? 'bg-white text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    All ({SKINS.length})
                  </button>
                  {RARITY_NAMES.map((name, idx) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setRarityFilter(idx)}
                      className={`px-2.5 py-1 rounded text-xs font-semibold border cursor-pointer ${
                        rarityFilter === idx
                          ? 'bg-slate-900 border-white text-white'
                          : 'bg-slate-900/60 border-white/10 hover:bg-slate-800'
                      }`}
                      style={{ color: RARITY_COLORS[idx] }}
                    >
                      {name} ({SKINS.filter((s) => s.rarity === idx).length})
                    </button>
                  ))}
                </div>
              </div>

              <div className="locker-scroll overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2 pr-1 max-h-[56vh]">
                {filteredSkins.map(({ skin, idx }) => {
                  const selected = previewSkin === idx;
                  const owned = ownedSkinSet.has(`${previewType}:${idx}`);
                  const fx = fxBadgeLabel(skin.fx);
                  return (
                    <button
                      key={`${skin.name}-${idx}`}
                      type="button"
                      onClick={() => setPreviewSkin(idx)}
                      className={`p-2 rounded-lg text-left border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-slate-800 border-amber-400 shadow-[0_0_0_1px_rgba(251,191,36,0.5)]'
                          : 'bg-slate-900/85 border-white/10 hover:bg-slate-800/90'
                      }`}
                    >
                      <div
                        className="h-5 w-full rounded mb-1.5 border border-white/20"
                        style={{ background: skinGradientCss(skin) }}
                      />
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-white truncate">{skin.name}</span>
                        {owned && <Check className="w-3 h-3 text-emerald-400 shrink-0" />}
                      </div>
                      <div className="flex items-center justify-between gap-1 mt-0.5">
                        <span
                          className="text-[10px] font-semibold"
                          style={{ color: RARITY_COLORS[skin.rarity] }}
                        >
                          {RARITY_NAMES[skin.rarity]}
                        </span>
                        <span className="text-[9px] text-slate-400 uppercase truncate">
                          {fx ? fx.label.split(' ')[1] || fx.label : skin.pattern}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: SKILLS & CHARACTERS */}
        {tab === 'loadout' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 min-h-0 mt-3 overflow-hidden">
            {/* Abilities */}
            <div className="flex flex-col min-h-0">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-slate-200">
                    Skills [F] · Lv.{hud.save.skillLevel}
                  </h3>
                  <span className="px-2 py-0.5 rounded bg-violet-500/20 border border-violet-400/50 text-[10px] font-bold text-violet-200 font-mono-num">
                    {getSkillEvolutionTierLabel(getSkillEvolutionTier(hud.save.skillLevel))}
                  </span>
                  {hud.save.platinumEmperor && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-200/15 border border-slate-200/40 text-[10px] font-bold text-slate-100">
                      Emperor Luck+
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={hud.coins < SKILL_ROLL_COST}
                  onClick={() => engine?.rollSkill(false)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-display text-xs font-bold transition-colors ${
                    hud.coins >= SKILL_ROLL_COST
                      ? 'bg-violet-600 hover:bg-violet-500 text-white cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <Dices className="w-3.5 h-3.5" />
                  <span>Roll Skill · {SKILL_ROLL_COST}</span>
                </button>
              </div>
              <div className="locker-scroll overflow-y-auto flex flex-col gap-1.5 pr-1 max-h-[55vh]">
                {hud.save.ownedAbilities.length === 0 ? (
                  <div className="text-xs text-slate-500">None left. Roll a skill or open a chest.</div>
                ) : (
                  hud.save.ownedAbilities.map((abId) => {
                    const def = ABILITIES[abId];
                    const active = hud.save.equippedAbility === abId;
                    const usesLeft = hud.save.abilityUses[abId] ?? 0;
                    const evo = getSkillEvolutionInfo(abId, hud.save.skillLevel);
                    const cdVal = Math.max(0.4, Math.round(def.cooldown * evo.cooldownMult * 10) / 10);
                    return (
                      <div
                        key={abId}
                        role="button"
                        tabIndex={0}
                        onClick={() => engine?.equipAbility(abId)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            engine?.equipAbility(abId);
                          }
                        }}
                        className={`px-3 py-2 rounded-lg text-left text-sm transition-colors cursor-pointer border ${
                          active
                            ? 'bg-amber-500/20 border-amber-400 text-white'
                            : 'bg-slate-900 border-white/10 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <span className="font-medium leading-tight">{evo.evolvedName}</span>
                            {evo.tier > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-[9px] font-bold uppercase text-amber-200 font-mono-num">
                                {evo.tierLabel}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="text-xs font-mono-num text-amber-300">
                              {usesLeft}/{SKILL_MAX_USES} uses
                            </span>
                            <button
                              type="button"
                              data-testid={`preview-skill-${abId}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                engine?.previewSkillCutscene(abId);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-amber-400 hover:text-slate-950 text-[11px] font-semibold text-amber-200 border border-amber-300/30 transition-colors cursor-pointer"
                              title={`Preview ${evo.evolvedName} cutscene`}
                            >
                              <Play className="w-2.5 h-2.5 fill-current" />
                              <span>Preview</span>
                            </button>
                          </div>
                        </div>
                        <div className="text-xs font-mono-num" style={{ color: RARITY_COLORS[def.rarity] }}>
                          {RARITY_NAMES[def.rarity]} · {cdVal}s cd · {evo.powerMult.toFixed(2)}× dmg · Next evo Lv.{evo.nextEvolutionLevel}
                        </div>
                        <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                          {evo.tier > 0 ? (
                            <span>
                              <span className="text-amber-300 font-semibold">
                                EVOLVED ({evo.tierLabel}):{' '}
                              </span>
                              {evo.evolutionPerk}
                            </span>
                          ) : (
                            <span>
                              {def.desc}{' '}
                              <span className="text-violet-300">
                                (Lv.{SKILL_EVOLVE_STEP} Evo: {evo.evolutionPerk})
                              </span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Characters + My Custom Skin */}
            <div className="flex flex-col min-h-0">
              <h3 className="text-sm font-semibold text-slate-200 mb-2">My Custom Skin & Heroes</h3>
              <div className="locker-scroll overflow-y-auto flex flex-col gap-2 pr-1 max-h-[55vh]">
                {/* Custom Character Skin Creator */}
                <div
                  className="rounded-xl border border-amber-400/35 bg-slate-900/95 p-3 flex flex-col gap-2.5"
                  data-testid="custom-skin-creator"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-amber-300 tracking-wide uppercase">
                        Create Your Character
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Shows live on the plaza pedestal
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCustomDraft((prev) => ({ ...prev, glow: prev.glow > 0 ? 0 : 0.45 }))
                      }
                      className={`px-2 py-1 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                        customDraft.glow > 0
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-800 border-white/10 text-slate-400 hover:text-white'
                      }`}
                    >
                      {customDraft.glow > 0 ? 'Glow ON' : 'Glow OFF'}
                    </button>
                  </div>

                  {/* Live 3D Rotating Character Preview */}
                  <CharacterPreview3D character={{ ...customDraft, name: CUSTOM_CHAR_NAME }} height={138} />

                  {/* Color Swatch Pickers */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        { key: 'skin', label: 'Skin' },
                        { key: 'shirt', label: 'Shirt' },
                        { key: 'pants', label: 'Pants' },
                        { key: 'accColor', label: 'Accent' },
                      ] as const
                    ).map(({ key, label }) => (
                      <label
                        key={key}
                        className="flex flex-col items-center gap-1 rounded-lg bg-slate-950/70 border border-white/10 px-1.5 py-1.5 cursor-pointer hover:border-amber-400/40"
                      >
                        <input
                          type="color"
                          value={customDraft[key]}
                          aria-label={`Custom ${label} color`}
                          onChange={(e) =>
                            setCustomDraft((prev) => ({
                              ...prev,
                              [key]: e.target.value,
                              ...(key === 'accColor' ? { glowColor: e.target.value, faceColor: prev.face === 'eyes' ? '#111111' : e.target.value } : {}),
                            }))
                          }
                          className="w-7 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                        />
                        <span className="text-[10px] text-slate-300 font-medium">{label}</span>
                      </label>
                    ))}
                  </div>

                  {/* Headgear / Hair */}
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                      Headgear & Hair
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {CUSTOM_HEAD_OPTIONS.map((opt) => {
                        const active = (customDraft.customHead ?? 'spiky') === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`custom-head-${opt.id}`}
                            onClick={() =>
                              setCustomDraft((prev) => ({
                                ...prev,
                                customHead: opt.id as CustomHeadKind,
                              }))
                            }
                            className={`px-1.5 py-1 rounded text-[10px] font-semibold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-amber-500 text-slate-950 border-amber-400'
                                : 'bg-slate-950/70 border-white/10 text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Face & Accessory */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                        Face
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            { id: 'eyes', label: 'Eyes' },
                            { id: 'visor', label: 'Visor' },
                            { id: 'glow_eyes', label: 'Glow' },
                          ] as const
                        ).map((opt) => {
                          const active = customDraft.face === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`custom-face-${opt.id}`}
                              onClick={() =>
                                setCustomDraft((prev) => ({
                                  ...prev,
                                  face: opt.id as FaceKind,
                                  faceColor: opt.id === 'eyes' ? '#111111' : prev.glowColor,
                                }))
                              }
                              className={`px-2 py-1 rounded text-[10px] font-semibold border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-sky-500 text-slate-950 border-sky-400'
                                  : 'bg-slate-950/70 border-white/10 text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                        Accessory
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(
                          [
                            { id: 'none', label: 'None' },
                            { id: 'scarf', label: 'Scarf' },
                            { id: 'cape', label: 'Cape' },
                            { id: 'crown', label: 'Crown' },
                            { id: 'halo', label: 'Halo' },
                            { id: 'arms', label: 'Arms' },
                          ] as const
                        ).map((opt) => {
                          const active = customDraft.acc === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              data-testid={`custom-acc-${opt.id}`}
                              onClick={() =>
                                setCustomDraft((prev) => ({
                                  ...prev,
                                  acc: opt.id as AccessoryKind,
                                }))
                              }
                              className={`px-1.5 py-1 rounded text-[10px] font-semibold border transition-colors cursor-pointer ${
                                active
                                  ? 'bg-purple-500 text-white border-purple-400'
                                  : 'bg-slate-950/70 border-white/10 text-slate-300 hover:bg-slate-800'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Mini Live Silhouette Swatch + Save */}
                  <div className="flex items-center gap-2 pt-1">
                    <div
                      className="flex flex-col items-center justify-center w-10 h-10 rounded-lg border border-white/15 bg-slate-950/90 shrink-0"
                      aria-hidden="true"
                    >
                      <div
                        className="w-4 h-3 rounded-t-sm"
                        style={{ backgroundColor: customDraft.skin }}
                      />
                      <div
                        className="w-5 h-3.5 rounded-[2px]"
                        style={{
                          backgroundColor: customDraft.shirt,
                          boxShadow:
                            customDraft.glow > 0 ? `0 0 6px ${customDraft.glowColor}` : undefined,
                        }}
                      />
                      <div
                        className="w-4 h-2 rounded-b-[2px]"
                        style={{ backgroundColor: customDraft.pants }}
                      />
                    </div>
                    <button
                      type="button"
                      data-testid="save-custom-skin-btn"
                      onClick={() => engine?.saveCustomCharacter({ ...customDraft, name: CUSTOM_CHAR_NAME })}
                      className="flex-1 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                    >
                      Save &amp; Equip My Skin
                    </button>
                  </div>
                </div>

                {/* Owned Heroes List */}
                <div className="flex flex-col gap-1.5">
                  {hud.save.ownedCharacters.map((name) => {
                    const ch = getCharacter(name, hud.save.customCharacter);
                    const active = hud.save.equippedCharacter === name;
                    return (
                      <button
                        key={name}
                        type="button"
                        onClick={() => engine?.equipCharacter(name)}
                        className={`px-3 py-2 rounded-lg text-left text-sm transition-colors cursor-pointer border ${
                          active
                            ? 'bg-amber-500/20 border-amber-400 text-white'
                            : 'bg-slate-900 border-white/10 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <div className="font-medium leading-tight">{ch.name}</div>
                        <div className="text-xs" style={{ color: RARITY_COLORS[ch.rarity] }}>
                          {name === CUSTOM_CHAR_NAME
                            ? `Custom · ${customDraft.customHead ?? 'spiky'}`
                            : RARITY_NAMES[ch.rarity]}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'turrets' && (() => {
          const activeSkinId = hud.turretSkins[selectedTurret] ?? 0;
          const activeSkin = getTurretSkinById(activeSkinId);
          const activeBullet: TurretBulletType = hud.turretBulletTypes[selectedTurret] ?? 'normal';
          const q = turretSearch.trim().toLowerCase();
          const filteredTurretSkins = TURRET_SKINS.filter((s) => {
            if (turretTierFilter !== 'all' && s.tier !== turretTierFilter) return false;
            if (q && !s.name.toLowerCase().includes(q) && !s.tier.toLowerCase().includes(q)) return false;
            return true;
          });

          return (
            <div className="locker-scroll overflow-y-auto flex-1 min-h-0 mt-4 pr-1 space-y-4">
              {/* Top Info Banner */}
              <div className="rounded-xl bg-slate-900/90 border border-sky-400/25 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-display text-lg font-bold text-white">
                    Wave Mode Defense Batteries
                  </div>
                  <p className="text-xs text-slate-300">
                    Turrets deploy only in Wave Mode (removed in PvP, Blitz, and Boss Rush). Customize each turret&apos;s skin (100 total) and bullet tier independently.
                  </p>
                </div>
                <div className="text-xs font-mono-num text-sky-300 font-semibold">
                  {hud.gunsAlive}/{hud.gunsTotal} Online · Lv.{hud.gunLevel}
                </div>
              </div>

              {/* Select Individual Turret (Turret 1 - Turret 6) */}
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Select Turret
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {TURRET_NAMES.map((fullName, idx) => {
                    const skin = getTurretSkinById(hud.turretSkins[idx] ?? 0);
                    const bDef = TURRET_BULLET_DEFS[hud.turretBulletTypes[idx] ?? 'normal'];
                    const active = selectedTurret === idx;
                    return (
                      <button
                        key={fullName}
                        type="button"
                        onClick={() => setSelectedTurret(idx)}
                        className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-amber-500/20 border-amber-400 text-white'
                            : 'bg-slate-900 border-white/10 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-display font-bold text-sm">Turret {idx + 1}</span>
                          <span
                            className="w-3 h-3 rounded-full border border-white/30 shrink-0"
                            style={{ background: skin.ringColor }}
                          />
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">{skin.name}</div>
                        <div className="text-[11px] font-mono-num font-semibold mt-0.5" style={{ color: bDef.tracerColor }}>
                          {bDef.label}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bullet Type Selector (Normal 1x / Rare 2x / Mythic 4x) */}
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  {TURRET_NAMES[selectedTurret]} · Bullet Type
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(['normal', 'rare', 'mythic'] as const).map((bType) => {
                    const bDef = TURRET_BULLET_DEFS[bType];
                    const active = activeBullet === bType;
                    return (
                      <button
                        key={bType}
                        type="button"
                        onClick={() => engine?.setTurretBulletType(selectedTurret, bType)}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-slate-800 border-amber-400 text-white'
                            : 'bg-slate-900/80 border-white/10 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-sm" style={{ color: bDef.tracerColor }}>
                            {bDef.name}
                          </span>
                          <span className="text-xs font-mono-num font-bold text-white">
                            {bDef.label}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">{bDef.description}</p>
                        {active && (
                          <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                            <Check className="w-3.5 h-3.5" />
                            <span>Equipped on Turret {selectedTurret + 1}</span>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 100 Custom Turret Skins */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {TURRET_NAMES[selectedTurret]} · Skins ({filteredTurretSkins.length}/{TURRET_SKINS.length}) · Equipped: <span className="text-amber-300">{activeSkin.name}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <input
                      type="text"
                      value={turretSearch}
                      onChange={(e) => setTurretSearch(e.target.value)}
                      placeholder="Search skins..."
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
                    />
                    {(['all', 'common', 'rare', 'epic', 'legendary', 'mythic'] as const).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => setTurretTierFilter(tier)}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                          turretTierFilter === tier
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-900 text-slate-300 hover:bg-slate-800 border border-white/10'
                        }`}
                      >
                        {tier}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                  {filteredTurretSkins.map((skin) => {
                    const equipped = activeSkinId === skin.id;
                    const tierColor = RARITY_COLORS[skin.rarity] ?? '#94a3b8';
                    return (
                      <button
                        key={skin.id}
                        type="button"
                        onClick={() => engine?.setTurretSkin(selectedTurret, skin.id)}
                        className={`p-2 rounded-xl border text-left transition-colors cursor-pointer ${
                          equipped
                            ? 'bg-amber-500/20 border-amber-400 text-white'
                            : 'bg-slate-900/85 border-white/10 text-slate-200 hover:bg-slate-800'
                        }`}
                      >
                        <div
                          className="h-9 rounded-lg border border-white/15 mb-1.5 flex items-center justify-center relative overflow-hidden"
                          style={{
                            background: `linear-gradient(135deg, ${skin.bodyColor} 0%, ${skin.barrelColor} 65%, ${skin.ringColor} 100%)`,
                          }}
                        >
                          {equipped && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-950/80 text-[10px] font-bold text-amber-300">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-semibold truncate">{skin.name}</div>
                        <div className="text-[10px] capitalize font-mono-num" style={{ color: tierColor }}>
                          #{skin.id + 1} · {skin.tier}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
