import type { SaveData } from './gameData';
import { apiFetch } from './guestAuth';
import type { AdminRole } from './multiplayer';

export type LeaderboardSort = 'coins' | 'kills' | 'wave' | 'streak' | 'badges';

export interface LeaderboardEntry {
  usernameKey: string;
  username: string;
  role: AdminRole | 'owner' | 'player';
  online: boolean;
  coins: number;
  totalKills: number;
  highestWave: number;
  bestDuelStreak: number;
  skillLevel: number;
  badgeCount: number;
  titleCount: number;
  equippedTitle: string;
  isFriend: boolean;
  isSelf: boolean;
}

export interface ChatMessageDoc {
  id: string;
  scope: 'global' | 'room' | 'dm';
  roomCode?: string;
  dmKey?: string;
  fromKey: string;
  fromName: string;
  toKey?: string;
  toName?: string;
  role: AdminRole | 'owner' | 'player';
  text: string;
  at: number;
}

export interface FriendDoc {
  usernameKey: string;
  username: string;
  role: AdminRole | 'owner' | 'player';
  online: boolean;
  status: string;
  mode: string;
  roomCode: string;
}

export interface FriendRequestDoc {
  id: string;
  fromKey: string;
  fromName: string;
  toKey: string;
  toName: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
  updatedAt: number;
}

export interface TradeKnifeItem {
  type: number;
  skin: number;
}

export interface TradeBundle {
  coins: number;
  badges: string[];
  crates: number[];
  knifeSkins: TradeKnifeItem[];
  titles: string[];
  skills: string[];
  turretSkins: number[];
}

export interface TradeDoc {
  id: string;
  fromKey: string;
  fromName: string;
  toKey: string;
  toName: string;
  offer: TradeBundle;
  request: TradeBundle;
  note: string;
  status: 'pending' | 'accepted' | 'declined' | 'cancelled' | 'failed';
  failReason?: string;
  createdAt: number;
  updatedAt: number;
}

export function emptyTradeBundle(): TradeBundle {
  return {
    coins: 0,
    badges: [],
    crates: [],
    knifeSkins: [],
    titles: [],
    skills: [],
    turretSkins: [],
  };
}

export async function fetchLeaderboard(
  sort: LeaderboardSort = 'coins'
): Promise<{ leaderboard: LeaderboardEntry[]; totalPlayers: number }> {
  return apiFetch(`/api/leaderboard?sort=${encodeURIComponent(sort)}`);
}

export async function fetchChatMessages(
  scope: 'global' | 'room',
  roomCode?: string
): Promise<{ messages: ChatMessageDoc[] }> {
  const qs =
    scope === 'room' && roomCode
      ? `?scope=room&roomCode=${encodeURIComponent(roomCode)}`
      : '?scope=global';
  return apiFetch(`/api/chat/messages${qs}`);
}

export async function sendChatMessage(
  scope: 'global' | 'room',
  text: string,
  roomCode?: string
): Promise<{ message: ChatMessageDoc }> {
  return apiFetch('/api/chat/messages', {
    method: 'POST',
    body: JSON.stringify({ scope, text, roomCode }),
  });
}

export async function fetchFriends(): Promise<{
  friends: FriendDoc[];
  incoming: FriendRequestDoc[];
  outgoing: FriendRequestDoc[];
}> {
  return apiFetch('/api/friends');
}

export async function sendFriendRequest(
  username: string
): Promise<{ ok: boolean; accepted?: boolean; alreadyFriends?: boolean; message: string }> {
  return apiFetch('/api/friends/request', {
    method: 'POST',
    body: JSON.stringify({ username }),
  });
}

export async function respondFriendRequest(
  requestId: string,
  accept: boolean
): Promise<{ ok: boolean; status: string }> {
  return apiFetch('/api/friends/respond', {
    method: 'POST',
    body: JSON.stringify({ requestId, accept }),
  });
}

export async function removeFriend(friendKey: string): Promise<{ ok: boolean }> {
  return apiFetch(`/api/friends/${encodeURIComponent(friendKey)}`, {
    method: 'DELETE',
  });
}

export async function fetchDirectMessages(
  friendKey: string
): Promise<{ messages: ChatMessageDoc[] }> {
  return apiFetch(`/api/dm/${encodeURIComponent(friendKey)}`);
}

export async function sendDirectMessage(
  friendKey: string,
  text: string
): Promise<{ message: ChatMessageDoc }> {
  return apiFetch(`/api/dm/${encodeURIComponent(friendKey)}`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

export async function fetchTrades(): Promise<{
  incoming: TradeDoc[];
  outgoing: TradeDoc[];
  history: TradeDoc[];
}> {
  return apiFetch('/api/trades');
}

export async function createTrade(payload: {
  toUsername: string;
  offer: TradeBundle;
  request: TradeBundle;
  note?: string;
}): Promise<{ trade: TradeDoc }> {
  return apiFetch('/api/trades', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function respondTrade(
  tradeId: string,
  action: 'accept' | 'decline' | 'cancel'
): Promise<{ trade: TradeDoc; saveData?: SaveData }> {
  return apiFetch(`/api/trades/${encodeURIComponent(tradeId)}/respond`, {
    method: 'POST',
    body: JSON.stringify({ action }),
  });
}

export async function kickRoomMember(
  roomCode: string,
  memberUid: string
): Promise<{ ok: boolean; kickedUid: string; kickedName: string }> {
  return apiFetch(`/api/rooms/${encodeURIComponent(roomCode)}/kick`, {
    method: 'POST',
    body: JSON.stringify({ memberUid }),
  });
}
