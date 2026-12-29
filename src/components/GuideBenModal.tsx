import { useMemo, useState } from 'react';
import {
  Coins,
  Compass,
  Crosshair,
  Gamepad2,
  HelpCircle,
  Laptop,
  Monitor,
  Search,
  Smartphone,
  Sparkles,
  Tv,
  Wand2,
  X,
} from 'lucide-react';
import { GUIDE_BEN_DEVICES, GuideDeviceId, SKINS, KNIFE_TYPES, ABILITIES, CHEST_DEFS } from '../game/gameData';
import { TURRET_BULLET_DEFS, TURRET_SKINS, TURRET_NAMES } from '../game/turretData';
import { BADGE_DEFS, TITLE_DEFS, QUEST_DEFS } from '../game/progression';

interface GuideBenModalProps {
  controllerConnected?: boolean;
  touchControlsOn?: boolean;
  onClose: () => void;
}

type GuideSection = 'controls' | 'modes' | 'turrets' | 'money' | 'gear';

const DEVICE_ORDER: ReadonlyArray<{ id: GuideDeviceId; short: string }> = [
  { id: 'pc', short: 'PC' },
  { id: 'laptop', short: 'Laptop' },
  { id: 'tv', short: 'TV' },
  { id: 'wii', short: 'Wii' },
  { id: 'controller', short: 'Controller' },
  { id: 'mobile', short: 'Mobile' },
];

const SECTION_TABS: ReadonlyArray<{ id: GuideSection; label: string; icon: typeof HelpCircle }> = [
  { id: 'controls', label: 'Controls', icon: Gamepad2 },
  { id: 'modes', label: 'Spawn & Modes', icon: Compass },
  { id: 'turrets', label: 'Turrets', icon: Crosshair },
  { id: 'money', label: 'Fast Money', icon: Coins },
  { id: 'gear', label: 'Skins & Skills', icon: Sparkles },
];

interface GuideEntry {
  title: string;
  detail: string;
  tag?: string;
}

const MODE_ENTRIES: GuideEntry[] = [
  {
    title: 'Room 1 · Wave Mode (West Portal)',
    detail:
      'Endless scaling invasion with all 6 automated defense turrets (Turret 1–6) protecting the plaza. Best mode for steady progression, high wave bonuses, and turret defense synergy.',
    tag: 'Turrets ON',
  },
  {
    title: 'Room 2 · Blitz Mode (North-West Portal)',
    detail:
      'Fast-paced 12-bot arena with a 1.5× coin multiplier and instant bot respawns. Turrets are disabled. Enemies wander peacefully around the map and only lock onto you once you step inside 30% of the map width (~37m).',
    tag: '1.5× Coins · 30% Aggro',
  },
  {
    title: 'Room 3 · Boss Rush (North-East Portal)',
    detail:
      'Colossal Titan boss encounters with massive coin payouts and boss-kill quest progress. Turrets are disabled. Bosses and escorts wander until you come within 30% of the map distance, giving you room to reposition and heal.',
    tag: 'Titans · 30% Aggro',
  },
  {
    title: 'Room 4 · 1v1 Duel Arena (East Portal — Friend Only)',
    detail:
      'The floating Stronghold Sky Arena portal at spawn stays hidden until another player or friend joins your server room. Once they join, walk into the purple East Portal (or press [E]) to enter the 10-minute 1v1 PvP duel.',
    tag: 'Hidden Until Friend Joins',
  },
  {
    title: 'Enemy Targeting Rule (Blitz & Boss Rush)',
    detail:
      'Enemies NEVER fight each other in any mode. In Blitz and Boss Rush, they patrol/wander around the map and only aggro onto YOU when you come within 30% of the map width from them (~37.2m). Keep distance to peel enemies one by one.',
    tag: 'Tactic',
  },
];

const FAST_MONEY_ENTRIES: GuideEntry[] = [
  {
    title: '1. Blitz Mode Farming (1.5× Base Coins)',
    detail:
      'Pick fights along the edge of the 30% aggro zone so only 1–2 bots engage you at once. Because Blitz respawns bots instantly with a 1.5× coin multiplier, continuous clean throws rack up coins faster than waiting between waves.',
    tag: 'Fastest Active Farm',
  },
  {
    title: '2. Stack Your Daily Login Loyalty Multiplier (Up to 2.0×)',
    detail:
      'Claim your Daily Login reward every UTC day. Each consecutive streak cycle increases your loyalty multiplier up to 2.0× coins on every kill and wave clear, plus gives escalating crates and exclusive skins.',
    tag: 'Up to 2.0×',
  },
  {
    title: '3. Equip Coin Magnet + Upgrade Badges',
    detail:
      'Rolling and equipping the Magnet skill boosts coin drops to 1.5× (2.0× when evolved!). Pair it with earned Badges (such as Platinum Emperor) to stack permanent coin multipliers across every mode.',
    tag: 'Multipliers Stack',
  },
  {
    title: '4. Claim Daily, Weekly & Monthly Quests',
    detail:
      'Check the Progression modal regularly. All 18 quests (6 Daily, 6 Weekly, 6 Monthly) pay large lump sums of coins for kills, boss kills, Blitz kills, and waves cleared.',
    tag: '18 Quests',
  },
  {
    title: '5. Duplicate Crate Refunds (70% Cash Back)',
    detail:
      'Every duplicate knife skin you pull automatically refunds 70% of the crate cost in coins, so chasing rare skins and pity Mythics keeps fueling your bankroll.',
    tag: '70% Refund',
  },
  {
    title: '6. Wave Mode AFK-Assisted Turret Kills',
    detail:
      'Upgrade your 6 Wave turrets and switch them to Rare (2×) or Mythic (4×) bullets. Combined with Turret Overcharge (+5 levels), they shred armor and help you farm higher Wave kill payouts safely.',
    tag: 'Wave Scaling',
  },
];

