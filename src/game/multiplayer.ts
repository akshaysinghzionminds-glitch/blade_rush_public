import { OWNER_USERNAME, OWNER_USERNAME_KEY, normalizeUsernameKey, type DifficultyId } from './gameData';
import {
  apiFetch,
  getActiveOfflineUsername,
  getInMemoryAuthToken,
  isBackendUnavailableError,
  isBackendUnavailableMode,
  markBackendUnavailable,
  probeBackendHealth,
  readOfflineBans,
  readOfflineGrants,
  resetBackendUnavailable,
  resolveOfflineDisplayName,
  writeOfflineBans,
  writeOfflineGrants,
  type GuestAccount,
} from './guestAuth';

export type RoomVisibility = 'private' | 'worldwide';
export type RoomStatus = 'lobby' | 'active' | 'closed';
export type MemberStatus = 'pending' | 'approved' | 'rejected' | 'kicked';

export const ADMIN_COMMANDS = [
  { id: 'coins', label: 'Coins', desc: 'Add coins' },
  { id: 'crates', label: 'Crates', desc: 'Grant crates' },
  { id: 'skills', label: 'Skills', desc: 'Grant/roll/refill skills' },
  { id: 'weapons', label: 'Weapons', desc: 'Unlock/equip weapon skins' },
  { id: 'characters', label: 'Characters', desc: 'Unlock/equip characters' },
  { id: 'levels', label: 'Levels', desc: 'Set Armor/Dmg/Gun/Skill Lv.' },
  { id: 'waves', label: 'Waves', desc: 'Jump to any wave' },
  { id: 'repair', label: 'Repair', desc: 'Full heal + armor + guns' },
  { id: 'unlockAll', label: 'Unlock All', desc: 'Unlock everything button' },
  { id: 'moderateRooms', label: 'Mod Rooms', desc: 'Kick/allow/close rooms' },
] as const;

export type AdminCommand = (typeof ADMIN_COMMANDS)[number]['id'];

export type AdminRole = 'helper' | 'admin' | 'co_owner';

export interface AdminRolePreset {
  role: AdminRole;
  label: string;
  powerPct: number;
  desc: string;
  permissions: AdminCommand[];
}

export const HELPER_COMMANDS: AdminCommand[] = ['coins', 'crates', 'repair'];
export const ADMIN_TIER_COMMANDS: AdminCommand[] = [
  'coins',
  'crates',
  'skills',
  'weapons',
  'characters',
  'levels',
  'waves',
  'repair',
  'moderateRooms',
];
export const ALL_ADMIN_COMMAND_IDS: AdminCommand[] = ADMIN_COMMANDS.map((c) => c.id);

export const ADMIN_ROLE_PRESETS: Record<AdminRole, AdminRolePreset> = {
  helper: {
    role: 'helper',
    label: 'Tester',
    powerPct: 25,
    desc: 'Basic testing: add coins, crates, and full repair',
    permissions: [...HELPER_COMMANDS],
  },
  admin: {
    role: 'admin',
    label: 'Admin',
    powerPct: 75,
    desc: 'Full gameplay & room moderation commands (no Unlock All / role control)',
    permissions: [...ADMIN_TIER_COMMANDS],
  },
  co_owner: {
    role: 'co_owner',
    label: 'Co-Owner',
    powerPct: 99,
    desc: 'All commands, Tester/Admin role control, bans, live balance & server config (cannot remove Owner)',
    permissions: [...ALL_ADMIN_COMMAND_IDS],
  },
};

const ALLOWED_COMMAND_SET = new Set<string>(ADMIN_COMMANDS.map((c) => c.id));
const ALLOWED_ROLE_SET = new Set<string>(['helper', 'admin', 'co_owner']);

export function inferRoleFromPermissions(perms: readonly AdminCommand[], rawRole?: unknown): AdminRole {
  if (typeof rawRole === 'string' && ALLOWED_ROLE_SET.has(rawRole)) {
    return rawRole as AdminRole;
  }
  if (perms.includes('unlockAll') || perms.length >= ALL_ADMIN_COMMAND_IDS.length) {
    return 'co_owner';
  }
  if (perms.length > HELPER_COMMANDS.length || perms.includes('moderateRooms') || perms.includes('waves')) {
    return 'admin';
  }
  return 'helper';
}

function sanitizePermissions(raw: unknown): AdminCommand[] {
  if (!Array.isArray(raw)) return [];
  const out: AdminCommand[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && ALLOWED_COMMAND_SET.has(item) && !out.includes(item as AdminCommand)) {
      out.push(item as AdminCommand);
    }
    if (out.length >= ADMIN_COMMANDS.length) break;
  }
  return out;
}

export interface AdminGrantDoc {
  usernameKey: string;
  username: string;
  role: AdminRole;
  permissions: AdminCommand[];
  grantedBy: string;
}

export interface BanEntryDoc {
  banKey: string;
  targetType: 'username';
  targetValue: string;
  reason: string;
  bannedBy: string;
}

export interface AccessState {
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isCoOwner: boolean;
  role: AdminRole | 'owner' | 'none';
  isBanned: boolean;
  banReason: string;
  permissions: AdminCommand[];
}

