import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  History,
  MessageSquare,
  Send,
  Trophy,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  ABILITIES,
  CHEST_DEFS,
  KNIFE_TYPES,
  RARITY_COLORS,
  RARITY_NAMES,
  SKINS,
  type AbilityId,
  type SaveData,
} from '../game/gameData';
import { BADGE_DEFS, TITLE_DEFS } from '../game/progression';
import { TURRET_SKINS } from '../game/turretData';
import type { GuestAccount } from '../game/guestAuth';
import type { RoomDoc } from '../game/multiplayer';
import {
  createTrade,
  emptyTradeBundle,
  fetchChatMessages,
  fetchDirectMessages,
  fetchFriends,
  fetchLeaderboard,
  fetchTrades,
  removeFriend,
  respondFriendRequest,
  respondTrade,
  sendChatMessage,
  sendDirectMessage,
  sendFriendRequest,
  type ChatMessageDoc,
  type FriendDoc,
  type FriendRequestDoc,
  type LeaderboardEntry,
  type LeaderboardSort,
  type TradeBundle,
  type TradeDoc,
} from '../game/social';

export type SocialTab = 'chat' | 'leaderboard' | 'friends' | 'trade';

interface SocialHubModalProps {
  open: boolean;
  initialTab: SocialTab;
  account: GuestAccount;
  save: SaveData;
  activeRoom: RoomDoc | null;
  liveSocialTick: number;
  onClose: () => void;
  onApplySave: (saveData: SaveData, notice?: string) => void;
}

