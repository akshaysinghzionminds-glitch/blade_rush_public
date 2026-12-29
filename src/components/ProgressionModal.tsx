import React, { useMemo, useState } from 'react';
import type { HudSnapshot } from '../game/engine';
import { RARITY_NAMES } from '../game/gameData';
import {
  BADGE_DEFS,
  type BadgeId,
  type ProgressionEvalContext,
  type QuestPeriod,
  TITLE_DEFS,
  TITLE_TIER_META,
  TITLE_TIER_ORDER,
  type TitleTier,
  evaluateTitleProgress,
  getBadgeStatus,
  getDivineProgress,
  getQuestProgressList,
  getQuestResetLabel,
  syncQuestPeriods,
} from '../game/progression';

interface ProgressionModalProps {
  hud: HudSnapshot;
  onClose: () => void;
  onClaimQuest: (period: QuestPeriod, questId: string) => void;
  onEquipTitle: (titleId: string) => void;
  onBuyBadge: (badgeId: BadgeId) => void;
}

type MainTab = 'quests' | 'titles' | 'badges';

const PERIOD_LABELS: Record<QuestPeriod, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
};

function formatCompact(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(n % 1_000_000_000 === 0 ? 0 : 1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 10_000) return `${(n / 1_000).toFixed(0)}K`;
  return n.toLocaleString();
}

