import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Eye,
  RefreshCw,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { LivePlayerTelemetry } from '../game/multiplayer';

type TrackerFilter = 'all' | 'playing' | 'wave' | 'pvp' | 'lobby';

interface LiveTrackerModalProps {
  players: LivePlayerTelemetry[];
  selectedKey: string | null;
  onSelectPlayer: (usernameKey: string | null) => void;
  onClose: () => void;
  onRefresh: () => void;
  onAction: (
    player: LivePlayerTelemetry,
    action: 'reset_save' | 'clear_strikes' | 'ban'
  ) => Promise<void>;
  wsConnected: boolean;
  isLocalPreview: boolean;
  canModerate: boolean;
  statusMessage?: string;
  selfKey?: string;
}

function formatRoleBadge(role: LivePlayerTelemetry['role']): { label: string; cls: string } | null {
  if (role === 'owner') {
    return {
      label: 'OWNER',
      cls: 'bg-amber-500/25 border-amber-300/60 text-amber-200',
    };
  }
  if (role === 'co_owner') {
    return {
      label: 'CO-OWNER',
      cls: 'bg-violet-500/25 border-violet-300/60 text-violet-200',
    };
  }
  if (role === 'admin') {
    return {
      label: 'ADMIN',
      cls: 'bg-sky-500/25 border-sky-300/50 text-sky-200',
    };
  }
  if (role === 'helper') {
    return {
      label: 'TESTER',
      cls: 'bg-teal-500/25 border-teal-300/50 text-teal-200',
    };
  }
  if (role === 'emperor') {
    return {
      label: 'EMPEROR',
      cls: 'bg-amber-400/20 border-amber-200/50 text-amber-100',
    };
  }
  return null;
}

function formatModeLabel(p: LivePlayerTelemetry): string {
  if (p.mode === 'pvp') {
    return p.roomCode ? `PVP · ${p.roomCode}` : 'PVP';
  }
  if (p.mode === 'lobby') {
    return 'LOBBY';
  }
  return p.wave > 0 ? `${p.mode.toUpperCase()} · W${p.wave}` : p.mode.toUpperCase();
}

function formatAgo(updatedAt: number, nowMs: number): string {
  const sec = Math.max(0, Math.floor((nowMs - updatedAt) / 1000));
  if (sec <= 1) return 'live';
  return `${sec}s ago`;
}