export function GuideBenModal({
  controllerConnected = false,
  touchControlsOn = false,
  onClose,
}: GuideBenModalProps) {
  const [section, setSection] = useState<GuideSection>('controls');
  const [device, setDevice] = useState<GuideDeviceId>(() =>
    controllerConnected ? 'controller' : touchControlsOn ? 'mobile' : 'pc'
  );
  const [query, setQuery] = useState('');

  const q = query.trim().toLowerCase();
  const info = GUIDE_BEN_DEVICES[device];

  const filteredControls = useMemo(
    () =>
      !q
        ? info.controls
        : info.controls.filter(
            (r) => r.action.toLowerCase().includes(q) || r.input.toLowerCase().includes(q)
          ),
    [info.controls, q]
  );

  const filteredModes = useMemo(
    () =>
      !q
        ? MODE_ENTRIES
        : MODE_ENTRIES.filter(
            (m) =>
              m.title.toLowerCase().includes(q) ||
              m.detail.toLowerCase().includes(q) ||
              (m.tag?.toLowerCase().includes(q) ?? false)
          ),
    [q]
  );

  const filteredMoney = useMemo(
    () =>
      !q
        ? FAST_MONEY_ENTRIES
        : FAST_MONEY_ENTRIES.filter(
            (m) =>
              m.title.toLowerCase().includes(q) ||
              m.detail.toLowerCase().includes(q) ||
              (m.tag?.toLowerCase().includes(q) ?? false)
          ),
    [q]
  );

  const renderDeviceIcon = (id: GuideDeviceId) => {
    if (id === 'pc') return <Monitor className="w-4 h-4" />;
    if (id === 'laptop') return <Laptop className="w-4 h-4" />;
    if (id === 'tv') return <Tv className="w-4 h-4" />;
    if (id === 'wii') return <Wand2 className="w-4 h-4" />;
    if (id === 'controller') return <Gamepad2 className="w-4 h-4" />;
    return <Smartphone className="w-4 h-4" />;
  };

  const renderEntryCard = (entry: GuideEntry) => (
    <div key={entry.title} className="rounded-xl bg-slate-900/85 border border-white/10 p-3.5 space-y-1">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-display text-base font-bold text-white">{entry.title}</div>
        {entry.tag && (
          <span className="text-[11px] font-mono-num font-semibold text-amber-300">
            {entry.tag}
          </span>
        )}
      </div>
      <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{entry.detail}</p>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Guide Ben Complete Field Manual"
      data-testid="guide-ben-modal"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl bg-slate-950/96 border border-sky-400/40 p-4 sm:p-6 text-white shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/50 flex items-center justify-center text-sky-300 shrink-0">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold tracking-wide text-sky-200 leading-tight">
                Guide Ben · Complete Field Manual
              </h2>
              <p className="text-xs text-slate-300">
                Everything about controls, the 4 spawn rooms, 30% aggro AI, 100 turret skins, bullet tiers, and fastest ways to earn coins.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close Guide Ben"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Section Tabs + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
          <div className="flex flex-wrap gap-1.5">
            {SECTION_TABS.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`guide-section-${item.id}`}
                  onClick={() => setSection(item.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-sky-500 text-slate-950 border-sky-300'
                      : 'bg-slate-900 text-slate-200 border-white/10 hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search guide..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
          </div>
        </div>

        {/* Content */}
        <div className="locker-scroll overflow-y-auto flex-1 min-h-0 mt-4 pr-1 space-y-3.5">
          {section === 'controls' && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DEVICE_ORDER.map((item) => {
                  const active = device === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`guide-tab-${item.id}`}
                      onClick={() => setDevice(item.id)}
                      className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl border text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-900 text-slate-200 border-white/10 hover:bg-slate-800'
                      }`}
                    >
                      {renderDeviceIcon(item.id)}
                      <span>{item.short}</span>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-3.5">
                <div className="font-display text-lg font-bold text-white">{info.label}</div>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5">{info.summary}</p>
              </div>

              <div className="rounded-xl bg-slate-900/80 border border-white/10 overflow-hidden">
                <div className="px-4 py-2 bg-slate-900 border-b border-white/10 text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  Controls &amp; Keybinds
                </div>
                <div className="divide-y divide-white/10">
                  {filteredControls.map((row) => (
                    <div
                      key={row.action}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs sm:text-sm"
                    >
                      <span className="text-slate-200 font-medium">{row.action}</span>
                      <span className="px-2.5 py-1 rounded-md bg-slate-950 border border-sky-400/30 font-mono-num text-amber-300 font-semibold text-xs">
                        {row.input}
                      </span>
                    </div>
                  ))}
                  {filteredControls.length === 0 && (
                    <div className="px-4 py-4 text-xs text-slate-400">No controls match &ldquo;{query}&rdquo;.</div>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-amber-950/25 border border-amber-400/30 p-3.5 space-y-1.5">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Ben&apos;s Arena Tips
                </div>
                <ul className="space-y-1 text-xs sm:text-sm text-slate-200 list-disc list-inside">
                  {info.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {section === 'modes' && (
            <div className="space-y-3">
              {filteredModes.map(renderEntryCard)}
              {filteredModes.length === 0 && (
                <div className="text-xs text-slate-400">No mode notes match &ldquo;{query}&rdquo;.</div>
              )}
            </div>
          )}

          {section === 'turrets' && (
            <div className="space-y-3.5">
              <div className="rounded-xl bg-slate-900/90 border border-white/10 p-3.5 space-y-1.5">
                <div className="font-display text-lg font-bold text-white">
                  Defense Turrets (Wave Mode Only)
                </div>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  There are 6 named defense turrets deployed strictly in Wave Mode. Turrets are automatically removed in PvP, Blitz, and Boss Rush so combat stays fair and skill-based. Open <strong className="text-amber-300">Locker → Turrets</strong> to customize each turret individually with any of the <strong className="text-white">{TURRET_SKINS.length} custom skins</strong> and choose its bullet tier.
                </p>
                <div className="text-xs text-sky-300 pt-1">
                  Named Batteries: {TURRET_NAMES.map((n, i) => `Turret ${i + 1}`).join(' · ')}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(['normal', 'rare', 'mythic'] as const).map((bType) => {
                  const bDef = TURRET_BULLET_DEFS[bType];
                  return (
                    <div key={bType} className="rounded-xl bg-slate-900/85 border border-white/10 p-3.5 space-y-1">
                      <div className="font-display font-bold text-base" style={{ color: bDef.tracerColor }}>
                        {bDef.name}
                      </div>
                      <div className="text-xs font-mono-num font-bold text-white">
                        {bDef.label} ({bDef.tier})
                      </div>
                      <p className="text-xs text-slate-300">{bDef.description}</p>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl bg-slate-900/85 border border-white/10 p-3.5 space-y-1">
                <div className="font-display text-base font-bold text-white">Repair &amp; Overcharge</div>
                <p className="text-xs sm:text-sm text-slate-300">
                  Walk up to any damaged or broken turret and press <strong className="text-amber-300">[E]</strong> or <strong className="text-amber-300">[R]</strong> to repair it. Use the <strong className="text-sky-300">Turret Overcharge</strong> skill to temporarily boost all 6 turrets by +5 levels during heavy waves.
                </p>
              </div>
            </div>
          )}

          {section === 'money' && (
            <div className="space-y-3">
              {filteredMoney.map(renderEntryCard)}
              {filteredMoney.length === 0 && (
                <div className="text-xs text-slate-400">No money tips match &ldquo;{query}&rdquo;.</div>
              )}
            </div>
          )}

          {section === 'gear' && (
            <div className="space-y-3">
              {renderEntryCard({
                title: `Knife Library · ${SKINS.length} Skins × ${KNIFE_TYPES.length} Blade Shapes`,
                detail:
                  'Unbox crates in the Locker with transparent odds and soft/hard pity guarantees for Epic+, Legendary+, and Mythic drops. Every duplicate knife refunds 70% of the crate cost.',
                tag: `${CHEST_DEFS.length} Crate Tiers`,
              })}
              {renderEntryCard({
                title: `Skills & Evolutions · ${Object.keys(ABILITIES).length} Evolving Abilities`,
                detail:
                  'Roll new skills in the Locker and level your Skill Level via kills (every 15 kills) or upgrades. High-level skills evolve with stronger visuals and effects — including Demon Asura 20s Time Stop at Lv.50+.',
                tag: 'Lv.50+ Evolutions',
              })}
              {renderEntryCard({
                title: `Progression · ${TITLE_DEFS.length} Titles, ${QUEST_DEFS.length} Quests & ${BADGE_DEFS.length} Badges`,
                detail:
                  'Complete Daily, Weekly, and Monthly quests to claim large coin bonuses, unlock Prestige & Divine titles, and earn permanent multiplier badges.',
                tag: 'Permanent Multipliers',
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="pt-3 mt-3 border-t border-white/10 flex items-center justify-between gap-3">
          <span className="text-[11px] text-slate-400">
            Tip: Press <strong className="text-slate-200">[P]</strong> for mode menu · <strong className="text-slate-200">[R]</strong> to repair · <strong className="text-slate-200">[E]</strong> to interact
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-sm font-bold cursor-pointer transition-colors"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