export const ProgressionModal: React.FC<ProgressionModalProps> = ({
  hud,
  onClose,
  onClaimQuest,
  onEquipTitle,
  onBuyBadge,
}) => {
  const [tab, setTab] = useState<MainTab>('quests');
  const [questPeriod, setQuestPeriod] = useState<QuestPeriod>('daily');
  const [titleTier, setTitleTier] = useState<'all' | TitleTier>('all');
  const [titleSearch, setTitleSearch] = useState('');

  const ctx: ProgressionEvalContext = useMemo(() => {
    const uniqueSkins = new Set<number>();
    for (const item of hud.save.inventory) {
      uniqueSkins.add(item.skin);
    }
    return {
      coins: hud.save.coins,
      armorLevel: hud.save.armorLevel,
      damageLevel: hud.save.damageLevel,
      gunLevel: hud.save.gunLevel,
      skillLevel: hud.save.skillLevel,
      bestDuelStreak: hud.save.bestDuelStreak,
      uniqueSkinsOwned: uniqueSkins.size,
      totalKnivesOwned: hud.save.inventory.length,
      ownedAbilitiesCount: hud.save.ownedAbilities.length,
      ownedCharactersCount: hud.save.ownedCharacters.length,
      platinumEmperor: hud.save.platinumEmperor || hud.save.ownedBadges.includes('platinum_emperor'),
      ownedBadges: hud.save.ownedBadges,
      stats: hud.save.stats,
    };
  }, [hud.save]);

  const syncedQuests = useMemo(() => syncQuestPeriods(hud.save.quests), [hud.save.quests]);
  const questViews = useMemo(
    () => getQuestProgressList(syncedQuests, questPeriod),
    [syncedQuests, questPeriod]
  );

  const claimableByPeriod = useMemo(
    () => ({
      daily: getQuestProgressList(syncedQuests, 'daily').filter((q) => q.claimable).length,
      weekly: getQuestProgressList(syncedQuests, 'weekly').filter((q) => q.claimable).length,
      monthly: getQuestProgressList(syncedQuests, 'monthly').filter((q) => q.claimable).length,
    }),
    [syncedQuests]
  );

  const unlockedSet = useMemo(() => new Set(hud.save.unlockedTitles), [hud.save.unlockedTitles]);
  const divineProg = useMemo(
    () => getDivineProgress(hud.save.unlockedTitles, ctx),
    [hud.save.unlockedTitles, ctx]
  );

  const titleCounts = useMemo(() => {
    let totalUnlocked = 0;
    const perTier: Record<TitleTier, { unlocked: number; total: number }> = {
      common: { unlocked: 0, total: 0 },
      rare: { unlocked: 0, total: 0 },
      epic: { unlocked: 0, total: 0 },
      legendary: { unlocked: 0, total: 0 },
      mythic: { unlocked: 0, total: 0 },
      divine: { unlocked: 0, total: 0 },
    };
    for (const t of TITLE_DEFS) {
      perTier[t.tier].total += 1;
      if (evaluateTitleProgress(t, ctx, unlockedSet).unlocked) {
        perTier[t.tier].unlocked += 1;
        totalUnlocked += 1;
      }
    }
    return { totalUnlocked, perTier };
  }, [ctx, unlockedSet]);

  const filteredTitles = useMemo(() => {
    const q = titleSearch.trim().toLowerCase();
    return TITLE_DEFS.filter((t) => {
      if (titleTier !== 'all' && t.tier !== titleTier) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.tier.toLowerCase().includes(q)
      );
    }).map((t) => ({
      def: t,
      evalRes: evaluateTitleProgress(t, ctx, unlockedSet),
    }));
  }, [titleTier, titleSearch, ctx, unlockedSet]);

  const hasPlatinum = hud.save.platinumEmperor || hud.save.ownedBadges.includes('platinum_emperor');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/95 text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/70 bg-slate-950/70 px-5 py-3.5">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-white">
              Quests, Titles &amp; Badges
            </h2>
            <p className="text-xs text-slate-400">
              {titleCounts.totalUnlocked}/{TITLE_DEFS.length} Titles · {divineProg.unlocked}/{divineProg.total} Divine ·{' '}
              {hud.save.ownedBadges.length}/{BADGE_DEFS.length} Badges ·{' '}
              <span className="font-semibold text-amber-300">{hud.coins.toLocaleString()} coins</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            {hud.testerUnlockedByDivine && (
              <span className="rounded-lg border border-yellow-300/60 bg-yellow-400/15 px-2.5 py-1 text-[11px] font-bold text-yellow-200">
                Tester (25%) Active
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-600/80 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:bg-slate-700"
            >
              Close [J]
            </button>
          </div>
        </div>

        {/* Status Bar */}
        {hud.progressionMessage && (
          <div className="border-b border-slate-800 bg-slate-950/50 px-5 py-2 text-xs text-amber-200">
            {hud.progressionMessage}
          </div>
        )}

        {/* Main Tabs */}
        <div className="flex gap-2 border-b border-slate-800 bg-slate-900/90 px-5 py-2.5">
          <button
            type="button"
            onClick={() => setTab('quests')}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
              tab === 'quests'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Quests
            {hud.claimableQuestCount > 0 && (
              <span className="ml-1.5 rounded bg-emerald-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                {hud.claimableQuestCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('titles')}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
              tab === 'titles'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Titles ({titleCounts.totalUnlocked}/{TITLE_DEFS.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('badges')}
            className={`rounded-lg px-4 py-1.5 text-xs font-bold transition ${
              tab === 'badges'
                ? 'bg-amber-400 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Badges ({hud.save.ownedBadges.length}/{BADGE_DEFS.length})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'quests' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  {(['daily', 'weekly', 'monthly'] as QuestPeriod[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setQuestPeriod(p)}
                      className={`rounded-lg border px-3.5 py-1.5 text-xs font-bold transition ${
                        questPeriod === p
                          ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                          : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {PERIOD_LABELS[p]}
                      {claimableByPeriod[p] > 0 && (
                        <span className="ml-1.5 rounded bg-emerald-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                          {claimableByPeriod[p]}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
                <div className="text-xs font-semibold text-slate-400">
                  {getQuestResetLabel(questPeriod)} (UTC)
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {questViews.map(({ def, current, claimed, claimable }) => {
                  const pct = Math.min(100, Math.round((current / Math.max(1, def.target)) * 100));
                  return (
                    <div
                      key={def.id}
                      className={`flex flex-col justify-between rounded-xl border p-4 ${
                        claimed
                          ? 'border-emerald-700/50 bg-emerald-950/20 opacity-80'
                          : claimable
                            ? 'border-amber-400/70 bg-amber-500/10'
                            : 'border-slate-700/80 bg-slate-800/60'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-sm font-extrabold text-white">{def.title}</h3>
                            <p className="mt-0.5 text-xs text-slate-400">{def.description}</p>
                          </div>
                          <span className="shrink-0 text-xs font-bold text-slate-300">
                            {current.toLocaleString()}/{def.target.toLocaleString()}
                          </span>
                        </div>

                        <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-950/80">
                          <div
                            className={`h-full transition-all ${
                              claimed || claimable ? 'bg-emerald-400' : 'bg-sky-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                          <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-300">
                            +{formatCompact(def.reward.coins)} Coins
                          </span>
                          {def.reward.crates.map((r, i) => (
                            <span
                              key={`${def.id}_c_${i}`}
                              className="rounded bg-slate-700/80 px-2 py-0.5 text-slate-200"
                            >
                              {RARITY_NAMES[r]} Crate
                            </span>
                          ))}
                          {def.reward.medkits ? (
                            <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
                              +{def.reward.medkits} Medkit
                            </span>
                          ) : null}
                          {def.reward.skillLevels ? (
                            <span className="rounded bg-purple-500/15 px-2 py-0.5 text-purple-300">
                              +{def.reward.skillLevels} Skill Lv
                            </span>
                          ) : null}
                        </div>

                        <button
                          type="button"
                          disabled={!claimable}
                          onClick={() => onClaimQuest(questPeriod, def.id)}
                          className={`rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition ${
                            claimed
                              ? 'cursor-default border border-emerald-600/50 bg-emerald-900/40 text-emerald-300'
                              : claimable
                                ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                                : 'cursor-not-allowed bg-slate-700/70 text-slate-400'
                          }`}
                        >
                          {claimed ? 'Claimed' : claimable ? 'Claim Reward' : `${pct}%`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'titles' && (
            <div className="space-y-4">
              {/* Divine Mastery Banner */}
              <div className="rounded-xl border border-yellow-400/50 bg-gradient-to-r from-yellow-500/15 via-amber-500/10 to-slate-900 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-extrabold text-yellow-300">
                      Divine Ascendancy: {divineProg.unlocked}/{divineProg.total} Divine Titles
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300">
                      Unlock <span className="font-bold text-yellow-200">ALL {divineProg.total} Divine Titles</span>{' '}
                      AND own the <span className="font-bold text-slate-100">Platinum Emperor Badge</span> to
                      automatically unlock <span className="font-bold text-emerald-300">Tester (25%)</span> power
                      (Coins, Crates &amp; Repair).
                    </p>
                  </div>
                  <div className="text-right text-xs font-bold">
                    <div className={divineProg.allUnlocked ? 'text-emerald-300' : 'text-yellow-300'}>
                      Divine: {divineProg.unlocked}/{divineProg.total}
                    </div>
                    <div className={hasPlatinum ? 'text-emerald-300' : 'text-slate-400'}>
                      Platinum Emperor: {hasPlatinum ? 'Owned' : 'Missing'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Filters & Search */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTitleTier('all')}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                      titleTier === 'all'
                        ? 'border-white bg-slate-200 text-slate-950'
                        : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    All ({titleCounts.totalUnlocked}/{TITLE_DEFS.length})
                  </button>
                  {TITLE_TIER_ORDER.map((tier) => {
                    const meta = TITLE_TIER_META[tier];
                    const c = titleCounts.perTier[tier];
                    return (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => setTitleTier(tier)}
                        className="rounded-lg border px-2.5 py-1 text-xs font-bold transition"
                        style={{
                          borderColor: titleTier === tier ? meta.color : meta.border,
                          backgroundColor: titleTier === tier ? meta.bg : 'rgba(30,41,59,0.8)',
                          color: meta.color,
                        }}
                      >
                        {meta.label} ({c.unlocked}/{c.total})
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={titleSearch}
                  onChange={(e) => setTitleSearch(e.target.value)}
                  placeholder="Search 100 titles..."
                  className="w-48 rounded-lg border border-slate-700 bg-slate-950/80 px-3 py-1.5 text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              {hud.save.equippedTitle && (
                <div className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-800/70 px-3.5 py-2 text-xs">
                  <span>
                    Equipped:{' '}
                    <span className="font-extrabold" style={{ color: hud.equippedTitleColor }}>
                      {hud.equippedTitleName}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onEquipTitle('')}
                    className="rounded bg-slate-700 px-2.5 py-1 font-bold text-slate-200 hover:bg-slate-600"
                  >
                    Unequip
                  </button>
                </div>
              )}

              {/* Title Grid */}
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
                {filteredTitles.map(({ def, evalRes }) => {
                  const meta = TITLE_TIER_META[def.tier];
                  const isEquipped = hud.save.equippedTitle === def.id;
                  return (
                    <div
                      key={def.id}
                      className="flex flex-col justify-between rounded-xl border p-3"
                      style={{
                        borderColor: isEquipped ? meta.color : evalRes.unlocked ? meta.border : 'rgba(51,65,85,0.7)',
                        backgroundColor: evalRes.unlocked ? meta.bg : 'rgba(15,23,42,0.75)',
                      }}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="text-sm font-extrabold" style={{ color: meta.color }}>
                            {def.name}
                          </div>
                          <span
                            className="shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase"
                            style={{ backgroundColor: 'rgba(15,23,42,0.7)', color: meta.color }}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-300">{def.description}</p>

                        <div className="mt-2.5 space-y-1.5">
                          {evalRes.reqs.map((r, idx) => {
                            const pct = Math.min(100, Math.round((r.current / Math.max(1, r.target)) * 100));
                            return (
                              <div key={idx} className="text-[11px]">
                                <div className="flex justify-between text-slate-300">
                                  <span className={r.met ? 'text-emerald-300' : ''}>{r.label}</span>
                                  <span className="font-mono text-[10px] text-slate-400">
                                    {formatCompact(r.current)}/{formatCompact(r.target)}
                                  </span>
                                </div>
                                <div className="mt-0.5 h-1.5 overflow-hidden rounded-full bg-slate-950/80">
                                  <div
                                    className="h-full"
                                    style={{
                                      width: `${pct}%`,
                                      backgroundColor: r.met ? '#4ade80' : meta.color,
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="mt-3">
                        <button
                          type="button"
                          disabled={!evalRes.unlocked || isEquipped}
                          onClick={() => onEquipTitle(def.id)}
                          className={`w-full rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                            isEquipped
                              ? 'cursor-default border border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                              : evalRes.unlocked
                                ? 'bg-slate-100 text-slate-950 hover:bg-white'
                                : 'cursor-not-allowed bg-slate-800 text-slate-500'
                          }`}
                        >
                          {isEquipped ? 'Equipped' : evalRes.unlocked ? 'Equip Title' : 'Locked'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'badges' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-slate-700/80 bg-slate-800/50 p-3.5 text-xs text-slate-300">
                Every badge requires <span className="font-bold text-amber-300">coins AND gameplay milestones</span>.
                Badges stack by taking your highest Coin, Damage, and Armor multipliers. Own{' '}
                <span className="font-bold text-slate-100">Platinum Emperor</span> +{' '}
                <span className="font-bold text-yellow-300">ALL 8 Divine Titles</span> to unlock{' '}
                <span className="font-bold text-emerald-300">Tester (25%)</span> power!
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {BADGE_DEFS.map((badge) => {
                  const st = getBadgeStatus(badge, hud.save.unlockedTitles, ctx);
                  const readyToBuy = !st.owned && st.requirementsMet && st.canAfford;
                  return (
                    <div
                      key={badge.id}
                      className="flex flex-col justify-between rounded-xl border p-4"
                      style={{
                        borderColor: st.owned ? '#4ade80' : badge.border,
                        backgroundColor: 'rgba(15, 23, 42, 0.85)',
                      }}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="text-base font-extrabold" style={{ color: badge.accent }}>
                              {badge.name}
                            </h3>
                            <div className="mt-0.5 text-xs font-bold text-amber-300">
                              Cost: {badge.cost.toLocaleString()} coins ({formatCompact(badge.cost)})
                            </div>
                          </div>
                          {st.owned && (
                            <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[11px] font-extrabold text-emerald-300">
                              ACTIVE
                            </span>
                          )}
                        </div>

                        <div className="mt-3 space-y-1">
                          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Perks
                          </div>
                          {badge.perks.map((perk, idx) => (
                            <div key={idx} className="text-xs text-slate-200">
                              • {perk}
                            </div>
                          ))}
                        </div>

                        <div className="mt-3 space-y-1.5">
                          <div className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                            Requirements (with coins)
                          </div>
                          {st.reqs.map((r, idx) => (
                            <div
                              key={idx}
                              className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs ${
                                r.met
                                  ? 'border-emerald-700/60 bg-emerald-950/30 text-emerald-300'
                                  : 'border-slate-700/70 bg-slate-900/70 text-slate-300'
                              }`}
                            >
                              <span>
                                {r.met ? '✓ ' : '○ '}
                                {r.label}
                              </span>
                              <span className="font-mono text-[11px]">
                                {formatCompact(r.current)}/{formatCompact(r.target)}
                              </span>
                            </div>
                          ))}
                          <div
                            className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-xs ${
                              st.canAfford || st.owned
                                ? 'border-emerald-700/60 bg-emerald-950/30 text-emerald-300'
                                : 'border-slate-700/70 bg-slate-900/70 text-slate-300'
                            }`}
                          >
                            <span>
                              {st.canAfford || st.owned ? '✓ ' : '○ '}
                              {formatCompact(badge.cost)} Coins
                            </span>
                            <span className="font-mono text-[11px]">
                              {formatCompact(hud.coins)}/{formatCompact(badge.cost)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!readyToBuy}
                        onClick={() => onBuyBadge(badge.id)}
                        className={`mt-4 w-full rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                          st.owned
                            ? 'cursor-default border border-emerald-500/60 bg-emerald-500/20 text-emerald-200'
                            : readyToBuy
                              ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                              : 'cursor-not-allowed bg-slate-800 text-slate-500'
                        }`}
                      >
                        {st.owned
                          ? 'Badge Owned & Active'
                          : !st.requirementsMet
                            ? 'Complete Requirements First'
                            : !st.canAfford
                              ? `Need ${formatCompact(badge.cost - hud.coins)} More Coins`
                              : `Claim ${badge.name} · ${formatCompact(badge.cost)}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