export function LiveTrackerModal({
  players,
  selectedKey,
  onSelectPlayer,
  onClose,
  onRefresh,
  onAction,
  wsConnected,
  isLocalPreview,
  canModerate,
  statusMessage,
  selfKey,
}: LiveTrackerModalProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<TrackerFilter>('all');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [radarArena, setRadarArena] = useState<'auto' | 'main' | 'pvp'>('auto');
  const [busyAction, setBusyAction] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const filteredPlayers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return players
      .filter((p) => {
        if (q && !p.username.toLowerCase().includes(q) && !p.mode.toLowerCase().includes(q)) {
          return false;
        }
        if (filter === 'playing') return p.status === 'playing' || p.mode !== 'lobby';
        if (filter === 'wave') return p.mode !== 'lobby' && p.mode !== 'pvp';
        if (filter === 'pvp') return p.mode === 'pvp';
        if (filter === 'lobby') return p.mode === 'lobby';
        return true;
      })
      .sort((a, b) => {
        const aSelf = selfKey ? a.usernameKey === selfKey : false;
        const bSelf = selfKey ? b.usernameKey === selfKey : false;
        if (aSelf !== bSelf) return aSelf ? 1 : -1;
        const aPlay = a.mode !== 'lobby' || a.status === 'playing';
        const bPlay = b.mode !== 'lobby' || b.status === 'playing';
        if (aPlay !== bPlay) return aPlay ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      });
  }, [players, search, filter, selfKey]);

  const otherPlayersCount = useMemo(
    () => (selfKey ? players.filter((p) => p.usernameKey !== selfKey).length : players.length),
    [players, selfKey]
  );

  const activePlayer = useMemo(() => {
    if (selectedKey) {
      return players.find((p) => p.usernameKey === selectedKey) ?? null;
    }
    const other = selfKey
      ? filteredPlayers.find((p) => p.usernameKey !== selfKey) ?? players.find((p) => p.usernameKey !== selfKey)
      : null;
    return other ?? filteredPlayers[0] ?? players[0] ?? null;
  }, [players, filteredPlayers, selectedKey, selfKey]);

  const cyclePlayer = (delta: number) => {
    const pool = filteredPlayers.length > 0 ? filteredPlayers : players;
    if (pool.length === 0) return;
    const idx = activePlayer ? pool.findIndex((p) => p.usernameKey === activePlayer.usernameKey) : -1;
    const nextIdx = idx < 0 ? 0 : (idx + delta + pool.length) % pool.length;
    onSelectPlayer(pool[nextIdx].usernameKey);
  };

  const activeArena: 'main' | 'pvp' = useMemo(() => {
    if (radarArena !== 'auto') return radarArena;
    if (activePlayer && (activePlayer.mode === 'pvp' || activePlayer.z < -160)) return 'pvp';
    return 'main';
  }, [radarArena, activePlayer]);

  const radarBounds = activeArena === 'pvp'
    ? { minX: -56, maxX: 56, minZ: -296, maxZ: -184, label: 'PvP Arena' }
    : { minX: -115, maxX: 115, minZ: -115, maxZ: 115, label: 'Main Arena / City' };

  const radarPlayers = useMemo(() => {
    return players.filter((p) => {
      if (activeArena === 'pvp') return p.z < -150;
      return p.z >= -150;
    });
  }, [players, activeArena]);

  const toRadar = (x: number, z: number) => {
    const nx = (x - radarBounds.minX) / (radarBounds.maxX - radarBounds.minX);
    const nz = (z - radarBounds.minZ) / (radarBounds.maxZ - radarBounds.minZ);
    return {
      cx: Math.max(8, Math.min(212, 8 + nx * 204)),
      cy: Math.max(8, Math.min(132, 8 + nz * 124)),
    };
  };

  const handleAction = async (player: LivePlayerTelemetry, action: 'reset_save' | 'clear_strikes' | 'ban') => {
    setBusyAction(`${player.usernameKey}:${action}`);
    try {
      await onAction(player, action);
    } finally {
      setBusyAction(null);
    }
  };

  const playingCount = players.filter((p) => p.mode !== 'lobby').length;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-2 sm:p-4"
      data-testid="live-tracker-modal"
    >
      <div className="w-full max-w-6xl max-h-[94vh] flex flex-col rounded-2xl bg-slate-950 border border-emerald-400/45 shadow-2xl text-white overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-white/10 bg-slate-900/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/50 flex items-center justify-center shrink-0">
              <Eye className="w-4 h-4 text-emerald-300" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide text-emerald-200 leading-tight truncate">
                Live Player Tracker &amp; First-Person Vision
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num text-slate-300">
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {players.length} Online · {playingCount} In Match
                </span>
                <span>·</span>
                <span>
                  {isLocalPreview
                    ? 'Local Device Preview'
                    : wsConnected
                      ? 'Direct Live Stream'
                      : 'Live Sync'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {!isLocalPreview && (
              <button
                type="button"
                onClick={onRefresh}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                title="Refresh online players"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
              title="Close Live Tracker [V]"
            >
              <X className="w-3.5 h-3.5" />
              <span>Close [V]</span>
            </button>
          </div>
        </div>

        {statusMessage && (
          <div className="mx-4 mt-2.5 px-3 py-1.5 rounded-lg bg-emerald-950/70 border border-emerald-400/35 text-xs text-emerald-100">
            {statusMessage}
          </div>
        )}

        {isLocalPreview && (
          <div className="mx-4 mt-2.5 px-3 py-1.5 rounded-lg bg-amber-950/60 border border-amber-400/35 text-xs text-amber-100">
            Showing your live view on this device. Connect to the live game server to track and view other players across devices.
          </div>
        )}

        {!isLocalPreview && otherPlayersCount === 0 && (
          <div className="mx-4 mt-2.5 px-3 py-1.5 rounded-lg bg-sky-950/60 border border-sky-400/35 text-xs text-sky-100">
            Only your account is connected right now. Open the same app URL in another tab or device and sign in with your test account to see it live here.
          </div>
        )}

        {/* Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 p-3 sm:p-4 overflow-y-auto">
          {/* Left: Radar + Roster */}
          <div className="lg:col-span-5 flex flex-col gap-3 min-h-0">
            {/* 2D Live Arena Radar */}
            <div className="rounded-xl bg-slate-900/90 border border-white/10 p-2.5 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-emerald-200">
                  <Compass className="w-3.5 h-3.5 text-emerald-400" />
                  {radarBounds.label} Radar ({radarPlayers.length})
                </span>
                <div className="flex gap-1">
                  {(['auto', 'main', 'pvp'] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setRadarArena(tab)}
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase cursor-pointer ${
                        radarArena === tab
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>
              <svg
                viewBox="0 0 220 140"
                className="w-full h-36 rounded-lg bg-slate-950 border border-emerald-500/20"
              >
                {/* Grid */}
                {[55, 110, 165].map((gx) => (
                  <line key={`x${gx}`} x1={gx} y1={0} x2={gx} y2={140} stroke="rgba(16,185,129,0.12)" strokeWidth="1" />
                ))}
                {[35, 70, 105].map((gy) => (
                  <line key={`y${gy}`} x1={0} y1={gy} x2={220} y2={gy} stroke="rgba(16,185,129,0.12)" strokeWidth="1" />
                ))}
                <circle cx={110} cy={70} r={42} fill="none" stroke="rgba(16,185,129,0.15)" strokeDasharray="3 3" />
                <text x={110} y={11} textAnchor="middle" fill="rgba(148,163,184,0.6)" fontSize="8" fontWeight="bold">N</text>
                <text x={110} y={136} textAnchor="middle" fill="rgba(148,163,184,0.6)" fontSize="8" fontWeight="bold">S</text>
                <text x={212} y={73} textAnchor="end" fill="rgba(148,163,184,0.6)" fontSize="8" fontWeight="bold">E</text>
                <text x={8} y={73} textAnchor="start" fill="rgba(148,163,184,0.6)" fontSize="8" fontWeight="bold">W</text>

                {radarPlayers.map((p) => {
                  const { cx, cy } = toRadar(p.x, p.z);
                  const isSelected = activePlayer?.usernameKey === p.usernameKey;
                  // Forward direction in Three.js yaw: (-sin(yaw), -cos(yaw))
                  const fx = -Math.sin(p.yaw);
                  const fz = -Math.cos(p.yaw);
                  const coneLen = isSelected ? 22 : 14;
                  const spread = 0.42;
                  const lx = cx + (fx * Math.cos(spread) - fz * Math.sin(spread)) * coneLen;
                  const ly = cy + (fx * Math.sin(spread) + fz * Math.cos(spread)) * coneLen;
                  const rx = cx + (fx * Math.cos(-spread) - fz * Math.sin(-spread)) * coneLen;
                  const ry = cy + (fx * Math.sin(-spread) + fz * Math.cos(-spread)) * coneLen;
                  const dotFill = p.strikes > 0 ? '#f43f5e' : isSelected ? '#34d399' : '#38bdf8';

                  return (
                    <g
                      key={p.usernameKey}
                      className="cursor-pointer"
                      onClick={() => onSelectPlayer(p.usernameKey)}
                    >
                      <polygon
                        points={`${cx},${cy} ${lx},${ly} ${rx},${ry}`}
                        fill={isSelected ? 'rgba(52,211,153,0.32)' : 'rgba(56,189,248,0.18)'}
                      />
                      {isSelected && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={8}
                          fill="none"
                          stroke="#34d399"
                          strokeWidth="1.5"
                          opacity="0.7"
                        />
                      )}
                      <circle cx={cx} cy={cy} r={isSelected ? 4.5 : 3.5} fill={dotFill} stroke="#020617" strokeWidth="1" />
                      <text
                        x={cx}
                        y={Math.max(12, cy - 8)}
                        textAnchor="middle"
                        fill={isSelected ? '#a7f3d0' : '#e2e8f0'}
                        fontSize="7.5"
                        fontWeight={isSelected ? 'bold' : 'normal'}
                      >
                        {p.username.slice(0, 14)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Search & Filter */}
            <div className="flex flex-col gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search player or mode..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400/60"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ['all', 'All'],
                    ['playing', 'Playing'],
                    ['wave', 'Waves/Modes'],
                    ['pvp', 'PvP'],
                    ['lobby', 'Lobby'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setFilter(id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                      filter === id
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-900 border border-white/10 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Player Roster List */}
            <div className="flex flex-col gap-2 max-h-72 lg:max-h-[340px] overflow-y-auto locker-scroll pr-1">
              {filteredPlayers.length === 0 ? (
                <div className="rounded-lg bg-slate-900/70 border border-white/10 p-4 text-center text-xs text-slate-400">
                  No matching online players right now.
                </div>
              ) : (
                filteredPlayers.map((p) => {
                  const isSelected = activePlayer?.usernameKey === p.usernameKey;
                  const roleBadge = formatRoleBadge(p.role);
                  return (
                    <button
                      key={p.usernameKey}
                      type="button"
                      onClick={() => onSelectPlayer(p.usernameKey)}
                      className={`w-full text-left rounded-xl p-2.5 border transition-colors flex items-center gap-2.5 cursor-pointer ${
                        isSelected
                          ? 'bg-emerald-950/55 border-emerald-400/75'
                          : 'bg-slate-900/85 border-white/10 hover:border-emerald-400/40'
                      }`}
                    >
                      <div className="w-20 h-12 rounded-md border border-white/15 bg-slate-950 overflow-hidden shrink-0 flex items-center justify-center">
                        {p.frameDataUrl ? (
                          <img
                            src={p.frameDataUrl}
                            alt={`${p.username} view`}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Eye className="w-4 h-4 text-slate-600" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                          <span className="font-display text-sm font-bold text-white truncate">
                            {p.username}
                          </span>
                          {selfKey && p.usernameKey === selfKey && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/45 text-[9px] font-bold text-emerald-200">
                              YOU
                            </span>
                          )}
                          {roleBadge && (
                            <span className={`px-1.5 py-0.5 rounded border text-[9px] font-bold ${roleBadge.cls}`}>
                              {roleBadge.label}
                            </span>
                          )}
                          {p.strikes > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-600/35 border border-rose-400 text-[9px] font-bold text-rose-200 font-mono-num">
                              {p.strikes}⚠
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono-num text-emerald-200/90 mt-0.5 truncate">
                          {formatModeLabel(p)} · {p.status.toUpperCase()} · {formatAgo(p.updatedAt, nowMs)}
                        </div>
                        <div className="text-[10px] font-mono-num text-slate-300 truncate">
                          HP {p.health} · Arm {p.armorHp}/{p.armorMax} · K:{p.kills} · {p.coins.toLocaleString()}c
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: First-Person Vision Feed */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            {activePlayer ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-lg font-bold text-white truncate">
                        Seeing Vision: {activePlayer.username}
                      </h3>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-bold font-mono-num text-emerald-200">
                        {formatModeLabel(activePlayer)}
                      </span>
                    </div>
                    <div className="text-xs font-mono-num text-slate-300 truncate">
                      {activePlayer.equippedKnife} · {activePlayer.abilityEvoName || activePlayer.equippedAbility || 'No Skill'} (Lv.{activePlayer.skillLevel})
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => cyclePlayer(-1)}
                      disabled={players.length <= 1}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white cursor-pointer"
                      title="Previous player"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => cyclePlayer(1)}
                      disabled={players.length <= 1}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-white cursor-pointer"
                      title="Next player"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Live POV Viewport */}
                <div className="relative aspect-video w-full rounded-xl overflow-hidden border border-emerald-400/40 bg-slate-900 flex items-center justify-center">
                  {activePlayer.frameDataUrl ? (
                    <img
                      src={activePlayer.frameDataUrl}
                      alt={`${activePlayer.username} live first-person view`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="text-sm font-mono-num text-slate-400">
                      Waiting for player first-person camera frame...
                    </div>
                  )}

                  {/* Subtle center crosshair */}
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="w-3.5 h-3.5 rounded-full border-2 border-emerald-300/80 shadow" />
                  </div>

                  {/* Top overlay */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                    <div className="px-2.5 py-1 rounded bg-slate-950/82 border border-white/15 text-[11px] font-mono-num text-emerald-200 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                      <span>
                        {activePlayer.streamingVision ? 'LIVE HD POV' : 'LIVE POV'} · {formatAgo(activePlayer.updatedAt, nowMs)}
                      </span>
                    </div>
                    <div className="px-2.5 py-1 rounded bg-slate-950/82 border border-white/15 text-[11px] font-mono-num text-slate-200">
                      XYZ ({activePlayer.x}, {activePlayer.y}, {activePlayer.z}) · Yaw {activePlayer.yaw} · Pitch {activePlayer.pitch}
                    </div>
                  </div>

                  {/* Bottom telemetry overlay */}
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded bg-slate-950/82 border border-white/15 text-xs font-mono-num">
                    <span className="text-emerald-300 font-semibold">
                      HP {activePlayer.health}/100 · Armor {activePlayer.armorHp}/{activePlayer.armorMax}
                    </span>
                    <span className="text-sky-300 font-semibold">
                      Kills: {activePlayer.kills}
                    </span>
                    <span className="text-amber-300 font-semibold">
                      {activePlayer.coins.toLocaleString()} coins
                    </span>
                    <span className={activePlayer.strikes > 0 ? 'text-rose-300 font-bold' : 'text-slate-300'}>
                      Strikes: {activePlayer.strikes}
                    </span>
                  </div>
                </div>

                {/* Live Health/Armor Bars & Flag Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="rounded-lg bg-slate-900 border border-white/10 p-2.5">
                    <div className="flex justify-between text-[11px] font-mono-num text-emerald-300 mb-1">
                      <span>Health</span>
                      <span>{activePlayer.health}/100</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 transition-all"
                        style={{ width: `${Math.max(0, Math.min(100, activePlayer.health))}%` }}
                      />
                    </div>
                  </div>
                  <div className="rounded-lg bg-slate-900 border border-white/10 p-2.5">
                    <div className="flex justify-between text-[11px] font-mono-num text-sky-300 mb-1">
                      <span>Armor</span>
                      <span>{activePlayer.armorHp}/{activePlayer.armorMax}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-sky-400 transition-all"
                        style={{
                          width: `${
                            activePlayer.armorMax > 0
                              ? Math.max(0, Math.min(100, (activePlayer.armorHp / activePlayer.armorMax) * 100))
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {activePlayer.lastFlag && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200">
                    <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>Anti-Cheat Flag: {activePlayer.lastFlag}</span>
                  </div>
                )}

                {/* Moderation Controls (Owner & Co-Owner only) */}
                {canModerate && activePlayer.role !== 'owner' && !isLocalPreview && (
                  <div className="flex flex-wrap justify-end gap-2 pt-1">
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleAction(activePlayer, 'reset_save')}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-xs font-bold text-white cursor-pointer"
                    >
                      Reset Save
                    </button>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleAction(activePlayer, 'clear_strikes')}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      Clear Strikes
                    </button>
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleAction(activePlayer, 'ban')}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-xs font-bold text-white cursor-pointer"
                    >
                      Ban Player
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="flex-1 min-h-[280px] rounded-xl bg-slate-900/70 border border-white/10 flex flex-col items-center justify-center p-6 text-center gap-2">
                <Eye className="w-8 h-8 text-slate-600" />
                <div className="font-display text-lg font-bold text-slate-200">
                  {selectedKey ? 'Signal paused — waiting for player...' : 'No active player selected'}
                </div>
                <p className="text-xs text-slate-400 max-w-sm">
                  {selectedKey
                    ? 'The player may have switched tabs or disconnected briefly. Pick another player from the list or wait for their next heartbeat.'
                    : 'Choose any online player from the roster or click a dot on the live arena radar to see through their first-person vision.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
