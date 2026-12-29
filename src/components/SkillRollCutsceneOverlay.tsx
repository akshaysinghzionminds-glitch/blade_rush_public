import { useEffect, useMemo, useState } from 'react';
import { Play, Sparkles, X, Zap } from 'lucide-react';
import {
  ABILITIES,
  AbilityId,
  RARITY_CHANCE,
  RARITY_COLORS,
  RARITY_NAMES,
  SKILL_EVOLVE_STEP,
  SKILL_MAX_USES,
  formatOneInOdds,
  getSkillEvolutionInfo,
} from '../game/gameData';

export interface SkillRollCutscenePayload {
  rolledId: AbilityId;
  timestamp: number;
}

interface SkillRollCutsceneOverlayProps {
  roll: SkillRollCutscenePayload | null;
  onClose: () => void;
  onPreviewSkill: (id: AbilityId) => void;
}

const WIN_INDEX = 22;

export function SkillRollCutsceneOverlay({
  roll,
  onClose,
  onPreviewSkill,
}: SkillRollCutsceneOverlayProps) {
  const [stage, setStage] = useState<'rolling' | 'reveal'>('rolling');
  const [started, setStarted] = useState(false);

  const allIds = useMemo(() => Object.keys(ABILITIES) as AbilityId[], []);

  const reelItems = useMemo(() => {
    if (!roll) return [];
    const list: Array<{ id: number; abilityId: AbilityId }> = [];
    for (let i = 0; i < 30; i++) {
      if (i === WIN_INDEX) {
        list.push({ id: i, abilityId: roll.rolledId });
      } else {
        const pick = allIds[(i * 7 + roll.timestamp) % allIds.length];
        list.push({ id: i, abilityId: pick });
      }
    }
    return list;
  }, [roll, allIds]);

  useEffect(() => {
    if (!roll) return;
    setStage('rolling');
    setStarted(false);
    const kick = window.setTimeout(() => setStarted(true), 30);
    const def = ABILITIES[roll.rolledId];
    const delay = def.rarity >= 3 ? 1650 : def.rarity >= 2 ? 1350 : 1100;
    const timer = window.setTimeout(() => setStage('reveal'), delay);
    return () => {
      clearTimeout(kick);
      clearTimeout(timer);
    };
  }, [roll]);

  if (!roll) return null;

  const def = ABILITIES[roll.rolledId];
  const rColor = RARITY_COLORS[def.rarity] ?? '#ffffff';
  const rName = RARITY_NAMES[def.rarity] ?? 'Common';
  const sameRarityCount = allIds.filter((id) => ABILITIES[id].rarity === def.rarity).length || 1;
  const exactSkillPct = (RARITY_CHANCE[def.rarity] ?? 10) / sameRarityCount;
  const cardW = 136; // px including gap

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Ability Roll Cutscene"
      data-testid="skill-roll-cutscene-overlay"
      data-stage={stage}
    >
      {/* Dramatic radial glow burst */}
      <div
        className="absolute inset-0 pointer-events-none transition-all duration-500"
        style={{
          background:
            stage === 'reveal'
              ? `radial-gradient(circle at 50% 45%, ${rColor}66 0%, ${rColor}22 38%, rgba(2,6,23,0.98) 78%)`
              : `radial-gradient(circle at 50% 45%, rgba(168,85,247,0.32) 0%, rgba(2,6,23,0.96) 72%)`,
        }}
      />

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
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.26em] text-purple-300">
              <Sparkles className="w-4 h-4" />
              <span>Arcane Skill Summon</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
              Rolling Special Ability...
            </h2>
          </div>

          {/* Spinning rune wheel accent */}
          <div className="relative w-20 h-20 flex items-center justify-center">
            <div
              className="absolute inset-0 rounded-full border-4 border-dashed border-purple-400/80 animate-spin"
              style={{ animationDuration: '2.2s' }}
            />
            <div
              className="absolute inset-2 rounded-full border-2 border-amber-400/80 animate-spin"
              style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}
            />
            <Zap className="w-8 h-8 text-amber-300 animate-pulse" />
          </div>

          {/* Ability Reel */}
          <div className="relative w-full h-28 rounded-xl bg-slate-950/95 border-2 border-purple-400/45 overflow-hidden shadow-2xl">
            <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-1 bg-amber-400 z-20 shadow-[0_0_16px_#facc15]" />
            <div
              className="flex items-center h-full gap-2 px-2"
              style={{
                transform: started
                  ? `translateX(calc(50% - ${WIN_INDEX * cardW + 64}px))`
                  : 'translateX(calc(50% - 64px))',
                transition: started
                  ? `transform ${def.rarity >= 3 ? 1.55 : def.rarity >= 2 ? 1.25 : 1.0}s cubic-bezier(0.12, 0.85, 0.18, 1)`
                  : 'none',
              }}
            >
              {reelItems.map((item) => {
                const a = ABILITIES[item.abilityId];
                const ac = RARITY_COLORS[a.rarity] ?? '#94a3b8';
                return (
                  <div
                    key={item.id}
                    className="shrink-0 w-[128px] h-20 rounded-lg border-2 flex flex-col items-center justify-center p-2 bg-slate-900 text-center"
                    style={{
                      borderColor: ac,
                      boxShadow: `inset 0 0 18px ${ac}33`,
                    }}
                  >
                    <Zap className="w-5 h-5 mb-1" style={{ color: ac }} />
                    <div className="text-[11px] font-bold text-white leading-tight truncate w-full">
                      {a.name}
                    </div>
                    <div className="text-[9px] font-semibold uppercase" style={{ color: ac }}>
                      {RARITY_NAMES[a.rarity]}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setStage('reveal')}
            className="px-4 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 cursor-pointer"
          >
            Reveal Now
          </button>
        </div>
      ) : (
        <div
          className="relative z-10 w-full max-w-lg rounded-2xl bg-slate-950/94 border-2 p-6 text-center shadow-2xl flex flex-col items-center gap-4"
          style={{
            borderColor: rColor,
            boxShadow: `0 0 70px -10px ${rColor}`,
          }}
        >
          <span
            className="px-3 py-1 rounded text-xs font-bold uppercase tracking-[0.22em] border"
            style={{
              color: rColor,
              borderColor: `${rColor}99`,
              backgroundColor: `${rColor}1a`,
            }}
          >
            {rName} Ability Pull
          </span>

          <div
            className="w-20 h-20 rounded-2xl border-2 flex items-center justify-center shadow-lg"
            style={{
              borderColor: rColor,
              background: `radial-gradient(circle, ${rColor}44, rgba(15,23,42,0.95))`,
              boxShadow: `0 0 36px ${rColor}66`,
            }}
          >
            <Zap className="w-10 h-10" style={{ color: rColor }} />
          </div>

          <div>
            <h2
              className="font-display text-4xl font-bold text-white tracking-wide"
              style={{ textShadow: `0 0 24px ${rColor}` }}
            >
              {def.name}
            </h2>
            <p className="text-sm text-slate-300 mt-1">{def.desc}</p>
            <p className="text-xs text-amber-300 font-semibold mt-1.5 font-mono-num">
              Evolves at Lv.{SKILL_EVOLVE_STEP}:{' '}
              <span className="text-white">
                {getSkillEvolutionInfo(roll.rolledId, SKILL_EVOLVE_STEP).evolvedName}
              </span>
              <span className="block text-[11px] text-slate-300 font-sans font-normal mt-0.5">
                {getSkillEvolutionInfo(roll.rolledId, SKILL_EVOLVE_STEP).evolutionPerk}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2 w-full">
            <div className="rounded-xl p-2.5 bg-slate-900 border border-white/10">
              <div className="text-[10px] uppercase text-slate-400">Odds</div>
              <div className="font-display text-lg font-bold font-mono-num" style={{ color: rColor }}>
                {formatOneInOdds(exactSkillPct)}
              </div>
            </div>
            <div className="rounded-xl p-2.5 bg-slate-900 border border-white/10">
              <div className="text-[10px] uppercase text-slate-400">Cooldown</div>
              <div className="font-display text-lg font-bold text-white font-mono-num">
                {def.cooldown}s
              </div>
            </div>
            <div className="rounded-xl p-2.5 bg-slate-900 border border-white/10">
              <div className="text-[10px] uppercase text-slate-400">Charges</div>
              <div className="font-display text-lg font-bold text-emerald-300 font-mono-num">
                {SKILL_MAX_USES}/{SKILL_MAX_USES}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 w-full pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onPreviewSkill(roll.rolledId);
              }}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Preview Cutscene</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
            >
              Awesome!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