export interface RoomDoc {
  roomCode: string;
  name: string;
  hostUid: string;
  hostName: string;
  visibility: RoomVisibility;
  costPaid: number;
  difficulty: DifficultyId;
  waveNumber: number;
  status: RoomStatus;
}

export interface RoomMemberDoc {
  uid: string;
  roomCode: string;
  displayName: string;
  status: MemberStatus;
  characterName: string;
  knifeLabel: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  health: number;
  kills: number;
}

export function isOwnerAccount(account: GuestAccount | null): boolean {
  if (!account) return false;
  return account.isOwner || account.usernameKey === OWNER_USERNAME_KEY;
}

export function subscribeMyAccess(
  account: GuestAccount,
  onChange: (state: AccessState) => void,
  initialAccess?: AccessState
): () => void {
  if (initialAccess) {
    onChange(initialAccess);
  }
  let stopped = false;
  const poll = async () => {
    if (stopped) return;
    if (isBackendUnavailableMode()) {
      const recovered = await probeBackendHealth();
      if (!recovered || stopped) return;
      resetBackendUnavailable();
    }
    try {
      const next = await apiFetch<AccessState>('/api/admin/access');
      if (!stopped) onChange(next);
    } catch {
      // Keep current state on transient network hiccup; next tick retries
    }
  };
  void poll();
  const timer = window.setInterval(poll, account.isOwner ? 15000 : 6000);
  return () => {
    stopped = true;
    window.clearInterval(timer);
  };
}

const USERNAME_RE = /^[a-zA-Z0-9_]{3,24}$/;

function listOfflineGrantsNormalized(): AdminGrantDoc[] {
  return Object.values(readOfflineGrants()).map((g) => {
    const permissions = sanitizePermissions(g.permissions);
    return {
      usernameKey: String(g.usernameKey),
      username: String(g.username),
      role: inferRoleFromPermissions(permissions, g.role),
      permissions,
      grantedBy: String(g.grantedBy ?? OWNER_USERNAME),
    };
  });
}

function saveOfflineGrant(
  username: string,
  permissions: AdminCommand[],
  role?: AdminRole
): AdminGrantDoc {
  const clean = username.trim();
  if (!USERNAME_RE.test(clean)) {
    throw new Error('Enter a valid guest username (3–24 letters, numbers, or _).');
  }
  const targetKey = normalizeUsernameKey(clean);
  if (targetKey === OWNER_USERNAME_KEY) {
    throw new Error('Owner already holds permanent 100% access.');
  }
  if (readOfflineBans()[targetKey]) {
    throw new Error('This player is currently banned. Unban them first before granting staff powers.');
  }
  const cleanPerms = sanitizePermissions(permissions);
  const resolvedRole = inferRoleFromPermissions(cleanPerms, role);
  const finalPerms =
    cleanPerms.length > 0 ? cleanPerms : [...ADMIN_ROLE_PRESETS[resolvedRole].permissions];
  const activeUser = getActiveOfflineUsername() || OWNER_USERNAME;
  const callerKey = normalizeUsernameKey(activeUser);
  const callerIsOwner = callerKey === OWNER_USERNAME_KEY;
  const grants = readOfflineGrants();
  const existing = grants[targetKey];

  if (!callerIsOwner && resolvedRole === 'co_owner') {
    throw new Error('Only the Owner can grant Co-Owner (99%) access.');
  }
  if (!callerIsOwner && targetKey === callerKey) {
    throw new Error('You cannot modify your own Co-Owner grant.');
  }
  if (!callerIsOwner && existing?.role === 'co_owner') {
    throw new Error('Only the Owner can modify or remove a Co-Owner.');
  }

  const entry: AdminGrantDoc = {
    usernameKey: targetKey,
    username: resolveOfflineDisplayName(targetKey, clean),
    role: resolvedRole,
    permissions: finalPerms,
    grantedBy: activeUser,
  };
  grants[targetKey] = entry;
  writeOfflineGrants(grants);
  return entry;
}

function updateOfflineGrant(
  usernameKey: string,
  permissions: AdminCommand[],
  role?: AdminRole
): AdminCommand[] {
  const targetKey = normalizeUsernameKey(usernameKey);
  const grants = readOfflineGrants();
  const existing = grants[targetKey];
  if (!existing) {
    throw new Error('Staff grant not found.');
  }
  const activeUser = getActiveOfflineUsername() || OWNER_USERNAME;
  const callerKey = normalizeUsernameKey(activeUser);
  const callerIsOwner = callerKey === OWNER_USERNAME_KEY;
  if (!callerIsOwner && (existing.role === 'co_owner' || targetKey === callerKey)) {
    throw new Error('Only the Owner can modify a Co-Owner.');
  }
  const cleanPerms = sanitizePermissions(permissions);
  const resolvedRole = inferRoleFromPermissions(cleanPerms, role ?? existing.role);
  if (!callerIsOwner && resolvedRole === 'co_owner') {
    throw new Error('Only the Owner can promote to Co-Owner.');
  }
  grants[targetKey] = {
    ...existing,
    role: resolvedRole,
    permissions: cleanPerms,
  };
  writeOfflineGrants(grants);
  return cleanPerms;
}