function roleTag(role: string) {
  if (role === 'owner') return { label: 'OWNER', cls: 'bg-amber-500/20 text-amber-300 border-amber-400/50' };
  if (role === 'co_owner') return { label: 'CO-OWNER', cls: 'bg-rose-500/20 text-rose-300 border-rose-400/50' };
  if (role === 'admin') return { label: 'ADMIN', cls: 'bg-sky-500/20 text-sky-300 border-sky-400/50' };
  if (role === 'helper') return { label: 'TESTER', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50' };
  return null;
}

function badgeName(id: string): string {
  return BADGE_DEFS.find((b) => b.id === id)?.name ?? id;
}

function titleName(id: string): string {
  return TITLE_DEFS.find((t) => t.id === id)?.name ?? id;
}

function summarizeBundle(b: TradeBundle): string[] {
  const parts: string[] = [];
  if (b.coins > 0) parts.push(`${b.coins.toLocaleString()} coins`);
  if (b.badges.length > 0) parts.push(`Badges: ${b.badges.map(badgeName).join(', ')}`);
  if (b.crates.length > 0) {
    const counts = new Map<number, number>();
    for (const c of b.crates) counts.set(c, (counts.get(c) ?? 0) + 1);
    const list = Array.from(counts.entries()).map(
      ([tier, cnt]) => `${cnt}× ${CHEST_DEFS[tier]?.name ?? RARITY_NAMES[tier] ?? 'Crate'}`
    );
    parts.push(`Crates: ${list.join(', ')}`);
  }
  if (b.knifeSkins.length > 0) {
    parts.push(
      `Knives: ${b.knifeSkins
        .map((k) => `${SKINS[k.skin]?.name ?? 'Skin'} ${KNIFE_TYPES[k.type]?.name ?? 'Knife'}`)
        .join(', ')}`
    );
  }
  if (b.titles.length > 0) parts.push(`Titles: ${b.titles.map(titleName).join(', ')}`);
  if (b.skills.length > 0) {
    parts.push(`Skills: ${b.skills.map((s) => ABILITIES[s as AbilityId]?.name ?? s).join(', ')}`);
  }
  if (b.turretSkins.length > 0) {
    parts.push(
      `Turret Skins: ${b.turretSkins.map((id) => TURRET_SKINS[id]?.name ?? `#${id}`).join(', ')}`
    );
  }
  return parts;
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDateTime(ts: number): string {
  const d = new Date(ts);
  return `${d.toLocaleDateString([], { month: 'short', day: 'numeric' })} ${formatTime(ts)}`;
}

export function SocialHubModal({
  open,
  initialTab,
  account,
  save,
  activeRoom,
  liveSocialTick,
  onClose,
  onApplySave,
}: SocialHubModalProps) {
  const [tab, setTab] = useState<SocialTab>(initialTab);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Chat state
  const [chatScope, setChatScope] = useState<'global' | 'room'>('global');
  const [chatMessages, setChatMessages] = useState<ChatMessageDoc[]>([]);
  const [chatInput, setChatInput] = useState('');
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Leaderboard state
  const [lbSort, setLbSort] = useState<LeaderboardSort>('coins');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [totalPlayers, setTotalPlayers] = useState(0);

  // Friends & Private DM state
  const [friends, setFriends] = useState<FriendDoc[]>([]);
  const [incomingReqs, setIncomingReqs] = useState<FriendRequestDoc[]>([]);
  const [outgoingReqs, setOutgoingReqs] = useState<FriendRequestDoc[]>([]);
  const [friendInput, setFriendInput] = useState('');
  const [selectedFriend, setSelectedFriend] = useState<FriendDoc | null>(null);
  const [dmMessages, setDmMessages] = useState<ChatMessageDoc[]>([]);
  const [dmInput, setDmInput] = useState('');
  const dmEndRef = useRef<HTMLDivElement | null>(null);

  // Trade state
  const [tradeSubTab, setTradeSubTab] = useState<'new' | 'pending' | 'history'>('new');
  const [incomingTrades, setIncomingTrades] = useState<TradeDoc[]>([]);
  const [outgoingTrades, setOutgoingTrades] = useState<TradeDoc[]>([]);
  const [tradeHistory, setTradeHistory] = useState<TradeDoc[]>([]);
  const [tradeTo, setTradeTo] = useState('');
  const [offerCoins, setOfferCoins] = useState('0');
  const [reqCoins, setReqCoins] = useState('0');
  const [tradeNote, setTradeNote] = useState('');
  const [offerBadges, setOfferBadges] = useState<string[]>([]);
  const [offerCrates, setOfferCrates] = useState<number[]>([]);
  const [offerKnives, setOfferKnives] = useState<Array<{ type: number; skin: number }>>([]);
  const [offerTitles, setOfferTitles] = useState<string[]>([]);
  const [offerSkills, setOfferSkills] = useState<string[]>([]);
  const [offerTurretSkins, setOfferTurretSkins] = useState<number[]>([]);

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!activeRoom && chatScope === 'room') setChatScope('global');
  }, [activeRoom, chatScope]);

  const flashMsg = (msg: string, isErr = false) => {
    if (isErr) {
      setError(msg);
      setNotice('');
    } else {
      setNotice(msg);
      setError('');
    }
  };

  // Unique owned turret skins (excluding default 0)
  const ownedUniqueTurretSkins = useMemo(
    () => Array.from(new Set(save.turretSkins.filter((id) => id > 0))).sort((a, b) => a - b),
    [save.turretSkins]
  );

  // Crate counts grouped by rarity tier
  const ownedCrateCounts = useMemo(() => {
    const map = new Map<number, number>();
    for (const c of save.crates) map.set(c, (map.get(c) ?? 0) + 1);
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [save.crates]);

  // All owned badges including legacy platinumEmperor flag
  const ownedBadgesAll = useMemo(() => {
    const set = new Set<string>(save.ownedBadges);
    if (save.platinumEmperor) set.add('platinum_emperor');
    return Array.from(set);
  }, [save.ownedBadges, save.platinumEmperor]);

  // Loaders
  useEffect(() => {
    if (!open) return;
    let alive = true;
    if (tab === 'chat') {
      fetchChatMessages(chatScope, activeRoom?.roomCode)
        .then((r) => {
          if (alive) setChatMessages(r.messages);
        })
        .catch(() => {});
    } else if (tab === 'leaderboard') {
      fetchLeaderboard(lbSort)
        .then((r) => {
          if (alive) {
            setLeaderboard(r.leaderboard);
            setTotalPlayers(r.totalPlayers);
          }
        })
        .catch(() => {});
    } else if (tab === 'friends') {
      fetchFriends()
        .then((r) => {
          if (!alive) return;
          setFriends(r.friends);
          setIncomingReqs(r.incoming);
          setOutgoingReqs(r.outgoing);
          if (selectedFriend) {
            const refreshed = r.friends.find((f) => f.usernameKey === selectedFriend.usernameKey);
            if (!refreshed) setSelectedFriend(null);
            else setSelectedFriend(refreshed);
          }
        })
        .catch(() => {});
      if (selectedFriend) {
        fetchDirectMessages(selectedFriend.usernameKey)
          .then((r) => {
            if (alive) setDmMessages(r.messages);
          })
          .catch(() => {});
      }
    } else if (tab === 'trade') {
      fetchTrades()
        .then((r) => {
          if (!alive) return;
          setIncomingTrades(r.incoming);
          setOutgoingTrades(r.outgoing);
          setTradeHistory(r.history);
        })
        .catch(() => {});
      fetchFriends()
        .then((r) => {
          if (alive) setFriends(r.friends);
        })
        .catch(() => {});
    }
    return () => {
      alive = false;
    };
  }, [open, tab, chatScope, activeRoom?.roomCode, lbSort, selectedFriend?.usernameKey, liveSocialTick]);

  // Refresh selected DM thread whenever live ticker bumps
  useEffect(() => {
    if (!open || tab !== 'friends' || !selectedFriend) return;
    let alive = true;
    fetchDirectMessages(selectedFriend.usernameKey)
      .then((r) => {
        if (alive) setDmMessages(r.messages);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [open, tab, selectedFriend, liveSocialTick]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages.length]);

  useEffect(() => {
    dmEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [dmMessages.length]);

  if (!open) return null;

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    setBusy(true);
    try {
      const res = await sendChatMessage(chatScope, text, activeRoom?.roomCode);
      setChatInput('');
      setChatMessages((prev) =>
        prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]
      );
      setError('');
    } catch (err) {
      flashMsg(err instanceof Error ? err.message : 'Failed to send message.', true);
    } finally {
      setBusy(false);
    }
  };

  const handleAddFriend = async (username: string) => {
    const clean = username.trim();
    if (!clean) return;
    setBusy(true);
    try {
      const res = await sendFriendRequest(clean);
      flashMsg(res.message || 'Friend request sent!');
      setFriendInput('');
      const refreshed = await fetchFriends();
      setFriends(refreshed.friends);
      setIncomingReqs(refreshed.incoming);
      setOutgoingReqs(refreshed.outgoing);
    } catch (err) {
      flashMsg(err instanceof Error ? err.message : 'Could not send friend request.', true);
    } finally {
      setBusy(false);
    }
  };

  const handleRespondFriend = async (requestId: string, accept: boolean) => {
    setBusy(true);
    try {
      await respondFriendRequest(requestId, accept);
      flashMsg(accept ? 'Friend request accepted!' : 'Friend request declined.');
      const refreshed = await fetchFriends();
      setFriends(refreshed.friends);
      setIncomingReqs(refreshed.incoming);
      setOutgoingReqs(refreshed.outgoing);
    } catch (err) {
      flashMsg(err instanceof Error ? err.message : 'Failed to respond.', true);
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveFriend = async (friend: FriendDoc) => {
    setBusy(true);
    try {
      await removeFriend(friend.usernameKey);
      if (selectedFriend?.usernameKey === friend.usernameKey) {
        setSelectedFriend(null);
        setDmMessages([]);
      }
      flashMsg(`Removed ${friend.username} from friends.`);
      const refreshed = await fetchFriends();
      setFriends(refreshed.friends);
    } catch (err) {
      flashMsg(err instanceof Error ? err.message : 'Could not remove friend.', true);
    } finally {
      setBusy(false);
    }
  };

  const handleSendDm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFriend) return;
    const text = dmInput.trim();
    if (!text) return;
    setBusy(true);
    try {
      const res = await sendDirectMessage(selectedFriend.usernameKey, text);
      setDmInput('');
      setDmMessages((prev) =>
        prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]
      );
      setError('');
    } catch (err) {
      flashMsg(err instanceof Error ? err.message : 'Failed to send private message.', true);
    } finally {
      setBusy(false);
    }
  };

  const openTradeWith = (username: string) => {
    setTradeTo(username);
    setTradeSubTab('new');
    setTab('trade');
    setError('');
  };

  const toggleItem = <T,>(list: T[], item: T, setter: (next: T[]) => void) => {
    if (list.includes(item)) setter(list.filter((x) => x !== item));
    else setter([...list, item]);
  };

  const toggleKnife = (type: number, skin: number) => {
    const exists = offerKnives.some((k) => k.type === type && k.skin === skin);
    if (exists) setOfferKnives(offerKnives.filter((k) => !(k.type === type && k.skin === skin)));
    else setOfferKnives([...offerKnives, { type, skin }]);
  };

  const addCrate = (tier: number, ownedCount: number) => {
    const already = offerCrates.filter((c) => c === tier).length;
    if (already < ownedCount) setOfferCrates([...offerCrates, tier]);
  };

  const removeCrate = (tier: number) => {
    const idx = offerCrates.indexOf(tier);
    if (idx >= 0) {
      const next = [...offerCrates];
      next.splice(idx, 1);
      setOfferCrates(next);
    }
  };

  const parsedOfferCoins = Math.max(0, Math.floor(Number(offerCoins) || 0));
  const parsedReqCoins = Math.max(0, Math.floor(Number(reqCoins) || 0));

  const handleSubmitTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tradeTo.trim()) {
      flashMsg('Enter or pick a player username to trade with.', true);
      return;
    }
    if (parsedOfferCoins > save.coins) {
      flashMsg(`Not enough coins! You have ${save.coins.toLocaleString()} coins.`, true);
      return;
    }
    setBusy(true);
    try {
      const offer: TradeBundle = {
        coins: parsedOfferCoins,
        badges: offerBadges,
        crates: offerCrates,
        knifeSkins: offerKnives,
        titles: offerTitles,
        skills: offerSkills,
        turretSkins: offerTurretSkins,
      };
      const request: TradeBundle = {
        ...emptyTradeBundle(),
        coins: parsedReqCoins,
      };
      await createTrade({
        toUsername: tradeTo.trim(),
        offer,
        request,
        note: tradeNote.trim(),
      });
      flashMsg(`Trade offer sent to ${tradeTo.trim()}!`);
      setOfferCoins('0');
      setReqCoins('0');
      setTradeNote('');
      setOfferBadges([]);
      setOfferCrates([]);
      setOfferKnives([]);
      setOfferTitles([]);
      setOfferSkills([]);
      setOfferTurretSkins([]);
      setTradeSubTab('pending');
      const r = await fetchTrades();
      setIncomingTrades(r.incoming);
      setOutgoingTrades(r.outgoing);
      setTradeHistory(r.history);
    } catch (err) {
      flashMsg(err instanceof Error ? err.message : 'Failed to create trade.', true);
    } finally {
      setBusy(false);
    }
  };

  const handleRespondTrade = async (tradeId: string, action: 'accept' | 'decline' | 'cancel') => {
    setBusy(true);
    try {
      const res = await respondTrade(tradeId, action);
      if (action === 'accept' && res.saveData) {
        onApplySave(res.saveData, 'Trade completed! Your account has been updated.');
      }
      flashMsg(
        action === 'accept'
          ? 'Trade completed! Coins & items transferred.'
          : action === 'decline'
            ? 'Trade declined.'
            : 'Trade cancelled.'
      );
      const r = await fetchTrades();
      setIncomingTrades(r.incoming);
      setOutgoingTrades(r.outgoing);
      setTradeHistory(r.history);
    } catch (err) {
      flashMsg(err instanceof Error ? err.message : 'Trade action failed.', true);
      const r = await fetchTrades().catch(() => null);
      if (r) {
        setIncomingTrades(r.incoming);
        setOutgoingTrades(r.outgoing);
        setTradeHistory(r.history);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-3 sm:p-5"
      data-testid="social-hub-modal"
    >
      <div className="w-full max-w-4xl max-h-[90vh] rounded-2xl bg-slate-900 border border-white/15 shadow-2xl flex flex-col overflow-hidden text-white">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-white/10 bg-slate-950/70">
          <div className="flex items-center gap-2.5 min-w-0">
            <Users className="w-5 h-5 text-cyan-300 shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-xl font-bold leading-tight truncate">
                Social Hub · Chat, Friends, Trade &amp; Leaderboard
              </h2>
              <p className="text-[11px] text-slate-400 font-mono-num truncate">
                Signed in as <strong className="text-white">{account.username}</strong> ·{' '}
                <span className="text-amber-300">{save.coins.toLocaleString()} coins</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close Social Hub"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 px-4 sm:px-5 py-2.5 border-b border-white/10 bg-slate-950/40 overflow-x-auto">
          {(
            [
              { id: 'chat', label: 'Chat', icon: MessageSquare, count: 0 },
              { id: 'leaderboard', label: 'Leaderboard', icon: Trophy, count: 0 },
              { id: 'friends', label: 'Friends & DM', icon: Users, count: incomingReqs.length },
              { id: 'trade', label: 'Trade', icon: ArrowLeftRight, count: incomingTrades.length },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                data-testid={`social-tab-${t.id}`}
                onClick={() => {
                  setTab(t.id);
                  setError('');
                  setNotice('');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-cyan-500 text-slate-950 shadow'
                    : 'bg-slate-800/80 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{t.label}</span>
                {t.count > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold leading-none">
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Status Feedback */}
        {(notice || error) && (
          <div
            className={`px-4 py-2 text-xs font-semibold border-b ${
              error
                ? 'bg-rose-950/80 border-rose-500/40 text-rose-200'
                : 'bg-emerald-950/80 border-emerald-500/40 text-emerald-200'
            }`}
          >
            {error || notice}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {/* CHAT TAB */}
          {tab === 'chat' && (
            <div className="flex flex-col h-[52vh] min-h-[320px] gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setChatScope('global')}
                  className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                    chatScope === 'global'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Global Chat
                </button>
                <button
                  type="button"
                  disabled={!activeRoom}
                  onClick={() => setChatScope('room')}
                  className={`px-3 py-1 rounded text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    chatScope === 'room'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  Room Chat {activeRoom ? `(${activeRoom.roomCode})` : '(Join a Room)'}
                </button>
              </div>

              <div className="flex-1 overflow-y-auto rounded-xl bg-slate-950/80 border border-white/10 p-3 space-y-2">
                {chatMessages.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-8">
                    No messages yet — say hello!
                  </p>
                ) : (
                  chatMessages.map((m) => {
                    const rt = roleTag(m.role);
                    const isMe = m.fromKey === account.usernameKey;
                    return (
                      <div key={m.id} className="text-xs leading-relaxed break-words">
                        <span className="text-slate-500 font-mono-num mr-1.5">{formatTime(m.at)}</span>
                        {rt && (
                          <span className={`px-1 py-0.5 rounded border text-[9px] font-bold mr-1.5 ${rt.cls}`}>
                            {rt.label}
                          </span>
                        )}
                        <span className={`font-bold mr-1.5 ${isMe ? 'text-cyan-300' : 'text-amber-200'}`}>
                          {m.fromName}:
                        </span>
                        <span className="text-slate-100">{m.text}</span>
                      </div>
                    );
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              <form onSubmit={handleSendChat} className="flex gap-2">
                <input
                  type="text"
                  maxLength={260}
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder={`Message ${chatScope === 'room' && activeRoom ? activeRoom.roomCode : 'global chat'}...`}
                  className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-sm text-white focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  disabled={busy || !chatInput.trim()}
                  className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          )}

          {/* LEADERBOARD TAB */}
          {tab === 'leaderboard' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['coins', 'Coins'],
                      ['kills', 'Kills'],
                      ['wave', 'Highest Wave'],
                      ['streak', 'Duel Streak'],
                      ['badges', 'Badges'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setLbSort(id)}
                      className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                        lbSort === id
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-slate-400 font-mono-num">
                  {totalPlayers} ranked players
                </span>
              </div>

              <div className="space-y-1.5">
                {leaderboard.map((row, idx) => {
                  const rt = roleTag(row.role);
                  return (
                    <div
                      key={row.usernameKey}
                      className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                        row.isSelf
                          ? 'bg-cyan-950/40 border-cyan-400/50'
                          : 'bg-slate-950/70 border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-7 text-center font-mono-num font-extrabold text-sm ${
                            idx === 0
                              ? 'text-amber-300'
                              : idx === 1
                                ? 'text-slate-200'
                                : idx === 2
                                  ? 'text-orange-300'
                                  : 'text-slate-500'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            row.online ? 'bg-emerald-400' : 'bg-slate-600'
                          }`}
                          title={row.online ? 'Online' : 'Offline'}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-sm text-white truncate">
                              {row.username}
                            </span>
                            {rt && (
                              <span className={`px-1 py-0.5 rounded border text-[9px] font-bold ${rt.cls}`}>
                                {rt.label}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono-num">
                            {row.coins.toLocaleString()} coins · {row.totalKills.toLocaleString()} kills ·
                            W{row.highestWave} · Streak {row.bestDuelStreak} · {row.badgeCount} badges
                          </div>
                        </div>
                      </div>
                      {!row.isSelf && (
                        <div className="flex items-center gap-1.5">
                          {!row.isFriend && (
                            <button
                              type="button"
                              onClick={() => handleAddFriend(row.username)}
                              className="px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <UserPlus className="w-3 h-3" />
                              <span>Friend</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openTradeWith(row.username)}
                            className="px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <ArrowLeftRight className="w-3 h-3" />
                            <span>Trade</span>
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* FRIENDS & PRIVATE DM TAB */}
          {tab === 'friends' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleAddFriend(friendInput);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={friendInput}
                    onChange={(e) => setFriendInput(e.target.value)}
                    placeholder="Add friend by username..."
                    className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="submit"
                    disabled={busy || !friendInput.trim()}
                    className="px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </form>

                {incomingReqs.length > 0 && (
                  <div className="rounded-xl bg-amber-950/35 border border-amber-400/40 p-3 space-y-2">
                    <h4 className="text-xs font-bold text-amber-300 uppercase tracking-wide">
                      Friend Requests ({incomingReqs.length})
                    </h4>
                    {incomingReqs.map((r) => (
                      <div key={r.id} className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-white truncate">{r.fromName}</span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleRespondFriend(r.id, true)}
                            className="px-2 py-1 rounded bg-emerald-500 text-slate-950 font-bold cursor-pointer"
                          >
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRespondFriend(r.id, false)}
                            className="px-2 py-1 rounded bg-rose-600 text-white font-bold cursor-pointer"
                          >
                            Decline
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {outgoingReqs.length > 0 && (
                  <div className="text-[11px] text-slate-400">
                    Pending sent: {outgoingReqs.map((r) => r.toName).join(', ')}
                  </div>
                )}

                <div className="space-y-1.5">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wide">
                    Friends ({friends.length}) · {friends.filter((f) => f.online).length} online
                  </h4>
                  {friends.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4">
                      No friends yet. Add a friend above or from the Leaderboard!
                    </p>
                  ) : (
                    friends.map((f) => {
                      const active = selectedFriend?.usernameKey === f.usernameKey;
                      return (
                        <div
                          key={f.usernameKey}
                          className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border cursor-pointer transition-colors ${
                            active
                              ? 'bg-cyan-950/50 border-cyan-400/60'
                              : 'bg-slate-950/70 border-white/10 hover:bg-slate-800/80'
                          }`}
                          onClick={() => setSelectedFriend(f)}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                f.online ? 'bg-emerald-400' : 'bg-slate-600'
                              }`}
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-white truncate">{f.username}</div>
                              <div className="text-[10px] font-mono-num text-slate-400 truncate">
                                {f.online
                                  ? `ONLINE${f.mode ? ` · ${f.mode.toUpperCase()}` : ''}${f.roomCode ? ` (${f.roomCode})` : ''}`
                                  : 'OFFLINE'}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => openTradeWith(f.username)}
                              className="p-1.5 rounded bg-amber-500/20 hover:bg-amber-500/40 text-amber-300 cursor-pointer"
                              title="Trade with friend"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveFriend(f)}
                              className="p-1.5 rounded bg-rose-500/15 hover:bg-rose-500/35 text-rose-300 cursor-pointer"
                              title="Remove friend"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Private DM panel */}
              <div className="flex flex-col h-[46vh] min-h-[280px] rounded-xl bg-slate-950/80 border border-white/10 p-3">
                {selectedFriend ? (
                  <>
                    <div className="flex items-center justify-between pb-2 mb-2 border-b border-white/10">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            selectedFriend.online ? 'bg-emerald-400' : 'bg-slate-600'
                          }`}
                        />
                        <span className="font-bold text-sm truncate">
                          Private Chat · {selectedFriend.username}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono-num text-slate-400">
                        {selectedFriend.online ? 'ONLINE' : 'OFFLINE'}
                      </span>
                    </div>
                    <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                      {dmMessages.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-8">
                          Start a private conversation with {selectedFriend.username}.
                        </p>
                      ) : (
                        dmMessages.map((m) => {
                          const mine = m.fromKey === account.usernameKey;
                          return (
                            <div
                              key={m.id}
                              className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                            >
                              <div
                                className={`max-w-[85%] px-2.5 py-1.5 rounded-lg text-xs break-words ${
                                  mine
                                    ? 'bg-cyan-600 text-white'
                                    : 'bg-slate-800 text-slate-100'
                                }`}
                              >
                                {m.text}
                              </div>
                              <span className="text-[9px] text-slate-500 font-mono-num mt-0.5">
                                {formatTime(m.at)}
                              </span>
                            </div>
                          );
                        })
                      )}
                      <div ref={dmEndRef} />
                    </div>
                    <form onSubmit={handleSendDm} className="flex gap-2 mt-2">
                      <input
                        type="text"
                        maxLength={300}
                        value={dmInput}
                        onChange={(e) => setDmInput(e.target.value)}
                        placeholder={`Private message ${selectedFriend.username}...`}
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
                      />
                      <button
                        type="submit"
                        disabled={busy || !dmInput.trim()}
                        className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 text-xs font-extrabold cursor-pointer"
                      >
                        Send
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-xs text-slate-500 text-center px-4">
                    Select a friend on the left to open your private encrypted chat thread.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TRADE TAB */}
          {tab === 'trade' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTradeSubTab('new')}
                  className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                    tradeSubTab === 'new' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  New Trade
                </button>
                <button
                  type="button"
                  onClick={() => setTradeSubTab('pending')}
                  className={`px-3 py-1 rounded text-xs font-bold cursor-pointer flex items-center gap-1 ${
                    tradeSubTab === 'pending' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <span>Pending ({incomingTrades.length + outgoingTrades.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTradeSubTab('history')}
                  className={`px-3 py-1 rounded text-xs font-bold cursor-pointer flex items-center gap-1 ${
                    tradeSubTab === 'history' ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Trade History ({tradeHistory.length})</span>
                </button>
              </div>

              {tradeSubTab === 'new' && (
                <form onSubmit={handleSubmitTrade} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-300 mb-1">
                        Trade With (Username)
                      </label>
                      <input
                        type="text"
                        list="trade-friends-list"
                        value={tradeTo}
                        onChange={(e) => setTradeTo(e.target.value)}
                        placeholder="e.g. friend_name"
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-sm text-white focus:outline-none focus:border-amber-400"
                      />
                      <datalist id="trade-friends-list">
                        {friends.map((f) => (
                          <option key={f.usernameKey} value={f.username} />
                        ))}
                      </datalist>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-amber-300 mb-1">
                        Coins You Give (Max {save.coins.toLocaleString()})
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={save.coins}
                        value={offerCoins}
                        onChange={(e) => setOfferCoins(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-amber-400/40 text-sm text-white font-mono-num focus:outline-none focus:border-amber-400"
                      />
                      <div className="text-[10px] text-slate-400 font-mono-num mt-0.5">
                        After trade: {Math.max(0, save.coins - parsedOfferCoins).toLocaleString()} coins left
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-emerald-300 mb-1">
                        Coins You Request (Optional)
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={reqCoins}
                        onChange={(e) => setReqCoins(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-emerald-400/35 text-sm text-white font-mono-num focus:outline-none focus:border-emerald-400"
                      />
                    </div>
                  </div>

                  {/* Badges */}
                  {ownedBadgesAll.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-slate-300 mb-1.5">Badges You Own</div>
                      <div className="flex flex-wrap gap-1.5">
                        {ownedBadgesAll.map((id) => {
                          const selected = offerBadges.includes(id);
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => toggleItem(offerBadges, id, setOfferBadges)}
                              className={`px-2 py-1 rounded text-[11px] font-bold border cursor-pointer ${
                                selected
                                  ? 'bg-amber-400 text-slate-950 border-amber-200'
                                  : 'bg-slate-950 text-slate-200 border-white/15'
                              }`}
                            >
                              {selected ? '✓ ' : ''}{badgeName(id)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Crates */}
                  {ownedCrateCounts.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-slate-300 mb-1.5">Crates You Own</div>
                      <div className="flex flex-wrap gap-2">
                        {ownedCrateCounts.map(([tier, cnt]) => {
                          const sel = offerCrates.filter((c) => c === tier).length;
                          return (
                            <div
                              key={tier}
                              className="flex items-center gap-1.5 px-2 py-1 rounded bg-slate-950 border border-white/15 text-[11px]"
                            >
                              <span style={{ color: RARITY_COLORS[tier] ?? '#fff' }} className="font-bold">
                                {CHEST_DEFS[tier]?.name ?? RARITY_NAMES[tier]} ({cnt})
                              </span>
                              <button
                                type="button"
                                onClick={() => removeCrate(tier)}
                                className="px-1.5 rounded bg-slate-800 text-white cursor-pointer"
                              >
                                -
                              </button>
                              <span className="font-mono-num font-bold text-amber-300">{sel}</span>
                              <button
                                type="button"
                                onClick={() => addCrate(tier, cnt)}
                                className="px-1.5 rounded bg-slate-800 text-white cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Knife Skins */}
                  {save.inventory.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-slate-300 mb-1.5">
                        Knife Skins ({save.inventory.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-1">
                        {save.inventory.map((item, idx) => {
                          const selected = offerKnives.some(
                            (k) => k.type === item.type && k.skin === item.skin
                          );
                          const sk = SKINS[item.skin];
                          const kt = KNIFE_TYPES[item.type];
                          return (
                            <button
                              key={`${item.type}-${item.skin}-${idx}`}
                              type="button"
                              onClick={() => toggleKnife(item.type, item.skin)}
                              className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                                selected
                                  ? 'bg-amber-400 text-slate-950 border-amber-200 font-bold'
                                  : 'bg-slate-950 text-slate-200 border-white/15'
                              }`}
                            >
                              {selected ? '✓ ' : ''}
                              {sk?.name ?? 'Skin'} {kt?.name ?? 'Knife'}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Titles */}
                  {save.unlockedTitles.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-slate-300 mb-1.5">
                        Titles ({save.unlockedTitles.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                        {save.unlockedTitles.map((id) => {
                          const selected = offerTitles.includes(id);
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => toggleItem(offerTitles, id, setOfferTitles)}
                              className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                                selected
                                  ? 'bg-amber-400 text-slate-950 border-amber-200 font-bold'
                                  : 'bg-slate-950 text-slate-200 border-white/15'
                              }`}
                            >
                              {selected ? '✓ ' : ''}{titleName(id)}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Skills */}
                  {save.ownedAbilities.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-slate-300 mb-1.5">
                        Skills ({save.ownedAbilities.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1">
                        {save.ownedAbilities.map((id) => {
                          const selected = offerSkills.includes(id);
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => toggleItem(offerSkills, id, setOfferSkills)}
                              className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                                selected
                                  ? 'bg-amber-400 text-slate-950 border-amber-200 font-bold'
                                  : 'bg-slate-950 text-slate-200 border-white/15'
                              }`}
                            >
                              {selected ? '✓ ' : ''}{ABILITIES[id]?.name ?? id}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Turret Skins */}
                  {ownedUniqueTurretSkins.length > 0 && (
                    <div>
                      <div className="text-xs font-bold text-slate-300 mb-1.5">
                        Equipped Turret Skins ({ownedUniqueTurretSkins.length})
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {ownedUniqueTurretSkins.map((id) => {
                          const selected = offerTurretSkins.includes(id);
                          return (
                            <button
                              key={id}
                              type="button"
                              onClick={() => toggleItem(offerTurretSkins, id, setOfferTurretSkins)}
                              className={`px-2 py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                                selected
                                  ? 'bg-amber-400 text-slate-950 border-amber-200 font-bold'
                                  : 'bg-slate-950 text-slate-200 border-white/15'
                              }`}
                            >
                              {selected ? '✓ ' : ''}{TURRET_SKINS[id]?.name ?? `Turret Skin #${id}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      maxLength={120}
                      value={tradeNote}
                      onChange={(e) => setTradeNote(e.target.value)}
                      placeholder="Optional trade note..."
                      className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <ArrowLeftRight className="w-4 h-4" />
                      <span>Send Trade Offer</span>
                    </button>
                  </div>
                </form>
              )}

              {tradeSubTab === 'pending' && (
                <div className="space-y-3">
                  {incomingTrades.length === 0 && outgoingTrades.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-6">No pending trade offers.</p>
                  ) : (
                    <>
                      {incomingTrades.map((t) => {
                        const offerList = summarizeBundle(t.offer);
                        const reqList = summarizeBundle(t.request);
                        return (
                          <div
                            key={t.id}
                            className="rounded-xl bg-amber-950/30 border border-amber-400/40 p-3 space-y-2"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-amber-300">
                                Incoming from {t.fromName}
                              </span>
                              <span className="text-slate-400 font-mono-num">
                                {formatDateTime(t.createdAt)}
                              </span>
                            </div>
                            <div className="text-xs text-emerald-200">
                              <strong>You receive:</strong> {offerList.length ? offerList.join(' · ') : 'Nothing'}
                            </div>
                            <div className="text-xs text-rose-200">
                              <strong>You give:</strong> {reqList.length ? reqList.join(' · ') : 'Nothing'}
                            </div>
                            {t.note && <div className="text-[11px] text-slate-300 italic">"{t.note}"</div>}
                            <div className="flex gap-2">
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleRespondTrade(t.id, 'accept')}
                                className="px-3 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Accept &amp; Swap</span>
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleRespondTrade(t.id, 'decline')}
                                className="px-3 py-1.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                              >
                                Decline
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      {outgoingTrades.map((t) => {
                        const offerList = summarizeBundle(t.offer);
                        const reqList = summarizeBundle(t.request);
                        return (
                          <div
                            key={t.id}
                            className="rounded-xl bg-slate-950/70 border border-white/10 p-3 space-y-1.5"
                          >
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-bold text-sky-300">Sent to {t.toName}</span>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleRespondTrade(t.id, 'cancel')}
                                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-rose-600 text-slate-200 hover:text-white text-[11px] font-bold cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                            <div className="text-xs text-amber-200">
                              <strong>You give:</strong> {offerList.length ? offerList.join(' · ') : 'Nothing'}
                            </div>
                            <div className="text-xs text-emerald-200">
                              <strong>You request:</strong> {reqList.length ? reqList.join(' · ') : 'Nothing'}
                            </div>
                          </div>
                        );
                      })}
                    </>
                  )}
                </div>
              )}

              {tradeSubTab === 'history' && (
                <div className="space-y-2">
                  {tradeHistory.length === 0 ? (
                    <p className="text-xs text-slate-500 text-center py-6">
                      Your completed and past trades will appear here.
                    </p>
                  ) : (
                    tradeHistory.map((t) => {
                      const isSender = t.fromKey === account.usernameKey;
                      const partner = isSender ? t.toName : t.fromName;
                      const gave = summarizeBundle(isSender ? t.offer : t.request);
                      const got = summarizeBundle(isSender ? t.request : t.offer);
                      const statusCls =
                        t.status === 'accepted'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                          : t.status === 'failed'
                            ? 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                            : 'bg-slate-700/60 text-slate-300 border-white/15';
                      return (
                        <div
                          key={t.id}
                          className="rounded-xl bg-slate-950/75 border border-white/10 p-3 space-y-1 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-white">
                              Trade with {partner}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className={`px-1.5 py-0.5 rounded border text-[10px] font-bold uppercase ${statusCls}`}>
                                {t.status}
                              </span>
                              <span className="text-[10px] text-slate-500 font-mono-num">
                                {formatDateTime(t.updatedAt)}
                              </span>
                            </div>
                          </div>
                          <div className="text-rose-200">
                            <strong>Sent:</strong> {gave.length ? gave.join(' · ') : 'Nothing'}
                          </div>
                          <div className="text-emerald-200">
                            <strong>Received:</strong> {got.length ? got.join(' · ') : 'Nothing'}
                          </div>
                          {t.failReason && (
                            <div className="text-[11px] text-rose-300">{t.failReason}</div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
