import { useEffect, useState } from 'react';
import { CalendarDays, Check, Coins, Flame, Gift, Package, Sparkles, X } from 'lucide-react';
import {
  DAILY_LOGIN_REWARDS,
  evaluateDailyLogin,
  type DailyLoginClaimResult,
  type DailyLoginState,
} from '../game/dailyLogin';
import {
  KNIFE_TYPES,
  RARITY_COLORS,
  RARITY_NAMES,
  SKINS,
  skinGradientCss,
} from '../game/gameData';

interface DailyLoginModalProps {
  dailyLogin: DailyLoginState;
  onClaim: () => Promise<DailyLoginClaimResult | null>;
  onBuyNext?: () => Promise<DailyLoginClaimResult | null>;
  onClose: () => void;
  busy?: boolean;
  errorMessage?: string;
  lastClaim?: DailyLoginClaimResult | null;
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatCompactCoins(amount: number): string {
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(amount % 1_000_000 === 0 ? 0 : 1)}M`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}K`;
  return amount.toLocaleString();
}

export function DailyLoginModal({
  dailyLogin,
  onClaim,
  onBuyNext,
  onClose,
  busy = false,
  errorMessage = '',
  lastClaim = null,
}: DailyLoginModalProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const info = evaluateDailyLogin(dailyLogin, new Date(nowMs));
  const completedInCycle = info.alreadyClaimedToday
    ? info.rewardDay
    : info.streakBroken
      ? 0
      : Math.max(0, info.rewardDay - 1);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-3 sm:p-4"
      data-testid="daily-login-modal"
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-slate-950/96 border border-amber-400/45 shadow-2xl text-white overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10 bg-gradient-to-r from-slate-900 via-amber-950/30 to-slate-900">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-300/60 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-bold tracking-wide text-amber-200 leading-tight">
                Daily Login Bonus
              </h2>
              <p className="text-xs text-slate-300">
                Log in consecutively to unlock free crates, premium knife skins, and bonus coins.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            title="Close Daily Login Bonus"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Streak Summary Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 px-5 py-3 border-b border-white/10 bg-slate-900/60 text-xs">
          <div className="rounded-lg bg-slate-950/80 border border-white/10 px-3 py-2 flex items-center gap-2">
            <Flame className="w-4 h-4 text-orange-400 shrink-0" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Streak</div>
              <div className="font-mono-num font-bold text-white">
                {dailyLogin.streak} day{dailyLogin.streak === 1 ? '' : 's'}
              </div>
            </div>
          </div>
          <div className="rounded-lg bg-slate-950/80 border border-white/10 px-3 py-2 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Best Streak</div>
              <div className="font-mono-num font-bold text-amber-200">
                {dailyLogin.bestStreak} day{dailyLogin.bestStreak === 1 ? '' : 's'}
              </div>
            </div>
          </div>
          <div className="rounded-lg bg-slate-950/80 border border-white/10 px-3 py-2 flex items-center gap-2">
            <Coins className="w-4 h-4 text-emerald-300 shrink-0" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Cycle Bonus</div>
              <div className="font-mono-num font-bold text-emerald-300">
                {info.streakBonusMult.toFixed(2).replace(/\.00$/, '')}× Coins
              </div>
            </div>
          </div>
          <div className="rounded-lg bg-slate-950/80 border border-white/10 px-3 py-2 flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-sky-300 shrink-0" />
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-400">Next Reset</div>
              <div className="font-mono-num font-bold text-sky-200">
                {formatCountdown(info.msUntilReset)}
              </div>
            </div>
          </div>
        </div>

        {/* Claimed Confirmation or Error */}
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 flex flex-col gap-3">
          {lastClaim && (
            <div className="rounded-xl bg-emerald-950/75 border border-emerald-400/50 px-4 py-3 text-xs sm:text-sm text-emerald-100 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold">
                <Check className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>
                  Day {lastClaim.claimedDay} claimed! +{lastClaim.coinsGranted.toLocaleString()} coins
                  {' · '}
                  {lastClaim.cratesGranted.length} crate{lastClaim.cratesGranted.length === 1 ? '' : 's'}
                  {lastClaim.skinGranted && (
                    <>
                      {' · '}
                      {lastClaim.skinGranted.isNew
                        ? `Unlocked ${SKINS[lastClaim.skinGranted.skinIndex]?.name ?? 'Premium'} ${KNIFE_TYPES[lastClaim.skinGranted.knifeType]?.name ?? 'Knife'}!`
                        : `Owned skin converted to +${lastClaim.dupSkinCoins.toLocaleString()} bonus coins!`}
                    </>
                  )}
                </span>
              </div>
              <span className="font-mono-num text-xs text-emerald-300">
                Streak: {lastClaim.newStreak} day{lastClaim.newStreak === 1 ? '' : 's'}
              </span>
            </div>
          )}

          {info.streakBroken && !lastClaim && (
            <div className="rounded-lg bg-amber-950/55 border border-amber-400/35 px-3.5 py-2 text-xs text-amber-100">
              You missed a day, so your streak restarts at Day 1 today. Log in daily to reach Day 7 for the Mythic Celestial Diamond knife!
            </div>
          )}

          {errorMessage && (
            <div className="rounded-lg bg-rose-950/70 border border-rose-400/45 px-3.5 py-2 text-xs text-rose-100">
              {errorMessage}
            </div>
          )}

          {/* 7-Day Reward Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
            {DAILY_LOGIN_REWARDS.map((reward) => {
              const isClaimed = reward.day <= completedInCycle;
              const isToday = info.canClaim && reward.day === info.rewardDay;
              const isGrand = reward.day === 7;
              const scaledCoins = Math.round(reward.coins * info.streakBonusMult);
              const skin = reward.skin ? SKINS[reward.skin.skinIndex] : null;
              const knifeType = reward.skin ? KNIFE_TYPES[reward.skin.knifeType] : null;

              return (
                <div
                  key={reward.day}
                  className={`relative rounded-xl border p-2.5 flex flex-col justify-between gap-2 transition-all ${
                    isToday
                      ? 'bg-amber-950/45 border-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.28)]'
                      : isClaimed
                        ? 'bg-emerald-950/35 border-emerald-400/45'
                        : isGrand
                          ? 'bg-gradient-to-b from-slate-900 to-fuchsia-950/40 border-fuchsia-400/45'
                          : 'bg-slate-900/75 border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-display text-xs font-bold uppercase tracking-wide text-slate-200">
                      Day {reward.day}
                    </span>
                    {isClaimed ? (
                      <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-emerald-500 text-slate-950">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                    ) : isToday ? (
                      <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[9px] font-extrabold uppercase">
                        Now
                      </span>
                    ) : isGrand ? (
                      <span className="px-1.5 py-0.5 rounded bg-fuchsia-500/30 border border-fuchsia-300/50 text-fuchsia-200 text-[9px] font-bold uppercase">
                        Grand
                      </span>
                    ) : null}
                  </div>

                  {/* Premium Knife Skin Swatch if present */}
                  {skin && knifeType ? (
                    <div className="flex flex-col gap-1">
                      <div
                        className="h-9 rounded-lg border border-white/25 shadow-inner flex items-end justify-end p-1"
                        style={{ background: skinGradientCss(skin) }}
                      >
                        <span
                          className="px-1 py-0.5 rounded text-[8px] font-extrabold uppercase bg-slate-950/75"
                          style={{ color: RARITY_COLORS[skin.rarity] }}
                        >
                          {RARITY_NAMES[skin.rarity]}
                        </span>
                      </div>
                      <div className="text-[10px] font-semibold text-white leading-tight truncate">
                        {skin.name}
                      </div>
                      <div className="text-[9px] text-slate-400 leading-none truncate">
                        {knifeType.name} Skin
                      </div>
                    </div>
                  ) : (
                    <div className="h-9 rounded-lg bg-slate-950/60 border border-white/10 flex items-center justify-center">
                      <Package
                        className="w-5 h-5"
                        style={{ color: RARITY_COLORS[reward.crates[0] ?? 0] }}
                      />
                    </div>
                  )}

                  <div className="flex flex-col gap-1 pt-1 border-t border-white/10">
                    <div className="flex items-center gap-1 text-[11px] font-mono-num font-bold text-amber-300">
                      <Coins className="w-3 h-3 shrink-0" />
                      <span>+{formatCompactCoins(scaledCoins)}</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {reward.crates.map((tier, idx) => (
                        <span
                          key={`${reward.day}-c-${idx}`}
                          className="px-1.5 py-0.5 rounded border text-[9px] font-bold leading-none"
                          style={{
                            color: RARITY_COLORS[tier] ?? '#e2e8f0',
                            borderColor: `${RARITY_COLORS[tier] ?? '#94a3b8'}66`,
                            backgroundColor: `${RARITY_COLORS[tier] ?? '#94a3b8'}1a`,
                          }}
                        >
                          1× {RARITY_NAMES[tier] ?? 'Common'}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer CTA */}
        <div className="px-5 py-3.5 border-t border-white/10 bg-slate-900/80 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-300">
            {info.alreadyClaimedToday ? (
              <span>
                Today&apos;s reward claimed! Next bonus unlocks in{' '}
                <strong className="font-mono-num text-sky-300">{formatCountdown(info.msUntilReset)}</strong> (UTC).
              </span>
            ) : (
              <span>
                Completing all 7 days boosts future cycles by{' '}
                <strong className="text-emerald-300">+25% bonus coins</strong> (up to 2.0×).
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onBuyNext && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void onBuyNext()}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold font-mono-num shadow cursor-pointer transition-colors"
                title={info.rewardDay === 7 ? 'Pay 1B Coins for Day 7 Mythic Reward Now' : 'Pay 100M Coins for Next Day Reward Now'}
              >
                {info.rewardDay === 7 ? 'Pay 1B Coins (Day 7 Mythic)' : 'Pay 100M Coins (Next Day)'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              Later
            </button>
            <button
              type="button"
              data-testid="claim-daily-login-btn"
              disabled={!info.canClaim || busy}
              onClick={() => void onClaim()}
              className={`px-5 py-2 rounded-lg font-display text-sm font-bold transition-colors flex items-center gap-2 ${
                info.canClaim && !busy
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-lg cursor-pointer'
                  : 'bg-slate-800 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Gift className="w-4 h-4" />
              <span>
                {busy
                  ? 'Claiming...'
                  : info.alreadyClaimedToday
                    ? 'Claimed Today'
                    : `Claim Day ${info.rewardDay} Bonus`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