function revokeOfflineGrant(usernameKey: string): void {
  const targetKey = normalizeUsernameKey(usernameKey);
  const grants = readOfflineGrants();
  const existing = grants[targetKey];
  if (!existing) return;
  const activeUser = getActiveOfflineUsername() || OWNER_USERNAME;
  const callerIsOwner = normalizeUsernameKey(activeUser) === OWNER_USERNAME_KEY;
  if (!callerIsOwner && existing.role === 'co_owner') {
    throw new Error('Only the Owner can remove a Co-Owner.');
  }
  delete grants[targetKey];
  writeOfflineGrants(grants);
}

function saveOfflineBan(rawTarget: string, rawReason = ''): BanEntryDoc {
  const clean = rawTarget.trim();
  const reason = rawReason.trim().slice(0, 160);
  const targetKey = normalizeUsernameKey(clean);
  if (targetKey.length < 3 || targetKey.length > 32) {
    throw new Error('Enter a valid guest username to ban.');
  }
  const activeUser = getActiveOfflineUsername() || OWNER_USERNAME;
  const callerKey = normalizeUsernameKey(activeUser);
  const callerIsOwner = callerKey === OWNER_USERNAME_KEY;
  if (targetKey === OWNER_USERNAME_KEY || targetKey === callerKey) {
    throw new Error('You cannot ban the Owner or yourself.');
  }
  const grants = readOfflineGrants();
  if (!callerIsOwner && grants[targetKey]?.role === 'co_owner') {
    throw new Error('Only the Owner can ban a Co-Owner.');
  }
  const bans = readOfflineBans();
  const entry: BanEntryDoc = {
    banKey: targetKey,
    targetType: 'username',
    targetValue: resolveOfflineDisplayName(targetKey, clean),
    reason,
    bannedBy: activeUser,
  };
  bans[targetKey] = entry;
  writeOfflineBans(bans);
  delete grants[targetKey];
  writeOfflineGrants(grants);
  return entry;
}

function removeOfflineBan(banKey: string): void {
  const key = normalizeUsernameKey(banKey);
  const bans = readOfflineBans();
  delete bans[key];
  writeOfflineBans(bans);
}

async function withTransientRetry<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    if (!isBackendUnavailableError(err)) throw err;
    await new Promise((r) => setTimeout(r, 350));
    return await fn();
  }
}

export interface RegisteredAccountDoc {
  username: string;
  usernameKey: string;
  isOwner: boolean;
  role: AdminRole | 'owner' | 'none';
  isBanned: boolean;
  banReason: string;
  online: boolean;
  createdAt: number;
  updatedAt: number;
}

export async function listRegisteredAccounts(): Promise<RegisteredAccountDoc[]> {
  if (isBackendUnavailableMode()) {
    const ok = await probeBackendHealth();
    if (!ok) return [];
  }
  try {
    const res = await withTransientRetry(() =>
      apiFetch<{ accounts: RegisteredAccountDoc[] }>('/api/admin/accounts')
    );
    return Array.isArray(res.accounts) ? res.accounts : [];
  } catch {
    return [];
  }
}

export async function listAdminGrants(): Promise<AdminGrantDoc[]> {
  if (isBackendUnavailableMode()) {
    const ok = await probeBackendHealth();
    if (!ok) return listOfflineGrantsNormalized();
  }
  try {
    const res = await withTransientRetry(() =>
      apiFetch<{ grants: AdminGrantDoc[] }>('/api/admin/grants')
    );
    return (res.grants || []).map((g) => {
      const permissions = sanitizePermissions(g.permissions);
      return {
        usernameKey: String(g.usernameKey),
        username: String(g.username),
        role: inferRoleFromPermissions(permissions, g.role),
        permissions,
        grantedBy: String(g.grantedBy ?? ''),
      };
    });
  } catch (err) {
    if (!isBackendUnavailableError(err)) throw err;
    const alive = await probeBackendHealth();
    if (!alive) {
      markBackendUnavailable();
      return listOfflineGrantsNormalized();
    }
    throw err;
  }
}

export interface GrantActionResult extends AdminGrantDoc {
  accountExists?: boolean;
  offlineOnly?: boolean;
}

export interface BanActionResult extends BanEntryDoc {
  accountExists?: boolean;
  offlineOnly?: boolean;
}

export async function grantAdminByUsername(
  username: string,
  permissions: AdminCommand[],
  role?: AdminRole
): Promise<GrantActionResult> {
  const clean = username.trim();
  const cleanPerms = sanitizePermissions(permissions);
  const resolvedRole = inferRoleFromPermissions(cleanPerms, role);
  if (isBackendUnavailableMode()) {
    const ok = await probeBackendHealth();
    if (!ok) {
      const entry = saveOfflineGrant(clean, cleanPerms, resolvedRole);
      return { ...entry, offlineOnly: true };
    }
  }
  try {
    const res = await withTransientRetry(() =>
      apiFetch<{ grant: AdminGrantDoc; accountExists?: boolean }>('/api/admin/grants', {
        method: 'POST',
        body: JSON.stringify({
          username: clean,
          permissions: cleanPerms,
          role: resolvedRole,
        }),
      })
    );
    return { ...res.grant, accountExists: res.accountExists, offlineOnly: false };
  } catch (err) {
    if (!isBackendUnavailableError(err)) throw err;
    const alive = await probeBackendHealth();
    if (!alive) {
      markBackendUnavailable();
      const entry = saveOfflineGrant(clean, cleanPerms, resolvedRole);
      return { ...entry, offlineOnly: true };
    }
    throw new Error('Could not reach live server to save power. Please try again in a moment.');
  }
}

