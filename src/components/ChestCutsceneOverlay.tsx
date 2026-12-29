import { useEffect, useMemo, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import {
  CHEST_DEFS,
  KNIFE_TYPES,
  RARITY_COLORS,
  RARITY_NAMES,
  SKINS,
  knifeName,
  skinGradientCss,
} from '../game/gameData';
import type { HudSnapshot } from '../game/engine';
import { ChestArt } from './ChestArt';
import { KnifePreview3D } from './KnifePreview3D';

interface ChestCutsceneOverlayProps {
  unbox: NonNullable<HudSnapshot['lastUnboxedKnife']>;
  onClose: () => void;
}

interface ReelCard {
  id: number;
  name: string;
  rarity: number;
  gradient: string;
}

const WIN_INDEX = 24;

export function ChestCutsceneOverlay({ unbox, onClose }: ChestCutsceneOverlayProps) {
  const [stage, setStage] = useState<'rolling' | 'reveal'>('rolling');
  const [reelStarted, setReelStarted] = useState(false);

  const chest = CHEST_DEFS[unbox.chestRarity] ?? CHEST_DEFS[0];
  const rColor = RARITY_COLORS[unbox.rolledRarity] ?? '#ffffff';
  const rName = RARITY_NAMES[unbox.rolledRarity] ?? 'Common';
  const isHighTier = unbox.rolledRarity >= 2;
  const isUltraTier = unbox.rolledRarity >= 3;

  // Build deterministic exciting CS-style reel ending on the exact rolled item
  const reelCards = useMemo<ReelCard[]>(() => {
    const cards: ReelCard[] = [];
    for (let i = 0; i < 32; i++) {
      if (i === WIN_INDEX) {
        const s = SKINS[unbox.entry.skin] ?? SKINS[0];
        cards.push({
          id: i,
          name: knifeName(unbox.entry),
          rarity: unbox.rolledRarity,
          gradient: skinGradientCss(s),
        });
      } else {
        // Weighted visual tease biased slightly toward exciting near-misses
        const sIdx = (i * 11 + unbox.timestamp + unbox.entry.skin * 3) % SKINS.length;
        const tIdx = (i * 3 + unbox.entry.type) % KNIFE_TYPES.length;
        const s = SKINS[sIdx] ?? SKINS[0];
        cards.push({
          id: i,
          name: `${s.name} ${KNIFE_TYPES[tIdx].name}`,
          rarity: s.rarity,
          gradient: skinGradientCss(s),
        });
      }
    }
    return cards;
  }, [unbox]);

  const fastMode = Boolean(unbox.fastMode);
  const openedCount = Math.max(1, unbox.openedCount ?? 1);

  useEffect(() => {
    setStage('rolling');
    setReelStarted(false);
    const kick = window.setTimeout(() => setReelStarted(true), 20);
    const revealMs = fastMode
      ? 320
      : isUltraTier
        ? 1050
        : isHighTier
          ? 880
          : 740;
    const timer = window.setTimeout(() => setStage('reveal'), revealMs);
    return () => {
      clearTimeout(kick);
      clearTimeout(timer);
    };
  }, [unbox.timestamp, isHighTier, isUltraTier, fastMode]);

  const cardWidth = 128; // px including gap
  const targetOffset = WIN_INDEX * cardWidth;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Chest Unboxing Cutscene"
      data-testid="chest-cutscene-overlay"
      data-stage={stage}
    >
      {/* Dramatic radial rarity burst */}
      <div
        className="absolute inset-0 pointer-events-none transition-opacity duration-300"
        style={{
          background:
            stage === 'reveal'
              ? `radial-gradient(circle at 50% 45%, ${rColor}55 0%, ${rColor}1a 42%, rgba(2,6,23,0.98) 80%)`
              : `radial-gradient(circle at 50% 45%, ${chest.accent}33 0%, rgba(2,6,23,0.96) 72%)`,
        }}
      />

      {/* Skip / Close button */}
      <button
        type="button"
        onClick={() => (stage === 'rolling' ? setStage('reveal') : onClose())}
        className="absolute top-5 right-5 z-20 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
      >
        {stage === 'rolling' ? (
          <span>Skip</span>
        ) : (
          <>
            <X className="w-4 h-4" />
            <span>Close</span>
          </>
        )}
      </button>

      {stage === 'rolling' ? (
        <div className="relative z-10 w-full max-w-3xl flex flex-col items-center gap-5">
          <div className="text-center">
            <div
              className="text-xs font-bold uppercase tracking-[0.26em]"
              style={{ color: chest.accent }}
            >
              {openedCount > 1 ? `Fast Opening ×${openedCount} · ${chest.name}` : `Opening ${chest.name}`}
            </div>
            <h2 className="font-display text-3xl font-bold text-white mt-1">
              {fastMode ? 'Quick Unboxing...' : 'Rolling Your Blade...'}
            </h2>
          </div>

          {/* Shaking chest anticipation */}
          <div className="animate-bounce">
            <ChestArt rarity={unbox.chestRarity} size={116} />
          </div>

          {/* Horizontal Spin Reel */}
          <div className="relative w-full h-28 rounded-xl bg-slate-950/90 border-2 border-white/20 overflow-hidden shadow-2xl">
            {/* Center golden needle */}
            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-1 bg-amber-400 z-20 shadow-[0_0_16px_#facc15]" />
            <div
              className="flex items-center h-full gap-2 px-2"
              style={{
                transform: reelStarted
                  ? `translateX(calc(50% - ${targetOffset + 60}px))`
                  : 'translateX(calc(50% - 60px))',
                transition: reelStarted
                  ? `transform ${fastMode ? 0.28 : isUltraTier ? 0.95 : isHighTier ? 0.8 : 0.66}s cubic-bezier(0.12, 0.85, 0.18, 1)`
                  : 'none',
              }}
            >
              {reelCards.map((card) => (
                <div
                  key={card.id}
                  className="shrink-0 w-[120px] h-20 rounded-lg border-2 flex flex-col justify-between p-2 bg-slate-900"
                  style={{
                    borderColor: RARITY_COLORS[card.rarity] ?? '#94a3b8',
                  }}
                >
                  <div
                    className="h-7 w-full rounded border border-white/25"
                    style={{ background: card.gradient }}
                  />
                  <div className="text-[10px] font-bold text-white truncate">{card.name}</div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStage('reveal')}
            className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Instant Reveal
          </button>
        </div>
      ) : (
        <div
          className="relative z-10 w-full max-w-2xl rounded-2xl bg-slate-950/92 border-2 p-5 sm:p-6 shadow-2xl flex flex-col items-center text-center"
          style={{
            borderColor: rColor,
            boxShadow: `0 0 65px -12px ${rColor}`,
          }}
        >
          {/* Rarity + Pity Pill */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-1">
            <span
              className="px-3 py-1 rounded text-xs font-bold uppercase tracking-[0.22em] border"
              style={{
                color: rColor,
                borderColor: `${rColor}99`,
                backgroundColor: `${rColor}1a`,
              }}
            >
              {rName} Pull
            </span>
            {unbox.pityTriggered !== 'none' && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/20 border border-amber-400 text-amber-300 text-xs font-bold uppercase">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{unbox.pityTriggered} Pity!</span>
              </span>
            )}
          </div>

          <h2
            className="font-display text-3xl sm:text-4xl font-bold text-white tracking-wide"
            style={{ textShadow: `0 0 24px ${rColor}` }}
          >
            {knifeName(unbox.entry)}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">From {chest.name}</p>

          {/* Live 3D Knife Showcase */}
          <div
            className="w-full max-w-md mt-3 rounded-xl overflow-hidden border bg-[radial-gradient(circle_at_50%_40%,rgba(51,65,85,0.7),rgba(2,6,23,0.98))]"
            style={{ borderColor: `${rColor}80` }}
          >
            <KnifePreview3D
              typeIndex={unbox.entry.type}
              skinIndex={unbox.entry.skin}
              height={220}
            />
          </div>

          {/* BIG Prominent Odds Readout ("1 in 3", "1 in 200", "1 in 16,000") */}
          <div
            className="grid grid-cols-2 gap-3 w-full max-w-md mt-4"
            data-testid="chest-cutscene-odds"
          >
            <div
              className="rounded-xl p-3 bg-slate-900/90 border"
              style={{ borderColor: `${rColor}66` }}
            >
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                {rName} Odds
              </div>
              <div
                className="font-display text-2xl sm:text-3xl font-bold font-mono-num leading-tight mt-0.5"
                style={{ color: rColor }}
              >
                {unbox.oneInRarity}
              </div>
              <div className="text-[11px] font-mono-num text-slate-300 mt-0.5">
                {unbox.rarityPct.toFixed(unbox.rarityPct % 1 === 0 ? 0 : 1)}% chance
              </div>
            </div>

            <div className="rounded-xl p-3 bg-slate-900/90 border border-white/15">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                This Exact Blade
              </div>
              <div className="font-display text-2xl sm:text-3xl font-bold font-mono-num text-amber-300 leading-tight mt-0.5">
                {unbox.oneInExactItem}
              </div>
              <div className="text-[11px] font-mono-num text-slate-300 mt-0.5">
                {unbox.exactItemPct < 0.01
                  ? `${unbox.exactItemPct.toFixed(4)}%`
                  : `${unbox.exactItemPct.toFixed(2)}%`} chance
              </div>
            </div>
          </div>

          {/* Extra unlocked bonuses */}
          {unbox.extraLines.length > 0 && (
            <div className="w-full max-w-md mt-3 rounded-lg bg-slate-900/80 border border-white/10 px-3 py-2 text-xs text-emerald-300 space-y-0.5">
              {unbox.extraLines.map((line) => (
                <div key={line}>{line}</div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="mt-5 px-8 py-2.5 rounded-xl bg-white hover:bg-amber-300 text-slate-950 font-display text-base font-bold tracking-wide transition-colors cursor-pointer"
          >
            Collect & Continue
          </button>
        </div>
      )}
    </div>
  );
}
