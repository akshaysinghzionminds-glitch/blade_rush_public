import { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Package,
  Menu,
  Play,
  X,
  Shield,
  Sword,
  Heart,
  Wrench,
  Crosshair,
  ShieldAlert,
  Sparkles,
  Dices,
  Users,
  LogOut,
  Trash2,
  UserPlus,
  Ban,
  Gamepad2,
  Swords,
  Shirt,
  Flame,
  Crown,
  HelpCircle,
  Sliders,
  UserCheck,
  Eye,
  Trophy,
  Gift,
  MessageSquare,
  ArrowLeftRight,
} from 'lucide-react';
import { GuestAuthModal } from './components/GuestAuthModal';
import { RoomsModal } from './components/RoomsModal';
import { LockerModal } from './components/LockerModal';
import { SocialHubModal, type SocialTab } from './components/SocialHubModal';
import { SkillCutsceneOverlay } from './components/SkillCutsceneOverlay';
import { SkillRollCutsceneOverlay } from './components/SkillRollCutsceneOverlay';
import { ChestCutsceneOverlay } from './components/ChestCutsceneOverlay';
import { MobileControls } from './components/MobileControls';
import { GuideBenModal } from './components/GuideBenModal';
import { LiveTrackerModal } from './components/LiveTrackerModal';
import { ProgressionModal } from './components/ProgressionModal';
import { DailyLoginModal } from './components/DailyLoginModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { type DailyLoginClaimResult } from './game/dailyLogin';
import { getBadgeById, getBadgeStatus } from './game/progression';
import { detectMobileDevice } from './game/mobileInput';
import { getDeviceProfile } from './game/deviceCompat';
import {
  ApiRequestError,
  buildOfflineAccess,
  fetchCurrentSession,
  flushOfflineSaveQueue,
  isBackendUnavailableMode,
  logoutGuestAccount,
  probeBackendHealth,
  syncAccountSave,
  type GuestAccessState,
  type GuestAccount,
  type GuestAuthSession,
} from './game/guestAuth';
import {
  ADMIN_COMMANDS,
  ADMIN_ROLE_PRESETS,
  AdminCommand,
  AdminGrantDoc,
  AdminRole,
  AntiCheatRecord,
  BanEntryDoc,
  banTargetId,
  claimDailyLoginBonus,
  buyNextDayLoginReward,
  closeRoom,
  createMultiplayerRoom,
  fetchAdminLivePlayers,
  grantAdminByUsername,
  joinRoomByCode,
  leaveRoom,
  listAdminGrants,
  listBans,
  listRegisteredAccounts,
  listWorldwideRooms,
  LivePlayerTelemetry,
  MemberStatus,
  performAntiCheatAction,
  PlayerTrackingRealtimeClient,
  pushMyPresence,
  PvpRealtimeClient,
  RegisteredAccountDoc,
  revokeAdminByKey,
  RoomDoc,
  RoomMemberDoc,
  sendPlayerHeartbeat,
  setMemberStatus,
  subscribeMyAccess,
  subscribeRoomState,
  unbanByKey,
  updateAdminPermissions,
} from './game/multiplayer';
import { HudSnapshot, KnifeArenaEngine } from './game/engine';
import {
  ABILITIES,
  AbilityId,
  CHARACTERS,
  DIFFICULTIES,
  DifficultyId,
  GAME_MODES,
  GAME_MODE_ORDER,
  GameModeId,
  HEAL_HP_COST,
  KNIFE_TYPES,
  MAX_MEDKITS,
  MEDKIT_COST,
  MEDKIT_HEAL_AMOUNT,
  OWNER_USERNAME,
  PLATINUM_EMPEROR_COIN_MULT,
  PLATINUM_EMPEROR_COST,
  PRIVATE_ROOM_COST,
  RARITY_COLORS,
  RARITY_NAMES,
  SKILL_EVOLVE_STEP,
  SKILL_MAX_USES,
  SKILL_ROLL_COST,
  SKINS,
  WORLDWIDE_ROOM_COST,
  applyPlayerDamageUpgrade,
  getArmorMax,
  getArmorRepairCost,
  getArmorUpgradeCost,
  getCharacter,
  getDamageUpgradeCost,
  getGunDamage,
  getGunFireInterval,
  getGunRange,
  getGunUpgradeCost,
  getSkillEvolutionInfo,
  getSkillEvolutionTier,
  getSkillEvolutionTierLabel,
  getSkillLevelUpgradeCost,
  knifeName,
} from './game/gameData';

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<KnifeArenaEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [touchControlsOn, setTouchControlsOn] = useState<boolean>(() => {
    const profile = getDeviceProfile();
    if (profile.isTv || profile.isWii) return false;
    return detectMobileDevice();
  });
  useEffect(() => {
    const profile = getDeviceProfile();
    const root = document.documentElement;
    root.classList.remove('device-tv', 'device-wii', 'device-mobile', 'device-desktop');
    root.classList.add(`device-${profile.platform}`);
  }, []);
  const [adminCoinsInput, setAdminCoinsInput] = useState('5000');
  const [adminLevelInput, setAdminLevelInput] = useState('20000');
  const [adminWaveInput, setAdminWaveInput] = useState('20000');
  const [adminWaveDiff, setAdminWaveDiff] = useState<DifficultyId>('Normal');
  const [lockerInitialTab, setLockerInitialTab] = useState<'chests' | 'skins' | 'loadout' | undefined>(undefined);
  const [pvpConnected, setPvpConnected] = useState(false);
  const [adminKnifeType, setAdminKnifeType] = useState(0);
  const [adminKnifeSkin, setAdminKnifeSkin] = useState(12); // Poison Dagger default preview
  const [adminCharName, setAdminCharName] = useState(CHARACTERS[0]?.name ?? 'Rookie');
  const [adminGrantUsername, setAdminGrantUsername] = useState('');
  const [adminGrantRole, setAdminGrantRole] = useState<AdminRole>('helper');
  const [adminGrantPerms, setAdminGrantPerms] = useState<AdminCommand[]>(() => [
    ...ADMIN_ROLE_PRESETS.helper.permissions,
  ]);
  const [adminGrants, setAdminGrants] = useState<AdminGrantDoc[]>([]);
  const [registeredAccounts, setRegisteredAccounts] = useState<RegisteredAccountDoc[]>([]);
  const [adminManageMsg, setAdminManageMsg] = useState('');
  const [bansList, setBansList] = useState<BanEntryDoc[]>([]);
  const [banTargetInput, setBanTargetInput] = useState('');
  const [banReasonInput, setBanReasonInput] = useState('');
  const [isBanned, setIsBanned] = useState(false);
  const [banReason, setBanReason] = useState('');

  // Guest Account & Multiplayer Room State
  const [guestAccount, setGuestAccount] = useState<GuestAccount | null>(null);
  const [initialAccessState, setInitialAccessState] = useState<GuestAccessState | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [roomsOpen, setRoomsOpen] = useState(false);
  const [roomsBusy, setRoomsBusy] = useState(false);
  const [roomsMessage, setRoomsMessage] = useState('');
  const [activeRoom, setActiveRoom] = useState<RoomDoc | null>(null);
  const [myMemberStatus, setMyMemberStatus] = useState<MemberStatus | null>(null);
  const [roomMembers, setRoomMembers] = useState<RoomMemberDoc[]>([]);
  const [worldwideRooms, setWorldwideRooms] = useState<RoomDoc[]>([]);
  const [livePlayersList, setLivePlayersList] = useState<LivePlayerTelemetry[]>([]);
  const [antiCheatRecords, setAntiCheatRecords] = useState<AntiCheatRecord[]>([]);
  const [spectatedPlayerKey, setSpectatedPlayerKey] = useState<string | null>(null);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [trackWsConnected, setTrackWsConnected] = useState(false);
  const [beingWatched, setBeingWatched] = useState(false);
  const [backendOnline, setBackendOnline] = useState<boolean>(() => !isBackendUnavailableMode());
  const [localPreviewPlayer, setLocalPreviewPlayer] = useState<LivePlayerTelemetry | null>(null);
  const [topBarPanelOpen, setTopBarPanelOpen] = useState(false);
  const [socialOpen, setSocialOpen] = useState(false);
  const [socialInitialTab, setSocialInitialTab] = useState<SocialTab>('chat');
  const [liveSocialTick, setLiveSocialTick] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setLiveSocialTick((prev) => prev + 1);
    }, 7000);
    return () => window.clearInterval(timer);
  }, []);

  const [dailyOpen, setDailyOpen] = useState(false);
  const [dailyBusy, setDailyBusy] = useState(false);
  const [dailyError, setDailyError] = useState('');
  const [dailyLastClaim, setDailyLastClaim] = useState<DailyLoginClaimResult | null>(null);
  const dailyAutoShownForRef = useRef<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const dirtySaveRef = useRef(false);
  const pvpClientRef = useRef<PvpRealtimeClient | null>(null);
  const trackClientRef = useRef<PlayerTrackingRealtimeClient | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    let engine: KnifeArenaEngine | null = null;
    try {
      engine = new KnifeArenaEngine(el, (snap) => {
        setHud(snap);
      });
      engineRef.current = engine;
      setWebglError(null);
    } catch (err) {
      setWebglError(
        err instanceof Error
          ? err.message
          : 'WebGL context could not be initialized. Please reload the page.'
      );
    }
    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
  }, []);

  const flushPendingSave = async () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (!dirtySaveRef.current || !guestAccount || isBanned) return;
    const eng = engineRef.current;
    if (!eng) return;
    dirtySaveRef.current = false;
    try {
      await syncAccountSave(eng.cloneSaveSnapshot(), false);
    } catch (err) {
      if (err instanceof ApiRequestError && err.banned) {
        setIsBanned(true);
        setBanReason(err.banReason || err.message);
        setTrackerOpen(false);
        setSpectatedPlayerKey(null);
        return;
      }
      dirtySaveRef.current = true;
    }
  };

  const applyAuthenticatedSession = (session: GuestAuthSession) => {
    setGuestAccount(session.account);
    setInitialAccessState(session.access);
    setAuthReady(true);
    setIsBanned(session.access.isBanned);
    setBanReason(session.access.banReason);
    setRoomsMessage('');
    const eng = engineRef.current;
    if (eng) {
      eng.setAccountScope(session.account.usernameKey, session.save);
      eng.setAdminAccess(
        session.access.isAdmin,
        session.access.isSuperAdmin,
        session.access.permissions,
        session.access.role,
        session.access.isBanned
      );
    }
  };

  // Restore existing guest session on boot
  useEffect(() => {
    let cancelled = false;
    fetchCurrentSession()
      .then((session) => {
        if (cancelled) return;
        if (session) {
          applyAuthenticatedSession(session);
        } else {
          setGuestAccount(null);
          setAuthReady(true);
          engineRef.current?.setAccountScope(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setGuestAccount(null);
          setAuthReady(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Wire debounced server save sync whenever the engine saves progress
  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (!guestAccount || isBanned) {
      eng.setSaveSyncHandler(undefined);
      return;
    }
    eng.setSaveSyncHandler((nextSave) => {
      dirtySaveRef.current = true;
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
      saveTimerRef.current = window.setTimeout(async () => {
        saveTimerRef.current = null;
        dirtySaveRef.current = false;
        try {
          await syncAccountSave(nextSave);
        } catch {
          dirtySaveRef.current = true;
        }
      }, 1200);
    });

    const handlePageHide = () => {
      if (!dirtySaveRef.current || !engineRef.current) return;
      dirtySaveRef.current = false;
      syncAccountSave(engineRef.current.cloneSaveSnapshot(), true).catch(() => {});
    };
    window.addEventListener('pagehide', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      eng.setSaveSyncHandler(undefined);
    };
  }, [guestAccount, isBanned]);

  // Poll/sync live staff role & ban status for signed-in guest account
  useEffect(() => {
    if (!guestAccount) {
      setIsBanned(false);
      setBanReason('');
      setAdminGrants([]);
      setBansList([]);
      engineRef.current?.setAdminAccess(false, false, [], 'none', false);
      return;
    }
    const fallbackAccess = initialAccessState ?? buildOfflineAccess(guestAccount.isOwner, guestAccount.usernameKey);
    const unsubAccess = subscribeMyAccess(guestAccount, async (access) => {
      setIsBanned(access.isBanned);
      setBanReason(access.banReason);
      engineRef.current?.setAdminAccess(
        access.isAdmin,
        access.isSuperAdmin,
        access.permissions,
        access.role,
        access.isBanned
      );
      if (access.isBanned) {
        setActiveRoom(null);
        setMyMemberStatus(null);
        setRoomMembers([]);
        setRoomsOpen(false);
        engineRef.current?.syncRemotePlayers([], null);
      }
      if (access.isSuperAdmin || access.isCoOwner) {
        try {
          const [grants, bans, accounts] = await Promise.all([
            listAdminGrants(),
            listBans(),
            listRegisteredAccounts(),
          ]);
          setAdminGrants(grants);
          setBansList(bans);
          setRegisteredAccounts(accounts);
        } catch {
          setAdminGrants([]);
          setBansList([]);
          setRegisteredAccounts([]);
        }
      } else {
        setAdminGrants([]);
        setBansList([]);
        setRegisteredAccounts([]);
      }
    }, fallbackAccess);
    return () => {
      unsubAccess();
    };
  }, [guestAccount, initialAccessState]);

  // Flush offline queued saves whenever the browser comes back online
  useEffect(() => {
    const myKey = guestAccount?.usernameKey ?? null;
    if (myKey && typeof navigator !== 'undefined' && navigator.onLine) {
      void flushOfflineSaveQueue(myKey);
    }
    const handleOnline = () => {
      void flushOfflineSaveQueue(myKey);
    };
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [guestAccount?.usernameKey]);

  // Wire WebSocket 10-minute PvP multiplayer client to the 3D engine
  useEffect(() => {
    const eng = engineRef.current;
    const myUid = guestAccount?.usernameKey ?? null;
    if (!eng || !myUid || isBanned) {
      pvpClientRef.current?.disconnect();
      pvpClientRef.current = null;
      setPvpConnected(false);
      eng?.setPvpHandlers({});
      return;
    }

    const client = new PvpRealtimeClient({
      onMatchState: (state) => {
        engineRef.current?.applyPvpMatchState(state, myUid);
      },
      onRemoteThrow: (evt) => {
        engineRef.current?.spawnRemoteKnifeVisual(evt);
      },
      onKilled: (evt) => {
        engineRef.current?.handlePvpKillEvent(evt, myUid);
      },
      onConnectionChange: (connected) => {
        setPvpConnected(connected);
      },
    });
    pvpClientRef.current = client;

    eng.setPvpHandlers({
      onJoin: (roomCode, characterName, knifeLabel) => {
        client.connect(roomCode, characterName, knifeLabel);
      },
      onLeave: () => {
        client.disconnect();
        setPvpConnected(false);
      },
      onThrow: (origin, dir, knifeType, knifeSkin) => {
        client.sendThrow({ origin, dir, knifeType, knifeSkin });
      },
      onHit: (targetUid, damage) => {
        client.sendHit(targetUid, damage);
      },
      onRematch: () => {
        client.sendRematch();
      },
    });

    return () => {
      client.disconnect();
      if (pvpClientRef.current === client) {
        pvpClientRef.current = null;
      }
      setPvpConnected(false);
      eng.setPvpHandlers({});
    };
  }, [guestAccount?.usernameKey, isBanned]);

  // Stream player movement at ~15Hz while inside a live 10m PvP arena match
  const inPvpActive = Boolean(
    guestAccount && !isBanned && hud?.gameMode === 'pvp' && !hud.pvpMatchEnded
  );
  useEffect(() => {
    if (!inPvpActive) return;
    const timer = window.setInterval(() => {
      const eng = engineRef.current;
      const client = pvpClientRef.current;
      if (!eng || !client) return;
      const pres = eng.getLocalPresence();
      client.sendMove({
        x: pres.x,
        y: pres.y,
        z: pres.z,
        yaw: pres.yaw,
        characterName: pres.characterName,
        knifeLabel: pres.knifeLabel,
      });
    }, 300);
    return () => window.clearInterval(timer);
  }, [inPvpActive]);

  // Inform game engine when Guest Gate, Rooms modal, Daily Login, Live Tracker, Social Hub, or ban overlay is open
  useEffect(() => {
    engineRef.current?.setExternalModalOpen(
      !guestAccount || roomsOpen || isBanned || trackerOpen || dailyOpen || topBarPanelOpen || socialOpen || Boolean(spectatedPlayerKey)
    );
  }, [guestAccount, roomsOpen, isBanned, trackerOpen, dailyOpen, topBarPanelOpen, socialOpen, spectatedPlayerKey]);

  // Auto-open Daily Login Bonus once per signed-in account when today's reward is claimable
  useEffect(() => {
    if (!guestAccount || isBanned || !hud) return;
    if (dailyAutoShownForRef.current === guestAccount.usernameKey) return;
    if (hud.dailyLoginClaimable) {
      dailyAutoShownForRef.current = guestAccount.usernameKey;
      setDailyError('');
      setDailyLastClaim(null);
      setDailyOpen(true);
    }
  }, [guestAccount, isBanned, hud?.dailyLoginClaimable]);

  const handleClaimDailyLogin = async (): Promise<DailyLoginClaimResult | null> => {
    if (dailyBusy) return null;
    setDailyBusy(true);
    setDailyError('');
    try {
      if (!backendOnline) {
        const offlineClaim = engineRef.current?.claimOfflineDailyLogin() ?? null;
        if (offlineClaim) {
          setDailyLastClaim(offlineClaim);
          return offlineClaim;
        }
        setDailyError("Already claimed today's bonus! Come back tomorrow (UTC).");
        return null;
      }
      const res = await claimDailyLoginBonus();
      engineRef.current?.applyServerSave(res.save);
      engineRef.current?.playDailyClaimFx(res.claim);
      if (res.offlineOnly) {
        setDailyError('Saved on this device only — reconnect to the live server to sync your streak across devices.');
      }
      setDailyLastClaim(res.claim);
      return res.claim;
    } catch (err) {
      setDailyError(err instanceof Error ? err.message : 'Could not claim daily login bonus.');
      return null;
    } finally {
      setDailyBusy(false);
    }
  };

  const handleBuyNextDailyLogin = async (): Promise<DailyLoginClaimResult | null> => {
    if (dailyBusy) return null;
    setDailyBusy(true);
    setDailyError('');
    try {
      const res = await buyNextDayLoginReward();
      engineRef.current?.applyServerSave(res.save);
      engineRef.current?.playDailyClaimFx(res.claim);
      setDailyLastClaim(res.claim);
      return res.claim;
    } catch (err) {
      setDailyError(err instanceof Error ? err.message : 'Could not buy next daily reward.');
      return null;
    } finally {
      setDailyBusy(false);
    }
  };

  // Global [V] shortcut for Owner / Co-Owner / Admin to open Live Player Tracker & Vision
  useEffect(() => {
    const canTrack = Boolean(
      guestAccount && !isBanned && (hud?.isSuperAdmin || hud?.isCoOwner || hud?.adminRole === 'admin')
    );
    if (!canTrack) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'KeyV' || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }
      e.preventDefault();
      setTrackerOpen((prev) => {
        const next = !prev;
        if (!next) setSpectatedPlayerKey(null);
        return next;
      });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [guestAccount, isBanned, hud?.isSuperAdmin, hud?.isCoOwner, hud?.adminRole]);

  // Keep backendOnline status reactive so Live Viewer auto-recovers from transient disconnects
  useEffect(() => {
    if (!guestAccount || isBanned) return;
    let cancelled = false;
    const check = async () => {
      const ok = await probeBackendHealth();
      if (!cancelled) {
        setBackendOnline(ok);
      }
    };
    void check();
    const timer = window.setInterval(() => {
      if (!backendOnline || trackerOpen) {
        void check();
      }
    }, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [guestAccount, isBanned, backendOnline, trackerOpen]);

  // Connect real-time /ws/track WebSocket for presence, anti-cheat & live POV streaming
  useEffect(() => {
    if (!guestAccount || isBanned || !backendOnline) {
      trackClientRef.current?.disconnect();
      trackClientRef.current = null;
      setTrackWsConnected(false);
      setBeingWatched(false);
      engineRef.current?.setVisionHighRate(false);
      return;
    }

    const client = new PlayerTrackingRealtimeClient({
      onConnectionChange: (connected) => {
        setTrackWsConnected(connected);
      },
      onWatchState: (active) => {
        setBeingWatched(active);
        engineRef.current?.setVisionHighRate(active);
      },
      onPlayersSnapshot: (data) => {
        setLivePlayersList(data.players);
        setAntiCheatRecords(data.antiCheatRecords);
      },
      onPlayerUpdate: (updated) => {
        setLivePlayersList((prev) => {
          const idx = prev.findIndex((p) => p.usernameKey === updated.usernameKey);
          if (idx === -1) return [updated, ...prev];
          const copy = prev.slice();
          copy[idx] = updated;
          return copy;
        });
      },
      onAccessUpdate: (access) => {
        setIsBanned(access.isBanned);
        setBanReason(access.banReason);
        engineRef.current?.setAdminAccess(
          access.isAdmin,
          access.isSuperAdmin,
          access.permissions,
          access.role,
          access.isBanned
        );
        if (access.isBanned) {
          setActiveRoom(null);
          setMyMemberStatus(null);
          setRoomMembers([]);
          setRoomsOpen(false);
          setTrackerOpen(false);
          setSpectatedPlayerKey(null);
          engineRef.current?.syncRemotePlayers([], null);
        }
        if (access.isSuperAdmin || access.isCoOwner) {
          void Promise.all([listAdminGrants(), listBans()])
            .then(([grants, bans]) => {
              setAdminGrants(grants);
              setBansList(bans);
            })
            .catch(() => {});
        } else {
          setAdminGrants([]);
          setBansList([]);
        }
        if (!access.isSuperAdmin && !access.isCoOwner && access.role !== 'admin') {
          setTrackerOpen(false);
          setSpectatedPlayerKey(null);
        }
      },
      onBanned: (reason) => {
        setIsBanned(true);
        if (reason) setBanReason(reason);
        setTrackerOpen(false);
        setSpectatedPlayerKey(null);
      },
    });
    trackClientRef.current = client;
    client.connect();

    return () => {
      client.disconnect();
      if (trackClientRef.current === client) {
        trackClientRef.current = null;
      }
      setTrackWsConnected(false);
      setBeingWatched(false);
      engineRef.current?.setVisionHighRate(false);
    };
  }, [guestAccount, isBanned, backendOnline]);

  // Send periodic telemetry + live first-person vision frame & anti-cheat heartbeat
  // Streams at ~4.5 FPS via WebSocket when an Owner/Co-Owner is watching this player
  useEffect(() => {
    if (!guestAccount || isBanned) return;
    let cancelled = false;
    const isLocalMode = !backendOnline;
    const pushTelemetry = async () => {
      const eng = engineRef.current;
      if (!eng || cancelled) return;
      const snap = eng.getTelemetrySnapshot();
      if (isLocalMode) {
        const localRole: LivePlayerTelemetry['role'] = hud?.isSuperAdmin
          ? 'owner'
          : hud?.isCoOwner
            ? 'co_owner'
            : hud?.adminRole === 'admin'
              ? 'admin'
              : hud?.adminRole === 'helper'
                ? 'helper'
                : snap.platinumEmperor
                  ? 'emperor'
                  : 'player';
        setLocalPreviewPlayer({
          usernameKey: guestAccount.usernameKey,
          username: guestAccount.username,
          role: localRole,
          mode: snap.mode,
          status: snap.status,
          roomCode: snap.roomCode,
          wave: snap.wave,
          health: snap.health,
          armorHp: snap.armorHp,
          armorMax: snap.armorMax,
          coins: snap.coins,
          skillLevel: snap.skillLevel,
          equippedKnife: snap.equippedKnife,
          equippedAbility: snap.equippedAbility,
          abilityEvoName: snap.abilityEvoName,
          x: snap.x,
          y: snap.y,
          z: snap.z,
          yaw: snap.yaw,
          pitch: snap.pitch,
          kills: snap.kills,
          platinumEmperor: snap.platinumEmperor,
          frameDataUrl: snap.frameDataUrl,
          streamingVision: trackerOpen,
          strikes: 0,
          lastFlag: '',
          updatedAt: Date.now(),
        });
        return;
      }
      const wsSent = trackClientRef.current?.sendHeartbeat(snap) ?? false;
      if (wsSent) return;
      try {
        const res = await sendPlayerHeartbeat(snap);
        if (!cancelled && res?.banned) {
          setIsBanned(true);
        }
      } catch {
        // Transient network error — retry on next interval
      }
    };
    if (isLocalMode && trackerOpen) {
      engSetHighRate(true);
    } else if (isLocalMode) {
      engSetHighRate(false);
    }
    function engSetHighRate(on: boolean) {
      engineRef.current?.setVisionHighRate(on);
    }
    void pushTelemetry();
    const intervalMs = beingWatched || (isLocalMode && trackerOpen) ? 1500 : 4000;
    const timer = window.setInterval(() => {
      void pushTelemetry();
    }, intervalMs);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [guestAccount, isBanned, backendOnline, beingWatched, trackerOpen, hud?.isSuperAdmin, hud?.isCoOwner, hud?.adminRole]);

  // Subscribe to real-time player roster & active target POV stream for Owner / Co-Owner / Admin
  const defaultWatchKey =
    livePlayersList.find((p) => guestAccount && p.usernameKey !== guestAccount.usernameKey && (p.mode !== 'lobby' || p.status === 'playing'))?.usernameKey ??
    livePlayersList.find((p) => guestAccount && p.usernameKey !== guestAccount.usernameKey)?.usernameKey ??
    livePlayersList[0]?.usernameKey ??
    null;
  const effectiveWatchTarget = spectatedPlayerKey ?? (trackerOpen ? defaultWatchKey : null);
  useEffect(() => {
    const canViewVision = Boolean(
      hud?.isSuperAdmin || hud?.isCoOwner || hud?.adminRole === 'admin'
    );
    const activeWatch = Boolean(
      guestAccount &&
        !isBanned &&
        canViewVision &&
        backendOnline &&
        (hud?.adminOpen || trackerOpen || spectatedPlayerKey)
    );
    trackClientRef.current?.setSubscription(activeWatch, activeWatch ? effectiveWatchTarget : null);
    if (!activeWatch) return;

    let cancelled = false;
    const refreshLivePlayers = async () => {
      try {
        const res = await fetchAdminLivePlayers();
        if (cancelled) return;
        setLivePlayersList(res.players);
        setAntiCheatRecords(res.antiCheatRecords);
      } catch {
        // Non-fatal polling retry
      }
    };
    void refreshLivePlayers();
    // Poll HTTP only as fallback when WebSocket stream is disconnected
    const timer = !trackWsConnected
      ? window.setInterval(() => {
          void refreshLivePlayers();
        }, 1200)
      : null;
    return () => {
      cancelled = true;
      if (timer !== null) window.clearInterval(timer);
    };
  }, [
    guestAccount,
    isBanned,
    hud?.isSuperAdmin,
    hud?.isCoOwner,
    hud?.adminRole,
    hud?.adminOpen,
    backendOnline,
    trackerOpen,
    spectatedPlayerKey,
    effectiveWatchTarget,
    trackWsConnected,
  ]);

  // Live subscribe to active multiplayer room metadata and members
  const activeRoomCode = activeRoom?.roomCode ?? null;
  const authUid = guestAccount?.usernameKey ?? null;
  const canModRoomsNow = Boolean(
    hud?.isSuperAdmin || hud?.adminPermissions.includes('moderateRooms')
  );
  useEffect(() => {
    if (!authReady || !authUid || !activeRoomCode || isBanned) {
      engineRef.current?.syncRemotePlayers([], null);
      return;
    }
    const unsubRoom = subscribeRoomState(activeRoomCode, (r, list) => {
      if (!r || r.status === 'closed') {
        setActiveRoom(null);
        setMyMemberStatus(null);
        setRoomMembers([]);
        setRoomsMessage('The room was closed by the host.');
        engineRef.current?.syncRemotePlayers([], null);
        return;
      }
      setActiveRoom(r);
      setRoomMembers(list);
      const me = list.find((m) => m.uid === authUid);
      if (me) setMyMemberStatus(me.status);
      engineRef.current?.syncRemotePlayers(list, authUid);
    });
    return () => {
      unsubRoom();
    };
  }, [authReady, authUid, activeRoomCode, isBanned]);

  // Push local player position/animation telemetry ~700ms while approved inside a room
  useEffect(() => {
    if (!guestAccount || !activeRoomCode || myMemberStatus !== 'approved') return;
    const displayName = guestAccount.username;
    const interval = window.setInterval(() => {
      const eng = engineRef.current;
      if (!eng) return;
      const p = eng.getLocalPresence();
      pushMyPresence(activeRoomCode, {
        displayName,
        ...p,
      });
    }, 700);
    return () => window.clearInterval(interval);
  }, [guestAccount, activeRoomCode, myMemberStatus]);

  const handleSignOut = async () => {
    await flushPendingSave();
    if (activeRoom) {
      try {
        await leaveRoom(activeRoom.roomCode);
      } catch {
        // Ignore cleanup failure
      }
      setActiveRoom(null);
      setRoomMembers([]);
      setMyMemberStatus(null);
    }
    await logoutGuestAccount();
    setGuestAccount(null);
    setInitialAccessState(null);
    setRoomsOpen(false);
    setIsBanned(false);
    setBanReason('');
    setAdminGrants([]);
    setBansList([]);
    setLivePlayersList([]);
    setAntiCheatRecords([]);
    setSpectatedPlayerKey(null);
    setTrackerOpen(false);
    setLocalPreviewPlayer(null);
    setBeingWatched(false);
    trackClientRef.current?.disconnect();
    trackClientRef.current = null;
    engineRef.current?.setVisionHighRate(false);
    engineRef.current?.setAccountScope(null);
    engineRef.current?.setAdminAccess(false, false, [], 'none', false);
  };

  const handleOpenRooms = async () => {
    setRoomsOpen(true);
    if (guestAccount && !activeRoom) {
      try {
        setWorldwideRooms(await listWorldwideRooms());
      } catch {
        // Non-fatal preview refresh
      }
    }
  };

  const handleRefreshWorldwide = async () => {
    setRoomsBusy(true);
    try {
      const list = await listWorldwideRooms();
      setWorldwideRooms(list);
      setRoomsMessage(`Loaded ${list.length} worldwide room${list.length === 1 ? '' : 's'}.`);
    } catch (err) {
      setRoomsMessage(err instanceof Error ? err.message : 'Could not load worldwide rooms.');
    } finally {
      setRoomsBusy(false);
    }
  };

  const handleCreateRoom = async (
    name: string,
    visibility: 'private' | 'worldwide',
    difficulty: DifficultyId
  ) => {
    const eng = engineRef.current;
    if (!guestAccount || !eng) return;
    const cost = visibility === 'worldwide' ? WORLDWIDE_ROOM_COST : PRIVATE_ROOM_COST;
    if (!eng.spendCoins(cost)) {
      setRoomsMessage(`Need ${cost.toLocaleString()} coins to create a ${visibility} room.`);
      return;
    }
    setRoomsBusy(true);
    try {
      const pres = eng.getLocalPresence();
      const created = await createMultiplayerRoom({
        name,
        visibility,
        difficulty,
        hostName: guestAccount.username,
        characterName: pres.characterName,
        knifeLabel: pres.knifeLabel,
      });
      setActiveRoom(created);
      setMyMemberStatus('approved');
      setRoomsMessage(
        visibility === 'private'
          ? `Private room created! Share code ${created.roomCode} with friends.`
          : `Worldwide room live! Approve players in the request list below.`
      );
    } catch (err) {
      eng.refundCoins(cost);
      setRoomsMessage(err instanceof Error ? err.message : 'Could not create room (coins refunded).');
    } finally {
      setRoomsBusy(false);
    }
  };

  const handleJoinRoom = async (code: string) => {
    const eng = engineRef.current;
    if (!guestAccount || !eng) return;
    setRoomsBusy(true);
    try {
      const pres = eng.getLocalPresence();
      const res = await joinRoomByCode({
        roomCode: code,
        displayName: guestAccount.username,
        characterName: pres.characterName,
        knifeLabel: pres.knifeLabel,
      });
      setActiveRoom(res.room);
      setMyMemberStatus(res.myStatus);
      setRoomsMessage(
        res.myStatus === 'approved'
          ? `Joined ${res.room.name} (${res.room.roomCode})!`
          : `Join request sent to ${res.room.hostName}. Waiting for approval...`
      );
    } catch (err) {
      setRoomsMessage(err instanceof Error ? err.message : 'Could not join room.');
    } finally {
      setRoomsBusy(false);
    }
  };

  const handleApproveMember = async (uid: string) => {
    if (!activeRoom) return;
    try {
      await setMemberStatus(activeRoom.roomCode, uid, 'approved');
    } catch (err) {
      setRoomsMessage(err instanceof Error ? err.message : 'Could not approve player.');
    }
  };

  const handleRejectOrKick = async (uid: string, action: 'rejected' | 'kicked') => {
    if (!activeRoom) return;
    try {
      await setMemberStatus(activeRoom.roomCode, uid, action);
    } catch (err) {
      setRoomsMessage(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleLeaveRoom = async () => {
    if (!activeRoom) return;
    setRoomsBusy(true);
    try {
      await leaveRoom(activeRoom.roomCode);
    } catch {
      // Ignore delete race
    } finally {
      setActiveRoom(null);
      setMyMemberStatus(null);
      setRoomMembers([]);
      engineRef.current?.syncRemotePlayers([], null);
      setRoomsBusy(false);
      setRoomsMessage('Left room.');
    }
  };

  const handleCloseRoom = async () => {
    if (!activeRoom) return;
    setRoomsBusy(true);
    try {
      await closeRoom(activeRoom.roomCode);
      setActiveRoom(null);
      setMyMemberStatus(null);
      setRoomMembers([]);
      engineRef.current?.syncRemotePlayers([], null);
      setRoomsMessage('Room closed.');
    } catch (err) {
      setRoomsMessage(err instanceof Error ? err.message : 'Could not close room.');
    } finally {
      setRoomsBusy(false);
    }
  };

  const toggleNewGrantPerm = (cmd: AdminCommand) => {
    setAdminGrantPerms((prev) =>
      prev.includes(cmd) ? prev.filter((c) => c !== cmd) : [...prev, cmd]
    );
  };

  const selectGrantRolePreset = (role: AdminRole) => {
    setAdminGrantRole(role);
    setAdminGrantPerms([...ADMIN_ROLE_PRESETS[role].permissions]);
  };

  const refreshAdminStaffData = async () => {
    try {
      const [grants, bans, accounts] = await Promise.all([
        listAdminGrants(),
        listBans(),
        listRegisteredAccounts(),
      ]);
      setAdminGrants(grants);
      setBansList(bans);
      setRegisteredAccounts(accounts);
    } catch {
      // Keep current state on transient error
    }
  };

  const handleGrantAdmin = async (rawName?: string, roleOverride?: AdminRole, permsOverride?: AdminCommand[]) => {
    try {
      const targetName = (rawName ?? adminGrantUsername).trim();
      const targetRole = roleOverride ?? adminGrantRole;
      const targetPerms = permsOverride ?? adminGrantPerms;
      if (!targetName) {
        setAdminManageMsg('Enter or click a player username to grant powers.');
        return;
      }
      if (targetPerms.length === 0) {
        setAdminManageMsg('Select at least one command to grant.');
        return;
      }
      const created = await grantAdminByUsername(targetName, targetPerms, targetRole);
      setAdminGrants((prev) => [
        ...prev.filter((g) => g.usernameKey !== created.usernameKey),
        created,
      ]);
      if (!rawName) {
        setAdminGrantUsername('');
        selectGrantRolePreset('helper');
      }
      const preset = ADMIN_ROLE_PRESETS[created.role];
      if (created.offlineOnly) {
        setAdminManageMsg(
          `Saved ${preset.label} (${preset.powerPct}%) for ${created.username} on THIS device only — open the live server app so powers apply to other players.`
        );
      } else if (created.accountExists === false) {
        setAdminManageMsg(
          `Pre-granted ${preset.label} (${preset.powerPct}%) for ${created.username} — no account with that exact username exists yet (activates when they register as ${created.username}).`
        );
      } else {
        setAdminManageMsg(
          `Granted ${preset.label} (${preset.powerPct}% · ${created.permissions.length} cmds) to ${created.username} — applied live!`
        );
      }
      if (!created.offlineOnly) void refreshAdminStaffData();
    } catch (err) {
      setAdminManageMsg(err instanceof Error ? err.message : 'Could not grant commands.');
    }
  };

  const handleToggleExistingPerm = async (grant: AdminGrantDoc, cmd: AdminCommand) => {
    if (!hud?.isSuperAdmin && grant.role === 'co_owner') {
      setAdminManageMsg('Only Owner can modify a Co-Owner.');
      return;
    }
    const nextPerms = grant.permissions.includes(cmd)
      ? grant.permissions.filter((c) => c !== cmd)
      : [...grant.permissions, cmd];
    try {
      const saved = await updateAdminPermissions(grant.usernameKey, nextPerms, grant.role);
      setAdminGrants((prev) =>
        prev.map((g) => (g.usernameKey === grant.usernameKey ? { ...g, permissions: saved } : g))
      );
      setAdminManageMsg(
        isBackendUnavailableMode()
          ? `Updated ${grant.username} on THIS device only (${saved.length} cmds).`
          : `Updated ${grant.username}: ${saved.length} command(s) allowed live.`
      );
    } catch (err) {
      setAdminManageMsg(err instanceof Error ? err.message : 'Could not update commands.');
    }
  };

  const handleChangeExistingRole = async (grant: AdminGrantDoc, nextRole: AdminRole) => {
    if (!hud?.isSuperAdmin && (nextRole === 'co_owner' || grant.role === 'co_owner')) {
      setAdminManageMsg('Only Owner can assign or edit Co-Owner (99%) access.');
      return;
    }
    try {
      const nextPerms = [...ADMIN_ROLE_PRESETS[nextRole].permissions];
      const saved = await updateAdminPermissions(grant.usernameKey, nextPerms, nextRole);
      setAdminGrants((prev) =>
        prev.map((g) =>
          g.usernameKey === grant.usernameKey ? { ...g, role: nextRole, permissions: saved } : g
        )
      );
      setAdminManageMsg(
        isBackendUnavailableMode()
          ? `Changed ${grant.username} to ${ADMIN_ROLE_PRESETS[nextRole].label} on THIS device only.`
          : `Changed ${grant.username} to ${ADMIN_ROLE_PRESETS[nextRole].label} (${ADMIN_ROLE_PRESETS[nextRole].powerPct}%) — applied live!`
      );
    } catch (err) {
      setAdminManageMsg(err instanceof Error ? err.message : 'Could not change role.');
    }
  };

  const handleRevokeAdmin = async (usernameKey: string, username: string, role?: AdminRole) => {
    if (!hud?.isSuperAdmin && role === 'co_owner') {
      setAdminManageMsg('Only Owner can remove a Co-Owner.');
      return;
    }
    try {
      await revokeAdminByKey(usernameKey);
      setAdminGrants((prev) => prev.filter((g) => g.usernameKey !== usernameKey));
      setAdminManageMsg(
        isBackendUnavailableMode()
          ? `Removed access from ${username} on THIS device only.`
          : `Removed admin command access from ${username} — applied live!`
      );
    } catch (err) {
      setAdminManageMsg(err instanceof Error ? err.message : 'Could not remove access.');
    }
  };

  const handleBanTarget = async (rawTarget?: string, rawReason?: string) => {
    const target = (rawTarget ?? banTargetInput).trim();
    const reason = (rawReason ?? banReasonInput).trim();
    if (!target) {
      setAdminManageMsg('Enter a guest username to ban.');
      return;
    }
    try {
      const entry = await banTargetId(target, reason);
      setBansList((prev) => [...prev.filter((b) => b.banKey !== entry.banKey), entry]);
      setAdminGrants((prev) => prev.filter((g) => g.usernameKey !== entry.banKey));
      setLivePlayersList((prev) => prev.filter((p) => p.usernameKey !== entry.banKey));
      if (!rawTarget) {
        setBanTargetInput('');
        setBanReasonInput('');
      }
      if (entry.offlineOnly) {
        setAdminManageMsg(
          `Saved ban for ${entry.targetValue} on THIS device only — open the live server app so bans kick other players.`
        );
      } else if (entry.accountExists === false) {
        setAdminManageMsg(
          `Blocked username ${entry.targetValue} — no account with that exact name exists yet (blocked if they try to register).`
        );
      } else {
        setAdminManageMsg(`Banned guest user ${entry.targetValue} — disconnected and blocked live!`);
      }
      if (!entry.offlineOnly) void refreshAdminStaffData();
    } catch (err) {
      setAdminManageMsg(err instanceof Error ? err.message : 'Could not ban user.');
    }
  };

  const handleUnban = async (banKey: string, value: string) => {
    try {
      await unbanByKey(banKey);
      setBansList((prev) => prev.filter((b) => b.banKey !== banKey));
      setAdminManageMsg(`Unbanned ${value}.`);
      void refreshAdminStaffData();
    } catch (err) {
      setAdminManageMsg(err instanceof Error ? err.message : 'Could not unban user.');
    }
  };

  const handleQuickBanFromRoom = async (targetUid: string, label: string) => {
    try {
      const entry = await banTargetId(targetUid, `Banned from room (${label})`);
      setBansList((prev) => [...prev.filter((b) => b.banKey !== entry.banKey), entry]);
      if (activeRoom) {
        try {
          await setMemberStatus(activeRoom.roomCode, targetUid, 'kicked');
        } catch {
          // Ignore kick race if already removed
        }
      }
      setRoomsMessage(`Banned guest user ${label} (${targetUid}).`);
    } catch (err) {
      setRoomsMessage(err instanceof Error ? err.message : 'Could not ban user.');
    }
  };

  const hasCmd = (cmd: AdminCommand): boolean =>
    Boolean(hud?.isSuperAdmin || hud?.adminPermissions.includes(cmd));

  const healthPct = hud ? Math.max(0, Math.min(100, (hud.health / hud.maxHealth) * 100)) : 100;
  const healthColor = healthPct > 50 ? '#22c55e' : healthPct > 25 ? '#f59e0b' : '#ef4444';
  const armorPct =
    hud && hud.armorMax > 0 ? Math.max(0, Math.min(100, (hud.armorHp / hud.armorMax) * 100)) : 0;
  const showPlayHud =
    hud &&
    guestAccount &&
    !isBanned &&
    !hud.menuOpen &&
    !hud.lockerOpen &&
    !hud.shopOpen &&
    !hud.guideOpen &&
    !hud.progressionOpen &&
    !hud.adminOpen &&
    !roomsOpen &&
    !dailyOpen &&
    !trackerOpen &&
    !topBarPanelOpen &&
    !spectatedPlayerKey;

  const isLocalTrackerPreview = !backendOnline;
  const trackerPlayers = isLocalTrackerPreview
    ? localPreviewPlayer
      ? [localPreviewPlayer]
      : []
    : livePlayersList;

  const equippedKnifeDef = hud ? KNIFE_TYPES[hud.save.equippedKnife.type] ?? KNIFE_TYPES[0] : KNIFE_TYPES[0];
  const currentKnifeDmg = hud ? applyPlayerDamageUpgrade(equippedKnifeDef.damage, hud.damageLevel) : equippedKnifeDef.damage;
  const nextKnifeDmg = hud ? applyPlayerDamageUpgrade(equippedKnifeDef.damage, hud.damageLevel + 1) : equippedKnifeDef.damage;
  const armorUpgradeCost = hud ? getArmorUpgradeCost(hud.armorLevel) : 0;
  const nextArmorMax = hud ? getArmorMax(hud.armorLevel + 1) : 100;
  const armorRepairCost = hud ? getArmorRepairCost(hud.armorHp, hud.armorMax) : 0;
  const damageUpgradeCost = hud ? getDamageUpgradeCost(hud.damageLevel) : 0;
  const gunUpgradeCost = hud ? getGunUpgradeCost(hud.gunLevel) : 0;
  const skillLevelUpgradeCost = hud ? getSkillLevelUpgradeCost(hud.skillLevel) : 500;
  const currentSkillEvoTier = hud ? getSkillEvolutionTier(hud.skillLevel) : 0;
  const equippedSkillEvo = hud && hud.equippedAbility
    ? getSkillEvolutionInfo(hud.equippedAbility, hud.skillLevel)
    : null;
  const currentGunDmg = hud ? getGunDamage(hud.gunLevel) : getGunDamage(1);
  const nextGunDmg = hud ? getGunDamage(hud.gunLevel + 1) : getGunDamage(2);
  const currentGunRate = hud ? (1 / getGunFireInterval(hud.gunLevel)).toFixed(1) : '1.4';
  const nextGunRate = hud ? (1 / getGunFireInterval(hud.gunLevel + 1)).toFixed(1) : '1.5';
  const currentGunRange = hud ? Math.round(getGunRange(hud.gunLevel)) : 22;

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#6b91bf]">
      {/* Isolated WebGL canvas mount */}
      <div ref={mountRef} className="fixed inset-0 z-0" />

      {/* Screen tint overlay for Asura cutscene / slow-mo / hit flash */}
      {hud && (
        <div
          className="fixed inset-0 z-10 pointer-events-none transition-colors duration-300"
          style={{ backgroundColor: hud.shadeColor }}
        />
      )}

      {/* Asura / Cinematic Banner */}
      {hud && hud.bannerText && (
        <div className="fixed inset-x-0 top-1/4 z-20 pointer-events-none flex justify-center px-4">
          <div className="font-display text-4xl sm:text-6xl font-bold tracking-wider text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] text-center">
            {hud.bannerText}
          </div>
        </div>
      )}

      {/* Minimal Top-Left Gameplay Telemetry */}
      {hud && guestAccount && !isBanned && (
        <div className="fixed top-2 left-2 sm:top-4 sm:left-4 z-20 pointer-events-none flex flex-col gap-0.5 sm:gap-1 max-w-[54vw] sm:max-w-none text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]">
          {hud.inWave ? (
            <>
              {hud.gameMode === 'pvp' ? (
                <>
                  <div className="font-display text-sm sm:text-xl font-bold tracking-wide leading-tight flex items-center gap-1.5 text-sky-300">
                    <Swords className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                    <span>PvP 10m · {hud.pvpRoomCode || 'PVP_ARENA'}</span>
                    <span
                      className={`ml-1 px-1.5 py-0.5 rounded text-[10px] font-mono-num border ${
                        pvpConnected
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                          : 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                      }`}
                    >
                      {pvpConnected ? 'LIVE' : 'CONNECTING'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-mono-num font-bold text-white">
                    <span className="px-2 py-0.5 rounded bg-slate-950/85 border border-sky-400/45 text-sky-200">
                      {String(Math.floor(Math.max(0, hud.pvpTimeLeft) / 60)).padStart(2, '0')}:
                      {String(Math.max(0, Math.floor(hud.pvpTimeLeft)) % 60).padStart(2, '0')}
                    </span>
                    <span className="text-emerald-300">K: {hud.pvpKills}</span>
                    <span className="text-rose-300">D: {hud.pvpDeaths}</span>
                    <span className="hidden sm:inline text-amber-300 font-normal text-xs">
                      · +450 coins/KO
                    </span>
                  </div>
                  {hud.pvpLeaderboard.length > 0 && (
                    <div className="mt-1 rounded-lg bg-slate-950/85 border border-sky-400/30 px-2.5 py-1.5 flex flex-col gap-0.5 max-w-[230px]">
                      <div className="text-[10px] uppercase tracking-wider font-bold text-sky-300">
                        Top Kills (Most Kills Wins)
                      </div>
                      {hud.pvpLeaderboard.slice(0, 4).map((row, idx) => (
                        <div
                          key={row.uid}
                          className={`flex items-center justify-between gap-2 text-[11px] font-mono-num ${
                            row.uid === guestAccount.usernameKey
                              ? 'text-amber-300 font-bold'
                              : 'text-slate-200'
                          }`}
                        >
                          <span className="truncate">
                            {idx + 1}. {row.displayName}
                          </span>
                          <span className="shrink-0">
                            {row.kills}K / {row.deaths}D
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : hud.gameMode === 'practice' ? (
                <>
                  <div className="font-display text-sm sm:text-xl font-bold tracking-wide leading-tight text-emerald-300">
                    Practice Zone · <span className="font-mono-num text-white">{hud.practiceStats.accuracy}%</span> Acc
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-0.5 text-[10px] sm:text-xs font-medium text-emerald-100 font-mono-num">
                    <span>{hud.practiceStats.hits}/{hud.practiceStats.shots} Hits</span>
                    <span className="text-rose-300">{hud.practiceStats.stabs} Stabs</span>
                    <span className="text-amber-300">{hud.practiceStats.chargedHits} 2× Power</span>
                    <span>
                      Dist: {hud.practiceStats.avgDistance !== null ? `${hud.practiceStats.avgDistance}m` : '—'}
                    </span>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.resetPracticeStats()}
                      className="pointer-events-auto px-1.5 py-0.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-300/40 text-emerald-200 text-[10px] font-bold cursor-pointer"
                    >
                      Reset
                    </button>
                  </div>
                </>
              ) : hud.gameMode === 'blitz' ? (
                <>
                  <div className="font-display text-sm sm:text-xl font-bold tracking-wide leading-tight text-fuchsia-300">
                    FFA Blitz · <span className="font-mono-num text-white">{hud.enemiesKilled}</span> KOs
                  </div>
                  <div className="text-[10px] sm:text-xs font-medium text-fuchsia-200 font-mono-num truncate">
                    {hud.botsLeft} rivals (anti-friendly-fire) · 1.5× coins
                  </div>
                </>
              ) : (
                <>
                  <div className="font-display text-sm sm:text-xl font-bold tracking-wide leading-tight">
                    {hud.gameMode === 'boss' ? 'Boss Rush ' : 'Wave '}
                    <span className="font-mono-num text-amber-300">{hud.waveNumber}</span>
                    <span className="mx-1.5 sm:mx-2 text-white/40">·</span>
                    <span className="font-mono-num text-amber-300">{hud.enemiesKilled}</span>/
                    <span className="font-mono-num">{hud.enemiesTarget}</span>
                    <span className="ml-1.5 sm:ml-2.5 text-xs sm:text-sm font-semibold text-red-300 font-mono-num">
                      Left: {hud.botsLeft}
                    </span>
                  </div>
                  <div className="text-[10px] sm:text-xs font-medium text-amber-200 font-mono-num truncate">
                    {hud.gameMode ? GAME_MODES[hud.gameMode].name : 'Wave'} · +{hud.waveKillReward.toLocaleString()} coins/kill
                  </div>
                </>
              )}
              <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-sm font-bold text-amber-300 font-mono-num">
                <Flame className="w-3.5 h-3.5 text-orange-400" />
                <span>Streak: {hud.duelStreak}</span>
                <span className="text-white/50 text-[10px] sm:text-xs font-normal">
                  (Best: {hud.save.bestDuelStreak ?? 0})
                </span>
              </div>
            </>
          ) : hud.nextWaveIn > 0 ? (
            <>
              <div className="font-display text-sm sm:text-xl font-bold tracking-wide leading-tight">
                Wave <span className="font-mono-num text-amber-300">{hud.waveNumber + 1}</span> in{' '}
                <span className="font-mono-num text-sky-300">{hud.nextWaveIn.toFixed(1)}s</span>
              </div>
              <div className="text-[10px] sm:text-xs font-medium text-amber-200">
                Upgrade Armor & Damage before the next wave
              </div>
            </>
          ) : (
            <div className="font-display text-sm sm:text-xl font-bold tracking-wide leading-tight">
              City Lobby
              <span className="hidden lg:inline ml-2.5 text-sm font-semibold text-amber-300">
                Press [P] to choose mode
              </span>
            </div>
          )}
          <div className="text-[11px] sm:text-sm font-medium text-slate-100 font-mono-num truncate">
            {hud.equippedAbility
              ? `${hud.skillEvolvedName || ABILITIES[hud.equippedAbility].name}${touchControlsOn ? '' : ' [F]'} (Lv.${hud.skillLevel}): ${
                  hud.abilityCooldown <= 0 ? 'Ready' : `${hud.abilityCooldown.toFixed(1)}s`
                } (${hud.abilityUsesLeft}/${hud.abilityMaxUses})`
              : `Skill${touchControlsOn ? '' : ' [F]'}: None (Lv.${hud.skillLevel})`}
            {hud.skillEvolutionTier > 0 && (
              <span className="ml-1.5 px-1.5 py-0.5 rounded bg-fuchsia-600/80 border border-fuchsia-300/60 text-[10px] font-bold text-white">
                {getSkillEvolutionTierLabel(hud.skillEvolutionTier)}
              </span>
            )}
            <span className="mx-1.5 sm:mx-2 text-white/40">·</span>
            <span>Dash{touchControlsOn ? '' : ' [Q]'}: {hud.dashCooldown <= 0 ? 'Ready' : `${hud.dashCooldown.toFixed(1)}s`}</span>
            <span className="hidden sm:inline">
              <span className="mx-2 text-white/40">·</span>
              2× Jump: {hud.doubleJumpCooldown <= 0 ? 'Ready' : `${hud.doubleJumpCooldown.toFixed(1)}s`}
              <span className="mx-2 text-white/40">·</span>
              Slide [C]: {hud.slideCooldown <= 0 ? 'Ready' : `${hud.slideCooldown.toFixed(1)}s`}
            </span>
          </div>
          {hud.activeBuffText && (
            <div className="mt-0.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-rose-950/85 border border-rose-400/60 text-[11px] sm:text-xs font-bold text-rose-200 font-mono-num w-fit">
              <Sparkles className="w-3.5 h-3.5 text-fuchsia-300 shrink-0" />
              <span>{hud.activeBuffText}</span>
            </div>
          )}
          <div className="hidden sm:flex items-center flex-wrap gap-x-2 text-xs font-medium text-sky-200 font-mono-num">
            <span>Armor Lv.{hud.armorLevel}</span>
            <span className="text-white/40">·</span>
            <span>Dmg Lv.{hud.damageLevel}</span>
            {(!hud.gameMode || hud.gameMode === 'wave') ? (
              <>
                <span className="text-white/40">·</span>
                <span>
                  Guns Lv.{hud.gunLevel}
                  {hud.battleActive && (
                    <span
                      className={`ml-1 ${
                        hud.gunsAlive < hud.gunsTotal
                          ? 'text-rose-300 font-semibold'
                          : 'text-emerald-300'
                      }`}
                    >
                      ({hud.gunsAlive}/{hud.gunsTotal} active)
                    </span>
                  )}
                </span>
              </>
            ) : (
              <>
                <span className="text-white/40">·</span>
                <span className="text-amber-300">Pure Blade Mode (No Turrets)</span>
              </>
            )}
            {hud.controllerConnected && (
              <>
                <span className="text-white/40">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-300 font-semibold">
                  <Gamepad2 className="w-3.5 h-3.5" />
                  Controller
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Top-Right Coins & Streamlined Utility Bar */}
      {hud && guestAccount && !isBanned && (
        <div className="fixed top-2 right-2 sm:top-4 sm:right-4 z-20 flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5 flex-wrap justify-end">
            <div className="px-2 py-1 sm:px-2.5 sm:py-1.5 rounded bg-slate-950/75 border border-white/15 text-amber-300 font-mono-num text-[11px] sm:text-sm font-semibold whitespace-nowrap shadow">
              {hud.coins.toLocaleString()} <span className="hidden sm:inline">coins</span>
            </div>

          <button
            type="button"
            onClick={() => engineRef.current?.openShop()}
            className="flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded bg-sky-600/90 hover:bg-sky-500 border border-sky-300/60 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shadow cursor-pointer"
            title="Open Upgrades & Repair Shop (U)"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Upgrades [U]</span>
          </button>

          <button
            type="button"
            data-testid="open-progression-btn"
            onClick={() => engineRef.current?.openProgression()}
            className="flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded bg-amber-500/95 hover:bg-amber-400 border border-amber-200/80 text-slate-950 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shadow cursor-pointer"
            title="Quests, 100 Titles & Badges [J]"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Quests [J]</span>
            {hud.claimableQuestCount > 0 && (
              <span className="rounded bg-emerald-600 px-1 py-0.5 text-[9px] font-extrabold text-white">
                {hud.claimableQuestCount}
              </span>
            )}
          </button>

          <button
            type="button"
            data-testid="open-daily-login-btn"
            onClick={() => {
              setDailyError('');
              setDailyOpen(true);
            }}
            className={`flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded border text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shadow cursor-pointer ${
              hud.dailyLoginClaimable
                ? 'bg-emerald-500/95 hover:bg-emerald-400 border-emerald-200 text-slate-950 animate-pulse'
                : 'bg-slate-950/80 hover:bg-slate-900 border-white/15 text-emerald-200'
            }`}
            title="Daily Login Bonus"
          >
            <Gift className="w-3.5 h-3.5" />
            <span>Daily</span>
            {hud.dailyLoginClaimable && (
              <span className="w-2 h-2 rounded-full bg-amber-200 animate-ping" />
            )}
          </button>

          <button
            type="button"
            data-testid="open-social-hub-btn"
            onClick={() => {
              setSocialInitialTab('chat');
              setSocialOpen(true);
            }}
            className="flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded bg-cyan-600/95 hover:bg-cyan-500 border border-cyan-300/80 text-slate-950 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shadow cursor-pointer"
            title="Social Hub: Chat, Friends, Trade & Leaderboard"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Social</span>
          </button>

          <button
            type="button"
            data-testid="open-top-menu-panel-btn"
            onClick={() => setTopBarPanelOpen(true)}
            className="flex items-center gap-1 px-2.5 py-1 sm:px-3 sm:py-1.5 rounded bg-slate-900 hover:bg-slate-800 border border-white/25 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shadow cursor-pointer"
            title="More Options & Menu"
          >
            <Sliders className="w-3.5 h-3.5 text-cyan-300" />
            <span>More</span>
          </button>
          </div>

          {(hud.battleActive || hud.inWave || hud.inDuelRoom || hud.gameMode !== null) && (
            <button
              type="button"
              data-testid="leave-mode-btn"
              onClick={() => engineRef.current?.leaveToLobby()}
              className="flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-lg bg-rose-600 hover:bg-rose-500 border-2 border-rose-300/80 text-white text-xs sm:text-sm font-extrabold tracking-wide transition-colors whitespace-nowrap shadow-lg cursor-pointer"
              title="Stop current game and return to spawn lobby (L)"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              <span>
                Leave{' '}
                {hud.gameMode === 'pvp'
                  ? '1v1 Duel'
                  : hud.gameMode === 'blitz'
                    ? 'Blitz'
                    : hud.gameMode === 'boss'
                      ? 'Boss Rush'
                      : hud.gameMode === 'practice'
                        ? 'Practice'
                        : 'Wave'}{' '}
                [L]
              </span>
            </button>
          )}
        </div>
      )}

      {/* Sliding More Options Panel / Modal */}
      {topBarPanelOpen && guestAccount && !isBanned && hud && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-3 sm:p-4"
          data-testid="top-bar-menu-panel"
        >
          <div className="w-full max-w-lg rounded-2xl bg-slate-950/98 border border-white/20 p-5 text-white shadow-2xl flex flex-col gap-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div>
                <h3 className="font-display text-lg font-bold text-white">More Options &amp; Menu</h3>
                <p className="text-xs text-slate-400">
                  Signed in as <span className="text-emerald-300 font-semibold">{guestAccount.username}</span>
                  {guestAccount.isOwner ? ' · Owner' : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTopBarPanelOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(hud.battleActive || hud.inWave || hud.inDuelRoom || hud.gameMode !== null) && (
                <button
                  type="button"
                  data-testid="more-leave-lobby-btn"
                  onClick={() => {
                    setTopBarPanelOpen(false);
                    engineRef.current?.leaveToLobby();
                  }}
                  className="sm:col-span-2 flex items-center gap-2.5 p-3 rounded-xl bg-rose-600/90 hover:bg-rose-500 border border-rose-300/70 text-left text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <div>
                    <div>Leave Mode &amp; Return to Lobby [L]</div>
                    <div className="text-[10px] font-normal text-rose-100">
                      Stops the current match immediately and takes you back to spawn
                    </div>
                  </div>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setTopBarPanelOpen(false);
                  setLockerInitialTab('chests');
                  engineRef.current?.openLocker();
                }}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left text-xs font-bold text-white transition-colors cursor-pointer"
              >
                <Package className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <div>Locker &amp; Crates</div>
                  <div className="text-[10px] font-normal text-slate-400">
                    {hud.save.crates.length} crate(s) in stock
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTopBarPanelOpen(false);
                  setSocialInitialTab('chat');
                  setSocialOpen(true);
                }}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-left text-xs font-bold text-cyan-200 transition-colors cursor-pointer"
              >
                <MessageSquare className="w-4 h-4 text-cyan-300 shrink-0" />
                <div>
                  <div>Social Hub (Chat &amp; Trade)</div>
                  <div className="text-[10px] font-normal text-slate-400">
                    Leaderboard, DMs &amp; item trading
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTopBarPanelOpen(false);
                  handleOpenRooms();
                }}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left text-xs font-bold text-white transition-colors cursor-pointer"
              >
                <Users className="w-4 h-4 text-indigo-400 shrink-0" />
                <div>
                  <div>Multiplayer Rooms</div>
                  <div className="text-[10px] font-normal text-slate-400">
                    {activeRoom ? `Room ${activeRoom.roomCode}` : 'Browse rooms'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTopBarPanelOpen(false);
                  engineRef.current?.openGuide();
                }}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left text-xs font-bold text-white transition-colors cursor-pointer"
              >
                <HelpCircle className="w-4 h-4 text-cyan-400 shrink-0" />
                <div>
                  <div>Guide Ben [B]</div>
                  <div className="text-[10px] font-normal text-slate-400">Controls &amp; tips help</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTopBarPanelOpen(false);
                  setTouchControlsOn((prev) => !prev);
                }}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left text-xs font-bold text-white transition-colors cursor-pointer"
              >
                <Gamepad2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <div>Touch Controls</div>
                  <div className="text-[10px] font-normal text-slate-400">
                    {touchControlsOn ? 'Currently Enabled' : 'Currently Hidden'}
                  </div>
                </div>
              </button>

              {hud.adminAuthorized && (hud.isSuperAdmin || hud.isCoOwner || hud.adminRole === 'admin') && (
                <button
                  type="button"
                  onClick={() => {
                    setTopBarPanelOpen(false);
                    setTrackerOpen(true);
                  }}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 text-left text-xs font-bold text-emerald-200 transition-colors cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-emerald-300 shrink-0" />
                  <div>
                    <div>Live Tracker &amp; Vision [V]</div>
                    <div className="text-[10px] font-normal text-slate-400">
                      {trackerPlayers.length} online player(s)
                    </div>
                  </div>
                </button>
              )}

              {hud.adminAuthorized && (
                <button
                  type="button"
                  onClick={() => {
                    setTopBarPanelOpen(false);
                    engineRef.current?.openAdmin();
                  }}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-violet-500/40 text-left text-xs font-bold text-violet-200 transition-colors cursor-pointer"
                >
                  <ShieldAlert className="w-4 h-4 text-violet-300 shrink-0" />
                  <div>
                    <div>
                      {hud.isSuperAdmin ? 'Owner Panel' : hud.isCoOwner ? 'Co-Owner Panel' : 'Admin Panel'} [G]
                    </div>
                    <div className="text-[10px] font-normal text-slate-400">Staff controls &amp; grants</div>
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setTopBarPanelOpen(false);
                  engineRef.current?.toggleMute();
                }}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-left text-xs font-bold text-white transition-colors cursor-pointer"
              >
                {hud.muted ? <VolumeX className="w-4 h-4 text-rose-400 shrink-0" /> : <Volume2 className="w-4 h-4 text-sky-400 shrink-0" />}
                <div>
                  <div>Audio Mute</div>
                  <div className="text-[10px] font-normal text-slate-400">
                    {hud.muted ? 'Muted' : 'Unmuted'}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setTopBarPanelOpen(false);
                  handleSignOut();
                }}
                className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-rose-500/30 text-left text-xs font-bold text-rose-200 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 text-rose-400 shrink-0" />
                <div>
                  <div>Switch Account</div>
                  <div className="text-[10px] font-normal text-slate-400">Sign out of {guestAccount.username}</div>
                </div>
              </button>
            </div>

            <div className="pt-3 border-t border-white/10 flex justify-end">
              <button
                type="button"
                onClick={() => setTopBarPanelOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
              >
                Close Menu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Center Crosshair + Hitmarker + Stab / Hold Power Charge Gauge */}
      {showPlayHud && (
        <div className="fixed inset-0 z-10 pointer-events-none flex items-center justify-center">
          <div className="relative flex flex-col items-center justify-center">
            <div className="relative flex items-center justify-center">
              <span
                className={`text-2xl font-light leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] transition-colors ${
                  hud.inStabRange
                    ? 'text-rose-400 font-bold'
                    : hud.attackCharging && hud.attackCharge >= 0.99
                      ? 'text-amber-300 font-bold'
                      : 'text-white/90'
                }`}
              >
                +
              </span>
              {hud.hitMarker > 0.08 && (
                <span
                  className="absolute text-amber-300 text-3xl font-bold leading-none"
                  style={{ opacity: hud.hitMarker }}
                >
                  ×
                </span>
              )}
            </div>

            {hud.hitLabel && hud.hitLabelTimer > 0 && (
              <div
                className={`absolute -top-9 whitespace-nowrap px-2 py-0.5 rounded text-xs font-extrabold tracking-wide drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] ${
                  hud.hitLabel.includes('2×')
                    ? 'text-amber-300 bg-amber-950/60 border border-amber-300/60'
                    : hud.hitLabel.includes('STAB')
                      ? 'text-rose-300 bg-rose-950/60 border border-rose-300/60'
                      : 'text-white'
                }`}
              >
                {hud.hitLabel}
              </div>
            )}

            {hud.inStabRange && (
              <div className="absolute top-6 whitespace-nowrap px-1.5 py-0.5 rounded bg-rose-600/85 border border-rose-200/80 text-[10px] font-extrabold text-white tracking-wider shadow">
                STAB{hud.targetDistance !== null ? ` · ${hud.targetDistance}m` : ''}
              </div>
            )}

            {(hud.attackCharging || hud.attackCharge > 0.02) && (
              <div
                className={`absolute ${hud.inStabRange ? 'top-12' : 'top-7'} w-28 flex flex-col items-center gap-0.5`}
              >
                <div className="w-full h-2 rounded-full bg-slate-950/80 border border-white/30 overflow-hidden shadow">
                  <div
                    className={`h-full transition-all duration-75 ${
                      hud.attackCharge >= 0.99
                        ? 'bg-gradient-to-r from-amber-300 to-yellow-400'
                        : 'bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400'
                    }`}
                    style={{ width: `${Math.round(hud.attackCharge * 100)}%` }}
                  />
                </div>
                <span
                  className={`text-[10px] font-extrabold font-mono-num drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
                    hud.attackCharge >= 0.99 ? 'text-amber-300' : 'text-white'
                  }`}
                >
                  {hud.attackCharge >= 0.99
                    ? 'POWER 100% · 2× DMG'
                    : `POWER ${Math.round(hud.attackCharge * 100)}% (${(1 + hud.attackCharge).toFixed(1)}×)`}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Friendly fallback if WebGL is temporarily blocked by the browser */}
      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6 text-center text-white">
          <div className="max-w-md rounded-xl border border-white/15 bg-slate-900 p-6 shadow-2xl">
            <h1 className="font-display text-2xl font-bold text-amber-300 mb-2">
              3D Graphics Unavailable
            </h1>
            <p className="text-sm text-slate-300 mb-4">
              Your browser temporarily paused 3D rendering for this tab. Reload the page to restart Blade Arena 3D.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer transition-colors"
            >
              Reload Game
            </button>
          </div>
        </div>
      )}

      {/* Top-Center Enemy Warning Banner, Status & Crate Drop Toast */}
      {hud && (hud.warningText || hud.statusText || hud.toastText) && (
        <div className="fixed top-20 inset-x-0 z-20 pointer-events-none flex flex-col items-center gap-2 px-4">
          {hud.warningText && (
            <div className="max-w-3xl px-6 py-3 rounded-lg bg-red-950/92 border border-red-400/80 text-amber-200 font-display text-base sm:text-xl font-bold tracking-wide text-center shadow-2xl whitespace-pre-line leading-snug">
              {hud.warningText}
            </div>
          )}
          {hud.statusText && !hud.warningText && (
            <div className="font-display text-xl sm:text-2xl font-bold text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.85)]">
              {hud.statusText}
            </div>
          )}
          {hud.toastText && (
            <div
              className="px-4 py-1 rounded bg-slate-950/85 border border-white/15 font-display text-lg font-bold tracking-wide"
              style={{ color: hud.toastColor }}
            >
              {hud.toastText}
            </div>
          )}
        </div>
      )}

      {/* Bottom-Center Health Bar, NPC Prompt, Trainer Dialogue & Controls Hint */}
      {showPlayHud && (
        <div
          className={`fixed inset-x-0 z-20 pointer-events-none flex flex-col items-center gap-1.5 sm:gap-2 px-3 ${
            touchControlsOn ? 'bottom-44 sm:bottom-3' : 'bottom-4'
          }`}
        >
          {hud.promptText && !touchControlsOn && (
            <div className="px-3.5 py-1.5 rounded bg-slate-950/80 border border-amber-400/40 text-amber-200 text-sm font-medium">
              {hud.promptText}
            </div>
          )}
          {hud.dialogueText && (
            <div className="max-w-lg px-3 sm:px-4 py-1.5 sm:py-2 rounded bg-slate-950/88 border border-sky-400/35 text-slate-100 text-xs sm:text-sm text-center">
              <span className="text-sky-300 font-semibold mr-1.5">
                {hud.dialogueSpeaker || 'Citizen'}:
              </span>
              {hud.dialogueText}
            </div>
          )}

          {/* Armor & Health bar */}
          <div
            className={`rounded-lg bg-slate-950/88 border border-sky-300/20 px-2.5 py-1.5 ${
              touchControlsOn ? 'w-56 sm:w-64' : 'w-72 sm:w-80'
            }`}
          >
            <div className="flex justify-between text-xs font-mono-num mb-1">
              {hud.armorLevel > 0 ? (
                <>
                  <span className="text-sky-300 font-semibold">Armor Lv.{hud.armorLevel}</span>
                  <span className={hud.armorHp > 0 ? 'text-sky-200' : 'text-red-300'}>
                    {hud.armorHp}/{hud.armorMax}
                  </span>
                </>
              ) : (
                <span className="text-slate-200">No Armor — Press [U] to buy</span>
              )}
            </div>
            <div className="w-full h-2 rounded bg-slate-900 border border-sky-300/25 overflow-hidden">
              <div
                className="h-full transition-[width] duration-150 bg-sky-400"
                style={{ width: `${armorPct}%` }}
              />
            </div>

            {/* Health bar */}
            <div className="flex justify-between text-xs font-mono-num text-white mt-1.5 mb-1">
              <span className="font-semibold">Health</span>
              <span>
                {hud.health}/{hud.maxHealth}
              </span>
            </div>
            <div className="w-full h-2.5 rounded bg-slate-900 border border-white/20 overflow-hidden">
              <div
                className="h-full transition-[width] duration-150"
                style={{ width: `${healthPct}%`, backgroundColor: healthColor }}
              />
            </div>
          </div>

          {/* Quick Action Buttons: Medkit [H] & Repair [R] */}
          <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto mb-0.5">
            <button
              type="button"
              data-testid="hud-medkit-btn"
              onClick={() => engineRef.current?.useMedkit()}
              className={`inline-flex items-center gap-1 px-2 py-1 sm:px-2.5 rounded-md text-[11px] sm:text-xs font-mono-num font-bold border transition-colors cursor-pointer ${
                hud.medkits > 0 && hud.health < hud.maxHealth
                  ? 'bg-emerald-500/90 hover:bg-emerald-400 text-slate-950 border-emerald-200'
                  : 'bg-slate-950/80 hover:bg-slate-900 text-emerald-300 border-emerald-400/35'
              }`}
              title={`Use Medkit (+${MEDKIT_HEAL_AMOUNT} HP) [H]`}
            >
              <Heart className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>{touchControlsOn ? `Med: ${hud.medkits}` : `Medkit [H]: ${hud.medkits}`}</span>
            </button>
            <button
              type="button"
              data-testid="hud-repair-btn"
              onClick={() => engineRef.current?.repairAllWithR()}
              className={`inline-flex items-center gap-1 px-2 py-1 sm:px-2.5 rounded-md text-[11px] sm:text-xs font-mono-num font-bold border transition-colors cursor-pointer ${
                hud.armorNeedsRepair || hud.turretsNeedRepair
                  ? 'bg-amber-500/95 hover:bg-amber-400 text-slate-950 border-amber-200 animate-pulse'
                  : 'bg-slate-950/80 hover:bg-slate-900 text-sky-200 border-sky-400/35'
              }`}
              title="Repair Armor & Turrets [R]"
            >
              <Wrench className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>
                {touchControlsOn ? 'Repair' : 'Repair [R]'}
                {hud.totalRepairCostR > 0 ? ` · ${hud.totalRepairCostR.toLocaleString()}` : ''}
              </span>
            </button>
          </div>

          {!touchControlsOn && (
            <div className="px-3 py-1 rounded-md bg-slate-950/75 border border-white/10 text-xs text-slate-100 text-center">
              P Modes · U Upgrades
              {hud.adminAuthorized
                ? ` · G ${hud.adminRole === 'helper' ? 'Tester' : hud.adminRole === 'emperor' ? 'Emperor' : 'Admin'}`
                : ''}
              {' '}· B Guide Ben · WASD Move · Space×2 Double Jump (3.5s) · C Slide · Q Dash (2s) · F Skill · L Leave · H Medkit · R Repair · Click/Hold 2× (Close = Stab) · E Talk
            </div>
          )}
        </div>
      )}

      {/* Multi-Touch Virtual Joystick & Action Buttons for Mobile */}
      {showPlayHud && touchControlsOn && hud && (
        <MobileControls hud={hud} engine={engineRef.current} />
      )}

      {/* Main / Wave Difficulty Menu */}
      {hud && hud.menuOpen && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/45 p-4">
          <div className="w-full max-w-md rounded-xl bg-slate-950/92 border border-white/15 p-6 text-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 mb-2">
              <h1 className="font-display text-3xl font-bold tracking-wide text-white">
                Blade Arena 3D
              </h1>
              <button
                type="button"
                onClick={() => engineRef.current?.closeMenu()}
                className="p-1.5 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                title="Close menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-300 mb-5">{hud.menuTitle}</p>

            <div className="flex flex-col gap-2.5 mb-5" data-testid="modes-grid">
              {GAME_MODE_ORDER.map((modeId: GameModeId) => {
                const m = GAME_MODES[modeId];
                return (
                  <button
                    key={modeId}
                    type="button"
                    data-testid={`mode-btn-${modeId}`}
                    onClick={() =>
                      engineRef.current?.startMode(
                        modeId,
                        1,
                        modeId === 'pvp' ? activeRoom?.roomCode || 'PVP_ARENA' : undefined
                      )
                    }
                    className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border text-left transition-all cursor-pointer group"
                    style={{ borderColor: `${m.accent}66` }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="font-display text-lg font-bold leading-tight"
                          style={{ color: m.accent }}
                        >
                          {m.name}
                        </span>
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold font-mono-num border"
                          style={{
                            color: m.accent,
                            borderColor: `${m.accent}55`,
                            backgroundColor: `${m.accent}18`,
                          }}
                        >
                          {m.badge}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-200 mt-0.5">
                        {m.tagline}
                      </div>
                      <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                        {m.detail}
                      </div>
                    </div>
                    <Play
                      className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                      style={{ color: m.accent }}
                    />
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2 pt-3 border-t border-white/10">
              <button
                type="button"
                onClick={() => engineRef.current?.openShop()}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-sky-600/90 hover:bg-sky-500 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                <Shield className="w-4 h-4" />
                <span>Upgrades</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLockerInitialTab('loadout');
                  engineRef.current?.openLocker();
                }}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-purple-600/90 hover:bg-purple-500 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                <Shirt className="w-4 h-4" />
                <span>My Skin</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setLockerInitialTab('chests');
                  engineRef.current?.openLocker();
                }}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-amber-300 transition-colors cursor-pointer"
              >
                <Package className="w-4 h-4" />
                <span>Locker ({hud.save.crates.length})</span>
              </button>
              <button
                type="button"
                data-testid="menu-guide-ben-btn"
                onClick={() => engineRef.current?.openGuide()}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg bg-cyan-600/90 hover:bg-cyan-500 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                <HelpCircle className="w-4 h-4" />
                <span>Guide Ben</span>
              </button>
              <button
                type="button"
                data-testid="menu-leave-lobby-btn"
                onClick={() => engineRef.current?.leaveToLobby()}
                className={`flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer ${
                  hud.battleActive || hud.inWave || hud.inDuelRoom || hud.gameMode !== null
                    ? 'bg-rose-600/90 hover:bg-rose-500 border-rose-300/60 text-white'
                    : 'bg-slate-900 hover:bg-slate-800 border-white/15 text-slate-200'
                }`}
              >
                <LogOut className="w-4 h-4" />
                <span>
                  {hud.battleActive || hud.inWave || hud.inDuelRoom || hud.gameMode !== null
                    ? 'Leave to Lobby'
                    : 'Lobby'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10-Minute PvP Match Result / Winner & Rematch Modal */}
      {hud && guestAccount && !isBanned && hud.gameMode === 'pvp' && hud.pvpMatchEnded && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/88 p-4 text-white"
          data-testid="pvp-match-ended-modal"
        >
          <div className="w-full max-w-md rounded-2xl bg-slate-950 border-2 border-amber-400/60 p-6 shadow-2xl flex flex-col gap-4">
            <div className="flex flex-col items-center text-center gap-1.5">
              <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
                <Trophy className="w-6 h-6 text-amber-300" />
              </div>
              <div className="text-xs font-bold uppercase tracking-widest text-sky-300 font-mono-num">
                10:00 PvP Match Complete · {hud.pvpRoomCode || 'PVP_ARENA'}
              </div>
              <h2 className="font-display text-3xl font-bold text-white">
                {hud.pvpWinnerName ? `${hud.pvpWinnerName} Wins!` : 'Match Finished'}
              </h2>
            </div>

            <div className="rounded-xl bg-slate-900 border border-white/10 p-3 flex flex-col gap-1.5 max-h-56 overflow-y-auto">
              {hud.pvpLeaderboard.length === 0 ? (
                <div className="text-xs text-slate-400 text-center py-2">
                  No player scores recorded.
                </div>
              ) : (
                hud.pvpLeaderboard.map((row, idx) => (
                  <div
                    key={row.uid}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded text-xs font-mono-num ${
                      idx === 0
                        ? 'bg-amber-500/15 border border-amber-400/40 text-amber-200 font-bold'
                        : row.uid === guestAccount.usernameKey
                          ? 'bg-sky-500/15 border border-sky-400/35 text-sky-200 font-semibold'
                          : 'bg-slate-950/70 text-slate-200'
                    }`}
                  >
                    <span className="truncate">
                      #{idx + 1} {row.displayName}
                    </span>
                    <span className="shrink-0">
                      {row.kills} Kills · {row.deaths} Deaths
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                data-testid="pvp-rematch-btn"
                onClick={() => engineRef.current?.requestPvpRematch()}
                className="flex-1 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-display text-sm font-bold cursor-pointer"
              >
                Play Again (10:00)
              </button>
              <button
                type="button"
                data-testid="pvp-leave-lobby-btn"
                onClick={() => engineRef.current?.leaveToLobby()}
                className="px-4 py-2.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white text-sm font-semibold cursor-pointer"
              >
                Leave to Lobby
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Crates & Locker Modal */}
      {hud && hud.lockerOpen && (
        <LockerModal
          hud={hud}
          engine={engineRef.current}
          initialTab={lockerInitialTab}
        />
      )}

      {/* Dynamic Skill Activation Cutscene Overlay */}
      <SkillCutsceneOverlay cutscene={hud?.skillCutscene ?? null} />

      {/* Special Ability Roll Cutscene Overlay */}
      <SkillRollCutsceneOverlay
        roll={hud?.lastRolledSkill ?? null}
        onClose={() => engineRef.current?.clearSkillRollCutscene()}
        onPreviewSkill={(id) => engineRef.current?.previewSkillCutscene(id)}
      />

      {/* Chest Unboxing Cutscene Overlay with 1-in-X Odds */}
      {hud?.lastUnboxedKnife?.showCutscene && (
        <ChestCutsceneOverlay
          unbox={hud.lastUnboxedKnife}
          onClose={() => engineRef.current?.clearChestCutscene()}
        />
      )}

      {/* Guide Ben Controls & Strategy Modal */}
      {hud?.guideOpen && (
        <GuideBenModal
          controllerConnected={hud.controllerConnected}
          touchControlsOn={touchControlsOn}
          onClose={() => engineRef.current?.closeGuide()}
        />
      )}

      {/* Quests, 100 Titles & Badges Modal */}
      {hud?.progressionOpen && (
        <ProgressionModal
          hud={hud}
          onClose={() => engineRef.current?.closeProgression()}
          onClaimQuest={(period, questId) => engineRef.current?.claimQuest(period, questId)}
          onEquipTitle={(titleId) => engineRef.current?.equipTitle(titleId)}
          onBuyBadge={(badgeId) => engineRef.current?.buyBadge(badgeId)}
        />
      )}

      {/* Upgrades & Repair Shop Modal */}
      {hud && hud.shopOpen && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/55 p-2 sm:p-4">
          <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto locker-scroll rounded-xl bg-slate-950/94 border border-white/15 p-4 sm:p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/10">
              <div>
                <h2 className="font-display text-2xl font-bold tracking-wide">Upgrades & Repair</h2>
                <p className="text-xs text-amber-300 font-mono-num">
                  Balance: {hud.coins.toLocaleString()} coins
                  {hud.waveNumber > 0 ? ` · Wave ${hud.waveNumber}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => engineRef.current?.closeShop()}
                className="p-1.5 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                title="Close shop"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {hud.shopMessage && (
              <div className="mt-3 px-3 py-2 rounded-lg bg-slate-900 border border-sky-400/35 text-sm text-sky-200 font-medium">
                {hud.shopMessage}
              </div>
            )}

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Armor Upgrade Card */}
              <div className="flex flex-col justify-between rounded-lg bg-slate-900 border border-sky-400/25 p-4 gap-3">
                <div>
                  <div className="flex items-center gap-2 text-sky-300 mb-1">
                    <Shield className="w-4 h-4 shrink-0" />
                    <h3 className="font-display text-lg font-bold leading-tight">
                      Armor Lv.{hud.armorLevel}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-300 font-mono-num mb-2">
                    Durability: {hud.armorHp} / {hud.armorMax}
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Absorbs enemy hits first. Next level increases max armor to{' '}
                    <span className="text-sky-200 font-mono-num">{nextArmorMax}</span> and refills it.
                    Infinite upgrades.
                  </p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    disabled={hud.coins < armorUpgradeCost}
                    onClick={() => engineRef.current?.buyOrUpgradeArmor(1)}
                    className={`w-full px-3 py-2.5 rounded-lg text-sm font-bold font-mono-num transition-colors ${
                      hud.coins >= armorUpgradeCost
                        ? 'bg-sky-500 hover:bg-sky-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {hud.armorLevel === 0
                      ? `Buy Lv.1 · ${armorUpgradeCost.toLocaleString()}`
                      : `Upgrade Lv.${(hud.armorLevel + 1).toLocaleString()} · ${armorUpgradeCost.toLocaleString()}`}
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[10, 100].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => engineRef.current?.buyOrUpgradeArmor(n)}
                        className="px-2 py-1.5 rounded bg-slate-800 hover:bg-sky-700 border border-sky-400/25 text-xs font-bold font-mono-num text-sky-200 cursor-pointer transition-colors"
                      >
                        +{n} Lv
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Repair & Heal Card */}
              <div className="flex flex-col justify-between rounded-lg bg-slate-900 border border-emerald-400/25 p-4 gap-3">
                <div>
                  <div className="flex items-center gap-2 text-emerald-300 mb-1">
                    <Wrench className="w-4 h-4 shrink-0" />
                    <h3 className="font-display text-lg font-bold leading-tight">Repair & Heal</h3>
                  </div>
                  <p className="text-xs text-slate-300 font-mono-num mb-1">
                    HP: {hud.health} / {hud.maxHealth}
                  </p>
                  <p className="text-xs text-slate-300 font-mono-num mb-2">
                    Armor: {hud.armorHp} / {hud.armorMax}
                  </p>
                  <p className="text-xs text-slate-300 font-mono-num mb-2">
                    Medkits: {hud.medkits} / {MAX_MEDKITS} (+{MEDKIT_HEAL_AMOUNT} HP each)
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Press <span className="text-amber-300 font-semibold">[R]</span> anytime to repair armor & turrets, or <span className="text-emerald-300 font-semibold">[H]</span> to use a medkit. Auto-repair triggers automatically at 0 HP if you have coins.
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={hud.medkits >= MAX_MEDKITS || hud.coins < MEDKIT_COST}
                    onClick={() => engineRef.current?.buyMedkit()}
                    className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold font-mono-num transition-colors ${
                      hud.medkits < MAX_MEDKITS && hud.coins >= MEDKIT_COST
                        ? 'bg-rose-500 hover:bg-rose-400 text-white cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>
                      {hud.medkits >= MAX_MEDKITS
                        ? 'Medkit Pouch Full'
                        : `Buy Medkit · ${MEDKIT_COST.toLocaleString()}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={hud.medkits <= 0 || hud.health >= hud.maxHealth}
                    onClick={() => engineRef.current?.useMedkit()}
                    className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold font-mono-num transition-colors ${
                      hud.medkits > 0 && hud.health < hud.maxHealth
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>Use Medkit [H] ({hud.medkits} left)</span>
                  </button>
                  <button
                    type="button"
                    disabled={hud.armorLevel === 0 || armorRepairCost === 0 || hud.coins < armorRepairCost}
                    onClick={() => engineRef.current?.repairArmor()}
                    className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold font-mono-num transition-colors ${
                      hud.armorLevel > 0 && armorRepairCost > 0 && hud.coins >= armorRepairCost
                        ? 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>
                      {hud.armorLevel === 0
                        ? 'No Armor Owned'
                        : armorRepairCost === 0
                          ? 'Armor Full'
                          : `Repair Armor [R] · ${armorRepairCost.toLocaleString()}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={hud.health >= hud.maxHealth || hud.coins < HEAL_HP_COST}
                    onClick={() => engineRef.current?.healPlayer()}
                    className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold font-mono-num transition-colors ${
                      hud.health < hud.maxHealth && hud.coins >= HEAL_HP_COST
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>
                      {hud.health >= hud.maxHealth
                        ? 'HP Full'
                        : `Heal HP · ${HEAL_HP_COST.toLocaleString()}`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Damage Upgrade Card */}
              <div className="flex flex-col justify-between rounded-lg bg-slate-900 border border-amber-400/25 p-4 gap-3">
                <div>
                  <div className="flex items-center gap-2 text-amber-300 mb-1">
                    <Sword className="w-4 h-4 shrink-0" />
                    <h3 className="font-display text-lg font-bold leading-tight">
                      Damage Lv.{hud.damageLevel}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-300 font-mono-num mb-2">
                    {knifeName(hud.save.equippedKnife)}: {currentKnifeDmg} →{' '}
                    <span className="text-amber-300">{nextKnifeDmg}</span>
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Scales thrown knife damage for stronger endless waves. Infinite upgrades.
                  </p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    disabled={hud.coins < damageUpgradeCost}
                    onClick={() => engineRef.current?.upgradeDamage(1)}
                    className={`w-full px-3 py-2.5 rounded-lg text-sm font-bold font-mono-num transition-colors ${
                      hud.coins >= damageUpgradeCost
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Upgrade Lv.{(hud.damageLevel + 1).toLocaleString()} · {damageUpgradeCost.toLocaleString()}
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[10, 100].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => engineRef.current?.upgradeDamage(n)}
                        className="px-2 py-1.5 rounded bg-slate-800 hover:bg-amber-700 border border-amber-400/25 text-xs font-bold font-mono-num text-amber-200 cursor-pointer transition-colors"
                      >
                        +{n} Lv
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Defense Guns Upgrade Card (Wave Mode Only) */}
              <div className="flex flex-col justify-between rounded-lg bg-slate-900 border border-rose-400/25 p-4 gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2 text-rose-300 mb-1">
                    <div className="flex items-center gap-2">
                      <Crosshair className="w-4 h-4 shrink-0" />
                      <h3 className="font-display text-lg font-bold leading-tight">
                        Guns Lv.{hud.gunLevel}
                      </h3>
                    </div>
                    <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200">
                      Wave Only
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 font-mono-num mb-1">
                    Online:{' '}
                    <span className={hud.gunsAlive < hud.gunsTotal ? 'text-rose-300' : 'text-emerald-300'}>
                      {hud.gunsAlive}/{hud.gunsTotal}
                    </span>{' '}
                    · {currentGunRange}m range
                  </p>
                  <p className="text-xs text-slate-300 font-mono-num mb-2">
                    Dmg: {currentGunDmg} → <span className="text-rose-300">{nextGunDmg}</span> · {currentGunRate}/s → {nextGunRate}/s
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Turrets deploy strictly in Wave mode (PvP 10m, Blitz &amp; Boss Rush have no turrets). Enemies keep a tactical gap around guns and can destroy them. Press <span className="text-amber-300 font-semibold">[R]</span> to repair.
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={hud.gunsRepairCost === 0 || hud.coins < hud.gunsRepairCost}
                    onClick={() => engineRef.current?.repairAllGuns()}
                    className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold font-mono-num transition-colors ${
                      hud.gunsRepairCost > 0 && hud.coins >= hud.gunsRepairCost
                        ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>
                      {hud.gunsRepairCost === 0
                        ? 'All Guns Full'
                        : `Repair Guns [R] · ${hud.gunsRepairCost.toLocaleString()}`}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={hud.coins < gunUpgradeCost}
                    onClick={() => engineRef.current?.upgradeGuns(1)}
                    className={`w-full px-3 py-2.5 rounded-lg text-sm font-bold font-mono-num transition-colors ${
                      hud.coins >= gunUpgradeCost
                        ? 'bg-rose-500 hover:bg-rose-400 text-white cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Upgrade Lv.{(hud.gunLevel + 1).toLocaleString()} · {gunUpgradeCost.toLocaleString()}
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[10, 100].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => engineRef.current?.upgradeGuns(n)}
                        className="px-2 py-1.5 rounded bg-slate-800 hover:bg-rose-700 border border-rose-400/25 text-xs font-bold font-mono-num text-rose-200 cursor-pointer transition-colors"
                      >
                        +{n} Lv
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Skill Evolution Mastery Card */}
              <div className="flex flex-col justify-between rounded-lg bg-slate-900 border border-fuchsia-400/35 p-4 gap-3 sm:col-span-2 lg:col-span-2">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-fuchsia-300 mb-1">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 shrink-0" />
                      <h3 className="font-display text-lg font-bold leading-tight">
                        Skill Mastery Lv.{hud.skillLevel}
                      </h3>
                    </div>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-fuchsia-500/20 border border-fuchsia-400/45 text-fuchsia-200 font-mono-num">
                      {getSkillEvolutionTierLabel(currentSkillEvoTier)} · Tier {currentSkillEvoTier}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 font-mono-num mb-1">
                    Active Skill:{' '}
                    <span className="text-fuchsia-200 font-bold">
                      {equippedSkillEvo ? equippedSkillEvo.evolvedName : 'None Equipped'}
                    </span>
                    {equippedSkillEvo && (
                      <span className="text-slate-400">
                        {' '}· Power ×{equippedSkillEvo.powerMult.toFixed(2)} · Dur {equippedSkillEvo.durationSec.toFixed(0)}s
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-slate-300 font-mono-num mb-1.5">
                    Next Evolution Milestone:{' '}
                    <span className="text-amber-300 font-bold">
                      Lv.{(currentSkillEvoTier + 1) * SKILL_EVOLVE_STEP}
                    </span>{' '}
                    (Evolves every {SKILL_EVOLVE_STEP} levels · Every 15 kills also grants +1 Skill Lv)
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Every 50 levels evolves ALL 30 skills with stronger power, faster cooldowns, longer durations, and unique Lv.50+ perks
                    {equippedSkillEvo ? (
                      <>
                        {' — '}
                        <span className="text-amber-300 font-semibold">
                          {equippedSkillEvo.evolvedName}:
                        </span>{' '}
                        <span className="text-slate-200">{equippedSkillEvo.evolutionPerk}</span>
                      </>
                    ) : (
                      '.'
                    )}
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    disabled={hud.coins < skillLevelUpgradeCost}
                    onClick={() => engineRef.current?.upgradeSkillLevel(1)}
                    className={`flex-1 px-3 py-2.5 rounded-lg text-sm font-bold font-mono-num transition-colors ${
                      hud.coins >= skillLevelUpgradeCost
                        ? 'bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    Upgrade Skill Lv.{(hud.skillLevel + 1).toLocaleString()} · {skillLevelUpgradeCost.toLocaleString()}
                  </button>
                  <div className="grid grid-cols-2 gap-2 sm:w-56">
                    {[10, 50].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => engineRef.current?.upgradeSkillLevel(n)}
                        className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-fuchsia-700 border border-fuchsia-400/30 text-xs font-bold font-mono-num text-fuchsia-200 cursor-pointer transition-colors"
                      >
                        +{n} Lv
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Platinum Emperor Premium Badge Card (5 Billion Coins + Requirements) */}
            {(() => {
              const platDef = getBadgeById('platinum_emperor');
              const platCtx = {
                coins: hud.save.coins,
                armorLevel: hud.save.armorLevel,
                damageLevel: hud.save.damageLevel,
                gunLevel: hud.save.gunLevel,
                skillLevel: hud.save.skillLevel,
                bestDuelStreak: hud.save.bestDuelStreak,
                uniqueSkinsOwned: new Set(hud.save.inventory.map((e) => e.skin)).size,
                totalKnivesOwned: hud.save.inventory.length,
                ownedAbilitiesCount: hud.save.ownedAbilities.length,
                ownedCharactersCount: hud.save.ownedCharacters.length,
                platinumEmperor: hud.save.platinumEmperor,
                ownedBadges: hud.save.ownedBadges,
                stats: hud.save.stats,
              };
              const platStatus = getBadgeStatus(platDef, hud.save.unlockedTitles, platCtx);
              return (
                <div className="mt-4 rounded-xl bg-gradient-to-r from-slate-900 via-slate-800/95 to-slate-900 border-2 border-slate-200/45 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Crown className="w-5 h-5 text-amber-300 shrink-0" />
                      <h3 className="font-display text-xl font-bold text-slate-100">
                        Platinum Emperor Badge
                      </h3>
                      <span className="px-2 py-0.5 rounded bg-amber-400/20 border border-amber-300/60 text-amber-200 text-[11px] font-bold uppercase font-mono-num">
                        {platStatus.owned ? 'ACTIVE EMPEROR' : '5B COINS + MILESTONES'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      Unlocks <span className="text-amber-300 font-bold">{PLATINUM_EMPEROR_COIN_MULT}× Coin Payouts</span>,{' '}
                      <span className="text-sky-300 font-bold">Emperor Luck</span>,{' '}
                      <span className="text-emerald-300 font-bold">24% Crate Drops</span>, and{' '}
                      <span className="text-violet-300 font-bold">15% Admin</span> (or{' '}
                      <span className="text-yellow-300 font-bold">Tester 25%</span> with all 8 Divine Titles!).
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Also requires: {platStatus.reqs.map((r) => `${r.met ? '✓' : '○'} ${r.label}`).join(' · ')}
                    </p>
                  </div>
                  <div className="flex flex-col sm:items-end gap-2 shrink-0">
                    <button
                      type="button"
                      data-testid="buy-platinum-emperor-btn"
                      disabled={platStatus.owned || !platStatus.requirementsMet || !platStatus.canAfford}
                      onClick={() => engineRef.current?.buyPlatinumEmperor()}
                      className={`px-4 py-2.5 rounded-xl font-display text-sm font-bold whitespace-nowrap transition-colors ${
                        platStatus.owned
                          ? 'bg-emerald-500/25 border border-emerald-300 text-emerald-200 cursor-default'
                          : platStatus.requirementsMet && platStatus.canAfford
                            ? 'bg-gradient-to-r from-slate-100 via-sky-200 to-amber-200 hover:brightness-110 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {platStatus.owned
                        ? 'Emperor Unlocked ✓'
                        : !platStatus.requirementsMet
                          ? 'Meet Milestones First'
                          : `Claim · ${PLATINUM_EMPEROR_COST.toLocaleString()}`}
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.openProgression()}
                      className="text-[11px] font-bold text-amber-300 hover:text-amber-200 underline cursor-pointer"
                    >
                      View all 6 Badges &amp; 100 Titles [J]
                    </button>
                  </div>
                </div>
              );
            })()}

            <div className="pt-4 mt-4 border-t border-white/10 flex justify-end">
              <button
                type="button"
                onClick={() => engineRef.current?.closeShop()}
                className="px-5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Close [U]
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Access Modal */}
      {hud && hud.adminOpen && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-xl bg-slate-950/96 border border-violet-400/40 p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <ShieldAlert className="w-6 h-6 text-violet-400 shrink-0" />
                <div>
                  <h2 className="font-display text-2xl font-bold tracking-wide text-violet-200">
                    {hud.isSuperAdmin
                      ? 'Owner Admin Access (100%)'
                      : hud.isCoOwner
                        ? 'Co-Owner Server & Admin Access (99%)'
                        : hud.adminRole === 'admin'
                          ? 'Admin Commands (75%)'
                          : hud.adminRole === 'helper'
                            ? 'Tester Commands (25%)'
                            : hud.adminRole === 'emperor'
                              ? 'Platinum Emperor Perks (15%)'
                              : 'Admin Commands'}
                  </h2>
                  <p className="text-xs text-slate-300 font-mono-num">
                    {hud.coins.toLocaleString()} coins · {hud.save.crates.length} crates · Skill:{' '}
                    {hud.equippedAbility
                      ? `${hud.skillEvolvedName || ABILITIES[hud.equippedAbility].name} Lv.${hud.skillLevel} (${hud.abilityUsesLeft}/${hud.abilityMaxUses})`
                      : `None (Lv.${hud.skillLevel})`}
                    {!hud.isSuperAdmin && ` · ${hud.adminPermissions.length} command(s) enabled`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => engineRef.current?.closeAdmin()}
                className="p-1.5 rounded hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer"
                title="Close admin panel"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {hud.adminMessage && (
              <div className="mt-3 px-3 py-2 rounded-lg bg-violet-950/70 border border-violet-400/35 text-sm text-violet-100 font-medium">
                {hud.adminMessage}
              </div>
            )}

            <div className="locker-scroll overflow-y-auto mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 pr-1">
              {/* Coins & Crates */}
              {(hasCmd('coins') || hasCmd('crates')) && (
                <div className="rounded-lg bg-slate-900 border border-amber-400/25 p-4 flex flex-col gap-3">
                  {hasCmd('coins') && (
                    <>
                      <h3 className="font-display text-lg font-bold text-amber-300">Coins</h3>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: '+10K', val: 10_000 },
                          { label: '+10M', val: 10_000_000 },
                          { label: '+1B', val: 1_000_000_000 },
                        ].map((item) => (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() => engineRef.current?.adminAddCoins(item.val)}
                            className="px-2 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold font-mono-num cursor-pointer transition-colors"
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min={1}
                          max={1000000000000000}
                          value={adminCoinsInput}
                          onChange={(e) => setAdminCoinsInput(e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-amber-400"
                          placeholder="Custom coins"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const val = Number(adminCoinsInput);
                            if (Number.isFinite(val) && val > 0) {
                              engineRef.current?.adminAddCoins(val);
                            }
                          }}
                          className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer transition-colors"
                        >
                          Add
                        </button>
                      </div>
                    </>
                  )}

                  {hasCmd('crates') && (
                    <>
                      <h3 className={`font-display text-lg font-bold text-sky-300 ${hasCmd('coins') ? 'pt-2 border-t border-white/10' : ''}`}>
                        Crates
                      </h3>
                      <div className="grid grid-cols-3 gap-2">
                        {RARITY_NAMES.map((name, idx) => (
                          <button
                            key={name}
                            type="button"
                            onClick={() => engineRef.current?.adminGiveCrate(idx)}
                            className="px-2 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-bold cursor-pointer transition-colors"
                            style={{ color: RARITY_COLORS[idx] }}
                          >
                            +1 {name}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => engineRef.current?.adminGiveRandomCrates(5)}
                          className="px-2 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer transition-colors"
                        >
                          +5 Random
                        </button>
                      </div>
                      <div className="pt-2 border-t border-white/10">
                        <div className="text-xs font-bold text-amber-300 mb-1.5">
                          Daily Login Streak &amp; Cycle Bonus ({hud.dailyLogin.streak} Days)
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[1, 7, 14, 30].map((s) => (
                            <button
                              key={s}
                              type="button"
                              onClick={() => engineRef.current?.adminSetDailyStreak(s)}
                              className="px-2 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-amber-400/30 text-amber-200 text-xs font-bold font-mono-num cursor-pointer"
                            >
                              Set {s} Day{s === 1 ? '' : 's'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Skills (10 Uses Each) */}
              {hasCmd('skills') && (
                <div className="rounded-lg bg-slate-900 border border-violet-400/25 p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-violet-300">
                      Skills (30 · 10 Uses · Lv.{hud.skillLevel})
                    </h3>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.rollSkill(true)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold cursor-pointer"
                    >
                      <Dices className="w-3.5 h-3.5" />
                      <span>Free Roll</span>
                    </button>
                  </div>
                  <div className="locker-scroll overflow-y-auto max-h-52 grid grid-cols-2 gap-2 pr-1">
                    {(Object.keys(ABILITIES) as AbilityId[]).map((abId) => {
                      const def = ABILITIES[abId];
                      const evo = getSkillEvolutionInfo(abId, hud.skillLevel);
                      const uses = hud.save.abilityUses[abId] ?? 0;
                      return (
                        <button
                          key={abId}
                          type="button"
                          onClick={() => engineRef.current?.adminGiveAbility(abId)}
                          className="px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-left cursor-pointer transition-colors"
                        >
                          <div className="text-xs font-bold text-white flex justify-between gap-1">
                            <span className="truncate">{evo.evolvedName}</span>
                            <span className="font-mono-num text-amber-300 shrink-0">{uses}/10</span>
                          </div>
                          <div className="text-[10px] font-mono-num truncate" style={{ color: RARITY_COLORS[def.rarity] }}>
                            {RARITY_NAMES[def.rarity]} · {evo.tier > 0 ? `T${evo.tier} · ` : ''}{Math.max(0.5, def.cooldown * evo.cooldownMult).toFixed(1)}s
                          </div>
                          <div className="text-[10px] text-slate-400 leading-tight truncate">
                            {evo.isDemonTimeStop ? '20s Total Time Stop (Enemies Frozen)' : def.desc}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => engineRef.current?.adminRefillCurrentAbility()}
                    className="w-full px-3 py-2 rounded-lg bg-violet-700 hover:bg-violet-600 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    Refill Equipped Skill to 10/10 Uses
                  </button>
                </div>
              )}

              {/* Weapon Skins */}
              {hasCmd('weapons') && (
                <div className="rounded-lg bg-slate-900 border border-rose-400/25 p-4 flex flex-col gap-3">
                  <h3 className="font-display text-lg font-bold text-rose-300">Weapon Skins</h3>
                  <div className="grid grid-cols-2 gap-1.5">
                    {[
                      { label: 'Rainbow Fade Karambit', type: 2, skin: 47, color: '#e879f9' },
                      { label: 'Poison Punch Dagger', type: 1, skin: 12, color: '#a3e635' },
                      { label: 'Venom Hydra Karambit', type: 2, skin: 58, color: '#4ade80' },
                      { label: 'Galaxy Rift Butterfly', type: 3, skin: 60, color: '#38bdf8' },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setAdminKnifeType(preset.type);
                          setAdminKnifeSkin(preset.skin);
                          engineRef.current?.adminGiveKnifeSkin(preset.type, preset.skin);
                        }}
                        className="px-2 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-white/10 text-[11px] font-bold cursor-pointer transition-colors truncate"
                        style={{ color: preset.color }}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={adminKnifeSkin}
                      onChange={(e) => setAdminKnifeSkin(Number(e.target.value))}
                      className="px-2.5 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white focus:outline-none focus:border-rose-400"
                    >
                      {SKINS.map((s, idx) => (
                        <option key={s.name} value={idx}>
                          {s.name} ({RARITY_NAMES[s.rarity]})
                        </option>
                      ))}
                    </select>
                    <select
                      value={adminKnifeType}
                      onChange={(e) => setAdminKnifeType(Number(e.target.value))}
                      className="px-2.5 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white focus:outline-none focus:border-rose-400"
                    >
                      {KNIFE_TYPES.map((t, idx) => (
                        <option key={t.name} value={idx}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => engineRef.current?.adminGiveKnifeSkin(adminKnifeType, adminKnifeSkin)}
                      className="flex-1 px-3 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold cursor-pointer transition-colors truncate"
                    >
                      Equip {knifeName({ type: adminKnifeType, skin: adminKnifeSkin })}
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.adminUnlockAllKnives()}
                      className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-bold text-rose-200 cursor-pointer transition-colors shrink-0"
                    >
                      Unlock All
                    </button>
                  </div>
                </div>
              )}

              {/* Character Skins */}
              {hasCmd('characters') && (
                <div className="rounded-lg bg-slate-900 border border-emerald-400/25 p-4 flex flex-col gap-3">
                  <h3 className="font-display text-lg font-bold text-emerald-300">Character Skins</h3>
                  <select
                    value={adminCharName}
                    onChange={(e) => setAdminCharName(e.target.value)}
                    className="px-2.5 py-2 rounded-lg bg-slate-950 border border-white/15 text-xs text-white focus:outline-none focus:border-emerald-400"
                  >
                    {CHARACTERS.map((ch) => (
                      <option key={ch.name} value={ch.name}>
                        {ch.name} ({RARITY_NAMES[ch.rarity]})
                      </option>
                    ))}
                  </select>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => engineRef.current?.adminGiveCharacter(adminCharName)}
                      className="flex-1 px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer transition-colors"
                    >
                      Grant &amp; Equip Skin
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.adminUnlockAllCharacters()}
                      className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/10 text-xs font-bold text-emerald-200 cursor-pointer transition-colors"
                    >
                      Unlock All
                    </button>
                  </div>
                </div>
              )}

              {/* Levels & Waves (20,000+ / Infinite) */}
              {(hasCmd('levels') || hasCmd('waves')) && (
                <div className="md:col-span-2 rounded-lg bg-slate-900 border border-sky-400/30 p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                  {hasCmd('levels') && (
                    <div className="flex flex-col gap-2.5">
                      <h3 className="font-display text-lg font-bold text-sky-300">
                        Set Upgrade Levels (20,000+ / ∞)
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="number"
                          min={1}
                          max={1000000}
                          value={adminLevelInput}
                          onChange={(e) => setAdminLevelInput(e.target.value)}
                          className="flex-1 min-w-[110px] px-3 py-1.5 rounded-lg bg-slate-950 border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-sky-400"
                          placeholder="Level (e.g. 20000)"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setAdminLevelInput('50');
                            engineRef.current?.adminSetLevels('skill', 50);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 text-xs font-bold font-mono-num cursor-pointer"
                          title="Evolve Skill Mastery to Lv.50 (Demon Asura 20s Time Stop)"
                        >
                          Skill → Lv.50
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAdminLevelInput('20000');
                            engineRef.current?.adminSetLevels('all', 20000);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold font-mono-num cursor-pointer"
                        >
                          All → 20,000
                        </button>
                      </div>
                      <div className="grid grid-cols-5 gap-1.5">
                        {(
                          [
                            { key: 'armor', label: 'Armor' },
                            { key: 'damage', label: 'Damage' },
                            { key: 'guns', label: 'Guns' },
                            { key: 'skill', label: 'Skill Lv' },
                            { key: 'all', label: 'Set All' },
                          ] as const
                        ).map((btn) => (
                          <button
                            key={btn.key}
                            type="button"
                            onClick={() => {
                              const lv = Number(adminLevelInput);
                              if (Number.isFinite(lv) && lv >= 1) {
                                engineRef.current?.adminSetLevels(btn.key, lv);
                              }
                            }}
                            className="px-2 py-2 rounded-lg bg-slate-800 hover:bg-sky-700 border border-sky-400/25 text-xs font-bold text-sky-100 cursor-pointer transition-colors"
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {hasCmd('waves') && (
                    <div className="flex flex-col gap-2.5">
                      <h3 className="font-display text-lg font-bold text-amber-300">
                        Jump to Wave (20,000+ / ∞)
                      </h3>
                      <div className="flex gap-2">
                        <select
                          value={adminWaveDiff}
                          onChange={(e) => setAdminWaveDiff(e.target.value as DifficultyId)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-white/15 text-xs text-white focus:outline-none focus:border-amber-400"
                        >
                          <option value="Normal">Wave</option>
                          <option value="Hard">Blitz</option>
                          <option value="Impossible">Boss Rush</option>
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={1000000}
                          value={adminWaveInput}
                          onChange={(e) => setAdminWaveInput(e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-slate-950 border border-white/15 text-sm font-mono-num text-white focus:outline-none focus:border-amber-400"
                          placeholder="Wave (e.g. 20000)"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const w = Number(adminWaveInput);
                            if (Number.isFinite(w) && w >= 1) {
                              engineRef.current?.adminStartWave(w, adminWaveDiff);
                            }
                          }}
                          className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer transition-colors"
                        >
                          Jump to Wave
                        </button>
                        <button
                          type="button"
                          onClick={() => engineRef.current?.adminStartWave(20000, adminWaveDiff)}
                          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-amber-700 border border-amber-400/25 text-xs font-bold font-mono-num text-amber-200 cursor-pointer transition-colors"
                        >
                          Start Wave 20,000
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Owner (100%) & Co-Owner (99%): Live Balance & Server Tuner */}
              {(hud.isSuperAdmin || hud.isCoOwner) && (
                <div className="md:col-span-2 rounded-lg bg-slate-900 border border-cyan-400/40 p-4 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sliders className="w-5 h-5 text-cyan-300" />
                      <h3 className="font-display text-lg font-bold text-cyan-200">
                        Live Game Balance &amp; Server Console ({hud.isSuperAdmin ? 'Owner 100%' : 'Co-Owner 99%'})
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const payload = JSON.stringify(hud.balanceConfig, null, 2);
                          navigator.clipboard?.writeText(payload);
                          setAdminManageMsg('Copied live GameBalanceConfig JSON for server/Vercel tuning.');
                        }}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-cyan-400/30 text-xs font-bold text-cyan-200 cursor-pointer"
                      >
                        Copy Balance JSON
                      </button>
                      <button
                        type="button"
                        onClick={() => engineRef.current?.resetBalanceConfig()}
                        className="px-2.5 py-1 rounded bg-slate-800 hover:bg-amber-700 border border-white/15 text-xs font-bold text-amber-200 cursor-pointer"
                      >
                        Reset 1.0×
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    {(
                      [
                        { key: 'playerSpeedMult', label: 'Player Speed', min: 0.5, max: 2.5, step: 0.1 },
                        { key: 'jumpMult', label: 'Jump Power', min: 0.6, max: 2.0, step: 0.1 },
                        { key: 'gravityMult', label: 'Gravity Scale', min: 0.5, max: 2.0, step: 0.1 },
                        { key: 'throwRateMult', label: 'Throw Rate', min: 0.5, max: 2.5, step: 0.1 },
                        { key: 'botSpeedMult', label: 'Bot AI Speed', min: 0.5, max: 2.0, step: 0.1 },
                        { key: 'botDamageMult', label: 'Bot AI Damage', min: 0.3, max: 2.5, step: 0.1 },
                        { key: 'coinMult', label: 'Global Coin Mult', min: 0.5, max: 10, step: 0.5 },
                      ] as const
                    ).map((slider) => {
                      const val = hud.balanceConfig[slider.key];
                      return (
                        <label
                          key={slider.key}
                          className="rounded-lg bg-slate-950/80 border border-white/10 p-2.5 flex flex-col gap-1"
                        >
                          <div className="flex justify-between font-mono-num">
                            <span className="text-slate-200 font-semibold">{slider.label}</span>
                            <span className="text-cyan-300 font-bold">{val.toFixed(1)}×</span>
                          </div>
                          <input
                            type="range"
                            min={slider.min}
                            max={slider.max}
                            step={slider.step}
                            value={val}
                            onChange={(e) =>
                              engineRef.current?.setBalanceConfig({
                                [slider.key]: Number(e.target.value),
                              })
                            }
                            className="accent-cyan-400 cursor-pointer"
                          />
                        </label>
                      );
                    })}
                    <div className="rounded-lg bg-slate-950/80 border border-white/10 p-2.5 flex flex-col justify-between">
                      <div className="text-[11px] font-bold uppercase text-emerald-300">
                        Live Guest Server Ready
                      </div>
                      <div className="text-[11px] text-slate-300 leading-snug">
                        Account saves &amp; server roles sync live; Owner ({OWNER_USERNAME}) remains locked &amp; protected.
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Owner (100%), Co-Owner (99%) & Admin (75%): Live Playing Players & First-Person Vision */}
              {(hud.isSuperAdmin || hud.isCoOwner || hud.adminRole === 'admin') && (
                <div className="md:col-span-2 rounded-lg bg-slate-900 border border-emerald-400/40 p-4 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Eye className="w-5 h-5 text-emerald-300" />
                      <h3 className="font-display text-lg font-bold text-emerald-200">
                        Live Playing Players · First-Person Vision &amp; Anti-Cheat ({trackerPlayers.length} Online)
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono-num text-emerald-200/80 hidden sm:inline">
                        Real-time POV feed · Auto-ban at 4 strikes
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          engineRef.current?.closeAdmin();
                          setTrackerOpen(true);
                        }}
                        className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Open Radar &amp; Tracker [V]</span>
                      </button>
                    </div>
                  </div>
                  {trackerPlayers.length === 0 ? (
                    <div className="text-xs text-slate-400">
                      Waiting for active player heartbeats...
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto locker-scroll pr-1">
                      {trackerPlayers.map((p) => {
                        const isPlayerOwner = p.role === 'owner';
                        return (
                          <div
                            key={p.usernameKey}
                            className="rounded-lg bg-slate-950/85 border border-white/15 p-3 flex flex-col gap-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                                  <span className="font-display text-sm font-bold text-white truncate">
                                    {p.username}
                                  </span>
                                  {isPlayerOwner && (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-500/25 border border-amber-300/60 text-[10px] font-bold text-amber-200">
                                      OWNER
                                    </span>
                                  )}
                                  {!isPlayerOwner && p.role !== 'player' && (
                                    <span className="px-1.5 py-0.5 rounded bg-violet-500/25 border border-violet-300/50 text-[10px] font-bold uppercase text-violet-200">
                                      {p.role}
                                    </span>
                                  )}
                                  {p.strikes > 0 && (
                                    <span className="px-1.5 py-0.5 rounded bg-rose-600/35 border border-rose-400 text-[10px] font-bold text-rose-200 font-mono-num">
                                      ⚠ {p.strikes} Strike{p.strikes === 1 ? '' : 's'}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] font-mono-num text-slate-300 mt-0.5">
                                  {p.mode.toUpperCase()} {p.wave > 0 ? `· Wave ${p.wave}` : '· Lobby'} · HP {p.health}/100 · Arm {p.armorHp}/{p.armorMax}
                                </div>
                                <div className="text-[11px] font-mono-num text-amber-300 truncate">
                                  {p.coins.toLocaleString()} coins · {p.equippedKnife}
                                </div>
                                <div className="text-[11px] font-mono-num text-fuchsia-300 truncate">
                                  {p.abilityEvoName || p.equippedAbility || 'No Skill'} · Lv.{p.skillLevel} · Kills: {p.kills}
                                </div>
                                {p.lastFlag && (
                                  <div className="text-[10px] text-rose-300 truncate mt-0.5">
                                    Flag: {p.lastFlag}
                                  </div>
                                )}
                              </div>
                              <div className="w-28 h-16 rounded border border-white/15 bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center">
                                {p.frameDataUrl ? (
                                  <img
                                    src={p.frameDataUrl}
                                    alt={`${p.username} POV`}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <span className="text-[10px] text-slate-500">No frame</span>
                                )}
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-white/10">
                              <button
                                type="button"
                                onClick={() => {
                                  engineRef.current?.closeAdmin();
                                  setSpectatedPlayerKey(p.usernameKey);
                                  setTrackerOpen(true);
                                }}
                                className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Watch Vision</span>
                              </button>
                              {(hud.isSuperAdmin || hud.isCoOwner) && !isPlayerOwner && (
                                <>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await performAntiCheatAction(p.usernameKey, 'reset_save');
                                        setAdminManageMsg(`Reset save for ${p.username} to safe starter defaults.`);
                                      } catch (err) {
                                        setAdminManageMsg(err instanceof Error ? err.message : 'Action failed.');
                                      }
                                    }}
                                    className="px-2 py-1 rounded bg-amber-600/80 hover:bg-amber-500 text-white text-[11px] font-bold cursor-pointer"
                                  >
                                    Reset Save
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await performAntiCheatAction(p.usernameKey, 'clear_strikes');
                                        setAdminManageMsg(`Cleared anti-cheat strikes for ${p.username}.`);
                                      } catch (err) {
                                        setAdminManageMsg(err instanceof Error ? err.message : 'Action failed.');
                                      }
                                    }}
                                    className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold cursor-pointer"
                                  >
                                    Clear
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      try {
                                        await performAntiCheatAction(
                                          p.usernameKey,
                                          'ban',
                                          p.lastFlag || 'Cheating / exploit detected'
                                        );
                                        setLivePlayersList((prev) =>
                                          prev.filter((row) => row.usernameKey !== p.usernameKey)
                                        );
                                        setAdminManageMsg(`Banned ${p.username} via Anti-Cheat.`);
                                        void refreshAdminStaffData();
                                      } catch (err) {
                                        setAdminManageMsg(err instanceof Error ? err.message : 'Action failed.');
                                      }
                                    }}
                                    className="px-2 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                                  >
                                    Ban
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {antiCheatRecords.length > 0 && (
                    <div className="pt-2 border-t border-white/10">
                      <div className="text-[11px] font-bold uppercase text-rose-300 mb-1.5">
                        Anti-Cheat Sentinel Flags ({antiCheatRecords.length})
                      </div>
                      <div className="flex flex-col gap-1 max-h-28 overflow-y-auto locker-scroll text-[11px] font-mono-num">
                        {antiCheatRecords.slice(0, 12).map((ac) => (
                          <div
                            key={ac.usernameKey}
                            className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1 rounded bg-rose-950/50 border border-rose-400/30 text-rose-100"
                          >
                            <span className="truncate">
                              <strong className="text-white">{ac.username}</strong> · {ac.strikes} strike(s) · {ac.lastReason}
                            </span>
                            <span className="text-rose-300 shrink-0">
                              {ac.autoBanned ? 'AUTO-BANNED' : 'FLAGGED'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Owner (100%) & Co-Owner (99%): Manage Staff Roles (Tester 25% / Admin 75% / Co-Owner 99%) + Bans */}
              {(hud.isSuperAdmin || hud.isCoOwner) && (
                <>
                  <div className="md:col-span-2 rounded-lg bg-slate-900 border border-violet-400/45 p-4 flex flex-col gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-bold text-violet-300">
                        Manage Staff Roles ({hud.isSuperAdmin ? `Owner: ${OWNER_USERNAME}` : 'Co-Owner 99% · Can add Tester & Admin'})
                      </h3>
                      <span className="text-[11px] font-mono-num text-violet-200/80">
                        {isBackendUnavailableMode()
                          ? '⚠ Offline / local mode: bans & powers only save on this browser.'
                          : 'Live server connected: bans & powers apply immediately to all players.'}
                      </span>
                    </div>
                    {isBackendUnavailableMode() && (
                      <div className="px-3 py-2 rounded-lg bg-amber-950/70 border border-amber-400/50 text-xs text-amber-100">
                        Live server backend is unreachable from this URL. Any ban or admin grant saved right now only affects this browser—open the live server app URL so bans, powers, and live player vision sync to every player.
                      </div>
                    )}
                    {adminManageMsg && (
                      <div className="px-3 py-1.5 rounded bg-slate-950 border border-violet-400/30 text-xs text-violet-100">
                        {adminManageMsg}
                      </div>
                    )}
                    <div className="flex flex-col gap-2.5 p-3 rounded-lg bg-slate-950/70 border border-white/10">
                      {/* 3 Tier Role Presets */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-slate-400 font-semibold mr-1">
                          Role Tier:
                        </span>
                        {(['helper', 'admin', ...(hud.isSuperAdmin ? ['co_owner'] : [])] as AdminRole[]).map(
                          (roleKey) => {
                            const preset = ADMIN_ROLE_PRESETS[roleKey];
                            const selected = adminGrantRole === roleKey;
                            return (
                              <button
                                key={roleKey}
                                type="button"
                                onClick={() => selectGrantRolePreset(roleKey)}
                                className={`px-2.5 py-1 rounded text-xs font-bold border cursor-pointer transition-colors ${
                                  selected
                                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                                    : 'bg-slate-900 text-slate-200 border-white/15 hover:bg-slate-800'
                                }`}
                                title={preset.desc}
                              >
                                {preset.label} ({preset.powerPct}%)
                              </button>
                            );
                          }
                        )}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={adminGrantUsername}
                          onChange={(e) => setAdminGrantUsername(e.target.value)}
                          placeholder="Enter player's guest username"
                          className="flex-1 px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-sm text-white focus:outline-none focus:border-violet-400"
                        />
                        <button
                          type="button"
                          onClick={() => handleGrantAdmin()}
                          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-500 hover:bg-violet-400 text-slate-950 text-xs font-bold cursor-pointer transition-colors shrink-0"
                        >
                          <UserPlus className="w-4 h-4" />
                          <span>Grant {ADMIN_ROLE_PRESETS[adminGrantRole].label}</span>
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {ADMIN_COMMANDS.map((cmd) => {
                          const checked = adminGrantPerms.includes(cmd.id);
                          return (
                            <button
                              key={cmd.id}
                              type="button"
                              onClick={() => toggleNewGrantPerm(cmd.id)}
                              className={`px-2.5 py-1 rounded text-xs font-medium border cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-violet-600 border-violet-300 text-white'
                                  : 'bg-slate-900 border-white/15 text-slate-400 hover:text-white'
                              }`}
                              title={cmd.desc}
                            >
                              {checked ? '✓ ' : ''}{cmd.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Registered Accounts Quick-Action List (zero-typo one-click grant / ban) */}
                    {registeredAccounts.length > 0 && (
                      <div className="flex flex-col gap-2 p-3 rounded-lg bg-slate-950/75 border border-sky-400/25">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-sky-200">
                            Registered Players ({registeredAccounts.length}) — One-Click Grant / Ban
                          </span>
                          <button
                            type="button"
                            onClick={() => void refreshAdminStaffData()}
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer"
                          >
                            Refresh
                          </button>
                        </div>
                        <div className="max-h-48 overflow-y-auto flex flex-col gap-1.5 pr-1">
                          {registeredAccounts.map((acc) => {
                            const protectedRow = acc.isOwner || (!hud.isSuperAdmin && acc.role === 'co_owner');
                            const isSelf = acc.usernameKey === guestAccount?.usernameKey;
                            return (
                              <div
                                key={acc.usernameKey}
                                className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-slate-900/90 border border-white/10 text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`font-semibold truncate ${
                                      acc.isBanned ? 'text-red-300 line-through' : 'text-white'
                                    }`}
                                  >
                                    {acc.username}
                                  </span>
                                  {acc.online && (
                                    <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                                      ONLINE
                                    </span>
                                  )}
                                  {acc.isOwner && (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                                      OWNER
                                    </span>
                                  )}
                                  {!acc.isOwner && acc.role !== 'none' && (
                                    <span className="px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-200 text-[10px] font-bold uppercase">
                                      {acc.role === 'helper' ? 'TESTER 25%' : acc.role === 'co_owner' ? 'CO-OWNER 99%' : 'ADMIN 75%'}
                                    </span>
                                  )}
                                  {acc.isBanned && (
                                    <span className="px-1.5 py-0.5 rounded bg-red-600/30 text-red-200 text-[10px] font-bold">
                                      BANNED
                                    </span>
                                  )}
                                </div>
                                {!protectedRow && !isSelf && (
                                  <div className="flex flex-wrap items-center gap-1 shrink-0">
                                    {!acc.isBanned && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleGrantAdmin(acc.username, 'helper', [...ADMIN_ROLE_PRESETS.helper.permissions])
                                          }
                                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-sky-700 text-sky-200 text-[10px] font-bold cursor-pointer"
                                        >
                                          Tester
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            handleGrantAdmin(acc.username, 'admin', [...ADMIN_ROLE_PRESETS.admin.permissions])
                                          }
                                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-violet-700 text-violet-200 text-[10px] font-bold cursor-pointer"
                                        >
                                          Admin
                                        </button>
                                        {hud.isSuperAdmin && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              handleGrantAdmin(acc.username, 'co_owner', [...ADMIN_ROLE_PRESETS.co_owner.permissions])
                                            }
                                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-amber-600 text-amber-200 text-[10px] font-bold cursor-pointer"
                                          >
                                            Co-Owner
                                          </button>
                                        )}
                                      </>
                                    )}
                                    {acc.isBanned ? (
                                      <button
                                        type="button"
                                        onClick={() => handleUnban(acc.usernameKey, acc.username)}
                                        className="px-2 py-0.5 rounded bg-emerald-700 hover:bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                                      >
                                        Unban
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleBanTarget(acc.username, 'Banned by staff')}
                                        className="px-2 py-0.5 rounded bg-red-800 hover:bg-red-600 text-red-100 text-[10px] font-bold cursor-pointer"
                                      >
                                        Ban
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col gap-2">
                      {adminGrants.length === 0 ? (
                        <div className="text-xs text-slate-400">
                          No staff grants configured yet.
                        </div>
                      ) : (
                        adminGrants.map((g) => {
                          const preset = ADMIN_ROLE_PRESETS[g.role];
                          const lockedForCaller = !hud.isSuperAdmin && g.role === 'co_owner';
                          return (
                            <div
                              key={g.usernameKey}
                              className="flex flex-col gap-2 p-3 rounded-lg bg-slate-950 border border-violet-400/30"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2 min-w-0">
                                  <span className="text-sm font-semibold text-violet-100 truncate">
                                    {g.username}
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-[10px] font-mono-num uppercase text-amber-200 font-bold">
                                    {preset.label} · {preset.powerPct}%
                                  </span>
                                </div>
                                <div className="flex flex-wrap gap-1.5 shrink-0">
                                  {!lockedForCaller && (
                                    <>
                                      <select
                                        value={g.role}
                                        onChange={(e) =>
                                          handleChangeExistingRole(g, e.target.value as AdminRole)
                                        }
                                        className="px-2 py-1 rounded bg-slate-900 border border-white/15 text-[11px] text-white cursor-pointer"
                                        aria-label={`Role for ${g.username}`}
                                      >
                                        <option value="helper">Tester (25%)</option>
                                        <option value="admin">Admin (75%)</option>
                                        {hud.isSuperAdmin && (
                                          <option value="co_owner">Co-Owner (99%)</option>
                                        )}
                                      </select>
                                      <button
                                        type="button"
                                        onClick={() => handleRevokeAdmin(g.usernameKey, g.username, g.role)}
                                        className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-rose-700 text-rose-200 text-xs font-bold cursor-pointer"
                                        title="Remove command access"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>Remove</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleBanTarget(g.username, 'Banned by staff')}
                                        className="flex items-center gap-1 px-2.5 py-1 rounded bg-red-900 hover:bg-red-700 border border-red-400/40 text-red-100 text-xs font-bold cursor-pointer"
                                        title="Remove access and ban this guest user"
                                      >
                                        <Ban className="w-3.5 h-3.5" />
                                        <span>Ban User</span>
                                      </button>
                                    </>
                                  )}
                                  {lockedForCaller && (
                                    <span className="text-[11px] text-slate-400 italic">
                                      Protected Co-Owner
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {ADMIN_COMMANDS.map((cmd) => {
                                  const on = g.permissions.includes(cmd.id);
                                  return (
                                    <button
                                      key={cmd.id}
                                      type="button"
                                      disabled={lockedForCaller}
                                      onClick={() => handleToggleExistingPerm(g, cmd.id)}
                                      className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                                        on
                                          ? 'bg-emerald-600/85 border-emerald-300/70 text-white'
                                          : 'bg-slate-900 border-white/10 text-slate-500 hover:text-slate-200'
                                      } ${lockedForCaller ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                                      title={cmd.desc}
                                    >
                                      {on ? '✓ ' : ''}{cmd.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Owner & Co-Owner: Banned Guest Usernames */}
                  <div className="md:col-span-2 rounded-lg bg-slate-900 border border-red-500/40 p-4 flex flex-col gap-3">
                    <h3 className="font-display text-lg font-bold text-red-300 flex items-center gap-2">
                      <Ban className="w-5 h-5" />
                      <span>Banned Guest Usernames</span>
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={banTargetInput}
                        onChange={(e) => setBanTargetInput(e.target.value)}
                        placeholder="Guest username"
                        className="px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-sm text-white focus:outline-none focus:border-red-400"
                      />
                      <input
                        type="text"
                        maxLength={160}
                        value={banReasonInput}
                        onChange={(e) => setBanReasonInput(e.target.value)}
                        placeholder="Reason (optional)"
                        className="px-3 py-2 rounded-lg bg-slate-950 border border-white/15 text-sm text-white focus:outline-none focus:border-red-400"
                      />
                      <button
                        type="button"
                        onClick={() => handleBanTarget()}
                        className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer transition-colors"
                      >
                        <Ban className="w-4 h-4" />
                        <span>Ban Guest User</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {bansList.length === 0 ? (
                        <div className="text-xs text-slate-400">No banned users yet.</div>
                      ) : (
                        bansList.map((b) => (
                          <div
                            key={b.banKey}
                            className="flex items-center gap-2 px-3 py-1.5 rounded bg-red-950/60 border border-red-400/35 text-xs text-red-100"
                          >
                            <span className="font-mono-num uppercase text-red-300">USER:</span>
                            <span className="font-medium">{b.targetValue}</span>
                            {b.reason && <span className="text-red-200/70">({b.reason})</span>}
                            <button
                              type="button"
                              onClick={() => handleUnban(b.banKey, b.targetValue)}
                              className="ml-1 px-2 py-0.5 rounded bg-slate-900 hover:bg-emerald-700 text-emerald-300 text-[11px] font-bold cursor-pointer"
                            >
                              Unban
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="pt-4 mt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {hasCmd('repair') && (
                  <button
                    type="button"
                    onClick={() => engineRef.current?.adminFullRepairAndHeal()}
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer transition-colors"
                  >
                    Full Heal + Armor + Guns
                  </button>
                )}
                {hasCmd('unlockAll') && (
                  <>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.adminTestClaimDailyLogin()}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer transition-colors"
                      title="Test Daily Login Bonus Claim"
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Test Daily Claim</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.adminUnlockAllTitles()}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white cursor-pointer transition-colors"
                      title="Unlock all 100 titles"
                    >
                      <Trophy className="w-3.5 h-3.5" />
                      <span>Unlock 100 Titles</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.adminUnlockAllBadges()}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer transition-colors"
                      title="Unlock all badges & platinum emperor"
                    >
                      <Crown className="w-3.5 h-3.5" />
                      <span>Unlock All Badges</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => engineRef.current?.adminUnlockAll()}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 cursor-pointer transition-colors"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Unlock Everything</span>
                    </button>
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => engineRef.current?.closeAdmin()}
                className="px-5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                Close [G]
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Live Player Tracker & First-Person Vision Modal */}
      {(trackerOpen || Boolean(spectatedPlayerKey)) &&
        guestAccount &&
        !isBanned &&
        hud &&
        (hud.isSuperAdmin || hud.isCoOwner || hud.adminRole === 'admin') && (
          <LiveTrackerModal
            players={trackerPlayers}
            selectedKey={spectatedPlayerKey}
            onSelectPlayer={(key) => setSpectatedPlayerKey(key)}
            onClose={() => {
              setTrackerOpen(false);
              setSpectatedPlayerKey(null);
            }}
            onRefresh={async () => {
              try {
                const res = await fetchAdminLivePlayers();
                setLivePlayersList(res.players);
                setAntiCheatRecords(res.antiCheatRecords);
              } catch (err) {
                setAdminManageMsg(err instanceof Error ? err.message : 'Could not refresh players.');
              }
            }}
            onAction={async (player, action) => {
              try {
                await performAntiCheatAction(
                  player.usernameKey,
                  action,
                  action === 'ban'
                    ? player.lastFlag || 'Cheating observed in Live Vision'
                    : undefined
                );
                if (action === 'reset_save') {
                  setAdminManageMsg(`Reset save for ${player.username} to safe starter defaults.`);
                } else if (action === 'clear_strikes') {
                  setAdminManageMsg(`Cleared anti-cheat strikes for ${player.username}.`);
                } else {
                  setAdminManageMsg(`Banned ${player.username} — disconnected and blocked live!`);
                  if (spectatedPlayerKey === player.usernameKey) {
                    setSpectatedPlayerKey(null);
                  }
                }
                const res = await fetchAdminLivePlayers();
                setLivePlayersList(res.players);
                setAntiCheatRecords(res.antiCheatRecords);
              } catch (err) {
                setAdminManageMsg(err instanceof Error ? err.message : 'Action failed.');
              }
            }}
            wsConnected={trackWsConnected}
            isLocalPreview={isLocalTrackerPreview}
            canModerate={Boolean(hud.isSuperAdmin || hud.isCoOwner)}
            statusMessage={adminManageMsg}
            selfKey={guestAccount.usernameKey}
          />
        )}

      {/* Daily Login Bonus Modal */}
      {dailyOpen && guestAccount && !isBanned && hud && (
        <DailyLoginModal
          dailyLogin={hud.dailyLogin}
          onClaim={handleClaimDailyLogin}
          onBuyNext={handleBuyNextDailyLogin}
          onClose={() => setDailyOpen(false)}
          busy={dailyBusy}
          errorMessage={dailyError}
          lastClaim={dailyLastClaim}
        />
      )}

      {/* Banned User Lockout Screen */}
      {isBanned && guestAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/95 p-6 text-center text-white">
          <div className="max-w-md rounded-xl border border-red-500/50 bg-slate-900 p-6 shadow-2xl flex flex-col items-center gap-3">
            <Ban className="w-12 h-12 text-red-400" />
            <h1 className="font-display text-2xl font-bold text-red-300">Account Banned</h1>
            <p className="text-sm text-slate-300">
              Your guest account ({guestAccount.username}) has been banned by staff.
              {banReason ? ` Reason: ${banReason}` : ''}
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              className="mt-2 px-5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-white font-bold text-sm cursor-pointer transition-colors"
            >
              Switch Guest Account
            </button>
          </div>
        </div>
      )}

      {/* Mandatory Guest Account Gate */}
      {authReady && !guestAccount && !webglError && (
        <GuestAuthModal onAuthenticated={applyAuthenticatedSession} />
      )}

      {/* Brief session check loading overlay */}
      {!authReady && !webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 text-white">
          <div className="px-5 py-3 rounded-xl border border-white/15 bg-slate-900 text-sm font-semibold text-amber-200">
            Checking guest session...
          </div>
        </div>
      )}

      {/* Multiplayer Rooms Modal */}
      {hud && guestAccount && roomsOpen && !isBanned && (
        <RoomsModal
          account={guestAccount}
          coins={hud.coins}
          activeRoom={activeRoom}
          myStatus={myMemberStatus}
          members={roomMembers}
          worldwideRooms={worldwideRooms}
          busy={roomsBusy}
          message={roomsMessage}
          onClose={() => setRoomsOpen(false)}
          onRefreshWorldwide={handleRefreshWorldwide}
          onCreateRoom={handleCreateRoom}
          onJoinCode={handleJoinRoom}
          onApproveMember={handleApproveMember}
          onRejectOrKick={handleRejectOrKick}
          onLeaveRoom={handleLeaveRoom}
          onCloseRoom={handleCloseRoom}
          isAdmin={canModRoomsNow}
          isOwner={Boolean(hud.isSuperAdmin)}
          onBanUser={handleQuickBanFromRoom}
          onProposeDuel={(_targetUid, targetName) => {
            const pvpCode = activeRoom?.roomCode || 'PVP_ARENA';
            setRoomsMessage(`Entering 10m PvP Arena (${pvpCode}) with ${targetName}!`);
            setRoomsOpen(false);
            engineRef.current?.startMode('pvp', 1, pvpCode);
          }}
        />
      )}

      {/* Social Hub Modal */}
      {socialOpen && guestAccount && hud && (
        <SocialHubModal
          open={socialOpen}
          initialTab={socialInitialTab}
          account={guestAccount}
          save={engineRef.current?.cloneSaveSnapshot() ?? hud.save}
          activeRoom={activeRoom}
          liveSocialTick={liveSocialTick}
          onClose={() => setSocialOpen(false)}
          onApplySave={(nextSave) => {
            engineRef.current?.applyServerSave(nextSave);
          }}
        />
      )}
    </div>
  );
}
