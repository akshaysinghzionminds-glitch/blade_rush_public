import { useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Lock,
  RefreshCw,
  Swords,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import {
  GAME_MODES,
  GAME_MODE_ORDER,
  PRIVATE_ROOM_COST,
  WORLDWIDE_ROOM_COST,
  type DifficultyId,
  type GameModeId,
} from '../game/gameData';
import type { GuestAccount } from '../game/guestAuth';
import type { MemberStatus, RoomDoc, RoomMemberDoc } from '../game/multiplayer';

interface RoomsModalProps {
  account: GuestAccount;
  coins: number;
  activeRoom: RoomDoc | null;
  myStatus: MemberStatus | null;
  members: RoomMemberDoc[];
  worldwideRooms: RoomDoc[];
  busy: boolean;
  message: string;
  onClose: () => void;
  onRefreshWorldwide: () => void;
  onCreateRoom: (name: string, visibility: 'private' | 'worldwide', diff: DifficultyId) => void;
  onJoinCode: (code: string) => void;
  onApproveMember: (uid: string) => void;
  onRejectOrKick: (uid: string, action: 'rejected' | 'kicked') => void;
  onLeaveRoom: () => void;
  onCloseRoom: () => void;
  isAdmin: boolean;
  isOwner: boolean;
  onBanUser: (uid: string, label: string) => void;
  onProposeDuel?: (targetUid: string, targetName: string) => void;
}

export function RoomsModal({
  account,
  coins,
  activeRoom,
  myStatus,
  members,
  worldwideRooms,
  busy,
  message,
  onClose,
  onRefreshWorldwide,
  onCreateRoom,
  onJoinCode,
  onApproveMember,
  onRejectOrKick,
  onLeaveRoom,
  onCloseRoom,
  isAdmin,
  isOwner,
  onBanUser,
  onProposeDuel,
}: RoomsModalProps) {
  const [roomName, setRoomName] = useState('');
  const [modeId, setModeId] = useState<GameModeId>('wave');
  const difficulty: DifficultyId = GAME_MODES[modeId].internalDiff;
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copied, setCopied] = useState(false);

  const isHost = Boolean(activeRoom && activeRoom.hostUid === account.usernameKey);
  const canModerate = isHost || isAdmin;
  const approvedMembers = members.filter((m) => m.status === 'approved');
  const pendingMembers = members.filter((m) => m.status === 'pending');

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-4">
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-xl bg-slate-950/96 border border-sky-400/35 p-6 text-white shadow-2xl">
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Users className="w-6 h-6 text-sky-400 shrink-0" />
            <div>
              <h2 className="font-display text-2xl font-bold tracking-wide text-sky-200">
                Multiplayer Rooms
              </h2>
              <p className="text-xs text-slate-300 font-mono-num">
                Balance: {coins.toLocaleString()} coins · Private: {PRIVATE_ROOM_COST.toLocaleString()} · Worldwide: {WORLDWIDE_ROOM_COST.toLocaleString()}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
            title="Close rooms"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {message && (
          <div className="mt-3 px-3 py-2 rounded-lg bg-slate-900 border border-sky-400/35 text-sm text-sky-200 font-medium">
            {message}
          </div>
        )}

        {activeRoom ? (
          <div className="locker-scroll overflow-y-auto mt-4 flex flex-col gap-4 pr-1">
            {/* Active Room Header */}
            <div className="rounded-lg bg-slate-900 border border-sky-400/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  {activeRoom.visibility === 'worldwide' ? (
                    <Globe className="w-4 h-4 text-amber-300 shrink-0" />
                  ) : (
                    <Lock className="w-4 h-4 text-sky-300 shrink-0" />
                  )}
                  <h3 className="font-display text-xl font-bold text-white">{activeRoom.name}</h3>
                  <span className="text-xs font-mono-num text-amber-300 uppercase">
                    {activeRoom.visibility}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-0.5 font-mono-num">
                  Host: {activeRoom.hostName} · Mode: {activeRoom.difficulty} · Room Code:{' '}
                  <span className="text-sky-300 font-bold tracking-widest">{activeRoom.roomCode}</span>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleCopy(activeRoom.roomCode)}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied!' : 'Copy Code'}</span>
                </button>
                {isHost && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onCloseRoom}
                    className="px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    Close Room
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={onLeaveRoom}
                  className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer transition-colors"
                >
                  Leave Room
                </button>
              </div>
            </div>

            {myStatus === 'pending' && (
              <div className="rounded-lg bg-amber-950/70 border border-amber-400/45 p-4 text-sm text-amber-200 font-medium text-center">
                Waiting for host <strong>{activeRoom.hostName}</strong> to approve your request to join this worldwide room.
              </div>
            )}

            {(myStatus === 'rejected' || myStatus === 'kicked') && (
              <div className="rounded-lg bg-red-950/70 border border-red-400/45 p-4 text-sm text-red-200 font-medium text-center">
                You were {myStatus} from this room. Leave the room to join another one.
              </div>
            )}

            {/* Pending Requests (Host / Admin only) */}
            {canModerate && pendingMembers.length > 0 && (
              <div className="rounded-lg bg-amber-950/40 border border-amber-400/35 p-4 flex flex-col gap-2">
                <h4 className="font-display text-base font-bold text-amber-300">
                  Join Requests Waiting for Approval ({pendingMembers.length})
                </h4>
                <div className="flex flex-col gap-2">
                  {pendingMembers.map((m) => (
                    <div
                      key={m.uid}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-slate-900 border border-white/10"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">{m.displayName}</div>
                        <div className="text-xs text-slate-400 font-mono-num truncate">
                          {m.characterName} · {m.knifeLabel}
                        </div>
                      </div>
                      <div className="flex gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onApproveMember(m.uid)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Allow</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRejectOrKick(m.uid, 'rejected')}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                        >
                          <UserX className="w-3.5 h-3.5" />
                          <span>Deny</span>
                        </button>
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => onBanUser(m.uid, m.displayName)}
                            className="px-2.5 py-1.5 rounded bg-red-900 hover:bg-red-700 border border-red-400/40 text-red-100 text-xs font-bold cursor-pointer"
                            title={`Ban player ID: ${m.uid}`}
                          >
                            Ban ID
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Approved Players */}
            <div className="rounded-lg bg-slate-900 border border-white/10 p-4 flex flex-col gap-2">
              <h4 className="font-display text-base font-bold text-emerald-300">
                Players in Room ({approvedMembers.length})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {approvedMembers.map((m) => (
                  <div
                    key={m.uid}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-slate-950 border border-white/10"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">
                        {m.displayName}
                        {m.uid === activeRoom.hostUid && (
                          <span className="ml-1.5 text-[11px] font-mono-num text-amber-300">(Host)</span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 font-mono-num truncate">
                        {m.knifeLabel} · HP {m.health} · {m.kills} kills
                      </div>
                    </div>
                    {m.uid !== account.usernameKey && (
                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        {onProposeDuel && (
                          <button
                            type="button"
                            onClick={() => onProposeDuel(m.uid, m.displayName)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold cursor-pointer"
                            title={`Invite ${m.displayName} to 10-Min PvP Arena`}
                          >
                            <Swords className="w-3 h-3" />
                            <span>PvP 10m</span>
                          </button>
                        )}
                        {canModerate && m.uid !== activeRoom.hostUid && (
                          <button
                            type="button"
                            onClick={() => onRejectOrKick(m.uid, 'kicked')}
                            className="px-2 py-1 rounded bg-rose-600/85 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                          >
                            Kick
                          </button>
                        )}
                        {isOwner && (
                          <button
                            type="button"
                            onClick={() => onBanUser(m.uid, m.displayName)}
                            className="px-2 py-1 rounded bg-red-900 hover:bg-red-700 border border-red-400/40 text-red-100 text-xs font-bold cursor-pointer"
                            title={`Ban player ID: ${m.uid}`}
                          >
                            Ban ID
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="locker-scroll overflow-y-auto mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 pr-1">
            {/* Create Room */}
            <div className="rounded-lg bg-slate-900 border border-sky-400/25 p-4 flex flex-col gap-3">
              <h3 className="font-display text-lg font-bold text-sky-300">Create a Room</h3>
              <input
                type="text"
                maxLength={40}
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Room name (e.g. Squad Arena)"
                className="px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
              />
              <select
                value={modeId}
                onChange={(e) => setModeId(e.target.value as GameModeId)}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400"
              >
                {GAME_MODE_ORDER.filter((id) => id !== 'practice').map((id) => (
                  <option key={id} value={id}>
                    Mode: {GAME_MODES[id].name} ({GAME_MODES[id].badge})
                  </option>
                ))}
              </select>

              <button
                type="button"
                disabled={busy || coins < PRIVATE_ROOM_COST}
                onClick={() => onCreateRoom(roomName, 'private', difficulty)}
                className={`w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-bold font-mono-num transition-colors ${
                  !busy && coins >= PRIVATE_ROOM_COST
                    ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Lock className="w-4 h-4" />
                <span>Private Room · {PRIVATE_ROOM_COST.toLocaleString()} coins</span>
              </button>
              <p className="text-[11px] text-slate-400 -mt-1">
                Creates a private 6-character code you share with friends.
              </p>

              <button
                type="button"
                disabled={busy || coins < WORLDWIDE_ROOM_COST}
                onClick={() => onCreateRoom(roomName, 'worldwide', difficulty)}
                className={`w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-bold font-mono-num transition-colors ${
                  !busy && coins >= WORLDWIDE_ROOM_COST
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <Globe className="w-4 h-4" />
                <span>Worldwide Room · {WORLDWIDE_ROOM_COST.toLocaleString()} coins</span>
              </button>
              <p className="text-[11px] text-slate-400 -mt-1">
                Listed publicly worldwide. Players wait until you click Allow.
              </p>
            </div>

            {/* Join by Code & Worldwide Browser */}
            <div className="rounded-lg bg-slate-900 border border-amber-400/25 p-4 flex flex-col gap-3">
              <h3 className="font-display text-lg font-bold text-amber-300">Join Friend by Code</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={12}
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="Enter code (e.g. A7K9P2)"
                  className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-sm font-mono-num uppercase text-white focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  disabled={busy || joinCodeInput.trim().length < 4}
                  onClick={() => onJoinCode(joinCodeInput)}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-sm font-bold cursor-pointer transition-colors"
                >
                  Join
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <h3 className="font-display text-base font-bold text-white flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-amber-300" />
                  <span>Worldwide Rooms</span>
                </h3>
                <button
                  type="button"
                  disabled={busy}
                  onClick={onRefreshWorldwide}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-medium text-sky-200 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh</span>
                </button>
              </div>

              <div className="flex flex-col gap-2 max-h-52 overflow-y-auto pr-1 locker-scroll">
                {worldwideRooms.length === 0 ? (
                  <div className="text-xs text-slate-500 py-4 text-center">
                    No worldwide rooms open yet. Host one for {WORLDWIDE_ROOM_COST.toLocaleString()} coins!
                  </div>
                ) : (
                  worldwideRooms.map((r) => (
                    <div
                      key={r.roomCode}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded bg-slate-950 border border-white/10"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">{r.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono-num truncate">
                          Host: {r.hostName} · {r.difficulty} · {r.roomCode}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onJoinCode(r.roomCode)}
                        className="px-2.5 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer shrink-0"
                      >
                        Request Join
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        <div className="pt-4 mt-4 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-white transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