export async function updateAdminPermissions(
  usernameKey: string,
  permissions: AdminCommand[],
  role?: AdminRole
): Promise<AdminCommand[]> {
  const cleanPerms = sanitizePermissions(permissions);
  const resolvedRole = inferRoleFromPermissions(cleanPerms, role);
  if (isBackendUnavailableMode()) {
    const ok = await probeBackendHealth();
    if (!ok) return updateOfflineGrant(usernameKey, cleanPerms, resolvedRole);
  }
  try {
    const res = await withTransientRetry(() =>
      apiFetch<{ grant: AdminGrantDoc }>(
        `/api/admin/grants/${encodeURIComponent(usernameKey)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ permissions: cleanPerms, role: resolvedRole }),
        }
      )
    );
    return sanitizePermissions(res.grant.permissions);
  } catch (err) {
    if (!isBackendUnavailableError(err)) throw err;
    const alive = await probeBackendHealth();
    if (!alive) {
      markBackendUnavailable();
      return updateOfflineGrant(usernameKey, cleanPerms, resolvedRole);
    }
    throw new Error('Could not reach live server to update role. Please try again.');
  }
}

export async function revokeAdminByKey(usernameKey: string): Promise<void> {
  if (isBackendUnavailableMode()) {
    const ok = await probeBackendHealth();
    if (!ok) {
      revokeOfflineGrant(usernameKey);
      return;
    }
  }
  try {
    await withTransientRetry(() =>
      apiFetch<{ ok: boolean }>(`/api/admin/grants/${encodeURIComponent(usernameKey)}`, {
        method: 'DELETE',
      })
    );
  } catch (err) {
    if (!isBackendUnavailableError(err)) throw err;
    const alive = await probeBackendHealth();
    if (!alive) {
      markBackendUnavailable();
      revokeOfflineGrant(usernameKey);
      return;
    }
    throw new Error('Could not reach live server to remove access. Please try again.');
  }
}

export async function listBans(): Promise<BanEntryDoc[]> {
  if (isBackendUnavailableMode()) {
    const ok = await probeBackendHealth();
    if (!ok) return Object.values(readOfflineBans());
  }
  try {
    const res = await withTransientRetry(() =>
      apiFetch<{ bans: BanEntryDoc[] }>('/api/admin/bans')
    );
    return res.bans || [];
  } catch (err) {
    if (!isBackendUnavailableError(err)) throw err;
    const alive = await probeBackendHealth();
    if (!alive) {
      markBackendUnavailable();
      return Object.values(readOfflineBans());
    }
    throw err;
  }
}

export async function banTargetId(rawTarget: string, rawReason = ''): Promise<BanActionResult> {
  if (isBackendUnavailableMode()) {
    const ok = await probeBackendHealth();
    if (!ok) {
      const entry = saveOfflineBan(rawTarget, rawReason);
      return { ...entry, offlineOnly: true };
    }
  }
  try {
    const res = await withTransientRetry(() =>
      apiFetch<{ ban: BanEntryDoc; accountExists?: boolean }>('/api/admin/bans', {
        method: 'POST',
        body: JSON.stringify({ target: rawTarget.trim(), reason: rawReason.trim() }),
      })
    );
    return { ...res.ban, accountExists: res.accountExists, offlineOnly: false };
  } catch (err) {
    if (!isBackendUnavailableError(err)) throw err;
    const alive = await probeBackendHealth();
    if (!alive) {
      markBackendUnavailable();
      const entry = saveOfflineBan(rawTarget, rawReason);
      return { ...entry, offlineOnly: true };
    }
    throw new Error('Could not reach live server to ban player. Please try again.');
  }
}

export async function unbanByKey(banKey: string): Promise<void> {
  if (isBackendUnavailableMode()) {
    const ok = await probeBackendHealth();
    if (!ok) {
      removeOfflineBan(banKey);
      return;
    }
  }
  try {
    await withTransientRetry(() =>
      apiFetch<{ ok: boolean }>(`/api/admin/bans/${encodeURIComponent(banKey)}`, {
        method: 'DELETE',
      })
    );
  } catch (err) {
    if (!isBackendUnavailableError(err)) throw err;
    const alive = await probeBackendHealth();
    if (!alive) {
      markBackendUnavailable();
      removeOfflineBan(banKey);
      return;
    }
    throw new Error('Could not reach live server to unban player. Please try again.');
  }
}

export interface AntiCheatEvent {
  reason: string;
  severity: 'warn' | 'critical';
  at: number;
}

export interface AntiCheatRecord {
  usernameKey: string;
  username: string;
  strikes: number;
  lastReason: string;
  lastDetectedAt: number;
  autoBanned: boolean;
  events: AntiCheatEvent[];
}

export interface LivePlayerTelemetry {
  usernameKey: string;
  username: string;
  role: AdminRole | 'owner' | 'emperor' | 'player';
  mode: string;
  status: 'playing' | 'lobby' | 'paused';
  roomCode: string;
  wave: number;
  health: number;
  armorHp: number;
  armorMax: number;
  coins: number;
  skillLevel: number;
  equippedKnife: string;
  equippedAbility: string;
  abilityEvoName: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  kills: number;
  platinumEmperor: boolean;
  frameDataUrl: string;
  streamingVision: boolean;
  strikes: number;
  lastFlag: string;
  updatedAt: number;
}

export interface PlayerHeartbeatPayload {
  mode: string;
  status?: 'playing' | 'lobby' | 'paused';
  roomCode?: string;
  wave: number;
  health: number;
  armorHp: number;
  armorMax: number;
  coins: number;
  skillLevel: number;
  equippedKnife: string;
  equippedAbility: string;
  abilityEvoName: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch?: number;
  kills: number;
  platinumEmperor: boolean;
  frameDataUrl: string;
  tamperFlags: string[];
}

export async function sendPlayerHeartbeat(
  payload: PlayerHeartbeatPayload
): Promise<{ ok: boolean; strikes: number; banned: boolean } | null> {
  if (isBackendUnavailableMode()) return null;
  try {
    return await apiFetch<{ ok: boolean; strikes: number; banned: boolean }>('/api/telemetry/heartbeat', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch {
    return null;
  }
}

export async function fetchAdminLivePlayers(): Promise<{
  players: LivePlayerTelemetry[];
  antiCheatRecords: AntiCheatRecord[];
}> {
  return withTransientRetry(() =>
    apiFetch<{ players: LivePlayerTelemetry[]; antiCheatRecords: AntiCheatRecord[] }>(
      '/api/admin/players'
    )
  );
}

export async function performAntiCheatAction(
  usernameKey: string,
  action: 'clear_strikes' | 'reset_save' | 'ban',
  reason?: string
): Promise<void> {
  await withTransientRetry(() =>
    apiFetch<{ ok: boolean }>('/api/admin/anticheat/action', {
      method: 'POST',
      body: JSON.stringify({ usernameKey, action, reason }),
    })
  );
}

const OFFLINE_ROOMS_KEY = 'blade_arena_offline_rooms_v1';

function readOfflineRooms(): Record<string, { room: RoomDoc; members: RoomMemberDoc[] }> {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(OFFLINE_ROOMS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function writeOfflineRooms(data: Record<string, { room: RoomDoc; members: RoomMemberDoc[] }>): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(OFFLINE_ROOMS_KEY, JSON.stringify(data));
  } catch {}
}

export async function createMultiplayerRoom(params: {
  name: string;
  visibility: RoomVisibility;
  difficulty: DifficultyId;
  hostName: string;
  characterName: string;
  knifeLabel: string;
}): Promise<RoomDoc> {
  try {
    const res = await apiFetch<{ room: RoomDoc }>('/api/rooms', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return res.room;
  } catch (err) {
    if (!isBackendUnavailableError(err)) throw err;
    const roomCode = Math.random().toString(36).slice(2, 8).toUpperCase();
    const room: RoomDoc = {
      roomCode,
      name: params.name || `${params.hostName}'s Room`,
      hostUid: 'offline_host',
      hostName: params.hostName,
      visibility: params.visibility,
      costPaid: params.visibility === 'worldwide' ? 500_000 : 10_000,
      difficulty: params.difficulty,
      waveNumber: 1,
      status: 'active',
    };
    const member: RoomMemberDoc = {
      uid: 'offline_host',
      roomCode,
      displayName: params.hostName,
      status: 'approved',
      characterName: params.characterName,
      knifeLabel: params.knifeLabel,
      x: 0,
      y: 0,
      z: 12,
      yaw: 0,
      health: 100,
      kills: 0,
    };
    const rooms = readOfflineRooms();
    rooms[roomCode] = { room, members: [member] };
    writeOfflineRooms(rooms);
    return room;
  }
}

export async function listWorldwideRooms(): Promise<RoomDoc[]> {
  try {
    const res = await apiFetch<{ rooms: RoomDoc[] }>('/api/rooms/worldwide');
    return res.rooms || [];
  } catch (err) {
    if (!isBackendUnavailableError(err)) throw err;
    const rooms = readOfflineRooms();
    return Object.values(rooms)
      .map((r) => r.room)
      .filter((r) => r.visibility === 'worldwide' && r.status === 'active');
  }
}

export async function joinRoomByCode(params: {
  roomCode: string;
  displayName: string;
  characterName: string;
  knifeLabel: string;
}): Promise<{ room: RoomDoc; myStatus: MemberStatus }> {
  const code = params.roomCode.trim().toUpperCase();
  try {
    return await apiFetch<{ room: RoomDoc; myStatus: MemberStatus }>('/api/rooms/join', {
      method: 'POST',
      body: JSON.stringify({ ...params, roomCode: code }),
    });
  } catch (err) {
    if (!isBackendUnavailableError(err)) throw err;
    const rooms = readOfflineRooms();
    const target = rooms[code];
    if (!target) {
      throw new Error('Room not found. Check the code and try again.');
    }
    const member: RoomMemberDoc = {
      uid: 'offline_guest_' + Math.random().toString(36).slice(2, 6),
      roomCode: code,
      displayName: params.displayName,
      status: 'approved',
      characterName: params.characterName,
      knifeLabel: params.knifeLabel,
      x: 2,
      y: 0,
      z: 12,
      yaw: 0,
      health: 100,
      kills: 0,
    };
    if (!target.members.some((m) => m.displayName === params.displayName)) {
      target.members.push(member);
      writeOfflineRooms(rooms);
    }
    return { room: target.room, myStatus: 'approved' };
  }
}

export async function setMemberStatus(
  roomCode: string,
  memberUid: string,
  status: MemberStatus
): Promise<void> {
  try {
    await apiFetch<{ ok: boolean }>(`/api/rooms/${encodeURIComponent(roomCode)}/member-status`, {
      method: 'POST',
      body: JSON.stringify({ memberUid, status }),
    });
  } catch (err) {
    if (!isBackendUnavailableError(err)) throw err;
    const code = roomCode.toUpperCase();
    const rooms = readOfflineRooms();
    const target = rooms[code];
    if (target) {
      target.members = target.members.map((m) => (m.uid === memberUid ? { ...m, status } : m));
      writeOfflineRooms(rooms);
    }
  }
}

export async function pushMyPresence(
  roomCode: string,
  payload: {
    displayName: string;
    characterName: string;
    knifeLabel: string;
    x: number;
    y: number;
    z: number;
    yaw: number;
    health: number;
    kills: number;
  }
): Promise<void> {
  try {
    await apiFetch<{ ok: boolean }>(`/api/rooms/${encodeURIComponent(roomCode)}/presence`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-fatal sync skip
  }
}

export async function leaveRoom(roomCode: string): Promise<void> {
  try {
    await apiFetch<{ ok: boolean }>(`/api/rooms/${encodeURIComponent(roomCode)}/leave`, {
      method: 'POST',
    });
  } catch (err) {
    if (!isBackendUnavailableError(err)) throw err;
    const code = roomCode.toUpperCase();
    const rooms = readOfflineRooms();
    delete rooms[code];
    writeOfflineRooms(rooms);
  }
}

export async function closeRoom(roomCode: string): Promise<void> {
  try {
    await apiFetch<{ ok: boolean }>(`/api/rooms/${encodeURIComponent(roomCode)}/close`, {
      method: 'POST',
    });
  } catch (err) {
    if (!isBackendUnavailableError(err)) throw err;
    const code = roomCode.toUpperCase();
    const rooms = readOfflineRooms();
    delete rooms[code];
    writeOfflineRooms(rooms);
  }
}

export function subscribeRoomState(
  roomCode: string,
  onData: (room: RoomDoc | null, members: RoomMemberDoc[]) => void
): () => void {
  let stopped = false;
  const poll = async () => {
    try {
      const res = await apiFetch<{ room: RoomDoc; members: RoomMemberDoc[] }>(
        `/api/rooms/${encodeURIComponent(roomCode)}`
      );
      if (stopped) return;
      if (!res.room || res.room.status === 'closed') {
        onData(null, []);
        return;
      }
      onData(res.room, res.members || []);
    } catch {
      if (stopped) return;
      const rooms = readOfflineRooms();
      const target = rooms[roomCode.toUpperCase()];
      if (target) {
        onData(target.room, target.members);
      } else {
        onData(null, []);
      }
    }
  };
  poll();
  const timer = window.setInterval(poll, 3000);
  return () => {
    stopped = true;
    window.clearInterval(timer);
  };
}

export interface PvpPlayerState {
  uid: string;
  displayName: string;
  characterName: string;
  knifeLabel: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  health: number;
  kills: number;
  deaths: number;
  streak: number;
  spawnIdx: number;
}

export interface PvpMatchState {
  roomCode: string;
  matchEndsAt: number;
  remainingSec: number;
  ended: boolean;
  winnerUid: string | null;
  winnerName: string | null;
  players: PvpPlayerState[];
}

export interface PvpKillEvent {
  roomCode: string;
  killerUid: string;
  killerName: string;
  victimUid: string;
  victimName: string;
  killerKills: number;
  killerStreak: number;
  respawnIdx: number;
}

export interface PvpThrowEvent {
  senderUid: string;
  origin: [number, number, number];
  dir: [number, number, number];
  knifeType: number;
  knifeSkin: number;
}

export interface PvpClientHandlers {
  onMatchState?: (state: PvpMatchState) => void;
  onRemoteThrow?: (evt: PvpThrowEvent) => void;
  onKilled?: (evt: PvpKillEvent) => void;
  onKicked?: (evt: { roomCode: string; byName: string }) => void;
  onConnectionChange?: (connected: boolean) => void;
}

export class PvpRealtimeClient {
  private ws: WebSocket | null = null;
  private handlers: PvpClientHandlers;
  private roomCode = 'PVP_ARENA';
  private characterName = 'Rookie';
  private knifeLabel = 'Steel Dagger';
  private closedManually = false;
  private lastMoveSentAt = 0;

  constructor(handlers: PvpClientHandlers) {
    this.handlers = handlers;
  }

  public connect(roomCode: string, characterName: string, knifeLabel: string): void {
    this.disconnect();
    this.closedManually = false;
    this.roomCode = roomCode.trim().toUpperCase() || 'PVP_ARENA';
    this.characterName = characterName;
    this.knifeLabel = knifeLabel;

    if (typeof window === 'undefined' || !navigator.onLine) {
      this.handlers.onConnectionChange?.(false);
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const token = getInMemoryAuthToken();
    const qs = token ? `?token=${encodeURIComponent(token)}` : '';
    const url = `${proto}//${window.location.host}/ws/pvp${qs}`;

    try {
      const ws = new WebSocket(url);
      this.ws = ws;
      ws.onopen = () => {
        if (this.closedManually) {
          ws.close();
          return;
        }
        this.handlers.onConnectionChange?.(true);
        this.send('pvp:join', {
          roomCode: this.roomCode,
          characterName: this.characterName,
          knifeLabel: this.knifeLabel,
        });
      };
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data || '{}')) as { type?: string; payload?: unknown };
          if (msg.type === 'pvp:state' && msg.payload) {
            this.handlers.onMatchState?.(msg.payload as PvpMatchState);
          } else if (msg.type === 'pvp:throw' && msg.payload) {
            this.handlers.onRemoteThrow?.(msg.payload as PvpThrowEvent);
          } else if (msg.type === 'pvp:killed' && msg.payload) {
            this.handlers.onKilled?.(msg.payload as PvpKillEvent);
          } else if (msg.type === 'pvp:kicked' && msg.payload) {
            this.handlers.onKicked?.(msg.payload as { roomCode: string; byName: string });
          }
        } catch {
          // Ignore malformed WS message
        }
      };
      ws.onclose = () => {
        this.handlers.onConnectionChange?.(false);
      };
      ws.onerror = () => {
        this.handlers.onConnectionChange?.(false);
      };
    } catch {
      this.handlers.onConnectionChange?.(false);
    }
  }

  public sendMove(payload: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    characterName: string;
    knifeLabel: string;
  }): void {
    const now = performance.now();
    if (now - this.lastMoveSentAt < 250) return;
    this.lastMoveSentAt = now;
    this.send('pvp:move', payload);
  }

  public sendThrow(payload: {
    origin: [number, number, number];
    dir: [number, number, number];
    knifeType: number;
    knifeSkin: number;
  }): void {
    this.send('pvp:throw', payload);
  }

  public sendHit(targetUid: string, damage: number): void {
    this.send('pvp:hit', { targetUid, damage });
  }

  public sendRematch(): void {
    this.send('pvp:rematch', { roomCode: this.roomCode });
  }

  private send(type: string, payload: unknown): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    try {
      this.ws.send(JSON.stringify({ type, payload }));
    } catch {
      // Ignore send errors on closing sockets
    }
  }

  public disconnect(): void {
    this.closedManually = true;
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
    this.handlers.onConnectionChange?.(false);
  }
}

export interface PlayerTrackingHandlers {
  onConnectionChange?: (connected: boolean) => void;
  onWatchState?: (active: boolean) => void;
  onPlayersSnapshot?: (data: {
    players: LivePlayerTelemetry[];
    antiCheatRecords: AntiCheatRecord[];
  }) => void;
  onPlayerUpdate?: (player: LivePlayerTelemetry) => void;
  onAccessUpdate?: (access: AccessState) => void;
  onBanned?: (reason?: string) => void;
  onRoomKicked?: (evt: { roomCode: string; byName: string }) => void;
  onSocialEvent?: (type: string, payload: unknown) => void;
}

export class PlayerTrackingRealtimeClient {
  private ws: WebSocket | null = null;
  private handlers: PlayerTrackingHandlers;
  private closedManually = false;
  private reconnectTimer: number | null = null;
  private subscribed = false;
  private watchedTargetKey: string | null = null;
  private isConnected = false;

  constructor(handlers: PlayerTrackingHandlers) {
    this.handlers = handlers;
  }

  public get connected(): boolean {
    return this.isConnected;
  }

  public connect(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.closedManually = false;
    this.clearReconnect();

    if (
      typeof window === 'undefined' ||
      (typeof navigator !== 'undefined' && navigator.onLine === false) ||
      isBackendUnavailableMode()
    ) {
      this.isConnected = false;
      this.handlers.onConnectionChange?.(false);
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const token = getInMemoryAuthToken();
    const qs = token ? `?token=${encodeURIComponent(token)}` : '';
    const url = `${proto}//${window.location.host}/ws/track${qs}`;

    try {
      const ws = new WebSocket(url);
      this.ws = ws;

      ws.onopen = () => {
        if (this.closedManually) {
          ws.close();
          return;
        }
        this.isConnected = true;
        this.handlers.onConnectionChange?.(true);
        if (this.subscribed) {
          this.send('track:watch', { targetKey: this.watchedTargetKey ?? '' });
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data || '{}')) as { type?: string; payload?: unknown };
          if (msg.type === 'track:watch_state' && msg.payload) {
            const p = msg.payload as { active?: boolean };
            this.handlers.onWatchState?.(Boolean(p.active));
          } else if (msg.type === 'track:players' && msg.payload) {
            this.handlers.onPlayersSnapshot?.(
              msg.payload as { players: LivePlayerTelemetry[]; antiCheatRecords: AntiCheatRecord[] }
            );
          } else if (msg.type === 'track:player_update' && msg.payload) {
            this.handlers.onPlayerUpdate?.(msg.payload as LivePlayerTelemetry);
          } else if (msg.type === 'track:access_update' && msg.payload) {
            this.handlers.onAccessUpdate?.(msg.payload as AccessState);
          } else if (msg.type === 'track:banned') {
            const p = msg.payload as { reason?: string } | undefined;
            this.handlers.onBanned?.(p?.reason);
          } else if (msg.type === 'room:kicked' && msg.payload) {
            this.handlers.onRoomKicked?.(msg.payload as { roomCode: string; byName: string });
          } else if (typeof msg.type === 'string' && msg.type.startsWith('social:')) {
            this.handlers.onSocialEvent?.(msg.type, msg.payload);
          }
        } catch {
          // Ignore malformed WS message
        }
      };

      ws.onclose = () => {
        this.isConnected = false;
        this.ws = null;
        this.handlers.onConnectionChange?.(false);
        this.handlers.onWatchState?.(false);
        if (!this.closedManually && !isBackendUnavailableMode()) {
          this.scheduleReconnect();
        }
      };

      ws.onerror = () => {
        this.isConnected = false;
        this.handlers.onConnectionChange?.(false);
      };
    } catch {
      this.isConnected = false;
      this.handlers.onConnectionChange?.(false);
      this.scheduleReconnect();
    }
  }

  public sendHeartbeat(payload: PlayerHeartbeatPayload): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return false;
    this.send('track:heartbeat', payload);
    return true;
  }

  public setSubscription(subscribed: boolean, targetKey: string | null): void {
    this.subscribed = subscribed;
    this.watchedTargetKey = targetKey;
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    if (subscribed) {
      this.send('track:watch', { targetKey: targetKey ?? '' });
    } else {
      this.send('track:unsubscribe', {});
    }
  }

  private send(type: string, payload: unknown): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    try {
      this.ws.send(JSON.stringify({ type, payload }));
    } catch {
      // Ignore send errors on closing sockets
    }
  }

  private scheduleReconnect(): void {
    this.clearReconnect();
    if (typeof window === 'undefined') return;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 2500);
  }

  private clearReconnect(): void {
    if (this.reconnectTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  public disconnect(): void {
    this.closedManually = true;
    this.clearReconnect();
    this.isConnected = false;
    this.handlers.onWatchState?.(false);
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
    this.handlers.onConnectionChange?.(false);
  }
}

export async function claimDailyLoginBonus(): Promise<{
  ok: boolean;
  save: import('./gameData').SaveData;
  claim: import('./dailyLogin').DailyLoginClaimResult;
  offlineOnly?: boolean;
}> {
  const { ApiRequestError, apiFetch, isBackendUnavailableMode, probeBackendHealth } = await import('./guestAuth');
  const { applyDailyLoginClaim, loadSave, persistSave } = await import('./gameData');

  const tryOffline = () => {
    const res = applyDailyLoginClaim(loadSave(), new Date());
    if (!res) {
      throw new ApiRequestError("Already claimed today's daily login bonus!", 409, true);
    }
    persistSave(res.nextSave);
    return { ok: true, save: res.nextSave, claim: res.claim, offlineOnly: true };
  };

  if (isBackendUnavailableMode()) {
    const healthy = await probeBackendHealth();
    if (!healthy) return tryOffline();
  }

  return apiFetch<{
    ok: boolean;
    save: import('./gameData').SaveData;
    claim: import('./dailyLogin').DailyLoginClaimResult;
  }>('/api/daily-login/claim', { method: 'POST' });
}

export async function buyNextDayLoginReward(): Promise<{
  ok: boolean;
  save: import('./gameData').SaveData;
  claim: import('./dailyLogin').DailyLoginClaimResult;
  offlineOnly?: boolean;
}> {
  const { ApiRequestError, apiFetch, isBackendUnavailableMode, probeBackendHealth } = await import('./guestAuth');
  const { buyNextDayReward, loadSave, persistSave } = await import('./gameData');

  const tryOffline = () => {
    const res = buyNextDayReward(loadSave(), new Date());
    if (!res) {
      throw new ApiRequestError("Insufficient coins! Need 100M coins for normal days or 1B coins for Day 7 Mythic reward.", 400, true);
    }
    persistSave(res.nextSave);
    return { ok: true, save: res.nextSave, claim: res.claim, offlineOnly: true };
  };

  if (isBackendUnavailableMode()) {
    const healthy = await probeBackendHealth();
    if (!healthy) return tryOffline();
  }

  return apiFetch<{
    ok: boolean;
    save: import('./gameData').SaveData;
    claim: import('./dailyLogin').DailyLoginClaimResult;
  }>('/api/daily-login/buy-next', { method: 'POST' });
}
