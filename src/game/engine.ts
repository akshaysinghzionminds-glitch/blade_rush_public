import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { sound } from './audio';
import { BattleRoyaleArena, GunEmplacements } from './battleRoyale';
import { CityEnvironment } from './city';
import { getDeviceProfile, moveSpatialFocus, resolveInputCode } from './deviceCompat';
import {
  ABILITIES,
  AbilityId,
  BOT_ARMOR_HEALTH,
  BOT_ATTACK_RANGE,
  BOT_MAX_HEALTH,
  BotAbilityId,
  CHARACTERS,
  CHEST_DEFS,
  CUSTOM_CHAR_NAME,
  CharacterDef,
  DEFAULT_BALANCE_CONFIG,
  DIFFICULTIES,
  DOUBLE_JUMP_COOLDOWN,
  DUPLICATE_REFUND,
  DifficultyConfig,
  DifficultyId,
  GAME_MODES,
  GameBalanceConfig,
  GameModeId,
  HEAL_HP_COST,
  InventoryEntry,
  KILLS_PER_STORM,
  KNIFE_TYPES,
  MAX_COINS,
  MAX_MEDKITS,
  MEDKIT_COST,
  MEDKIT_DROP_CHANCE,
  MEDKIT_HEAL_AMOUNT,
  PLATINUM_EMPEROR_COIN_MULT,
  PLATINUM_EMPEROR_COST,
  PLAYER_DASH_COOLDOWN,
  PLAYER_DASH_SPEED,
  PLAYER_DASH_TIME,
  PLAYER_EYE_HEIGHT,
  PLAYER_GRAVITY,
  PLAYER_JUMP_VELOCITY,
  PLAYER_MAX_HEALTH,
  PLAYER_RADIUS,
  PLAYER_SLIDE_COOLDOWN,
  PLAYER_SLIDE_SPEED,
  PLAYER_SLIDE_TIME,
  PLAYER_SPEED,
  PLAYER_THROW_COOLDOWN,
  PVP_MATCH_DURATION_SEC,
  RARITY_COLORS,
  RARITY_NAMES,
  SKILL_EVOLVE_STEP,
  SKILL_MAX_USES,
  SKILL_ROLL_COST,
  SKINS,
  STORM_DAMAGE,
  STORM_RADIUS,
  SaveData,
  TRAINER_LINES,
  abilityForRarity,
  applyDailyLoginClaim,
  applyPlayerDamageUpgrade,
  computeChestPullOdds,
  defaultSave,
  evaluateAutoRepair,
  getArmorMax,
  getArmorRepairCost,
  getArmorUpgradeCost,
  getBulkUpgradeCost,
  getCharacter,
  getCrateDropChance,
  getDamageUpgradeCost,
  getDuplicateKnifeRefund,
  getGunUpgradeCost,
  getSkillEvolutionInfo,
  getSkillLevelUpgradeCost,
  getWaveClearBonus,
  getWaveKillReward,
  knifeName,
  loadSave,
  normalizeBalanceConfig,
  normalizeCustomCharacter,
  normalizeSaveData,
  persistSave,
  pickEnemySkin,
  randomCharacter,
  rollChestDrop,
  rollRandomAbility,
  rollRarity,
  sameKnife,
} from './gameData';
import { DUEL_ROOM_CENTER, DUEL_ROOM_HALF, DuelArenaRoom } from './duelArena';
import { createKnifeVisual, createPedestal, RobloxRig3D } from './models';
import { createProceduralTextures, createSignSprite, createStreakSprite, TexturePack } from './textures';
import type { AdminCommand, AdminRole, PvpKillEvent, PvpMatchState, PvpThrowEvent } from './multiplayer';
import {
  BADGE_DEFS,
  TITLE_DEFS,
  type BadgeId,
  DIVINE_TITLE_IDS,
  QUEST_DEFS,
  type ProgressionEvalContext,
  type QuestPeriod,
  TITLE_TIER_META,
  countClaimableQuests,
  getBadgeById,
  getBadgeMultipliers,
  getBadgeStatus,
  getDivineProgress,
  getNewlyUnlockedTitles,
  getTitleById,
  hasAllDivineTitles,
  recordQuestProgress,
  syncQuestPeriods,
} from './progression';
import { type DailyLoginClaimResult, type DailyLoginState, evaluateDailyLogin } from './dailyLogin';
import { SpawnPortalRooms } from './spawnRooms';
import { AimGuideTrajectory } from './aimGuide';
import { DamageTracker, type DamageStatsSnapshot } from './damageTracker';
import {
  TURRET_BULLET_DEFS,
  TURRET_NAMES,
  TURRET_SKINS,
  defaultTurretSkins,
  defaultTurretBullets,
  type TurretBulletType,
} from './turretData';

export interface PvpLeaderboardRow {
  uid: string;
  displayName: string;
  kills: number;
  deaths: number;
  streak: number;
}

export interface HudSnapshot {
  health: number;
  maxHealth: number;
  armorHp: number;
  armorMax: number;
  armorLevel: number;
  damageLevel: number;
  gunLevel: number;
  skillLevel: number;
  gunsAlive: number;
  gunsTotal: number;
  gunsRepairCost: number;
  coins: number;
  inWave: boolean;
  battleActive: boolean;
  waveNumber: number;
  waveKillReward: number;
  nextWaveIn: number;
  difficulty: DifficultyId | null;
  gameMode: GameModeId | null;
  inDuelRoom: boolean;
  duelStreak: number;
  pvpRoomCode: string;
  pvpTimeLeft: number;
  pvpMatchEnded: boolean;
  pvpWinnerName: string;
  pvpKills: number;
  pvpDeaths: number;
  pvpLeaderboard: PvpLeaderboardRow[];
  botsLeft: number;
  enemiesKilled: number;
  enemiesTarget: number;
  stormCharges: number;
  killProgress: number;
  killsPerStorm: number;
  equippedAbility: AbilityId | '';
  abilityUsesLeft: number;
  abilityMaxUses: number;
  abilityCooldown: number;
  skillEvolvedName: string;
  skillEvolutionTier: number;
  asuraDemonActive: boolean;
  asuraTimeLeft: number;
  activeBuffText: string;
  slideCooldown: number;
  dashCooldown: number;
  doubleJumpCooldown: number;
  controllerConnected: boolean;
  promptText: string;
  statusText: string;
  warningText: string;
  toastText: string;
  toastColor: string;
  dialogueSpeaker: string;
  dialogueText: string;
  bannerText: string;
  shadeColor: string;
  menuOpen: boolean;
  menuTitle: string;
  lockerOpen: boolean;
  lockerInfo: string;
  shopOpen: boolean;
  shopMessage: string;
  guideOpen: boolean;
  progressionOpen: boolean;
  progressionMessage: string;
  equippedTitleName: string;
  equippedTitleColor: string;
  claimableQuestCount: number;
  divineTitlesUnlocked: number;
  divineTitlesTotal: number;
  hasAllDivineTitles: boolean;
  testerUnlockedByDivine: boolean;
  dailyLogin: DailyLoginState;
  dailyLoginClaimable: boolean;
  ownedBadges: BadgeId[];
  badgeCoinMult: number;
  badgeDmgMult: number;
  badgeArmorMult: number;
  adminOpen: boolean;
  adminMessage: string;
  adminAuthorized: boolean;
  isSuperAdmin: boolean;
  isCoOwner: boolean;
  adminRole: AdminRole | 'owner' | 'emperor' | 'none';
  adminPermissions: AdminCommand[];
  balanceConfig: GameBalanceConfig;
  pointerLocked: boolean;
  hitMarker: number;
  muted: boolean;
  medkits: number;
  armorNeedsRepair: boolean;
  turretsNeedRepair: boolean;
  totalRepairCostR: number;
  skillCutscene: {
    id: AbilityId;
    name: string;
    subtitle: string;
    color: string;
    accent: string;
    progress: number;
    duration: number;
    isPreview: boolean;
    evolutionTier?: number;
    evolutionLabel?: string;
  } | null;
  lastUnboxedKnife: {
    entry: InventoryEntry;
    chestRarity: number;
    rolledRarity: number;
    pityTriggered: 'none' | 'epic' | 'legendary' | 'mythic';
    rarityPct: number;
    oneInRarity: string;
    exactItemPct: number;
    oneInExactItem: string;
    extraLines: string[];
    showCutscene: boolean;
    fastMode?: boolean;
    openedCount?: number;
    timestamp: number;
  } | null;
  lastRolledSkill: {
    rolledId: AbilityId;
    timestamp: number;
  } | null;
  save: SaveData;
  damageStats: DamageStatsSnapshot;
  isAiming: boolean;
  turretSkins: number[];
  turretBulletTypes: TurretBulletType[];
  attackCharge: number; // 0..1 hold power (1 = 2x damage, same throw distance)
  attackCharging: boolean;
  inStabRange: boolean;
  targetDistance: number | null;
  hitLabel: string;
  hitLabelTimer: number;
  practiceStats: PracticeStatsSnapshot;
}

export interface PracticeStatsSnapshot {
  shots: number;
  hits: number;
  misses: number;
  accuracy: number;
  stabs: number;
  chargedHits: number;
  eliminations: number;
  streak: number;
  bestStreak: number;
  lastDistance: number | null;
  avgDistance: number | null;
  lastHitType: 'STAB' | 'CHARGED STAB 2×' | 'MAX POWER 2×' | 'HIT' | 'MISS' | '';
  lastHitDamage: number;
}

interface AABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

interface BotEntity {
  id: number;
  name: string;
  group: THREE.Group;
  rig: RobloxRig3D;
  health: number;
  maxHealth: number;
  armor: number;
  armored: boolean;
  speed: number;
  damage: number;
  attackCooldown: number;
  attackTimer: number;
  dead: boolean;
  deathScale: number;
  hitFlash: number;
  streak: number;
  streakSprite: THREE.Sprite | null;
  spawnSlot?: number;
  knifeType: number;
  knifeSkin: number;
  ability: BotAbilityId;
  abilityCd: number;
  throwCd: number;
  strafeDir: number;
  strafeTimer: number;
  vy: number;
  dodgeCd: number;
  wanderHeading?: number;
  wanderTimer?: number;
  isTrainingBot?: boolean;
}

interface KnifeEntity {
  mesh: THREE.Group;
  visual: THREE.Group;
  vel: THREE.Vector3;
  gravityScale: number;
  spin: number;
  damage: number;
  stuck: boolean;
  life: number;
  attachedBot: BotEntity | null;
  localOffset: THREE.Vector3;
  ownerBot: BotEntity | null;
  chargeRatio?: number;
  throwOrigin?: THREE.Vector3;
  countedMiss?: boolean;
}

interface SmokeEntity {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  radius: number;
  remaining: number;
  active: boolean;
  followPlayer: boolean;
  pos: THREE.Vector3;
  dps?: number;
  tickAcc?: number;
  baseOpacity?: number;
  hitsPlayerOnly?: boolean;
  pullStrength?: number;
}

interface StormRingEntity {
  group: THREE.Group;
  elapsed: number;
  duration: number;
}

interface MedkitEntity {
  mesh: THREE.Group;
  pos: THREE.Vector3;
  life: number;
  bobPhase: number;
}

interface SparkEntity {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface SkillCutsceneState {
  id: AbilityId;
  name: string;
  subtitle: string;
  color: string;
  accent: string;
  elapsed: number;
  duration: number;
  fovBoost: number;
  rollAmt: number;
  isPreview: boolean;
  evolutionTier: number;
  evolutionLabel: string;
}

interface NpcZone {
  pos: THREE.Vector3;
  kind: 'crates' | 'talk' | 'guide' | 'gun' | 'portal';
  prompt: string;
  gunIndex?: number;
  speaker?: string;
  lines?: string[];
  cityZone?: { hidden?: boolean };
  portalMode?: GameModeId;
}

const ARENA_HALF = 62.0;
const START_POS = new THREE.Vector3(0, 0, 12);
const MOUSE_SENS = 0.0028;
const STAB_RANGE = 4.2;
const CHARGE_FULL_TIME = 0.85;
const PRACTICE_BOT_COUNT = 8;

// Pre-allocated scratch math helpers (zero GC inside tick)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

function detectSoftwareRenderer(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return true;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createSafeRenderer(): THREE.WebGLRenderer {
  try {
    return new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    });
  } catch {
    return new THREE.WebGLRenderer({
      antialias: false,
      precision: 'mediump',
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    });
  }
}

export class KnifeArenaEngine {
  private readonly container: HTMLElement;
  private readonly onSnapshot: (snap: HudSnapshot) => void;
  private readonly isSoftwareGl: boolean;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly textures: TexturePack;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private cinemaPass: ShaderPass | null = null;

  // Scene groups
  private readonly wavesGroup = new THREE.Group();
  private readonly remoteGroup = new THREE.Group();
  private readonly handGroup = new THREE.Group();
  private viewmodelMesh: THREE.Group | null = null;
  private showcaseRig: RobloxRig3D;
  private city: CityEnvironment | null = null;
  private brArena: BattleRoyaleArena | null = null;
  private duelArena: DuelArenaRoom | null = null;
  private guns: GunEmplacements | null = null;
  private spawnRooms: SpawnPortalRooms | null = null;
  private aimGuide: AimGuideTrajectory | null = null;
  private readonly damageTracker = new DamageTracker();
  private isAiming = false;
  private isHoldingThrow = false;
  private pointerDownTime = 0;
  private hasFriendConnected = false;
  private portalCooldown = 0;
  private dustPoints: THREE.Points | null = null;
  private readonly remotePlayers = new Map<
    string,
    {
      group: THREE.Group;
      rig: RobloxRig3D;
      label: THREE.Sprite;
      characterName: string;
      labelText: string;
      targetPos: THREE.Vector3;
      targetYaw: number;
    }
  >();

  // Colliders & NPCs
  private readonly colliders: AABB[] = [];
  private readonly npcs: NpcZone[] = [];

  // Entities
  private nextBotId = 1;
  private bots: BotEntity[] = [];
  private knives: KnifeEntity[] = [];
  private smokes: SmokeEntity[] = [];
  private stormRings: StormRingEntity[] = [];
  private medkitsWorld: MedkitEntity[] = [];
  private sparks: SparkEntity[] = [];
  private fxRings: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    life: number;
    maxLife: number;
    targetRadius: number;
  }> = [];
  private fxBeams: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    life: number;
    maxLife: number;
  }> = [];
  private skillCutscene: SkillCutsceneState | null = null;

  // Saved & account state
  private save: SaveData;
  private accountKey: string | null = null;
  private authBlocked = true;
  private onSaveChange?: (save: SaveData) => void;

  // Player state
  private playerPos = START_POS.clone();
  private playerVel = new THREE.Vector3();
  private playerYaw = 0;
  private playerPitch = 0;
  private playerOnGround = true;
  private doubleJumpCd = 0;
  private doubleJumpUsed = false;
  private prevJumpDown = false;
  private playerHealth = PLAYER_MAX_HEALTH;
  private slideTimer = 0;
  private slideCd = 0;
  private slideDir = new THREE.Vector3();
  private dashTimer = 0;
  private dashCd = 0;
  private dashDir = new THREE.Vector3();
  private throwCd = 0;
  private viewmodelRecoil = 0;
  private bobTime = 0;

  // Wave, PvP & ability state
  private worldTime = 1.0;
  private inWave = false;
  private battleActive = false; // stays true between waves; only clears when player is defeated/lobby
  private waveNumber = 0;
  private nextWaveTimer = 0;
  private shakeTimer = 0;
  private currentDiff: DifficultyId | null = null;
  private gameMode: GameModeId | null = null;
  private inDuelRoom = false;
  private duelStreak = 0;
  private duelRespawnQueue: Array<{ timer: number; slot?: number }> = [];
  private pvpRoomCode = 'PVP_ARENA';
  private pvpTimeLeft = PVP_MATCH_DURATION_SEC;
  private pvpMatchEnded = false;
  private pvpWinnerName = '';
  private pvpKills = 0;
  private pvpDeaths = 0;
  private pvpLeaderboard: PvpLeaderboardRow[] = [];
  private onPvpJoin?: (roomCode: string, characterName: string, knifeLabel: string) => void;
  private onPvpLeave?: () => void;
  private onPvpThrow?: (origin: [number, number, number], dir: [number, number, number], knifeType: number, knifeSkin: number) => void;
  private onPvpHit?: (targetUid: string, damage: number) => void;
  private onPvpRematch?: () => void;
  private diffSettings: DifficultyConfig = DIFFICULTIES.Normal;
  private toSpawn = 0;
  private enemiesKilled = 0;
  private enemiesTarget = 0;
  private spawnAcc = 0;
  private stormCharges = 0;
  private killProgress = 0;
  private abilityCd = 0;
  private cutscene = false;
  private asuraTimers: number[] = [];
  private asuraActiveLeft = 0;
  private asuraRunning = false;
  private asuraDemonActive = false;
  private buffWindwalkLeft = 0;
  private buffBloodlustLeft = 0;
  private buffRicochetLeft = 0;
  private buffMagnetLeft = 0;
  private buffBerserkLeft = 0;
  private buffOverdriveLeft = 0;
  private buffOverchargeLeft = 0;
  private buffEclipseLeft = 0;
  private shieldAbsorb = 0;
  private chronoSlowLeft = 0;
  private skillKillXp = 0;

  // Live Player Vision capture + Anti-Cheat Integrity
  private visionCanvas: HTMLCanvasElement | null = null;
  private visionCtx: CanvasRenderingContext2D | null = null;
  private lastVisionCaptureAt = 0;
  private lastVisionFrame = '';
  private visionHighRate = false;
  private integrityHash = '';
  private tamperFlags: string[] = [];

  // UI/HUD state
  private menuOpen = false;
  private menuTitle = 'Pick one of the 4 modes to jump into battle';
  private lockerOpen = false;
  private lockerInfo = 'Open a crate to unlock knives, skins, abilities, and characters.';
  private lastUnboxedKnife: HudSnapshot['lastUnboxedKnife'] = null;
  private lastRolledSkill: HudSnapshot['lastRolledSkill'] = null;
  private shopOpen = false;
  private shopMessage = 'Spend coins to upgrade Armor & Damage (Lv.1 → ∞) or repair & heal.';
  private guideOpen = false;
  private progressionOpen = false;
  private progressionMessage = 'Complete Daily, Weekly & Monthly quests, unlock 100 titles, and earn badges!';
  private adminOpen = false;
  private adminMessage = 'Owner Admin Access verified — grant coins, crates, skins, skills & admins.';
  private adminAuthorized = false;
  private isSuperAdmin = false;
  private isCoOwner = false;
  private isAccountBanned = false;
  private grantedAdminFlag = false;
  private grantedPermissions: AdminCommand[] = [];
  private grantedRole: AdminRole | 'none' = 'none';
  private adminRole: AdminRole | 'owner' | 'emperor' | 'none' = 'none';
  private adminPermissions: AdminCommand[] = [];
  private balanceConfig: GameBalanceConfig = { ...DEFAULT_BALANCE_CONFIG };
  private externalModalOpen = false;
  private statusText = '';
  private statusTimer = 0;
  private warningText = '';
  private warningTimer = 0;
  private toastText = '';
  private toastColor = '#ffffff';
  private toastTimer = 0;
  private dialogueSpeaker = '';
  private dialogueText = '';
  private dialogueTimer = 0;
  private bannerText = '';
  private shadeColor = 'rgba(0,0,0,0)';
  private hitMarker = 0;
  private hitLabel = '';
  private hitLabelTimer = 0;
  private damageFlash = 0;
  private attackHolding = false;
  private attackCharge = 0;
  private stabSwingTimer = 0;
  private practiceStats: PracticeStatsSnapshot = {
    shots: 0,
    hits: 0,
    misses: 0,
    accuracy: 0,
    stabs: 0,
    chargedHits: 0,
    eliminations: 0,
    streak: 0,
    bestStreak: 0,
    lastDistance: null,
    avgDistance: null,
    lastHitType: '',
    lastHitDamage: 0,
  };
  private practiceDistanceSum = 0;
  private practiceDistanceCount = 0;

  // Input & Gamepad state
  private readonly keys = new Set<string>();
  private pointerLocked = false;
  private isDragging = false;
  private dragMoved = false;
  private activeDragPointerId: number | null = null;
  private activeDragIsTouch = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchJumpQueued = false;
  private touchSlideQueued = false;
  private controllerConnected = false;
  private gpMoveX = 0;
  private gpMoveY = 0;
  private gpJumpDown = false;
  private prevGpButtons: boolean[] = [];
  private readonly deviceProfile = getDeviceProfile();

  // Loop
  private frameId = 0;
  private lastTime = 0;
  private disposed = false;
  private contextLost = false;
  private lastSnapshotTime = 0;

  constructor(container: HTMLElement, onSnapshot: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onSnapshot = onSnapshot;
    this.save = loadSave();

    this.renderer = createSafeRenderer();
    this.isSoftwareGl = detectSoftwareRenderer(this.renderer.getContext());
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.touchAction = 'none';
    container.appendChild(canvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#6b92bf');
    this.scene.fog = new THREE.FogExp2('#7aa0c9', 0.0048);

    // Zero-dependency studio PMREM reflections so metallic & Fade blades gleam on every device
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch {
      // Fallback to direct hemisphere + sun + rim lights
    }

    this.camera = new THREE.PerspectiveCamera(
      75,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.1,
      340
    );
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // First-person viewmodel mount
    this.handGroup.position.set(0.32, -0.28, -0.52);
    this.camera.add(this.handGroup);

    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());
    this.showcaseRig = new RobloxRig3D(this.textures.contactShadow);

    this.buildLighting();
    this.buildWorld();
    this.scene.add(this.wavesGroup);

    this.refreshViewmodel();
    this.refreshShowcase();
    this.resetPlayer();

    if (!this.isSoftwareGl) {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const pr = this.renderer.getPixelRatio();
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.22, 0.28, 0.98);
      this.composer.addPass(this.bloomPass);
      this.cinemaPass = new ShaderPass({
        uniforms: {
          tDiffuse: { value: null },
          resolution: { value: new THREE.Vector2(Math.max(1, w * pr), Math.max(1, h * pr)) },
          sharpness: { value: 0.18 },
          contrast: { value: 1.06 },
          saturation: { value: 1.12 },
          vignette: { value: 0.2 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D tDiffuse;
          uniform vec2 resolution;
          uniform float sharpness;
          uniform float contrast;
          uniform float saturation;
          uniform float vignette;
          varying vec2 vUv;
          void main() {
            vec2 texel = 1.0 / resolution;
            vec3 c = texture2D(tDiffuse, vUv).rgb;
            vec3 blur = (
              texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)).rgb +
              texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)).rgb +
              texture2D(tDiffuse, vUv + vec2(0.0, texel.y)).rgb +
              texture2D(tDiffuse, vUv - vec2(0.0, texel.y)).rgb
            ) * 0.25;
            vec3 sharp = max(vec3(0.0), c + (c - blur) * sharpness);
            // Richer contrast without lifting overall brightness
            vec3 graded = max(vec3(0.0), (sharp - 0.5) * contrast + 0.49);
            float luma = dot(graded, vec3(0.2126, 0.7152, 0.0722));
            graded = mix(vec3(luma), graded, saturation);
            float dist = distance(vUv, vec2(0.5));
            float vig = 1.0 - smoothstep(0.45, 0.92, dist) * vignette;
            gl_FragColor = vec4(max(vec3(0.0), graded * vig), 1.0);
          }
        `,
      });
      this.composer.addPass(this.cinemaPass);
      this.composer.addPass(new OutputPass());
      this.renderer.compile(this.scene, this.camera);
    }
    this.syncCamera(0);
    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitSnapshot(true);

    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private buildLighting(): void {
    const hemi = new THREE.HemisphereLight('#b8d4f5', '#4e4d48', 0.72);
    hemi.position.set(0, 50, 0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#ffdca8', 1.65);
    sun.position.set(34, 48, 28);
    sun.castShadow = !this.isSoftwareGl;
    const shadowSize = !this.isSoftwareGl && this.renderer.capabilities.maxTextureSize >= 4096 ? 4096 : 2048;
    sun.shadow.mapSize.width = shadowSize;
    sun.shadow.mapSize.height = shadowSize;
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 140;
    const d = 52;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.00035;
    sun.shadow.normalBias = 0.022;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight('#7ab2f5', 0.68);
    rim.position.set(-28, 18, -32);
    this.scene.add(rim);

    // Realistic atmospheric gradient sky dome with warm horizon & sun halo
    const skyGeo = new THREE.SphereGeometry(260, 24, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color('#1d4b88') },
        midColor: { value: new THREE.Color('#6b9fd3') },
        horizonColor: { value: new THREE.Color('#cfdbe8') },
        sunDir: { value: new THREE.Vector3(34, 48, 28).normalize() },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 midColor;
        uniform vec3 horizonColor;
        uniform vec3 sunDir;
        varying vec3 vWorldPos;
        void main() {
          vec3 dir = normalize(vWorldPos);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
          col = mix(col, topColor, smoothstep(0.28, 0.85, h));
          float sunDot = max(dot(dir, sunDir), 0.0);
          col += vec3(1.0, 0.9, 0.68) * pow(sunDot, 22.0) * 0.42;
          col += vec3(1.0, 0.98, 0.92) * smoothstep(0.996, 0.9992, sunDot) * 1.1;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Subtle sunlit floating dust motes across the city
    const dustCount = this.isSoftwareGl ? 70 : 180;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 115;
      dustPos[i * 3 + 1] = 0.8 + Math.random() * 14;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 115;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#fff6db',
      size: 0.22,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.dustPoints);
  }

  private buildWorld(): void {
    this.scene.add(this.remoteGroup);
    // Distant skyline silhouettes framing the city horizon for greater depth & realism
    const skylineMat = new THREE.MeshBasicMaterial({ color: '#6b85a3' });
    for (let i = 0; i < 36; i++) {
      const ang = (i / 36) * Math.PI * 2;
      const dist = 132 + (i % 3) * 18;
      const w = 14 + ((i * 7) % 16);
      const h = 34 + ((i * 19) % 52);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, w), skylineMat);
      tower.position.set(Math.cos(ang) * dist, h * 0.5 - 1, Math.sin(ang) * dist);
      this.scene.add(tower);
    }

    // Full realistic 3D city with streets, buildings, vehicles, fountain, and 26 Roblox-build NPCs
    this.city = new CityEnvironment(this.textures);
    this.scene.add(this.city.group);
    for (const c of this.city.colliders) {
      this.colliders.push(c);
    }
    for (const z of this.city.npcZones) {
      this.npcs.push({
        pos: z.pos,
        kind: z.kind === 'guide' ? 'guide' : 'talk',
        prompt: z.prompt,
        speaker: z.name,
        lines: z.lines,
        cityZone: z,
      });
    }

    // Character Showcase Pedestal (-14, 0, -4) — solid collider
    const pedPos = new THREE.Vector3(-14, 0, -4);
    this.scene.add(createPedestal(pedPos));
    this.showcaseRig.root.position.set(pedPos.x, 0.4, pedPos.z);
    this.scene.add(this.showcaseRig.root);
    this.colliders.push({
      minX: pedPos.x - 1.15,
      maxX: pedPos.x + 1.15,
      minY: 0,
      maxY: 2.35,
      minZ: pedPos.z - 1.15,
      maxZ: pedPos.z + 1.15,
    });
    const pedSign = createSignSprite('YOUR CHARACTER', '#a78bfa');
    pedSign.position.set(pedPos.x, 3.0, pedPos.z);
    this.scene.add(pedSign);

    // Underground Battle Royale Reinforcement Arena (rises out of ground when enemies attack)
    this.brArena = new BattleRoyaleArena();
    this.scene.add(this.brArena.groundCrackGroup);
    this.scene.add(this.brArena.group);

    // Separate Floating PvP Stronghold Sky Arena (isolated at z = -240)
    this.duelArena = new DuelArenaRoom(this.textures);
    this.scene.add(this.duelArena.group);

    // 4 Mode Spawn Portal Chambers at spawn plaza (Wave, Blitz, Boss Rush, 1v1 Friend Arena)
    this.spawnRooms = new SpawnPortalRooms();
    this.scene.add(this.spawnRooms.group);

    // Knife Aiming Trajectory Guide Line
    this.aimGuide = new AimGuideTrajectory();
    this.scene.add(this.aimGuide.group);

    // 6 Automated Defense Gun Emplacements (deployed ONLY in Wave mode!)
    this.guns = new GunEmplacements(
      this.save.gunLevel,
      this.save.turretSkins,
      this.save.turretBulletTypes
    );
    this.guns.setVisible(false);
    this.scene.add(this.guns.group);
    this.guns.interactPositions.forEach((gp, idx) => {
      this.npcs.push({
        pos: gp,
        kind: 'gun',
        gunIndex: idx,
        prompt: 'Press E / B to upgrade Defense Guns',
      });
    });
    this.recomputeEffectiveAccess();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  private handleVisibilityChange = (): void => {
    if (!document.hidden) {
      this.lastTime = performance.now();
    } else if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  };

  private handleContextRestored = (): void => {
    if (this.disposed) return;
    this.contextLost = false;
    this.lastTime = performance.now();
    this.scheduleNextFrame();
  };

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w, h);
    }
    if (this.cinemaPass) {
      const pr = this.renderer.getPixelRatio();
      this.cinemaPass.material.uniforms.resolution.value.set(Math.max(1, w * pr), Math.max(1, h * pr));
    }
  };

  private handlePointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitSnapshot(true);
  };

  private isTypingInInput(target?: EventTarget | null): boolean {
    const check = (el: Element | null | undefined) => {
      if (!el) return false;
      const tag = el.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
      return (el as HTMLElement).isContentEditable === true;
    };
    if (check(document.activeElement)) return true;
    if (target instanceof Element && check(target)) return true;
    return false;
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const code = resolveInputCode(e);
    if (!code) return;
    if (this.isTypingInInput(e.target)) {
      if (code === 'Escape' && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      return;
    }

    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Backspace'].includes(code)) {
      e.preventDefault();
    }
    sound.unlock();

    // TV remote & Wii D-Pad navigation when any menu/dialog is open
    if (this.isMenusOpen()) {
      if (code === 'ArrowUp') {
        moveSpatialFocus('up');
        return;
      }
      if (code === 'ArrowDown') {
        moveSpatialFocus('down');
        return;
      }
      if (code === 'ArrowLeft') {
        moveSpatialFocus('left');
        return;
      }
      if (code === 'ArrowRight') {
        moveSpatialFocus('right');
        return;
      }
    }

    if (code === 'KeyP' || code === 'Equal') {
      if (this.menuOpen) {
        this.closeMenu();
      } else if (!this.cutscene) {
        this.openMenu('Choose a mode — endless waves will enter the city');
      }
      return;
    }

    if ((code === 'KeyL' || code === 'Minus') && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (this.battleActive || this.inWave || this.inDuelRoom || this.gameMode !== null) {
        this.leaveToLobby();
        return;
      }
    }

    if (code === 'KeyU') {
      if (this.shopOpen) {
        this.closeShop();
      } else if (!this.cutscene) {
        this.openShop();
      }
      return;
    }

    if (code === 'KeyB') {
      if (this.guideOpen) {
        this.closeGuide();
      } else if (!this.cutscene) {
        this.openGuide();
      }
      return;
    }

    if (code === 'KeyJ') {
      if (this.progressionOpen) {
        this.closeProgression();
      } else if (!this.cutscene) {
        this.openProgression();
      }
      return;
    }

    if (code === 'KeyG') {
      if (this.adminOpen) {
        this.closeAdmin();
      } else if (this.adminAuthorized && !this.cutscene) {
        this.openAdmin();
      }
      return;
    }

    if (code === 'Escape' || code === 'KeyM' || code === 'Backspace') {
      if (this.progressionOpen) {
        this.closeProgression();
      } else if (this.guideOpen) {
        this.closeGuide();
      } else if (this.adminOpen) {
        this.closeAdmin();
      } else if (this.shopOpen) {
        this.closeShop();
      } else if (this.lockerOpen) {
        this.closeLocker();
      } else if (this.menuOpen) {
        this.closeMenu();
      } else if (!this.cutscene) {
        this.openMenu('Paused — press P or choose a mode');
      }
      return;
    }

    if (this.isMenusOpen() || this.cutscene) return;

    this.keys.add(code);

    if (e.repeat) return;
    if (code === 'KeyF' || code === 'Digit1') {
      this.useAbility();
    } else if (code === 'KeyQ' || code === 'Digit2') {
      this.useQuickDash();
    } else if (code === 'KeyR') {
      this.repairAllWithR();
    } else if (code === 'KeyH') {
      this.useMedkit();
    } else if (code === 'KeyE') {
      this.interact();
    } else if (code === 'Enter' || code === 'NumpadEnter') {
      this.beginAttackHold();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    const code = resolveInputCode(e);
    if (!code) return;
    this.keys.delete(code);
    if (code === 'Enter' || code === 'NumpadEnter') {
      if (this.attackHolding) this.releaseAttackHold();
    }
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.isMenusOpen() || this.cutscene) return;
    if (e.pointerType !== 'touch' && e.button !== 0) return;
    sound.unlock();
    if (this.pointerLocked) {
      this.beginAttackHold();
      return;
    }
    const isTouch = e.pointerType === 'touch';
    if (!isTouch && this.deviceProfile.supportsPointerLock) {
      // Attempt pointer lock for desktop mouse while keeping drag-to-look on TV/Wii/iframe/mobile
      try {
        this.renderer.domElement.requestPointerLock?.();
      } catch {
        // Fallback drag aim handles iframe/TV/Wii restrictions
      }
    }
    if (this.activeDragPointerId !== null) return;
    this.isDragging = true;
    this.activeDragPointerId = e.pointerId;
    this.activeDragIsTouch = isTouch;
    this.dragMoved = false;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    // Allow hold-to-charge or tap-to-stab/throw when not dragging the camera
    this.beginAttackHold();
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.isMenusOpen() || this.cutscene) return;
    if (this.pointerLocked) {
      this.playerYaw -= e.movementX * MOUSE_SENS;
      this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - e.movementY * MOUSE_SENS, -1.32, 1.32);
    } else if (this.isDragging && this.activeDragPointerId === e.pointerId) {
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      const tapSlop = this.activeDragIsTouch ? 8 : 2;
      if (Math.abs(dx) + Math.abs(dy) > tapSlop) {
        this.dragMoved = true;
        // Cancel hold charge while user drags screen to aim
        this.cancelAttackHold();
      }
      const sens = this.activeDragIsTouch ? MOUSE_SENS * 2.1 : MOUSE_SENS * 1.45;
      this.playerYaw -= dx * sens;
      this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - dy * sens, -1.32, 1.32);
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (this.pointerLocked) {
      if (this.attackHolding) this.releaseAttackHold();
      return;
    }
    if (this.activeDragPointerId !== null && e.pointerId !== this.activeDragPointerId) return;
    if (this.isDragging && !this.dragMoved && !this.isMenusOpen() && !this.cutscene) {
      if (this.attackHolding) this.releaseAttackHold();
      else this.throwKnife(0);
    } else {
      this.cancelAttackHold();
    }
    this.isDragging = false;
    this.activeDragPointerId = null;
    this.activeDragIsTouch = false;
  };

  private isMenusOpen(): boolean {
    return (
      this.authBlocked ||
      this.menuOpen ||
      this.lockerOpen ||
      this.shopOpen ||
      this.adminOpen ||
      this.guideOpen ||
      this.progressionOpen ||
      this.externalModalOpen
    );
  }

  private pollGamepad(dt: number): void {
    const getGamepads = typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function'
      ? () => navigator.getGamepads()
      : null;
    if (!getGamepads) return;
    const pads = getGamepads();
    let activePad: Gamepad | null = null;
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (p && p.connected) {
        activePad = p;
        break;
      }
    }
    const wasConnected = this.controllerConnected;
    this.controllerConnected = Boolean(activePad);
    if (!activePad) {
      this.gpMoveX = 0;
      this.gpMoveY = 0;
      this.gpJumpDown = false;
      this.prevGpButtons = [];
      if (wasConnected) this.emitSnapshot(true);
      return;
    }
    if (!wasConnected) this.emitSnapshot(true);

    const isPressed = (idx: number): boolean => {
      const btn = activePad!.buttons[idx];
      return Boolean(btn && (btn.pressed || btn.value > 0.45));
    };
    const isFresh = (idx: number): boolean => isPressed(idx) && !this.prevGpButtons[idx];

    // Start / Options / Wii Plus toggles Modes menu cleanly even inside menus
    if (isFresh(9)) {
      if (this.guideOpen) this.closeGuide();
      else if (this.adminOpen) this.closeAdmin();
      else if (this.shopOpen) this.closeShop();
      else if (this.lockerOpen) this.closeLocker();
      else if (this.progressionOpen) this.closeProgression();
      else if (this.menuOpen) this.closeMenu();
      else if (!this.cutscene) this.openMenu('Paused — Controller Menu');
    }

    // Back / Select / Share / Wii Minus leaves the active mode to the Lobby
    if (isFresh(8) && (this.battleActive || this.inWave || this.inDuelRoom || this.gameMode !== null)) {
      this.leaveToLobby();
      this.prevGpButtons = activePad.buttons.map((_, idx) => isPressed(idx));
      return;
    }

    if (this.isMenusOpen() || this.cutscene) {
      if (isFresh(12)) moveSpatialFocus('up');
      else if (isFresh(13)) moveSpatialFocus('down');
      else if (isFresh(14)) moveSpatialFocus('left');
      else if (isFresh(15)) moveSpatialFocus('right');
      else if (isFresh(0) && document.activeElement instanceof HTMLElement) {
        document.activeElement.click();
      } else if (isFresh(1)) {
        if (this.progressionOpen) this.closeProgression();
        else if (this.guideOpen) this.closeGuide();
        else if (this.adminOpen) this.closeAdmin();
        else if (this.shopOpen) this.closeShop();
        else if (this.lockerOpen) this.closeLocker();
        else if (this.menuOpen) this.closeMenu();
      }
      this.gpMoveX = 0;
      this.gpMoveY = 0;
      this.gpJumpDown = false;
      this.prevGpButtons = activePad.buttons.map((_, idx) => isPressed(idx));
      return;
    }

    const dz = (v: number) => (Math.abs(v) < 0.16 ? 0 : (Math.abs(v) - 0.16) / 0.84 * Math.sign(v));
    let moveX = dz(activePad.axes[0] ?? 0);
    let moveY = dz(activePad.axes[1] ?? 0);
    // D-Pad movement fallback (Wii Classic / retro / TV controllers)
    if (isPressed(12)) moveY = -1;
    else if (isPressed(13)) moveY = 1;
    if (isPressed(14)) moveX = -1;
    else if (isPressed(15)) moveX = 1;
    this.gpMoveX = moveX;
    this.gpMoveY = moveY;

    const lookX = dz(activePad.axes[2] ?? 0);
    const lookY = dz(activePad.axes[3] ?? 0);
    const precisionMult = isPressed(6) ? 0.55 : 1.0; // LT/L2 slow-aim precision
    if (lookX !== 0 || lookY !== 0) {
      this.playerYaw -= lookX * 2.75 * precisionMult * dt;
      this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - lookY * 2.15 * precisionMult * dt, -1.32, 1.32);
    }

    this.gpJumpDown = isPressed(0);
    if (isFresh(1)) this.touchSlideQueued = true;
    if (isFresh(2)) this.interact();
    if (isFresh(3)) this.useAbility();
    if (isFresh(4)) this.useQuickDash(); // LB / L1 = Dash [Q]
    if (isFresh(5)) this.useMedkit();
    if (isFresh(11)) this.repairAllWithR(); // R3 = Quick Repair [R]
    if (isFresh(7)) this.beginAttackHold();
    if (!isPressed(7) && this.prevGpButtons[7] && this.attackHolding) {
      this.releaseAttackHold();
    }

    this.prevGpButtons = activePad.buttons.map((_, idx) => isPressed(idx));
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    this.frameId = requestAnimationFrame(this.tick);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync || gl.isContextLost()) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed || this.contextLost || gl.isContextLost()) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed || this.contextLost) return;
    if (document.hidden || this.authBlocked) {
      this.lastTime = performance.now();
      this.frameId = window.setTimeout(() => {
        if (!this.disposed && !this.contextLost) {
          this.scheduleNextFrame();
        }
      }, 150);
      return;
    }
    const now = performance.now();
    const rawDelta = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDelta));

    this.showcaseRig.root.rotation.y += dt * 0.6;
    if (this.viewmodelMesh && typeof this.viewmodelMesh.userData.fxUpdate === 'function') {
      (this.viewmodelMesh.userData.fxUpdate as (t: number) => void)(now / 1000);
    }
    if (this.dustPoints) {
      this.dustPoints.rotation.y += dt * 0.015;
    }
    this.animateRemotePlayers(dt);
    if (this.city && !this.isMenusOpen()) {
      // Civilians stay strictly hidden for the entire battleActive session (even between waves!)
      this.city.update(dt * (this.cutscene ? 0.1 : 1), this.battleActive);
    }
    if (this.brArena) {
      this.brArena.update(dt, this.battleActive && !this.inDuelRoom);
    }
    if (this.duelArena) {
      this.duelArena.update(dt);
    }
    if (this.portalCooldown > 0) {
      this.portalCooldown = Math.max(0, this.portalCooldown - dt);
    }
    if (this.spawnRooms) {
      const showPortals = !this.battleActive && !this.inDuelRoom;
      this.spawnRooms.group.visible = showPortals;
      if (showPortals) {
        this.spawnRooms.setFriendOnline(this.hasFriendConnected || this.remotePlayers.size > 0);
        this.spawnRooms.update(dt);
        if (!this.isMenusOpen() && !this.cutscene && this.portalCooldown <= 0) {
          const portal = this.spawnRooms.checkPlayerNearPortals(this.playerPos);
          if (portal && portal.canEnter) {
            this.portalCooldown = 1.6;
            this.startMode(portal.mode, 1, this.pvpRoomCode || 'PVP_ARENA');
          }
        }
      }
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    this.damageTracker.update(dt);

    // UI message timers
    if (this.statusTimer > 0) {
      this.statusTimer -= dt;
      if (this.statusTimer <= 0) this.statusText = '';
    }
    if (this.warningTimer > 0) {
      this.warningTimer -= dt;
      if (this.warningTimer <= 0) this.warningText = '';
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastText = '';
    }
    if (this.dialogueTimer > 0) {
      this.dialogueTimer -= dt;
      if (this.dialogueTimer <= 0) this.dialogueText = '';
    }
    if (this.hitMarker > 0) {
      this.hitMarker = Math.max(0, this.hitMarker - dt * 5);
    }
    if (this.hitLabelTimer > 0) {
      this.hitLabelTimer = Math.max(0, this.hitLabelTimer - dt);
      if (this.hitLabelTimer <= 0) this.hitLabel = '';
    }
    if (this.stabSwingTimer > 0) {
      this.stabSwingTimer = Math.max(0, this.stabSwingTimer - dt);
    }
    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt * 3.5);
    }
    if (this.attackHolding && !this.isMenusOpen() && !this.cutscene) {
      this.attackCharge = Math.min(1, this.attackCharge + dt / CHARGE_FULL_TIME);
    } else if (this.isMenusOpen() || this.cutscene) {
      this.cancelAttackHold();
    }

    if (!this.isMenusOpen()) {
      this.abilityCd = Math.max(0, this.abilityCd - dt);
      this.slideCd = Math.max(0, this.slideCd - dt);
      this.dashCd = Math.max(0, this.dashCd - dt);
      this.buffWindwalkLeft = Math.max(0, this.buffWindwalkLeft - dt);
      this.buffBloodlustLeft = Math.max(0, this.buffBloodlustLeft - dt);
      this.buffRicochetLeft = Math.max(0, this.buffRicochetLeft - dt);
      this.buffMagnetLeft = Math.max(0, this.buffMagnetLeft - dt);
      this.buffBerserkLeft = Math.max(0, this.buffBerserkLeft - dt);
      this.buffOverdriveLeft = Math.max(0, this.buffOverdriveLeft - dt);
      this.buffOverchargeLeft = Math.max(0, this.buffOverchargeLeft - dt);
      this.buffEclipseLeft = Math.max(0, this.buffEclipseLeft - dt);
      this.chronoSlowLeft = Math.max(0, this.chronoSlowLeft - dt);

      if (this.nextWaveTimer > 0 && this.currentDiff && this.worldTime > 0.001) {
        this.nextWaveTimer = Math.max(0, this.nextWaveTimer - dt);
        if (this.nextWaveTimer <= 0) {
          this.deployWave(this.currentDiff, this.waveNumber + 1);
        }
      }

      if (this.asuraRunning && !this.cutscene) {
        this.asuraActiveLeft -= dt;
        if (this.asuraActiveLeft <= 0) {
          this.asuraRunning = false;
          this.asuraDemonActive = false;
          this.bannerText = '';
          this.shadeColor = 'rgba(0,0,0,0)';
          this.worldTime = 1.0;
        } else {
          this.bannerText = this.asuraDemonActive
            ? `DEMON ASURA · TIME STOP  ${this.asuraActiveLeft.toFixed(1)}s`
            : `ASURA  ${this.asuraActiveLeft.toFixed(1)}s`;
        }
      }

      if (this.skillCutscene) {
        this.skillCutscene.elapsed += dt;
        if (this.skillCutscene.id === 'asura') {
          const p = this.skillCutscene.elapsed / this.skillCutscene.duration;
          const isDemon = this.skillCutscene.evolutionTier >= 1;
          this.skillCutscene.subtitle = isDemon
            ? p < 0.33
              ? 'AWAKEN THE DEMON BLADE'
              : p < 0.68
                ? 'SEAL TIME FOR 20 SECONDS'
                : 'WORLD FROZEN — ONLY YOU MOVE'
            : p < 0.33
              ? 'UNSHEATHE THE BLADE'
              : p < 0.68
                ? 'BIND THE WRIST TIGHT'
                : 'TIME SHATTERS';
        }
        if (this.skillCutscene.elapsed >= this.skillCutscene.duration) {
          const wasAsuraPreview = this.skillCutscene.isPreview;
          const endedId = this.skillCutscene.id;
          this.skillCutscene = null;
          if (!this.asuraRunning) {
            this.worldTime = 1.0;
            this.shadeColor = 'rgba(0,0,0,0)';
          }
          if (endedId === 'asura' && !wasAsuraPreview && this.cutscene) {
            // Asura cutscene finishes via its timer; safety sync here
          }
          this.emitSnapshot(true);
        }
      }

      if (!this.cutscene) {
        this.pollGamepad(dt);
        this.updatePlayer(dt);
        this.checkIntegrity();
        if (this.inWave && this.toSpawn > 0 && this.worldTime > 0.001) {
          this.spawnAcc += dt * this.worldTime;
          if (this.spawnAcc >= this.diffSettings.interval) {
            this.spawnAcc = 0;
            this.spawnBatch();
          }
        }
        // Respawn defeated bots in Blitz & Practice modes (paused during Demon Time Stop)
        if (
          this.inWave &&
          this.worldTime > 0.001 &&
          (this.gameMode === 'blitz' || this.gameMode === 'practice') &&
          this.duelRespawnQueue.length > 0
        ) {
          for (let i = this.duelRespawnQueue.length - 1; i >= 0; i--) {
            this.duelRespawnQueue[i].timer -= dt * this.worldTime;
            if (this.duelRespawnQueue[i].timer <= 0) {
              this.duelRespawnQueue.splice(i, 1);
              this.spawnBot();
            }
          }
        }
        this.updateBots(dt);
        if (this.guns) {
          const gunsActive = this.gameMode === 'wave' && !this.inDuelRoom;
          this.guns.setVisible(gunsActive);
          if (gunsActive && this.worldTime > 0.001) {
            const effGunLv = this.save.gunLevel + (this.buffOverchargeLeft > 0 ? 5 : 0);
            this.guns.update(dt * this.worldTime, this.inWave, effGunLv, this.camera.position, this.bots, (target, dmg) => {
              const bot = target as BotEntity;
              if (!bot.dead) {
                this.damageBot(bot, dmg);
              }
            });
          }
        }
        this.updateKnives(dt);
        this.updateSmokes(dt);
        this.updateStormRings(dt);
        this.updateMedkits(dt);
        this.updateSparks(dt);
      }
    }

    this.syncCamera(dt);
    if (this.composer && !this.isSoftwareGl) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    this.captureVisionFrame(now);

    if (now - this.lastSnapshotTime >= 65) {
      this.emitSnapshot(false);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.scheduleNextFrame();
    }
  };

  private updatePlayer(dt: number): void {
    this.throwCd = Math.max(0, this.throwCd - dt);
    this.doubleJumpCd = Math.max(0, this.doubleJumpCd - dt);

    const keyZ = (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) - (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0);
    const keyX = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const moveZ = THREE.MathUtils.clamp(keyZ + this.touchMoveY + this.gpMoveY, -1, 1);
    const moveX = THREE.MathUtils.clamp(keyX + this.touchMoveX + this.gpMoveX, -1, 1);

    _forward.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
    _right.set(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));
    _v1.set(0, 0, 0).addScaledVector(_forward, -moveZ).addScaledVector(_right, moveX);
    if (_v1.lengthSq() > 1) _v1.normalize();

    const jumpHeld = this.keys.has('Space') || this.touchJumpQueued || this.gpJumpDown;
    const jumpFresh = (jumpHeld && !this.prevJumpDown) || this.touchJumpQueued;
    this.prevJumpDown = jumpHeld;
    this.touchJumpQueued = false;

    if (!this.playerOnGround) {
      this.playerVel.y -= PLAYER_GRAVITY * this.balanceConfig.gravityMult * dt;
      if (jumpFresh && !this.doubleJumpUsed && this.doubleJumpCd <= 0) {
        this.playerVel.y = PLAYER_JUMP_VELOCITY * 1.05 * this.balanceConfig.jumpMult;
        this.doubleJumpUsed = true;
        this.doubleJumpCd = DOUBLE_JUMP_COOLDOWN;
        this.save.stats.doubleJumps += 1;
        recordQuestProgress(this.save.quests, 'doubleJumps', 1);
        this.checkAndUnlockTitles(true);
        sound.playDash();
        this.spawnFxRing(this.playerPos, 1.8, '#38bdf8', 0.35);
      }
    } else if (jumpHeld) {
      this.playerVel.y = PLAYER_JUMP_VELOCITY * this.balanceConfig.jumpMult;
      this.playerOnGround = false;
      this.doubleJumpUsed = false;
    }

    if (
      this.playerOnGround &&
      (this.keys.has('KeyC') || this.touchSlideQueued) &&
      this.slideTimer <= 0 &&
      this.slideCd <= 0 &&
      this.dashTimer <= 0
    ) {
      this.slideTimer = PLAYER_SLIDE_TIME;
      this.slideCd = PLAYER_SLIDE_COOLDOWN;
      this.save.stats.slides += 1;
      recordQuestProgress(this.save.quests, 'slides', 1);
      this.checkAndUnlockTitles(true);
      this.slideDir.copy(_v1.lengthSq() > 0.1 ? _v1 : _forward);
    }
    this.touchSlideQueued = false;

    let skillSpeedBoost = 1.0;
    if (this.buffWindwalkLeft > 0) skillSpeedBoost *= 1.48;
    if (this.buffOverdriveLeft > 0) skillSpeedBoost *= 1.32;
    if (this.buffEclipseLeft > 0) skillSpeedBoost *= 1.28;
    if (this.asuraDemonActive) skillSpeedBoost *= 1.35;
    const speedMult = this.balanceConfig.playerSpeedMult * skillSpeedBoost;
    let vx = 0;
    let vz = 0;
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      vx = this.dashDir.x * PLAYER_DASH_SPEED * speedMult;
      vz = this.dashDir.z * PLAYER_DASH_SPEED * speedMult;
    } else if (this.slideTimer > 0) {
      this.slideTimer -= dt;
      vx = this.slideDir.x * PLAYER_SLIDE_SPEED * speedMult;
      vz = this.slideDir.z * PLAYER_SLIDE_SPEED * speedMult;
    } else {
      vx = _v1.x * PLAYER_SPEED * speedMult;
      vz = _v1.z * PLAYER_SPEED * speedMult;
    }

    const stepDist = Math.hypot(vx * dt, vz * dt);
    const substeps = Math.max(1, Math.min(8, Math.ceil(stepDist / 0.22)));
    const subDt = dt / substeps;
    for (let s = 0; s < substeps; s++) {
      this.playerPos.x += vx * subDt;
      this.playerPos.z += vz * subDt;
      this.resolveHorizontalCollisions(this.playerPos, PLAYER_RADIUS, this.slideTimer > 0 ? 1.15 : 1.8);
    }

    this.playerPos.y += this.playerVel.y * dt;
    if (this.playerPos.y <= 0) {
      this.playerPos.y = 0;
      this.playerVel.y = 0;
      this.playerOnGround = true;
      this.doubleJumpUsed = false;
    }

    // Gentle viewmodel bob
    const hSpeed = Math.hypot(vx, vz);
    if (this.playerOnGround && hSpeed > 0.5 && this.slideTimer <= 0) {
      this.bobTime += dt * hSpeed * 1.4;
    }
  }

  private resolveHorizontalCollisions(pos: THREE.Vector3, radius: number, headHeight = 1.8): void {
    if (this.inDuelRoom) {
      const cx = DUEL_ROOM_CENTER.x;
      const cz = DUEL_ROOM_CENTER.z;
      pos.x = THREE.MathUtils.clamp(pos.x, cx - DUEL_ROOM_HALF + radius, cx + DUEL_ROOM_HALF - radius);
      pos.z = THREE.MathUtils.clamp(pos.z, cz - DUEL_ROOM_HALF + radius, cz + DUEL_ROOM_HALF - radius);
      if (this.duelArena) {
        this.resolveBoxList(pos, radius, this.duelArena.colliders, headHeight);
      }
      if (pos === this.playerPos) {
        for (const b of this.bots) {
          if (b.dead) continue;
          const minDist = radius + 0.48;
          const dx = pos.x - b.group.position.x;
          const dz = pos.z - b.group.position.z;
          const dSq = dx * dx + dz * dz;
          if (dSq < minDist * minDist && dSq > 0.00001) {
            const d = Math.sqrt(dSq);
            const push = minDist - d;
            pos.x += (dx / d) * push;
            pos.z += (dz / d) * push;
          }
        }
      }
      return;
    }

    pos.x = THREE.MathUtils.clamp(pos.x, -ARENA_HALF + radius, ARENA_HALF - radius);
    pos.z = THREE.MathUtils.clamp(pos.z, -ARENA_HALF + radius, ARENA_HALF - radius);

    this.resolveBoxList(pos, radius, this.colliders, headHeight);
    if (this.guns && this.gameMode === 'wave') {
      this.resolveBoxList(pos, radius, this.guns.colliders, headHeight);
    }
    if (this.brArena) {
      this.resolveBoxList(pos, radius, this.brArena.getActiveColliders(), headHeight);
    }
    if (this.city) {
      this.resolveBoxList(pos, radius, this.city.dynamicColliders, headHeight);
      const actors = this.city.getSolidCitizens();
      for (const a of actors) {
        const minDist = radius + a.radius;
        const dx = pos.x - a.x;
        const dz = pos.z - a.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist && dSq > 0.00001) {
          const d = Math.sqrt(dSq);
          const push = minDist - d;
          pos.x += (dx / d) * push;
          pos.z += (dz / d) * push;
        }
      }
    }
    // Keep player from passing through live enemy bots
    if (pos === this.playerPos) {
      for (const b of this.bots) {
        if (b.dead) continue;
        const minDist = radius + 0.48;
        const dx = pos.x - b.group.position.x;
        const dz = pos.z - b.group.position.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < minDist * minDist && dSq > 0.00001) {
          const d = Math.sqrt(dSq);
          const push = minDist - d;
          pos.x += (dx / d) * push;
          pos.z += (dz / d) * push;
        }
      }
    }
  }

  private resolveBoxList(pos: THREE.Vector3, radius: number, boxes: AABB[], headHeight = 1.8): void {
    for (const c of boxes) {
      if (pos.y + headHeight < c.minY || pos.y > c.maxY) continue;
      const closestX = THREE.MathUtils.clamp(pos.x, c.minX, c.maxX);
      const closestZ = THREE.MathUtils.clamp(pos.z, c.minZ, c.maxZ);
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = radius - dist;
          pos.x += (dx / dist) * push;
          pos.z += (dz / dist) * push;
        } else {
          // Inside box edge fallback
          const dl = Math.abs(pos.x - c.minX);
          const dr = Math.abs(c.maxX - pos.x);
          const dt = Math.abs(pos.z - c.minZ);
          const db = Math.abs(c.maxZ - pos.z);
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) pos.x = c.minX - radius;
          else if (m === dr) pos.x = c.maxX + radius;
          else if (m === dt) pos.z = c.minZ - radius;
          else pos.z = c.maxZ + radius;
        }
      }
    }
  }

  private syncCamera(dt: number): void {
    const slideOffset = this.slideTimer > 0 ? -0.58 : 0;
    const targetEye = PLAYER_EYE_HEIGHT + slideOffset;
    const curY = this.camera.position.y;
    const desiredY = this.playerPos.y + targetEye;
    const shakeAmp = this.shakeTimer > 0 ? Math.min(0.28, this.shakeTimer * 0.14) : 0;
    const sx = shakeAmp > 0 ? (Math.random() - 0.5) * shakeAmp : 0;
    const sy = shakeAmp > 0 ? (Math.random() - 0.5) * shakeAmp : 0;
    this.camera.position.set(
      this.playerPos.x + sx,
      (Math.abs(curY - desiredY) > 1.5 ? desiredY : THREE.MathUtils.damp(curY, desiredY, 14, dt)) + sy,
      this.playerPos.z
    );
    const cutRoll = this.skillCutscene
      ? Math.sin((this.skillCutscene.elapsed / this.skillCutscene.duration) * Math.PI) * this.skillCutscene.rollAmt
      : 0;
    this.camera.rotation.set(this.playerPitch, this.playerYaw, (this.slideTimer > 0 ? 0.06 : 0) + cutRoll);

    // Dynamic FOV punch during dash/slide/skill cutscenes
    const cutFov = this.skillCutscene
      ? Math.sin((this.skillCutscene.elapsed / this.skillCutscene.duration) * Math.PI) * this.skillCutscene.fovBoost
      : 0;
    const targetFov = (this.dashTimer > 0 ? 86 : this.slideTimer > 0 ? 81 : 75) + cutFov;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 14, dt);
      this.camera.updateProjectionMatrix();
    }

    // Viewmodel recoil, stab lunge, hold-charge pullback & walk sway
    this.viewmodelRecoil = Math.max(0, this.viewmodelRecoil - dt * 3.8);
    const swayX = Math.cos(this.bobTime * 0.5) * 0.012;
    const swayY = Math.abs(Math.sin(this.bobTime)) * 0.016;
    const stabProgress = this.stabSwingTimer > 0 ? Math.sin((this.stabSwingTimer / 0.24) * Math.PI) : 0;
    const chargePull = this.attackHolding ? this.attackCharge * 0.14 : 0;
    const maxShake =
      this.attackHolding && this.attackCharge >= 0.99
        ? Math.sin(performance.now() * 0.045) * 0.009
        : 0;
    this.handGroup.position.set(
      0.28 + swayX + maxShake - stabProgress * 0.14,
      -0.22 - swayY - chargePull * 0.12 + stabProgress * 0.05,
      -0.46 + this.viewmodelRecoil * 0.14 + chargePull - stabProgress * 0.34
    );
    this.handGroup.rotation.set(
      -0.08 - this.viewmodelRecoil * 0.85 + chargePull * 1.4 - stabProgress * 0.55,
      0.42 - stabProgress * 0.32,
      -0.06
    );
  }

  private getCurrentBaseDamage(): number {
    const t = KNIFE_TYPES[this.save.equippedKnife.type] ?? KNIFE_TYPES[0];
    let dmgMult = this.getBadgeMults().damageMult;
    if (this.buffBerserkLeft > 0) dmgMult *= 1.75;
    if (this.buffEclipseLeft > 0) dmgMult *= 1.5;
    if (this.asuraDemonActive) dmgMult *= 1.6;
    return Math.round(applyPlayerDamageUpgrade(t.damage, this.save.damageLevel) * dmgMult);
  }

  private findStabTarget():
    | { kind: 'bot'; bot: BotEntity; distance: number }
    | { kind: 'remote'; uid: string; pos: THREE.Vector3; distance: number }
    | null {
    const camPos = this.camera.position;
    const lookDir = _forward.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    let bestBot: BotEntity | null = null;
    let bestBotDist = STAB_RANGE + 0.01;
    for (const b of this.bots) {
      if (b.dead) continue;
      _v1.set(b.group.position.x, b.group.position.y + 1.15, b.group.position.z).sub(camPos);
      const dist = _v1.length();
      if (dist > STAB_RANGE) continue;
      const dot = dist > 0.001 ? _v1.dot(lookDir) / dist : 1;
      if (dot < 0.3 && dist > 2.2) continue;
      if (dist < bestBotDist) {
        bestBotDist = dist;
        bestBot = b;
      }
    }
    if (bestBot) {
      return { kind: 'bot', bot: bestBot, distance: bestBotDist };
    }
    if (this.gameMode === 'pvp' && !this.pvpMatchEnded) {
      let bestUid: string | null = null;
      let bestPos: THREE.Vector3 | null = null;
      let bestDist = STAB_RANGE + 0.01;
      for (const [uid, actor] of this.remotePlayers.entries()) {
        _v1.set(actor.group.position.x, actor.group.position.y + 1.15, actor.group.position.z).sub(camPos);
        const dist = _v1.length();
        if (dist > STAB_RANGE) continue;
        const dot = dist > 0.001 ? _v1.dot(lookDir) / dist : 1;
        if (dot < 0.3 && dist > 2.2) continue;
        if (dist < bestDist) {
          bestDist = dist;
          bestUid = uid;
          bestPos = actor.group.position;
        }
      }
      if (bestUid && bestPos) {
        return { kind: 'remote', uid: bestUid, pos: bestPos, distance: bestDist };
      }
    }
    return null;
  }

  private recordPracticeHit(distance: number, damage: number, isStab: boolean, isMaxCharged: boolean): void {
    if (this.gameMode !== 'practice') return;
    this.practiceStats.hits += 1;
    this.practiceStats.streak += 1;
    if (this.practiceStats.streak > this.practiceStats.bestStreak) {
      this.practiceStats.bestStreak = this.practiceStats.streak;
    }
    if (isStab) this.practiceStats.stabs += 1;
    if (isMaxCharged) this.practiceStats.chargedHits += 1;
    this.practiceStats.lastDistance = Math.round(distance * 10) / 10;
    this.practiceDistanceSum += distance;
    this.practiceDistanceCount += 1;
    this.practiceStats.avgDistance = Math.round((this.practiceDistanceSum / this.practiceDistanceCount) * 10) / 10;
    this.practiceStats.lastHitDamage = Math.round(damage);
    this.practiceStats.lastHitType = isStab
      ? isMaxCharged
        ? 'CHARGED STAB 2×'
        : 'STAB'
      : isMaxCharged
        ? 'MAX POWER 2×'
        : 'HIT';
    this.practiceStats.accuracy =
      this.practiceStats.shots > 0
        ? Math.min(100, Math.round((this.practiceStats.hits / this.practiceStats.shots) * 100))
        : 0;
  }

  private recordPracticeMiss(): void {
    if (this.gameMode !== 'practice') return;
    this.practiceStats.misses += 1;
    this.practiceStats.streak = 0;
    this.practiceStats.lastHitType = 'MISS';
    this.practiceStats.lastHitDamage = 0;
    this.practiceStats.accuracy =
      this.practiceStats.shots > 0
        ? Math.min(100, Math.round((this.practiceStats.hits / this.practiceStats.shots) * 100))
        : 0;
  }

  public resetPracticeStats(): void {
    this.practiceStats = {
      shots: 0,
      hits: 0,
      misses: 0,
      accuracy: 0,
      stabs: 0,
      chargedHits: 0,
      eliminations: 0,
      streak: 0,
      bestStreak: 0,
      lastDistance: null,
      avgDistance: null,
      lastHitType: '',
      lastHitDamage: 0,
    };
    this.practiceDistanceSum = 0;
    this.practiceDistanceCount = 0;
    this.emitSnapshot(true);
  }

  public beginAttackHold(): void {
    if (this.isMenusOpen() || this.cutscene) return;
    if (this.gameMode === 'pvp' && this.pvpMatchEnded) return;
    if (this.throwCd > 0) return;
    sound.unlock();
    this.attackHolding = true;
    this.attackCharge = 0;
  }

  public cancelAttackHold(): void {
    this.attackHolding = false;
    this.attackCharge = 0;
  }

  public releaseAttackHold(): void {
    if (!this.attackHolding) return;
    const charge = THREE.MathUtils.clamp(this.attackCharge, 0, 1);
    this.attackHolding = false;
    this.attackCharge = 0;
    if (this.isMenusOpen() || this.cutscene) return;
    if (this.gameMode === 'pvp' && this.pvpMatchEnded) return;
    if (this.throwCd > 0) return;
    const stabTarget = this.findStabTarget();
    if (stabTarget) {
      this.performStab(stabTarget, charge);
    } else {
      this.throwKnife(charge);
    }
  }

  private performStab(
    target:
      | { kind: 'bot'; bot: BotEntity; distance: number }
      | { kind: 'remote'; uid: string; pos: THREE.Vector3; distance: number },
    chargeRatio = 0
  ): void {
    const equippedAb = this.save.equippedAbility;
    const evoTier = equippedAb ? getSkillEvolutionInfo(equippedAb, this.save.skillLevel).tier : 0;
    let rateMult = this.balanceConfig.throwRateMult;
    if (this.buffOverdriveLeft > 0) rateMult *= 2.2;
    if (this.buffWindwalkLeft > 0) rateMult *= 1.35;
    if (this.buffBloodlustLeft > 0 && equippedAb === 'bloodlust' && evoTier >= 1) rateMult *= 1.45;
    if (this.chronoSlowLeft > 0 && equippedAb === 'chrono_slow' && evoTier >= 1) rateMult *= 1.5;
    if (this.asuraDemonActive) rateMult *= 1.8;
    this.throwCd = Math.max(0.18, (PLAYER_THROW_COOLDOWN * 0.85) / rateMult);
    this.stabSwingTimer = 0.24;
    this.viewmodelRecoil = 0.65;

    const clampedCharge = THREE.MathUtils.clamp(chargeRatio, 0, 1);
    const chargeMult = 1 + clampedCharge; // 0% = 1x, 100% = 2x
    const isMax = clampedCharge >= 0.99;
    const stabDmg = Math.round(this.getCurrentBaseDamage() * chargeMult);

    if (this.gameMode === 'practice') {
      this.practiceStats.shots += 1;
      this.recordPracticeHit(target.distance, stabDmg, true, isMax);
    }

    this.hitMarker = 1.0;
    this.hitLabel = isMax
      ? `CHARGED STAB 2× · ${stabDmg}`
      : clampedCharge >= 0.25
        ? `STAB ${chargeMult.toFixed(1)}× · ${stabDmg}`
        : `STAB · ${stabDmg}`;
    this.hitLabelTimer = 0.9;

    if (target.kind === 'bot') {
      const hitPos = target.bot.group.position.clone().add(new THREE.Vector3(0, 1.2, 0));
      this.spawnImpactSparks(hitPos, isMax ? '#fbbf24' : '#f43f5e', isMax ? 16 : 11);
      sound.playStick(target.bot.armored && target.bot.armor > 0);
      this.damageBot(target.bot, stabDmg, isMax ? 'Charged Stab 2×' : 'Stab');
    } else {
      const hitPos = target.pos.clone().add(new THREE.Vector3(0, 1.2, 0));
      this.spawnImpactSparks(hitPos, isMax ? '#fbbf24' : '#38bdf8', isMax ? 16 : 11);
      sound.playStick(true);
      this.onPvpHit?.(target.uid, stabDmg);
    }
    this.emitSnapshot(true);
  }

  private throwKnife(chargeRatio = 0): void {
    if (this.gameMode === 'pvp' && this.pvpMatchEnded) return;
    const t = KNIFE_TYPES[this.save.equippedKnife.type] ?? KNIFE_TYPES[0];
    const s = SKINS[this.save.equippedKnife.skin] ?? SKINS[0];
    if (this.throwCd > 0) return;
    const equippedAb = this.save.equippedAbility;
    const evoTier = equippedAb ? getSkillEvolutionInfo(equippedAb, this.save.skillLevel).tier : 0;

    let rateMult = this.balanceConfig.throwRateMult;
    if (this.buffOverdriveLeft > 0) rateMult *= 2.2;
    if (this.buffWindwalkLeft > 0) rateMult *= 1.35;
    if (this.buffBloodlustLeft > 0 && equippedAb === 'bloodlust' && evoTier >= 1) rateMult *= 1.45;
    if (this.chronoSlowLeft > 0 && equippedAb === 'chrono_slow' && evoTier >= 1) rateMult *= 1.5;
    if (this.asuraDemonActive) rateMult *= 1.8;
    this.throwCd = PLAYER_THROW_COOLDOWN / rateMult;
    this.viewmodelRecoil = 1.0;
    sound.playThrow();

    // Holding charges ONLY attack power (1x at 0% -> 2x at 100%). Distance/speed NEVER changes!
    const clampedCharge = THREE.MathUtils.clamp(chargeRatio, 0, 1);
    const chargeMult = 1 + clampedCharge;
    const baseDmg = Math.round(this.getCurrentBaseDamage() * chargeMult);

    if (this.gameMode === 'practice') {
      this.practiceStats.shots += 1;
    }

    let angles: number[] = [0];
    if (this.buffRicochetLeft > 0) {
      angles = evoTier >= 1 ? [0, -0.24, -0.12, 0.12, 0.24] : [0, -0.14, 0.14];
    } else if (this.buffWindwalkLeft > 0 && equippedAb === 'windwalk' && evoTier >= 1) {
      angles = [0, -0.14, 0.14];
    } else if (this.buffOverdriveLeft > 0 && equippedAb === 'overdrive' && evoTier >= 1) {
      angles = [0, -0.15, 0.15];
    } else if (this.buffEclipseLeft > 0 && equippedAb === 'eclipse' && evoTier >= 1) {
      angles = [-0.07, 0.07];
    }

    const baseDir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    for (const yawOff of angles) {
      const dir = baseDir.clone();
      if (yawOff !== 0) dir.applyAxisAngle(_up, yawOff);
      const wrapper = new THREE.Group();
      const visual = createKnifeVisual(t, s);
      wrapper.add(visual);
      wrapper.position.copy(this.camera.position).addScaledVector(dir, 0.65);
      _lookTarget.copy(wrapper.position).add(dir);
      wrapper.lookAt(_lookTarget);
      visual.rotation.y = Math.PI;
      this.wavesGroup.add(wrapper);

      if (this.gameMode === 'pvp' && yawOff === angles[0]) {
        this.onPvpThrow?.(
          [wrapper.position.x, wrapper.position.y, wrapper.position.z],
          [dir.x, dir.y, dir.z],
          this.save.equippedKnife.type,
          this.save.equippedKnife.skin
        );
      }

      this.knives.push({
        mesh: wrapper,
        visual,
        // Projectile velocity & gravity stay fixed regardless of charge (no extra distance)
        vel: dir.multiplyScalar(t.speed),
        gravityScale: t.gravity,
        spin: t.spin,
        damage: yawOff === 0 ? baseDmg : Math.round(baseDmg * 0.72),
        stuck: false,
        life: 8.0,
        attachedBot: null,
        localOffset: new THREE.Vector3(),
        ownerBot: null,
        chargeRatio: clampedCharge,
        throwOrigin: this.camera.position.clone(),
        countedMiss: yawOff !== angles[0], // only count primary knife for accuracy tracking
      });
    }
  }

  public spawnRemoteKnifeVisual(evt: PvpThrowEvent): void {
    const t = KNIFE_TYPES[evt.knifeType] ?? KNIFE_TYPES[0];
    const s = SKINS[evt.knifeSkin] ?? SKINS[0];
    const dir = new THREE.Vector3(evt.dir[0], evt.dir[1], evt.dir[2]).normalize();
    const wrapper = new THREE.Group();
    const visual = createKnifeVisual(t, s);
    wrapper.add(visual);
    wrapper.position.set(evt.origin[0], evt.origin[1], evt.origin[2]);
    _lookTarget.copy(wrapper.position).add(dir);
    wrapper.lookAt(_lookTarget);
    visual.rotation.y = Math.PI;
    this.wavesGroup.add(wrapper);

    this.knives.push({
      mesh: wrapper,
      visual,
      vel: dir.multiplyScalar(t.speed),
      gravityScale: t.gravity,
      spin: t.spin,
      damage: 0, // Visual-only: hit authoritativeness comes from shooter/server
      stuck: false,
      life: 4.5,
      attachedBot: null,
      localOffset: new THREE.Vector3(),
      ownerBot: null,
    });
  }

  private throwBotKnife(b: BotEntity, targetPos: THREE.Vector3): void {
    const t = KNIFE_TYPES[b.knifeType] ?? KNIFE_TYPES[0];
    const s = SKINS[b.knifeSkin] ?? SKINS[0];
    const origin = b.group.position.clone().add(new THREE.Vector3(0, 1.35, 0));
    const aim = targetPos.clone().add(new THREE.Vector3(0, 1.05, 0));
    const dist = origin.distanceTo(aim);
    const speed = Math.max(24, t.speed * 0.72);
    const flightTime = dist / speed;
    aim.y += 0.5 * 9.8 * t.gravity * flightTime * flightTime * 0.48;
    const dir = aim.sub(origin).normalize();

    const wrapper = new THREE.Group();
    const visual = createKnifeVisual(t, s);
    wrapper.add(visual);
    wrapper.position.copy(origin).addScaledVector(dir, 0.65);
    _lookTarget.copy(wrapper.position).add(dir);
    wrapper.lookAt(_lookTarget);
    visual.rotation.y = Math.PI;
    this.wavesGroup.add(wrapper);

    this.knives.push({
      mesh: wrapper,
      visual,
      vel: dir.multiplyScalar(speed),
      gravityScale: t.gravity,
      spin: t.spin,
      damage: Math.max(8, Math.round(b.damage * 1.15)),
      stuck: false,
      life: 4.5,
      attachedBot: null,
      localOffset: new THREE.Vector3(),
      ownerBot: b,
    });
  }

  private updateKnives(dt: number): void {
    for (let i = this.knives.length - 1; i >= 0; i--) {
      const k = this.knives[i];
      // Freeze enemy-thrown knives completely mid-air during Demon Asura Time Stop!
      if (k.ownerBot && this.worldTime <= 0.001) {
        continue;
      }
      const kDt = k.ownerBot ? dt * this.worldTime : dt;
      k.life -= kDt;
      if (k.life <= 0) {
        if (!k.stuck && !k.ownerBot && k.damage > 0 && !k.countedMiss) {
          k.countedMiss = true;
          this.recordPracticeMiss();
        }
        this.wavesGroup.remove(k.mesh);
        this.knives.splice(i, 1);
        continue;
      }

      if (k.stuck) {
        if (k.attachedBot) {
          if (k.attachedBot.deathScale <= 0.05) {
            this.wavesGroup.remove(k.mesh);
            this.knives.splice(i, 1);
            continue;
          }
          k.mesh.position.copy(k.attachedBot.group.position).add(k.localOffset);
        }
        continue;
      }

      k.vel.y -= 9.8 * k.gravityScale * kDt;
      _v1.copy(k.mesh.position); // from
      _v2.copy(_v1).addScaledVector(k.vel, kDt); // to

      // Enemy bot knife hitting player or Wave turrets (NEVER other bots!)
      if (k.ownerBot) {
        const px = this.playerPos.x;
        const py = this.playerPos.y;
        const pz = this.playerPos.z;
        const midX = (_v1.x + _v2.x) * 0.5;
        const midY = (_v1.y + _v2.y) * 0.5;
        const midZ = (_v1.z + _v2.z) * 0.5;
        if (
          midY >= py - 0.1 &&
          midY <= py + 1.85 &&
          Math.hypot(midX - px, midZ - pz) <= 0.65
        ) {
          this.wavesGroup.remove(k.mesh);
          this.knives.splice(i, 1);
          this.damagePlayer(k.damage, k.ownerBot);
          continue;
        }
        if (this.gameMode === 'wave' && this.guns && !this.inDuelRoom) {
          const aliveTurrets = this.guns.getAliveTurrets();
          let hitTurretIdx = -1;
          for (const t of aliveTurrets) {
            if (midY <= 2.25 && Math.hypot(midX - t.pos.x, midZ - t.pos.z) <= 1.05) {
              hitTurretIdx = t.index;
              break;
            }
          }
          if (hitTurretIdx >= 0) {
            k.stuck = true;
            k.mesh.position.copy(_v2);
            this.damageWaveTurret(hitTurretIdx, k.damage);
            this.spawnImpactSparks(_v2, '#fbbf24', 6);
            sound.playStick(true);
            continue;
          }
        }
      }

      // In PvP mode, real player knives hit remote multiplayer players
      if (this.gameMode === 'pvp' && !k.ownerBot && k.damage > 0 && !this.pvpMatchEnded) {
        let hitRemoteUid: string | null = null;
        let bestRemoteT = 2;
        for (const [uid, actor] of this.remotePlayers.entries()) {
          const hitT = this.segmentHitsPosition(_v1, _v2, actor.group.position, 0.9);
          if (hitT !== null && hitT < bestRemoteT) {
            bestRemoteT = hitT;
            hitRemoteUid = uid;
          }
        }
        if (hitRemoteUid) {
          k.stuck = true;
          k.mesh.position.lerpVectors(_v1, _v2, bestRemoteT);
          this.spawnImpactSparks(k.mesh.position, '#38bdf8', 10);
          this.hitMarker = 1.0;
          sound.playStick(true);
          this.onPvpHit?.(hitRemoteUid, k.damage);
          continue;
        }
      }

      // Check segment against live bots (ONLY player knives can hit bots — enemies NEVER attack each other!)
      let hitBot: BotEntity | null = null;
      let bestT = 2;
      if (!k.ownerBot && k.damage > 0) {
        for (const b of this.bots) {
          if (b.dead) continue;
          const hitT = this.segmentHitsBot(_v1, _v2, b);
          if (hitT !== null && hitT < bestT) {
            bestT = hitT;
            hitBot = b;
          }
        }
      }

      if (hitBot) {
        k.stuck = true;
        k.attachedBot = hitBot;
        k.mesh.position.lerpVectors(_v1, _v2, bestT);
        k.localOffset.copy(k.mesh.position).sub(hitBot.group.position);
        const kCharge = k.chargeRatio ?? 0;
        const isMax = kCharge >= 0.99;
        const hitDist = k.throwOrigin ? k.throwOrigin.distanceTo(k.mesh.position) : 0;
        if (!k.countedMiss) {
          k.countedMiss = true;
          this.recordPracticeHit(hitDist, k.damage, false, isMax);
        }
        this.hitLabel = isMax
          ? `MAX POWER 2× · ${k.damage}`
          : kCharge >= 0.25
            ? `POWER ${(1 + kCharge).toFixed(1)}× · ${k.damage}`
            : `${k.damage}`;
        this.hitLabelTimer = isMax ? 1.0 : 0.65;
        this.damageBot(hitBot, k.damage, isMax ? 'Charged Knife 2×' : 'Knife');
        this.spawnImpactSparks(
          k.mesh.position,
          isMax ? '#fbbf24' : hitBot.armored && hitBot.armor > 0 ? '#38bdf8' : '#ef4444',
          isMax ? 14 : 9
        );
        sound.playStick(hitBot.armored && hitBot.armor > 0);
        this.hitMarker = 1.0;
        continue;
      }

      // Check ground
      if (_v2.y <= 0.04) {
        k.stuck = true;
        k.mesh.position.set(_v2.x, 0.05, _v2.z);
        if (!k.ownerBot && k.damage > 0 && !k.countedMiss) {
          k.countedMiss = true;
          this.recordPracticeMiss();
        }
        this.spawnImpactSparks(k.mesh.position, '#fbbf24', 4);
        sound.playStick(false);
        continue;
      }

      // Check arena bounds or cover boxes
      const outOfBounds = this.inDuelRoom
        ? Math.abs(_v2.x - DUEL_ROOM_CENTER.x) >= DUEL_ROOM_HALF + 0.3 ||
          Math.abs(_v2.z - DUEL_ROOM_CENTER.z) >= DUEL_ROOM_HALF + 0.3
        : Math.abs(_v2.x) >= ARENA_HALF + 0.3 || Math.abs(_v2.z) >= ARENA_HALF + 0.3;
      if (outOfBounds || this.pointInCollider(_v2)) {
        k.stuck = true;
        k.mesh.position.copy(_v2);
        if (!k.ownerBot && k.damage > 0 && !k.countedMiss) {
          k.countedMiss = true;
          this.recordPracticeMiss();
        }
        this.spawnImpactSparks(_v2, '#e2e8f0', 5);
        sound.playStick(false);
        continue;
      }

      k.mesh.position.copy(_v2);
      _lookTarget.copy(_v2).add(k.vel);
      k.mesh.lookAt(_lookTarget);
      k.visual.rotation.x += k.spin * kDt;
    }
  }

  private segmentHitsPosition(a: THREE.Vector3, b: THREE.Vector3, pos: THREE.Vector3, radius: number): number | null {
    const minY = pos.y - 0.15;
    const maxY = pos.y + 2.45;
    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const abz = b.z - a.z;
    const lenSq2d = abx * abx + abz * abz;
    let t = 0;
    if (lenSq2d > 1e-6) {
      t = THREE.MathUtils.clamp(((pos.x - a.x) * abx + (pos.z - a.z) * abz) / lenSq2d, 0, 1);
    }
    const cx = a.x + abx * t;
    const cy = a.y + aby * t;
    const cz = a.z + abz * t;
    if (cy < minY || cy > maxY) return null;
    const dx = cx - pos.x;
    const dz = cz - pos.z;
    if (dx * dx + dz * dz <= radius * radius) return t;
    return null;
  }

  private segmentHitsBot(a: THREE.Vector3, b: THREE.Vector3, bot: BotEntity): number | null {
    // Generous full-body cylinder hitbox from feet to top of head/crown + arms + armor chestplate
    const bx = bot.group.position.x;
    const bz = bot.group.position.z;
    const minY = bot.group.position.y - 0.15;
    const maxY = bot.group.position.y + 2.45;
    const radius = bot.armored ? 0.92 : 0.82;

    const abx = b.x - a.x;
    const aby = b.y - a.y;
    const abz = b.z - a.z;

    // Sample swept 3D segment against the vertical full-body cylinder
    const steps = 4;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const px = a.x + abx * t;
      const py = a.y + aby * t;
      const pz = a.z + abz * t;
      if (py < minY || py > maxY) continue;
      const dx = px - bx;
      const dz = pz - bz;
      if (dx * dx + dz * dz <= radius * radius) {
        return t;
      }
    }

    // Closest-point XZ fallback for very fast throws
    const denom = abx * abx + abz * abz;
    if (denom > 0.00001) {
      const t = THREE.MathUtils.clamp(((bx - a.x) * abx + (bz - a.z) * abz) / denom, 0, 1);
      const cx = a.x + abx * t;
      const cy = a.y + aby * t;
      const cz = a.z + abz * t;
      if (cy >= minY && cy <= maxY) {
        const dx = cx - bx;
        const dz = cz - bz;
        if (dx * dx + dz * dz <= radius * radius) return t;
      }
    }
    return null;
  }

  private pointInCollider(p: THREE.Vector3): boolean {
    if (this.inDuelRoom) {
      if (this.duelArena) {
        for (const c of this.duelArena.colliders) {
          if (p.x >= c.minX && p.x <= c.maxX && p.y >= c.minY && p.y <= c.maxY && p.z >= c.minZ && p.z <= c.maxZ) {
            return true;
          }
        }
      }
      return false;
    }
    for (const c of this.colliders) {
      if (p.x >= c.minX && p.x <= c.maxX && p.y >= c.minY && p.y <= c.maxY && p.z >= c.minZ && p.z <= c.maxZ) {
        return true;
      }
    }
    if (this.guns && this.gameMode === 'wave') {
      for (const c of this.guns.colliders) {
        if (p.x >= c.minX && p.x <= c.maxX && p.y >= c.minY && p.y <= c.maxY && p.z >= c.minZ && p.z <= c.maxZ) {
          return true;
        }
      }
    }
    if (this.brArena) {
      for (const c of this.brArena.getActiveColliders()) {
        if (p.x >= c.minX && p.x <= c.maxX && p.y >= c.minY && p.y <= c.maxY && p.z >= c.minZ && p.z <= c.maxZ) {
          return true;
        }
      }
    }
    if (this.city) {
      for (const c of this.city.dynamicColliders) {
        if (p.x >= c.minX && p.x <= c.maxX && p.y >= c.minY && p.y <= c.maxY && p.z >= c.minZ && p.z <= c.maxZ) {
          return true;
        }
      }
    }
    return false;
  }

  private spawnBatch(): void {
    const n = Math.min(this.diffSettings.batch, this.toSpawn);
    for (let i = 0; i < n; i++) {
      this.spawnBot();
    }
    this.toSpawn -= n;
  }

  private updateBotStreakBadge(bot: BotEntity): void {
    if (bot.streakSprite) {
      bot.group.remove(bot.streakSprite);
      bot.streakSprite.material.map?.dispose();
      bot.streakSprite.material.dispose();
      bot.streakSprite = null;
    }
    if (this.gameMode === 'blitz' || bot.streak > 0) {
      const sp = createStreakSprite(bot.streak, bot.name);
      sp.position.set(0, 2.85, 0);
      bot.group.add(sp);
      bot.streakSprite = sp;
    }
  }

  private spawnBot(opts?: { pos?: THREE.Vector3; yaw?: number; slot?: number }): void {
    let px = 0;
    let pz = 0;
    if (opts?.pos) {
      px = opts.pos.x;
      pz = opts.pos.z;
    } else {
      for (let attempt = 0; attempt < 10; attempt++) {
        const ang = Math.random() * Math.PI * 2;
        const dist = 22 + Math.random() * 14;
        const candX = THREE.MathUtils.clamp(this.playerPos.x + Math.cos(ang) * dist, -56, 56);
        const candZ = THREE.MathUtils.clamp(this.playerPos.z + Math.sin(ang) * dist, -56, 56);
        _v3.set(candX, 0.9, candZ);
        if (!this.pointInCollider(_v3)) {
          px = candX;
          pz = candZ;
          break;
        }
        px = candX;
        pz = candZ;
      }
    }
    const w = Math.max(1, this.waveNumber);
    const isBossMode = this.gameMode === 'boss';
    const isBlitz = this.gameMode === 'blitz';
    const isPractice = this.gameMode === 'practice';
    const waveArmorChance = isPractice
      ? 0.25
      : isBossMode
        ? 1.0
        : isBlitz
          ? 0.28
          : Math.min(0.95, this.diffSettings.armorChance + (w - 1) * 0.06);
    const armored = Math.random() < waveArmorChance;
    const waveHpScale = isPractice ? 2.2 : isBossMode ? 2.0 + (w - 1) * 0.48 : isBlitz ? 1.15 : 1 + (w - 1) * 0.3;
    const waveArmorScale = isPractice ? 0.6 : isBossMode ? 1.7 + (w - 1) * 0.45 : isBlitz ? 0.5 : 1 + (w - 1) * 0.3;
    const waveSpeed = isPractice
      ? 3.2 + Math.random() * 2.4
      : Math.min(
          8.8,
          (isBlitz ? 4.4 : this.diffSettings.speed * 1.14) * (1 + (w - 1) * 0.04)
        );
    const waveDamage = isPractice
      ? 0
      : Math.round(
          (isBlitz ? 10 : isBossMode ? 15 : Math.max(7, this.diffSettings.damage * 1.15)) * (1 + (w - 1) * 0.12)
        );

    const group = new THREE.Group();
    group.position.set(px, 0, pz);
    if (opts?.yaw !== undefined) group.rotation.y = opts.yaw;
    const rig = new RobloxRig3D(this.textures.contactShadow);
    const enemySkin = pickEnemySkin(isBossMode ? Math.max(4, w) : w, armored, this.nextBotId);
    rig.build(enemySkin);
    rig.setArmor(armored);

    // Every enemy holds a skinned 3D knife matching tier/wave
    const knifeType = Math.floor(Math.random() * KNIFE_TYPES.length);
    const minBotRarity = isBossMode || w >= 4 ? 2 : isBlitz || w >= 2 ? 1 : 0;
    const skinCandidates: number[] = [];
    SKINS.forEach((sk, idx) => {
      if (sk.rarity >= minBotRarity) skinCandidates.push(idx);
    });
    const knifeSkin = skinCandidates.length > 0
      ? skinCandidates[Math.floor(Math.random() * skinCandidates.length)]
      : 0;
    rig.setHeldKnife(KNIFE_TYPES[knifeType], SKINS[knifeSkin]);

    const botSkills: BotAbilityId[] = ['dash', 'blink', 'frost', 'smoke', 'poison', 'thunder'];
    const ability = botSkills[Math.floor(Math.random() * botSkills.length)];

    group.add(rig.root);
    this.wavesGroup.add(group);

    const maxHp = Math.round(BOT_MAX_HEALTH * waveHpScale);
    const bot: BotEntity = {
      id: this.nextBotId++,
      name: isPractice ? `Runner #${this.nextBotId}` : enemySkin.name,
      group,
      rig,
      health: maxHp,
      maxHealth: maxHp,
      armor: armored ? Math.round(BOT_ARMOR_HEALTH * waveArmorScale) : 0,
      armored,
      speed: waveSpeed,
      damage: waveDamage,
      attackCooldown: isBlitz ? 0.95 : Math.max(0.45, this.diffSettings.cooldown * Math.pow(0.95, w - 1)),
      attackTimer: 0.45,
      dead: false,
      deathScale: 1,
      hitFlash: 0,
      streak: 0,
      streakSprite: null,
      spawnSlot: opts?.slot,
      knifeType,
      knifeSkin,
      ability,
      abilityCd: 2.2 + Math.random() * 2.8,
      throwCd: 1.5 + Math.random() * 2.0,
      strafeDir: Math.random() < 0.5 ? 1 : -1,
      strafeTimer: 1.0 + Math.random() * 1.4,
      vy: 0,
      dodgeCd: 0,
      isTrainingBot: isPractice,
    };
    this.updateBotStreakBadge(bot);
    this.bots.push(bot);
  }

  private damageWaveTurret(turretIdx: number, amount: number): void {
    if (!this.guns || this.gameMode !== 'wave' || this.inDuelRoom) return;
    const destroyedNow = this.guns.damageTurret(turretIdx, amount);
    if (destroyedNow) {
      const repCost = this.guns.getRepairCostFor(turretIdx);
      if (repCost > 0 && this.save.coins >= repCost) {
        this.save.coins -= repCost;
        this.guns.repairTurret(turretIdx);
        sound.playStick(true);
        this.showToast(`AUTO-REPAIRED Defense Gun! (-${repCost.toLocaleString()} coins)`, '#38bdf8');
        this.saveCurrentProgress();
        this.emitSnapshot(true);
      } else {
        this.showToast(`Defense Gun destroyed! Press [R] to repair (${repCost.toLocaleString()} coins)`, '#f87171');
      }
    }
  }

  private castBotAbility(b: BotEntity, targetPos: THREE.Vector3, dist: number): void {
    if (b.ability === 'dash') {
      const dx = targetPos.x - b.group.position.x;
      const dz = targetPos.z - b.group.position.z;
      const d = Math.max(0.01, Math.hypot(dx, dz));
      b.group.position.x += (dx / d) * 2.8;
      b.group.position.z += (dz / d) * 2.8;
      this.spawnFxRing(b.group.position, 1.9, '#f59e0b', 0.38);
      b.abilityCd = 6.0;
    } else if (b.ability === 'blink') {
      const dx = targetPos.x - b.group.position.x;
      const dz = targetPos.z - b.group.position.z;
      const d = Math.max(0.01, Math.hypot(dx, dz));
      const rx = -dz / d;
      const rz = dx / d;
      b.group.position.x += (dx / d) * 3.5 + rx * b.strafeDir * 3.6;
      b.group.position.z += (dz / d) * 3.5 + rz * b.strafeDir * 3.6;
      this.spawnFxRing(b.group.position, 2.2, '#38bdf8', 0.42);
      b.abilityCd = 7.5;
    } else if (b.ability === 'frost') {
      this.spawnFxRing(b.group.position, 5.2, '#67e8f9', 0.55);
      if (dist <= 5.2 && Math.hypot(this.playerPos.x - b.group.position.x, this.playerPos.z - b.group.position.z) <= 5.2) {
        this.damagePlayer(Math.round(b.damage * 0.65), b);
      }
      b.abilityCd = 9.0;
    } else if (b.ability === 'smoke') {
      this.spawnSmoke(2.8, 4.2, false, b.group.position.clone(), '#94a3b8', 0);
      b.abilityCd = 11.0;
    } else if (b.ability === 'poison') {
      this.spawnSmoke(3.1, 4.5, false, targetPos.clone(), '#84cc16', 7, true);
      b.abilityCd = 10.5;
    } else if (b.ability === 'thunder') {
      this.spawnFxBeam(targetPos, '#facc15', 0.36);
      if (Math.hypot(this.playerPos.x - targetPos.x, this.playerPos.z - targetPos.z) <= 2.3) {
        this.damagePlayer(Math.round(b.damage * 0.8), b);
      }
      b.abilityCd = 9.5;
    }
    this.resolveHorizontalCollisions(b.group.position, 0.42);
  }

  private updateBots(dt: number): void {
    const s = this.worldTime;
    const isBlitz = this.gameMode === 'blitz';
    const spdScale = this.balanceConfig.botSpeedMult;
    const dmgScale = this.balanceConfig.botDamageMult;
    const turretsWaveActive = this.gameMode === 'wave' && !this.inDuelRoom && Boolean(this.guns);

    for (let i = this.bots.length - 1; i >= 0; i--) {
      const b = this.bots[i];
      if (!b) continue;
      if (b.dead) {
        b.deathScale = Math.max(0, b.deathScale - dt * 2.5);
        b.group.scale.setScalar(b.deathScale);
        if (b.deathScale <= 0.01) {
          if (b.streakSprite) {
            b.streakSprite.material.map?.dispose();
            b.streakSprite.material.dispose();
          }
          this.wavesGroup.remove(b.group);
          this.bots.splice(i, 1);
        }
        continue;
      }

      // Demon Asura Time Stop (worldTime === 0): bots completely freeze except player
      if (s <= 0.001) {
        b.rig.animate(0, 0, b.group.position.y > 0.1, false);
        continue;
      }

      const distToPlayer = Math.hypot(this.playerPos.x - b.group.position.x, this.playerPos.z - b.group.position.z);
      const equippedAb = this.save.equippedAbility;
      const evoTier = equippedAb ? getSkillEvolutionInfo(equippedAb, this.save.skillLevel).tier : 0;
      const chronoSlowFactor = equippedAb === 'chrono_slow' && evoTier >= 1 ? 0.06 : 0.25;
      const chronoMult = this.chronoSlowLeft > 0 && distToPlayer <= 18 ? chronoSlowFactor : 1.0;

      b.attackTimer -= dt * s * chronoMult;
      b.throwCd = Math.max(0, b.throwCd - dt * s * chronoMult);
      b.abilityCd = Math.max(0, b.abilityCd - dt * s * chronoMult);
      b.dodgeCd = Math.max(0, b.dodgeCd - dt * s * chronoMult);
      b.strafeTimer -= dt * s;
      if (b.strafeTimer <= 0) {
        b.strafeTimer = 0.8 + Math.random() * 1.4;
        if (Math.random() < 0.55) b.strafeDir *= -1;
      }

      // Bot gravity & jump arc
      if (b.group.position.y > 0 || b.vy > 0) {
        b.vy -= PLAYER_GRAVITY * this.balanceConfig.gravityMult * dt * s;
        b.group.position.y += b.vy * dt * s;
        if (b.group.position.y <= 0) {
          b.group.position.y = 0;
          b.vy = 0;
        }
      }

      // Pro knife-dodge reflex against incoming player knives (skip for Practice runners)
      if (!b.isTrainingBot && b.dodgeCd <= 0 && b.group.position.y <= 0.05) {
        for (const k of this.knives) {
          if (k.stuck || k.ownerBot) continue;
          const kdx = b.group.position.x - k.mesh.position.x;
          const kdz = b.group.position.z - k.mesh.position.z;
          const kd = Math.hypot(kdx, kdz);
          if (kd < 6.5 && kd > 0.4) {
            const dot = (kdx * k.vel.x + kdz * k.vel.z) / (kd * Math.max(0.1, k.vel.length()));
            if (dot > 0.82) {
              b.vy = 6.2;
              b.strafeDir *= -1;
              b.dodgeCd = 2.4;
              break;
            }
          }
        }
      }

      const pdx = this.playerPos.x - b.group.position.x;
      const pdz = this.playerPos.z - b.group.position.z;
      const playerDist = Math.hypot(pdx, pdz);

      // In Blitz and Boss Rush, enemies ONLY target you within 30% of the map width (otherwise wander freely)
      const isRestrictedAggroMode = this.gameMode === 'blitz' || this.gameMode === 'boss';
      const aggroRadius = ARENA_HALF * 2 * 0.3; // 30% of the 124m map = 37.2m
      const playerInAggro = !isRestrictedAggroMode || playerDist <= aggroRadius;

      // Wave-only turret targeting (enemies NEVER target other enemy bots in any mode!)
      let targetTurret: { index: number; pos: THREE.Vector3; dist: number } | null = null;
      if (turretsWaveActive && this.guns) {
        const aliveTurrets = this.guns.getAliveTurrets();
        for (const t of aliveTurrets) {
          const td = Math.hypot(t.pos.x - b.group.position.x, t.pos.z - b.group.position.z);
          if (td < 18 && (td < playerDist * 0.9 || td < 9)) {
            if (!targetTurret || td < targetTurret.dist) {
              targetTurret = { index: t.index, pos: t.pos, dist: td };
            }
          }
        }
      }

      const targetPos = targetTurret ? targetTurret.pos : this.playerPos;
      const dx = targetPos.x - b.group.position.x;
      const dz = targetPos.z - b.group.position.z;
      const dist = targetTurret ? targetTurret.dist : playerDist;
      const attackRange = targetTurret ? 3.55 : BOT_ATTACK_RANGE;
      const effectiveDmg = Math.max(1, Math.round(b.damage * dmgScale));

      const blinded = this.isBotBlinded(b.group.position);
      let moveSpeed = 0;

      if (!blinded) {
        if (b.isTrainingBot) {
          // Practice Training Zone: bots run/weave continuously and NEVER attack
          b.wanderTimer = (b.wanderTimer ?? 0) - dt * s * chronoMult;
          if ((b.wanderTimer ?? 0) <= 0 || b.wanderHeading === undefined) {
            b.wanderHeading = Math.random() * Math.PI * 2;
            b.wanderTimer = 1.4 + Math.random() * 2.2;
          }
          const wx = Math.cos(b.wanderHeading);
          const wz = Math.sin(b.wanderHeading);
          moveSpeed = b.speed * s * chronoMult;
          const prevX = b.group.position.x;
          const prevZ = b.group.position.z;
          b.group.position.x += wx * moveSpeed * dt;
          b.group.position.z += wz * moveSpeed * dt;
          this.resolveHorizontalCollisions(b.group.position, 0.42);
          if (Math.hypot(b.group.position.x - prevX, b.group.position.z - prevZ) < moveSpeed * dt * 0.25) {
            b.wanderHeading += Math.PI * (0.65 + Math.random() * 0.7);
            b.wanderTimer = 0.9 + Math.random() * 1.2;
          }
          b.group.rotation.y = Math.atan2(-wx, -wz);
        } else if (!targetTurret && !playerInAggro) {
          // Wander smoothly around the map without attacking anyone (player is outside 30% aggro radius)
          b.wanderTimer = (b.wanderTimer ?? 0) - dt * s * chronoMult;
          if ((b.wanderTimer ?? 0) <= 0 || b.wanderHeading === undefined) {
            b.wanderHeading = Math.random() * Math.PI * 2;
            b.wanderTimer = 1.8 + Math.random() * 2.6;
          }
          const wx = Math.cos(b.wanderHeading);
          const wz = Math.sin(b.wanderHeading);
          moveSpeed = b.speed * 0.45 * spdScale * s * chronoMult;
          const prevX = b.group.position.x;
          const prevZ = b.group.position.z;
          b.group.position.x += wx * moveSpeed * dt;
          b.group.position.z += wz * moveSpeed * dt;
          this.resolveHorizontalCollisions(b.group.position, 0.42);
          // Turn around smoothly if hitting an obstacle or arena edge
          if (Math.hypot(b.group.position.x - prevX, b.group.position.z - prevZ) < moveSpeed * dt * 0.25) {
            b.wanderHeading += Math.PI * (0.65 + Math.random() * 0.7);
            b.wanderTimer = 1.1 + Math.random() * 1.4;
          }
          b.group.rotation.y = Math.atan2(-wx, -wz);
        } else {
          // Pro skill cast in mid-close combat
          if (b.abilityCd <= 0 && dist > 3.0 && dist < 14.0 && !targetTurret) {
            this.castBotAbility(b, targetPos, dist);
          }

          // Pro bot knife throwing from medium range
          if (b.throwCd <= 0 && dist > 5.0 && dist < 24.0) {
            b.throwCd = isBlitz ? 1.9 + Math.random() * 1.1 : 2.5 + Math.random() * 1.4;
            b.rig.playSwing();
            this.throwBotKnife(b, targetPos);
          }

          if (dist > attackRange) {
            const nx = dx / Math.max(0.0001, dist);
            const nz = dz / Math.max(0.0001, dist);
            const rx = -nz;
            const rz = nx;
            const strafeWeight = dist < 14 && dist > 3.5 ? 0.55 * b.strafeDir : 0.2 * b.strafeDir;
            const mx = nx + rx * strafeWeight;
            const mz = nz + rz * strafeWeight;
            const mLen = Math.max(0.0001, Math.hypot(mx, mz));
            moveSpeed = b.speed * spdScale * s * chronoMult;
            b.group.position.x += (mx / mLen) * moveSpeed * dt;
            b.group.position.z += (mz / mLen) * moveSpeed * dt;
            this.resolveHorizontalCollisions(b.group.position, 0.42);
            b.group.rotation.y = Math.atan2(-nx, -nz);
          } else {
            b.group.rotation.y = Math.atan2(-dx, -dz);
            if (b.attackTimer <= 0) {
              b.attackTimer = b.attackCooldown;
              b.rig.playSwing();
              if (targetTurret && turretsWaveActive) {
                this.damageWaveTurret(targetTurret.index, effectiveDmg);
              } else {
                this.damagePlayer(effectiveDmg, b);
                if (!this.inWave || this.bots.length === 0) return;
              }
            }
          }
        }
      }

      // Enforce clean standoff gap (2.8m) around alive Wave turrets so bots don't clip/hug guns
      if (turretsWaveActive && this.guns) {
        const minTurretGap = 2.8;
        for (const t of this.guns.getAliveTurrets()) {
          const tdx = b.group.position.x - t.pos.x;
          const tdz = b.group.position.z - t.pos.z;
          const tdSq = tdx * tdx + tdz * tdz;
          if (tdSq < minTurretGap * minTurretGap && tdSq > 0.0001) {
            const td = Math.sqrt(tdSq);
            const push = minTurretGap - td;
            b.group.position.x += (tdx / td) * push;
            b.group.position.z += (tdz / td) * push;
          }
        }
      }

      // Solid separation between bots so enemies don't stack into one ghost model
      for (let j = Math.min(i - 1, this.bots.length - 1); j >= 0; j--) {
        const other = this.bots[j];
        if (!other || other.dead) continue;
        const sdx = b.group.position.x - other.group.position.x;
        const sdz = b.group.position.z - other.group.position.z;
        const sdSq = sdx * sdx + sdz * sdz;
        const minSep = 0.92;
        if (sdSq < minSep * minSep && sdSq > 0.0001) {
          const sd = Math.sqrt(sdSq);
          const push = (minSep - sd) * 0.5;
          b.group.position.x += (sdx / sd) * push;
          b.group.position.z += (sdz / sd) * push;
          other.group.position.x -= (sdx / sd) * push;
          other.group.position.z -= (sdz / sd) * push;
        }
      }

      b.rig.animate(dt * (s === 0 ? 0 : 1), moveSpeed, b.group.position.y > 0.1, false);
    }
  }

  private isBotBlinded(pos: THREE.Vector3): boolean {
    for (const sm of this.smokes) {
      if (!sm.active) continue;
      const origin = sm.followPlayer ? this.playerPos : sm.pos;
      if (Math.hypot(pos.x - origin.x, pos.z - origin.z) < sm.radius) {
        return true;
      }
    }
    return false;
  }

  private damageBot(bot: BotEntity, amount: number, source = 'Knife'): void {
    if (bot.dead) return;
    // Wave 1 unarmored enemies in Wave mode remain snappy 1-hit KO when hit by player
    if (this.gameMode === 'wave' && !bot.armored && this.waveNumber <= 1) {
      const dealt = Math.max(amount, bot.health + bot.armor);
      this.damageTracker.recordHit(Math.round(dealt), source);
      this.killBot(bot);
      return;
    }
    let rem = amount;
    let totalDealt = 0;
    if (bot.armor > 0) {
      const absorbed = Math.min(bot.armor, rem);
      bot.armor -= absorbed;
      totalDealt += absorbed;
      rem -= absorbed;
      if (bot.armor <= 0) {
        bot.rig.setArmor(false);
        this.setStatus('Armor shattered!');
      }
    }
    if (rem > 0) {
      const hpDealt = Math.min(bot.health, rem);
      bot.health -= rem;
      totalDealt += hpDealt;
    }
    if (totalDealt > 0) {
      this.damageTracker.recordHit(Math.round(totalDealt), source);
    }
    if (this.buffBloodlustLeft > 0 && this.playerHealth < PLAYER_MAX_HEALTH) {
      const equippedAb = this.save.equippedAbility;
      const evoTier = equippedAb ? getSkillEvolutionInfo(equippedAb, this.save.skillLevel).tier : 0;
      const healAmt = equippedAb === 'bloodlust' && evoTier >= 1 ? 14 : 6;
      this.playerHealth = Math.min(PLAYER_MAX_HEALTH, this.playerHealth + healAmt);
    }
    if (bot.health <= 0) this.killBot(bot);
  }

  private killBot(bot: BotEntity): void {
    if (bot.dead) return;
    bot.dead = true;
    const isBlitz = this.gameMode === 'blitz';

    sound.playKill();
    this.spawnImpactSparks(bot.group.position.clone().add(new THREE.Vector3(0, 1.2, 0)), '#fbbf24', 12);
    if (!this.inWave) return;

    // Practice Training Zone: respawn running targets smoothly with no farmable coins/quests
    if (this.gameMode === 'practice') {
      this.practiceStats.eliminations += 1;
      this.enemiesKilled += 1;
      this.duelRespawnQueue.push({ timer: 1.0 });
      this.showToast(
        this.hitLabel ? `Target down · ${this.hitLabel}` : 'Target down! New runner spawning...',
        '#4ade80'
      );
      this.emitSnapshot(true);
      return;
    }

    const badgeMults = this.getBadgeMults();
    const modeMult = this.gameMode ? GAME_MODES[this.gameMode].rewardMult : 1.0;
    const baseReward = this.currentDiff ? getWaveKillReward(this.currentDiff, this.waveNumber) : 120;
    const magnetEvoTier =
      this.save.equippedAbility === 'magnet'
        ? getSkillEvolutionInfo('magnet', this.save.skillLevel).tier
        : 0;
    const magnetMult = this.buffMagnetLeft > 0 ? (magnetEvoTier >= 1 ? 2.0 : 1.5) : 1.0;
    const reward = Math.round(baseReward * modeMult * badgeMults.coinMult * this.balanceConfig.coinMult * magnetMult);
    this.save.coins = Math.min(MAX_COINS, this.save.coins + reward);
    this.save.stats.totalKills += 1;
    this.save.stats.totalCoinsEarned += reward;
    recordQuestProgress(this.save.quests, 'kills', 1);
    if (this.gameMode === 'boss') {
      this.save.stats.bossKills += 1;
      recordQuestProgress(this.save.quests, 'bossKills', 1);
    }
    if (isBlitz) {
      this.save.stats.blitzKills += 1;
      recordQuestProgress(this.save.quests, 'blitzKills', 1);
    }
    this.enemiesKilled += 1;
    this.killProgress += 1;
    this.skillKillXp += 1;
    if (this.skillKillXp >= 15) {
      this.skillKillXp = 0;
      const prevLv = this.save.skillLevel;
      this.save.skillLevel = Math.min(1_000_000, prevLv + 1);
      if (Math.floor(this.save.skillLevel / SKILL_EVOLVE_STEP) > Math.floor(prevLv / SKILL_EVOLVE_STEP)) {
        this.showToast(
          `SKILL EVOLVED! Lv.${this.save.skillLevel} — Evolved Forms & Demon Asura unlocked!`,
          '#ef4444'
        );
      }
    }

    // Increment player Kill Streak in all combat modes
    this.duelStreak += 1;
    if (this.duelStreak > (this.save.bestDuelStreak ?? 0)) {
      this.save.bestDuelStreak = this.duelStreak;
    }

    if (Math.random() < MEDKIT_DROP_CHANCE) {
      this.spawnMedkitPickup(bot.group.position);
    }

    const crateChance = getCrateDropChance(badgeMults.luckBoost);

    if (isBlitz) {
      this.duelRespawnQueue.push({ timer: 2.0, slot: bot.spawnSlot });
      const streakMsg = this.duelStreak >= 2 ? ` · ${this.duelStreak} STREAK!` : '';
      if (Math.random() < crateChance) {
        const r = rollRarity(badgeMults.luckBoost);
        this.save.crates.push(r);
        this.showToast(`+${reward.toLocaleString()} coins${streakMsg} · ${RARITY_NAMES[r]} crate!`, RARITY_COLORS[r]);
      } else {
        this.showToast(`+${reward.toLocaleString()} coins${streakMsg}`, this.duelStreak >= 3 ? '#fbbf24' : '#38bdf8');
      }
      this.checkAndUnlockTitles();
      this.saveCurrentProgress();
      this.emitSnapshot(true);
      return;
    }

    if (Math.random() < crateChance) {
      const r = rollRarity(badgeMults.luckBoost);
      this.save.crates.push(r);
      this.showToast(`+${reward.toLocaleString()} coins · ${RARITY_NAMES[r]} crate dropped!`, RARITY_COLORS[r]);
    } else {
      this.showToast(`+${reward.toLocaleString()} coins`, '#fbbf24');
    }

    const aliveCount = this.bots.filter((x) => !x.dead).length;
    if (aliveCount <= 0 && this.toSpawn <= 0 && this.currentDiff) {
      const bonus = Math.round(
        getWaveClearBonus(this.currentDiff, this.waveNumber) * modeMult * badgeMults.coinMult * this.balanceConfig.coinMult
      );
      this.save.coins = Math.min(MAX_COINS, this.save.coins + bonus);
      this.save.stats.wavesCleared += 1;
      this.save.stats.totalCoinsEarned += bonus;
      if (this.waveNumber > this.save.stats.highestWave) {
        this.save.stats.highestWave = this.waveNumber;
      }
      recordQuestProgress(this.save.quests, 'wavesCleared', 1);
      this.checkAndUnlockTitles();
      this.saveCurrentProgress();
      this.inWave = false;
      this.nextWaveTimer = 3.5;
      this.showToast(`WAVE ${this.waveNumber} CLEARED! +${bonus.toLocaleString()} bonus coins`, '#4ade80');
      this.setStatus(`Wave ${this.waveNumber + 1} starting soon — Press [U] to upgrade!`);
      this.emitSnapshot(true);
      return;
    }
    this.checkAndUnlockTitles();
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  private damagePlayer(amount: number, attackerBot?: BotEntity): void {
    if (this.playerHealth <= 0 || !this.inWave) return;
    let rem = amount;
    if (this.shieldAbsorb > 0) {
      const blocked = Math.min(this.shieldAbsorb, rem);
      this.shieldAbsorb -= blocked;
      rem -= blocked;
    }
    // Equipped player armor absorbs damage NEXT (scaled by badge armor multiplier)
    if (this.save.armorHp > 0) {
      const armorMult = this.getBadgeMults().armorMult;
      const armorDamage = rem / armorMult;
      const absorbedScaled = Math.min(this.save.armorHp, armorDamage);
      this.save.armorHp -= absorbedScaled;
      rem -= absorbedScaled * armorMult;
      if (this.save.armorHp <= 0) {
        this.save.armorHp = 0;
        const maxArm = getArmorMax(this.save.armorLevel);
        const repairCost = maxArm > 0 ? getArmorRepairCost(0, maxArm) : 0;
        if (maxArm > 0 && this.save.coins >= repairCost) {
          this.save.coins -= repairCost;
          this.save.armorHp = maxArm;
          sound.playStick(true);
          this.showToast(`AUTO-REPAIRED ARMOR! (-${repairCost.toLocaleString()} coins)`, '#38bdf8');
        } else {
          this.showToast(`ARMOR BROKEN! Press [R] to repair (${repairCost.toLocaleString()} coins)`, '#f87171');
        }
      }
      this.saveCurrentProgress();
    }
    if (rem > 0) {
      this.playerHealth = Math.max(0, this.playerHealth - rem);
    }
    this.damageFlash = 0.7;
    sound.playHurt();
    this.emitSnapshot(true);
    if (this.playerHealth <= 0) {
      if (this.gameMode === 'blitz') {
        if (attackerBot) {
          attackerBot.streak += 1;
          this.updateBotStreakBadge(attackerBot);
        }
        this.duelStreak = 0;
        this.playerHealth = PLAYER_MAX_HEALTH;
        this.playerPos.copy(START_POS);
        this.playerVel.set(0, 0, 0);
        this.showToast('Knocked out! Streak reset — respawned!', '#f87171');
        this.saveCurrentProgress();
        this.emitSnapshot(true);
        return;
      }
      const reached = this.waveNumber;
      this.duelStreak = 0;
      this.stopWave();
      this.saveCurrentProgress();
      this.openMenu(`Overrun on Wave ${reached}. Upgrade or pick a mode!`);
    }
  }

  // ================= Abilities & Storm =================

  public useStorm(): void {
    // Knife Storm skill removed; active skill is bound to [F] and dash is bound to [Q].
    return;
    sound.playStorm();

    const ring = new THREE.Group();
    ring.position.set(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z);
    const t = KNIFE_TYPES[this.save.equippedKnife.type] ?? KNIFE_TYPES[0];
    const s = SKINS[this.save.equippedKnife.skin] ?? SKINS[0];
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      const k = createKnifeVisual(t, s);
      k.position.set(Math.cos(a) * 3.0, 0, Math.sin(a) * 3.0);
      k.rotation.y = Math.PI * 0.5 - a;
      ring.add(k);
    }
    this.wavesGroup.add(ring);
    this.stormRings.push({ group: ring, elapsed: 0, duration: 1.0 });

    const stormDmg = Math.round(applyPlayerDamageUpgrade(STORM_DAMAGE, this.save.damageLevel) * this.getBadgeMults().damageMult);
    for (const b of this.bots) {
      if (b.dead) continue;
      if (Math.hypot(b.group.position.x - this.playerPos.x, b.group.position.z - this.playerPos.z) <= STORM_RADIUS) {
        this.damageBot(b, stormDmg);
      }
    }
    this.emitSnapshot(true);
  }

  private updateStormRings(dt: number): void {
    for (let i = this.stormRings.length - 1; i >= 0; i--) {
      const r = this.stormRings[i];
      r.elapsed += dt;
      r.group.rotation.y = (r.elapsed / r.duration) * Math.PI * 4;
      r.group.position.set(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z);
      if (r.elapsed >= r.duration) {
        this.wavesGroup.remove(r.group);
        this.stormRings.splice(i, 1);
      }
    }
  }

  public useAbility(): void {
    const ab = this.save.equippedAbility;
    if (!ab) {
      this.showToast('No skill equipped — roll a skill in Locker!', '#f87171');
      return;
    }
    const usesLeft = this.save.abilityUses[ab] ?? 0;
    if (usesLeft <= 0) {
      this.showToast('Skill depleted (10/10 uses)! Roll a new skill in Locker!', '#f87171');
      this.emitSnapshot(true);
      return;
    }
    if (this.abilityCd > 0) return;

    const evo = getSkillEvolutionInfo(ab, this.save.skillLevel);
    const pMult = evo.powerMult;
    const rMult = evo.radiusMult;
    const evolved = evo.tier >= 1;

    let started = false;
    if (ab === 'blink') {
      started = this.useBlinkStep(rMult, evolved, pMult);
    } else if (ab === 'flash') {
      sound.playSmoke();
      const flashDps = evolved ? Math.round(applyPlayerDamageUpgrade(28, this.save.damageLevel) * pMult) : 0;
      this.spawnSmoke(5.0 * rMult, evo.durationSec, true, this.playerPos.clone(), evolved ? '#fef08a' : '#dce2ec', flashDps);
      if (evolved) {
        const burstDmg = Math.round(applyPlayerDamageUpgrade(40, this.save.damageLevel) * pMult);
        this.damageAndKnockbackBots(7.5 * rMult, burstDmg, 3.0);
      }
      started = true;
    } else if (ab === 'frost') {
      this.useFrostNova(pMult, rMult, evolved);
      started = true;
    } else if (ab === 'smoke') {
      sound.playSmoke();
      _v3.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
      const target = this.camera.position.clone().addScaledVector(_v3, 12);
      const smokePos = this.clampArenaPoint(target.x, target.z);
      const smokeDps = evolved ? Math.round(applyPlayerDamageUpgrade(36, this.save.damageLevel) * pMult) : 0;
      this.spawnSmoke(4.0 * rMult, evo.durationSec, false, smokePos, evolved ? '#7c3aed' : '#dce2ec', smokeDps);
      started = true;
    } else if (ab === 'poison') {
      sound.playSmoke();
      _v3.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
      const target = this.camera.position.clone().addScaledVector(_v3, 10);
      const dps = Math.round(applyPlayerDamageUpgrade(evolved ? 64 : 42, this.save.damageLevel) * pMult);
      const p1 = this.clampArenaPoint(target.x, target.z);
      this.spawnSmoke(5.5 * rMult, evo.durationSec, false, p1, '#84cc16', dps);
      if (evolved) {
        const p2 = this.clampArenaPoint(target.x + 4.5, target.z + 3.5);
        this.spawnSmoke(4.5 * rMult, evo.durationSec, false, p2, '#65a30d', Math.round(dps * 0.85));
      }
      this.showToast(`${evo.evolvedName} deployed!`, '#a3e635');
      started = true;
    } else if (ab === 'thunder') {
      this.useThunderStrike(pMult, evo.tier + (evolved ? 3 : 0));
      started = true;
    } else if (ab === 'heal') {
      this.useVitalSurge(pMult, evolved);
      started = true;
    } else if (ab === 'asura') {
      this.startAsura();
      started = true;
    } else if (ab === 'cosmic') {
      this.useCosmicNova(pMult, rMult, evolved);
      started = true;
    } else if (ab === 'windwalk') {
      this.buffWindwalkLeft = evo.durationSec;
      this.spawnFxRing(this.playerPos, 3.2 * rMult, '#22d3ee', 0.48);
      sound.playDash();
      this.showToast(`${evo.evolvedName}! ${evolved ? 'Triple-Fan Throws + ' : ''}Speed Surge`, '#22d3ee');
      started = true;
    } else if (ab === 'ironwall') {
      this.shieldAbsorb = Math.max(this.shieldAbsorb, Math.round((evolved ? 260 : 140) * pMult));
      const maxArm = getArmorMax(this.save.armorLevel);
      if (maxArm > 0) this.save.armorHp = Math.min(maxArm, Math.round(this.save.armorHp + maxArm * (evolved ? 0.5 : 0.25)));
      if (evolved) {
        const refDmg = Math.round(applyPlayerDamageUpgrade(70, this.save.damageLevel) * pMult);
        this.damageAndKnockbackBots(9.5 * rMult, refDmg, 11.0);
      } else {
        this.knockbackBots(8.5 * rMult, 7.5);
      }
      this.spawnFxRing(this.playerPos, 5.2 * rMult, '#94a3b8', 0.55);
      sound.playStick(true);
      this.showToast(`${evo.evolvedName}! +${this.shieldAbsorb} Shield${evolved ? ' + Shockwave' : ''}`, '#cbd5e1');
      started = true;
    } else if (ab === 'shockwave') {
      const dmg = Math.round(applyPlayerDamageUpgrade(evolved ? 110 : 75, this.save.damageLevel) * pMult);
      this.spawnFxRing(this.playerPos, 11.5 * rMult, '#f97316', 0.65);
      if (evolved) this.spawnFxRing(this.playerPos, 15.0 * rMult, '#fde047', 0.85);
      this.shakeTimer = 0.45;
      sound.playStorm();
      this.damageAndKnockbackBots((evolved ? 14.5 : 11.5) * rMult, dmg, evolved ? 14.0 : 10.5);
      this.showToast(`${evo.evolvedName}! Ground shattered!`, '#fb923c');
      started = true;
    } else if (ab === 'bloodlust') {
      this.buffBloodlustLeft = evo.durationSec;
      if (evolved) this.buffOverdriveLeft = Math.max(this.buffOverdriveLeft, 4.5);
      this.spawnFxRing(this.playerPos, 3.6 * rMult, '#ef4444', 0.55);
      sound.playAsura();
      this.showToast(`${evo.evolvedName}! ${evolved ? '+14 HP Lifesteal + Fury' : 'Vampiric hits'}`, '#f87171');
      started = true;
    } else if (ab === 'ricochet') {
      this.buffRicochetLeft = evo.durationSec;
      this.spawnFxRing(this.playerPos, 3.4 * rMult, '#38bdf8', 0.5);
      sound.playThrow();
      this.showToast(`${evo.evolvedName}! ${evolved ? '5-Blade Mirage Fan!' : 'Triple-blade fan throws'}`, '#38bdf8');
      started = true;
    } else if (ab === 'magnet') {
      this.buffMagnetLeft = evo.durationSec;
      this.spawnFxRing(this.playerPos, 13 * rMult, '#fbbf24', 0.65);
      this.pullBotsToward(this.playerPos, 13 * rMult, evolved ? 8.5 : 5.5);
      if (evolved) {
        const crushDmg = Math.round(applyPlayerDamageUpgrade(85, this.save.damageLevel) * pMult);
        this.damageAndKnockbackBots(13 * rMult, crushDmg, 0);
      }
      sound.playCrateOpen(2);
      this.showToast(`${evo.evolvedName}! ${evolved ? '2× Coin Rush + Crush!' : '+50% Coin Rush & Pull'}`, '#fbbf24');
      started = true;
    } else if (ab === 'berserk') {
      this.buffBerserkLeft = evo.durationSec;
      this.buffOverdriveLeft = Math.max(this.buffOverdriveLeft, evolved ? 6.5 : 4.0);
      if (evolved) {
        const auraDmg = Math.round(applyPlayerDamageUpgrade(90, this.save.damageLevel) * pMult);
        this.damageAndKnockbackBots(9.0 * rMult, auraDmg, 5.5);
      }
      this.spawnFxRing(this.playerPos, 4.2 * rMult, '#dc2626', 0.6);
      sound.playAsura();
      this.showToast(`${evo.evolvedName}! +75% Damage & Fury!`, '#ef4444');
      started = true;
    } else if (ab === 'vortex') {
      _v3.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
      const target = this.camera.position.clone().addScaledVector(_v3, 10);
      const center = this.clampArenaPoint(target.x, target.z);
      const dps = Math.round(applyPlayerDamageUpgrade(evolved ? 88 : 55, this.save.damageLevel) * pMult);
      this.spawnSmoke(6.5 * rMult, evo.durationSec, false, center, '#6366f1', dps, false, 7.5);
      if (evolved) {
        const center2 = this.clampArenaPoint(target.x + 5.0, target.z - 4.0);
        this.spawnSmoke(5.5 * rMult, evo.durationSec, false, center2, '#818cf8', Math.round(dps * 0.8), false, 8.5);
      }
      sound.playStorm();
      this.showToast(`${evo.evolvedName} pulling enemies!`, '#818cf8');
      started = true;
    } else if (ab === 'phantom') {
      const dmg = Math.round(applyPlayerDamageUpgrade(65, this.save.damageLevel) * pMult);
      this.fireFanKnives(evolved ? 13 + evo.tier * 2 : 9 + evo.tier * 2, evolved ? 1.55 : 0.9, dmg, 1);
      if (evolved) {
        this.fireFanKnives(12, Math.PI * 1.9, Math.round(dmg * 0.8), 1.15);
      }
      sound.playStorm();
      this.showToast(`${evo.evolvedName}! Spectral volley fired!`, '#a855f7');
      started = true;
    } else if (ab === 'chain') {
      const dmg = Math.round(applyPlayerDamageUpgrade(95, this.save.damageLevel) * pMult);
      this.useChainArc(dmg, (evolved ? 16 : 10) + evo.tier * 2, 16 * rMult, evolved);
      started = true;
    } else if (ab === 'chrono_slow') {
      this.chronoSlowLeft = evo.durationSec;
      this.spawnFxRing(this.playerPos, 18.0 * rMult, '#0ea5e9', 0.9);
      sound.playAsura();
      this.showToast(
        `${evo.evolvedName}! ${evolved ? '94% Time Freeze + 1.5× Throw' : 'Enemies slowed 75%'} (${evo.durationSec}s)`,
        '#38bdf8'
      );
      started = true;
    } else if (ab === 'meteor') {
      const dmg = Math.round(applyPlayerDamageUpgrade(165, this.save.damageLevel) * pMult);
      this.useMeteorRain(dmg, (evolved ? 10 : 6) + evo.tier, rMult);
      started = true;
    } else if (ab === 'overdrive') {
      this.buffOverdriveLeft = evo.durationSec;
      this.slideCd = 0;
      this.doubleJumpCd = 0;
      this.doubleJumpUsed = false;
      this.spawnFxRing(this.playerPos, 4.5, '#06b6d4', 0.55);
      sound.playDash();
      this.showToast(`${evo.evolvedName}! CDs reset + ${evolved ? 'Triple Fan ' : ''}2.2× Throw!`, '#22d3ee');
      started = true;
    } else if (ab === 'crimson_scythe') {
      const dmg = Math.round(applyPlayerDamageUpgrade(140, this.save.damageLevel) * pMult);
      this.fireFanKnives(5 + evo.tier, 0.72, dmg, 2);
      if (evolved) {
        this.fireFanKnives(5, -0.72, Math.round(dmg * 0.85), 2);
        this.playerHealth = Math.min(PLAYER_MAX_HEALTH, this.playerHealth + 35);
      }
      this.spawnFxRing(this.playerPos, 6.0 * rMult, '#be123c', 0.55);
      sound.playAsura();
      this.showToast(`${evo.evolvedName}! Crimson crescent wave!`, '#fb7185');
      started = true;
    } else if (ab === 'turret_overcharge') {
      this.buffOverchargeLeft = evo.durationSec;
      this.guns?.repairAll();
      if (evolved) {
        this.useThunderStrike(pMult * 1.15, evo.tier + 2, '#60a5fa');
      }
      this.spawnFxRing(this.playerPos, 8.5 * rMult, '#3b82f6', 0.65);
      sound.playCrateOpen(3);
      this.showToast(`${evo.evolvedName}! ${evolved ? 'Orbital Bolts + ' : ''}Turrets Overcharged!`, '#60a5fa');
      started = true;
    } else if (ab === 'phoenix') {
      this.playerHealth = PLAYER_MAX_HEALTH;
      if (evolved) this.shieldAbsorb = Math.max(this.shieldAbsorb, Math.round(220 * pMult));
      const dmg = Math.round(applyPlayerDamageUpgrade(130, this.save.damageLevel) * pMult);
      this.spawnFxRing(this.playerPos, 13.0 * rMult, '#f97316', 0.85);
      if (evolved) this.spawnFxRing(this.playerPos, 16.5 * rMult, '#facc15', 1.0);
      this.damageAndKnockbackBots((evolved ? 16.0 : 13.0) * rMult, dmg, 8.0);
      sound.playStorm();
      this.showToast(`${evo.evolvedName}! Full HP + Scorch Nova!`, '#fb923c');
      started = true;
    } else if (ab === 'void_rift') {
      const dmg = Math.round(applyPlayerDamageUpgrade(evolved ? 130 : 90, this.save.damageLevel) * pMult);
      _v3.set(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
      const target = this.camera.position.clone().addScaledVector(_v3, 9);
      const center = this.clampArenaPoint(target.x, target.z);
      this.spawnSmoke(8.5 * rMult, evo.durationSec, false, center, '#4c1d95', dmg, false, evolved ? 14.0 : 11.0);
      if (evolved) {
        this.damageAndKnockbackBots(11.0 * rMult, Math.round(dmg * 1.25), 6.0);
      }
      this.shakeTimer = 0.6;
      sound.playAsura();
      this.showToast(`${evo.evolvedName} tearing the arena!`, '#c084fc');
      started = true;
    } else if (ab === 'dragon_breath') {
      const dmg = Math.round(applyPlayerDamageUpgrade(115, this.save.damageLevel) * pMult);
      this.fireFanKnives((evolved ? 18 : 14) + evo.tier * 2, 1.35, dmg, 1);
      this.spawnFxRing(this.playerPos, 9.5 * rMult, '#ea580c', 0.7);
      this.damageAndKnockbackBots(9.5 * rMult, dmg, 6.5);
      sound.playStorm();
      this.showToast(`${evo.evolvedName}! Dragonfire Tempest!`, '#f97316');
      started = true;
    } else if (ab === 'celestial') {
      this.playerHealth = PLAYER_MAX_HEALTH;
      const maxArm = getArmorMax(this.save.armorLevel);
      if (maxArm > 0) this.save.armorHp = maxArm;
      const dmg = Math.round(applyPlayerDamageUpgrade(210, this.save.damageLevel) * pMult);
      this.useThunderStrike(pMult * 1.4, evo.tier + (evolved ? 5 : 2), '#facc15', '#fef08a');
      this.spawnFxRing(this.playerPos, 15.0 * rMult, '#fde047', 0.9);
      this.damageAndKnockbackBots(15.0 * rMult, Math.round(dmg * 0.65), 7.0);
      this.showToast(`${evo.evolvedName}! Full Heal + Heavenly Smite!`, '#fde047');
      started = true;
    } else if (ab === 'eclipse') {
      this.buffEclipseLeft = evo.durationSec;
      this.buffBerserkLeft = Math.max(this.buffBerserkLeft, evo.durationSec * 0.6);
      if (evolved) this.chronoSlowLeft = Math.max(this.chronoSlowLeft, 4.5);
      const dmg = Math.round(applyPlayerDamageUpgrade(180, this.save.damageLevel) * pMult);
      this.spawnFxRing(this.playerPos, 14.0 * rMult, '#a855f7', 0.85);
      this.damageAndKnockbackBots(14.0 * rMult, dmg, 6.0);
      sound.playAsura();
      this.showToast(`${evo.evolvedName}! Eclipse Aura Active (${evo.durationSec}s)!`, '#e879f9');
      started = true;
    }

    if (started && ab !== 'asura') {
      this.triggerSkillCutscene(ab, false);
    }
    if (started) {
      this.abilityCd = Math.max(0.5, Math.round(ABILITIES[ab].cooldown * evo.cooldownMult * 10) / 10);
      const nextUses = Math.max(0, usesLeft - 1);
      if (nextUses <= 0) {
        delete this.save.abilityUses[ab];
        this.save.ownedAbilities = this.save.ownedAbilities.filter((id) => id !== ab);
        this.save.equippedAbility = this.save.ownedAbilities[0] ?? '';
        this.showToast(`${evo.evolvedName} used 10/10 times! Roll again in Locker!`, '#f87171');
        this.setStatus('Skill depleted — roll a new skill in Locker');
      } else {
        this.save.abilityUses[ab] = nextUses;
        if (nextUses <= 2) {
          this.showToast(`${evo.evolvedName}: ${nextUses}/${SKILL_MAX_USES} uses left`, '#fbbf24');
        }
      }
      this.save.stats.abilitiesUsed += 1;
      recordQuestProgress(this.save.quests, 'abilitiesUsed', 1);
      this.checkAndUnlockTitles();
      this.saveCurrentProgress();
      this.emitSnapshot(true);
    }
  }

  private clampArenaPoint(x: number, z: number): THREE.Vector3 {
    if (this.inDuelRoom) {
      return new THREE.Vector3(
        THREE.MathUtils.clamp(x, DUEL_ROOM_CENTER.x - DUEL_ROOM_HALF + 3, DUEL_ROOM_CENTER.x + DUEL_ROOM_HALF - 3),
        0,
        THREE.MathUtils.clamp(z, DUEL_ROOM_CENTER.z - DUEL_ROOM_HALF + 3, DUEL_ROOM_CENTER.z + DUEL_ROOM_HALF - 3)
      );
    }
    return new THREE.Vector3(THREE.MathUtils.clamp(x, -56, 56), 0, THREE.MathUtils.clamp(z, -56, 56));
  }

  private damagePvpRemoteInRadius(center: THREE.Vector3, radius: number, dmg: number): void {
    if (this.gameMode !== 'pvp' || this.pvpMatchEnded) return;
    for (const [uid, actor] of this.remotePlayers.entries()) {
      if (Math.hypot(actor.group.position.x - center.x, actor.group.position.z - center.z) <= radius) {
        this.onPvpHit?.(uid, dmg);
      }
    }
  }

  private knockbackBots(radius: number, force: number): void {
    for (const b of this.bots) {
      if (b.dead) continue;
      const dx = b.group.position.x - this.playerPos.x;
      const dz = b.group.position.z - this.playerPos.z;
      const d = Math.hypot(dx, dz);
      if (d > 0.01 && d <= radius) {
        b.group.position.x += (dx / d) * force;
        b.group.position.z += (dz / d) * force;
        b.vy = Math.max(b.vy, 4.5);
        this.resolveHorizontalCollisions(b.group.position, 0.42);
      }
    }
  }

  private damageAndKnockbackBots(radius: number, dmg: number, force: number): void {
    this.damagePvpRemoteInRadius(this.playerPos, radius, dmg);
    for (const b of this.bots) {
      if (b.dead) continue;
      const dx = b.group.position.x - this.playerPos.x;
      const dz = b.group.position.z - this.playerPos.z;
      const d = Math.hypot(dx, dz);
      if (d <= radius) {
        if (d > 0.01 && force > 0) {
          b.group.position.x += (dx / d) * force;
          b.group.position.z += (dz / d) * force;
          b.vy = Math.max(b.vy, 5.2);
          this.resolveHorizontalCollisions(b.group.position, 0.42);
        }
        this.damageBot(b, dmg);
      }
    }
  }

  private pullBotsToward(center: THREE.Vector3, radius: number, strength: number): void {
    for (const b of this.bots) {
      if (b.dead) continue;
      const dx = center.x - b.group.position.x;
      const dz = center.z - b.group.position.z;
      const d = Math.hypot(dx, dz);
      if (d > 1.2 && d <= radius) {
        const pull = Math.min(d - 1.0, strength);
        b.group.position.x += (dx / d) * pull;
        b.group.position.z += (dz / d) * pull;
        this.resolveHorizontalCollisions(b.group.position, 0.42);
      }
    }
  }

  private fireFanKnives(count: number, arcRad: number, dmg: number, scaleMult = 1): void {
    const t = KNIFE_TYPES[this.save.equippedKnife.type] ?? KNIFE_TYPES[0];
    const s = SKINS[this.save.equippedKnife.skin] ?? SKINS[0];
    const baseDir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion).normalize();
    for (let i = 0; i < count; i++) {
      const ratio = count <= 1 ? 0 : i / (count - 1) - 0.5;
      const dir = baseDir.clone().applyAxisAngle(_up, ratio * arcRad);
      const wrapper = new THREE.Group();
      const visual = createKnifeVisual(t, s);
      if (scaleMult > 1) visual.scale.setScalar(scaleMult);
      wrapper.add(visual);
      wrapper.position.copy(this.camera.position).addScaledVector(dir, 0.8);
      _lookTarget.copy(wrapper.position).add(dir);
      wrapper.lookAt(_lookTarget);
      visual.rotation.y = Math.PI;
      this.wavesGroup.add(wrapper);
      if (this.gameMode === 'pvp' && (i === 0 || i === Math.floor(count / 2))) {
        this.onPvpThrow?.(
          [wrapper.position.x, wrapper.position.y, wrapper.position.z],
          [dir.x, dir.y, dir.z],
          this.save.equippedKnife.type,
          this.save.equippedKnife.skin
        );
      }
      this.knives.push({
        mesh: wrapper,
        visual,
        vel: dir.multiplyScalar(t.speed * 1.15),
        gravityScale: t.gravity * 0.65,
        spin: t.spin * 1.2,
        damage: dmg,
        stuck: false,
        life: 6.0,
        attachedBot: null,
        localOffset: new THREE.Vector3(),
        ownerBot: null,
      });
    }
  }

  private useChainArc(dmg: number, maxTargets: number, radius: number, evolved = false): void {
    sound.playStorm();
    this.damagePvpRemoteInRadius(this.playerPos, radius, dmg);
    const sorted = this.bots
      .filter((b) => !b.dead && Math.hypot(b.group.position.x - this.playerPos.x, b.group.position.z - this.playerPos.z) <= radius)
      .sort(
        (a, b) =>
          Math.hypot(a.group.position.x - this.playerPos.x, a.group.position.z - this.playerPos.z) -
          Math.hypot(b.group.position.x - this.playerPos.x, b.group.position.z - this.playerPos.z)
      )
      .slice(0, maxTargets);
    for (const b of sorted) {
      this.spawnFxBeam(b.group.position, '#38bdf8', 0.34);
      this.damageBot(b, dmg);
      if (evolved && !b.dead) {
        b.speed = Math.max(1.2, b.speed * 0.65);
      }
    }
    this.showToast(`Chain Arc leaped across ${sorted.length} enemies!`, '#38bdf8');
  }

  private useMeteorRain(dmg: number, count: number, rMult: number): void {
    sound.playStorm();
    this.shakeTimer = 0.7;
    const targets = this.bots.filter((b) => !b.dead).slice(0, count);
    for (let i = 0; i < count; i++) {
      const pos = targets[i]
        ? targets[i].group.position.clone()
        : this.playerPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 18, 0, (Math.random() - 0.5) * 18));
      this.spawnFxBeam(pos, '#ef4444', 0.5);
      this.spawnFxRing(pos, 5.5 * rMult, '#f97316', 0.65);
      this.spawnImpactSparks(pos, '#fb923c', 8);
      this.damagePvpRemoteInRadius(pos, 5.5 * rMult, dmg);
      for (const b of this.bots) {
        if (b.dead) continue;
        if (Math.hypot(b.group.position.x - pos.x, b.group.position.z - pos.z) <= 5.5 * rMult) {
          this.damageBot(b, dmg);
        }
      }
    }
    this.showToast(`Meteor Rain impacted ${count} zones!`, '#f97316');
  }

  public useQuickDash(): void {
    if (this.isMenusOpen() || this.cutscene) return;
    if (this.dashCd > 0) return;
    const started = this.startDash(false, 1, 1);
    if (started) {
      this.dashCd = PLAYER_DASH_COOLDOWN;
      this.spawnFxRing(this.playerPos, 2.0, '#38bdf8', 0.35);
      this.emitSnapshot(true);
    }
  }

  private startDash(evolved = false, pMult = 1, rMult = 1): boolean {
    if (this.dashTimer > 0 || this.slideTimer > 0) return false;
    const moveZ = THREE.MathUtils.clamp(((this.keys.has('KeyS') ? 1 : 0) - (this.keys.has('KeyW') ? 1 : 0)) + this.touchMoveY, -1, 1);
    const moveX = THREE.MathUtils.clamp(((this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0)) + this.touchMoveX, -1, 1);
    _forward.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw));
    _right.set(Math.cos(this.playerYaw), 0, -Math.sin(this.playerYaw));
    _v1.set(0, 0, 0).addScaledVector(_forward, -moveZ).addScaledVector(_right, moveX);
    if (_v1.lengthSq() < 0.05) _v1.copy(_forward);
    this.dashDir.copy(_v1.normalize());
    this.dashTimer = PLAYER_DASH_TIME;
    if (evolved) {
      const dmg = Math.round(applyPlayerDamageUpgrade(45, this.save.damageLevel) * pMult);
      this.spawnFxRing(this.playerPos, 5.5 * rMult, '#38bdf8', 0.45);
      this.damageAndKnockbackBots(5.5 * rMult, dmg, 4.5);
      this.fireFanKnives(1, 0, Math.round(dmg * 0.8), 1);
    }
    sound.playDash();
    return true;
  }

  private useBlinkStep(rMult = 1, evolved = false, pMult = 1): boolean {
    _forward.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw)).normalize();
    const steps = Math.round(18 * Math.min(2, rMult));
    const stepLen = 0.5;
    for (let i = 0; i < steps; i++) {
      this.playerPos.addScaledVector(_forward, stepLen);
      this.resolveHorizontalCollisions(this.playerPos, PLAYER_RADIUS);
    }
    this.spawnFxRing(this.playerPos, 2.8 * rMult, '#38bdf8', 0.4);
    if (evolved) {
      const dmg = Math.round(applyPlayerDamageUpgrade(65, this.save.damageLevel) * pMult);
      this.spawnFxRing(this.playerPos, 6.2 * rMult, '#a855f7', 0.55);
      this.damageAndKnockbackBots(6.2 * rMult, dmg, 5.5);
      this.buffWindwalkLeft = Math.max(this.buffWindwalkLeft, 2.5);
    }
    sound.playDash();
    return true;
  }

  private useFrostNova(pMult = 1, rMult = 1, evolved = false): void {
    const dmg = Math.round(applyPlayerDamageUpgrade(45, this.save.damageLevel) * pMult);
    const rad = 9.5 * rMult;
    this.spawnFxRing(this.playerPos, rad, '#67e8f9', 0.65);
    this.damagePvpRemoteInRadius(this.playerPos, rad, dmg);
    sound.playStorm();
    for (const b of this.bots) {
      if (b.dead) continue;
      if (Math.hypot(b.group.position.x - this.playerPos.x, b.group.position.z - this.playerPos.z) <= rad) {
        this.damageBot(b, dmg);
        b.speed = Math.max(0.8, b.speed * (evolved ? 0.3 : 0.6));
      }
    }
    if (evolved) {
      this.fireFanKnives(8, Math.PI * 1.8, Math.round(dmg * 0.75), 1);
    }
    this.showToast(evolved ? 'Permafrost Nova! Deep-freeze + ice shards!' : 'Frost Nova! Nearby enemies chilled', '#67e8f9');
  }

  private useThunderStrike(pMult = 1, bonusTargets = 0, beamColor = '#facc15', _accent?: string): void {
    const dmg = Math.round(applyPlayerDamageUpgrade(130, this.save.damageLevel) * pMult);
    sound.playAsura();
    this.shakeTimer = 0.35;
    this.damagePvpRemoteInRadius(this.playerPos, 18.0, dmg);
    const maxHits = 8 + bonusTargets * 2;
    const alive = this.bots
      .filter((b) => !b.dead)
      .sort(
        (a, b) =>
          Math.hypot(a.group.position.x - this.playerPos.x, a.group.position.z - this.playerPos.z) -
          Math.hypot(b.group.position.x - this.playerPos.x, b.group.position.z - this.playerPos.z)
      )
      .slice(0, maxHits);
    if (alive.length === 0) {
      this.spawnFxBeam(this.playerPos.clone().addScaledVector(_forward.set(-Math.sin(this.playerYaw), 0, -Math.cos(this.playerYaw)), 6), beamColor, 0.38);
    } else {
      for (const b of alive) {
        this.spawnFxBeam(b.group.position, beamColor, 0.42);
        this.damageBot(b, dmg);
      }
    }
    this.showToast(`Thunder Strike hit ${alive.length} enemies!`, beamColor);
  }

  private useVitalSurge(pMult = 1, evolved = false): void {
    this.playerHealth = PLAYER_MAX_HEALTH;
    const maxArm = getArmorMax(this.save.armorLevel);
    if (maxArm > 0) {
      this.save.armorHp = Math.min(maxArm, Math.round(this.save.armorHp + maxArm * Math.min(1, 0.4 * pMult)));
    }
    if (evolved) {
      this.shieldAbsorb = Math.max(this.shieldAbsorb, Math.round(110 * pMult));
      this.slideCd = 0;
      this.doubleJumpCd = 0;
    }
    this.spawnFxRing(this.playerPos, 4.2, '#4ade80', 0.6);
    sound.playCrateOpen(3);
    this.showToast(evolved ? 'Vital Surge Evolved! Full HP + Armor + Shield!' : 'Vital Surge! HP full + Armor restored', '#4ade80');
  }

  private useCosmicNova(pMult = 1, rMult = 1, evolved = false): void {
    const dmg = Math.round(applyPlayerDamageUpgrade(260, this.save.damageLevel) * pMult);
    const rad = 18.0 * rMult;
    this.spawnFxRing(this.playerPos, rad, '#a855f7', 0.9);
    this.spawnFxRing(this.playerPos, 11.0 * rMult, '#38bdf8', 0.7);
    if (evolved) this.spawnFxRing(this.playerPos, 22.0 * rMult, '#f472b6', 1.05);
    this.shakeTimer = 0.85;
    this.shadeColor = 'rgba(124, 58, 237, 0.35)';
    window.setTimeout(() => {
      if (!this.asuraRunning && !this.cutscene) this.shadeColor = 'rgba(0,0,0,0)';
    }, 380);
    sound.playStorm();
    this.damagePvpRemoteInRadius(this.playerPos, rad, dmg);
    let hits = 0;
    for (const b of this.bots) {
      if (b.dead) continue;
      if (Math.hypot(b.group.position.x - this.playerPos.x, b.group.position.z - this.playerPos.z) <= rad) {
        this.spawnFxBeam(b.group.position, '#c084fc', 0.4);
        this.damageBot(b, dmg);
        hits += 1;
      }
    }
    this.showToast(`COSMIC NOVA unleashed (${hits} enemies hit)!`, '#c084fc');
  }

  private spawnImpactSparks(pos: THREE.Vector3, color: string, count = 8): void {
    const maxCount = this.isSoftwareGl ? Math.min(4, count) : count;
    for (let i = 0; i < maxCount; i++) {
      if (this.sparks.length >= 120) break;
      const mat = new THREE.SpriteMaterial({
        map: this.textures.sparkGlow,
        color,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.copy(pos);
      const scale = 0.28 + Math.random() * 0.26;
      sprite.scale.set(scale, scale, 1);
      this.wavesGroup.add(sprite);
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.4 + Math.random() * 4.8;
      this.sparks.push({
        sprite,
        mat,
        vel: new THREE.Vector3(Math.cos(ang) * spd, 1.5 + Math.random() * 3.8, Math.sin(ang) * spd),
        life: 0.34 + Math.random() * 0.18,
        maxLife: 0.5,
      });
    }
  }

  private spawnFxRing(pos: THREE.Vector3, radius: number, color: string, duration = 0.48): void {
    const geo = new THREE.RingGeometry(0.75, 1.0, 32);
    geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, Math.max(0.12, pos.y + 0.12), pos.z);
    mesh.scale.setScalar(0.25);
    this.wavesGroup.add(mesh);
    this.fxRings.push({
      mesh,
      mat,
      life: duration,
      maxLife: duration,
      targetRadius: Math.max(0.6, radius),
    });
  }

  private spawnFxBeam(pos: THREE.Vector3, color: string, duration = 0.36): void {
    const geo = new THREE.CylinderGeometry(0.32, 0.72, 22, 12);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, pos.y + 11, pos.z);
    this.wavesGroup.add(mesh);
    this.fxBeams.push({
      mesh,
      mat,
      life: duration,
      maxLife: duration,
    });
  }

  private updateSparks(dt: number): void {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const sp = this.sparks[i];
      sp.life -= dt;
      sp.vel.y -= 12 * dt;
      sp.sprite.position.addScaledVector(sp.vel, dt);
      sp.mat.opacity = Math.max(0, sp.life / sp.maxLife);
      if (sp.life <= 0) {
        this.wavesGroup.remove(sp.sprite);
        sp.mat.dispose();
        this.sparks.splice(i, 1);
      }
    }
    for (let i = this.fxRings.length - 1; i >= 0; i--) {
      const r = this.fxRings[i];
      r.life -= dt;
      const t = 1 - Math.max(0, r.life / r.maxLife);
      const rad = THREE.MathUtils.lerp(0.35, r.targetRadius, t);
      r.mesh.scale.setScalar(rad);
      r.mat.opacity = (1 - t) * 0.85;
      if (r.life <= 0) {
        this.wavesGroup.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mat.dispose();
        this.fxRings.splice(i, 1);
      }
    }
    for (let i = this.fxBeams.length - 1; i >= 0; i--) {
      const b = this.fxBeams[i];
      b.life -= dt;
      const ratio = Math.max(0, b.life / b.maxLife);
      b.mat.opacity = ratio * 0.85;
      b.mesh.scale.set(0.5 + (1 - ratio) * 0.7, 1, 0.5 + (1 - ratio) * 0.7);
      if (b.life <= 0) {
        this.wavesGroup.remove(b.mesh);
        b.mesh.geometry.dispose();
        b.mat.dispose();
        this.fxBeams.splice(i, 1);
      }
    }
  }

  private spawnSmoke(
    radius: number,
    duration: number,
    followPlayer: boolean,
    pos: THREE.Vector3,
    color = '#dce2ec',
    dps = 0,
    hitsPlayerOnly = false,
    pullStrength = 0
  ): void {
    const baseOpacity = dps > 0 ? 0.44 : 0.56;
    const geo = new THREE.CylinderGeometry(radius, radius, 3.0, 20);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: baseOpacity,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(pos.x, 1.5, pos.z);
    this.wavesGroup.add(mesh);
    this.smokes.push({
      mesh,
      mat,
      radius,
      remaining: duration,
      active: true,
      followPlayer,
      pos: pos.clone(),
      dps,
      tickAcc: 0,
      baseOpacity,
      hitsPlayerOnly,
      pullStrength,
    });
  }

  private updateSmokes(dt: number): void {
    for (let i = this.smokes.length - 1; i >= 0; i--) {
      const s = this.smokes[i];
      s.remaining -= dt;
      if (s.followPlayer) {
        s.mesh.position.set(this.playerPos.x, 1.5, this.playerPos.z);
      }
      if (s.active && s.pullStrength && s.pullStrength > 0 && this.worldTime > 0.001) {
        this.pullBotsToward(s.pos, s.radius * 1.4, s.pullStrength * dt);
      }
      if (s.active && s.dps && s.dps > 0) {
        s.tickAcc = (s.tickAcc ?? 0) + dt;
        if (s.tickAcc >= 0.45) {
          s.tickAcc = 0;
          const dmg = Math.max(1, Math.round(s.dps * 0.45));
          if (s.hitsPlayerOnly) {
            if (this.worldTime > 0.001 && Math.hypot(this.playerPos.x - s.pos.x, this.playerPos.z - s.pos.z) <= s.radius) {
              this.damagePlayer(dmg);
            }
          } else {
            for (const b of this.bots) {
              if (b.dead) continue;
              if (Math.hypot(b.group.position.x - s.pos.x, b.group.position.z - s.pos.z) <= s.radius) {
                this.damageBot(b, dmg);
              }
            }
          }
        }
      }
      const op = s.baseOpacity ?? 0.56;
      if (s.remaining < 0.6) {
        s.active = false;
        s.mat.opacity = Math.max(0, (s.remaining / 0.6) * op);
      }
      if (s.remaining <= 0) {
        this.wavesGroup.remove(s.mesh);
        s.mesh.geometry.dispose();
        s.mat.dispose();
        this.smokes.splice(i, 1);
      }
    }
  }

  private clearAsuraTimers(): void {
    for (const id of this.asuraTimers) clearTimeout(id);
    this.asuraTimers = [];
  }

  private triggerSkillCutscene(id: AbilityId, isPreview: boolean): void {
    const evo = getSkillEvolutionInfo(id, this.save.skillLevel);
    const meta: Record<AbilityId, { subtitle: string; color: string; accent: string; duration: number; fovBoost: number; rollAmt: number; slow: number }> = {
      blink: { subtitle: 'PHASE SHIFT', color: '#06b6d4', accent: '#a5f3fc', duration: 0.72, fovBoost: 16, rollAmt: -0.09, slow: 0.55 },
      flash: { subtitle: 'TACTICAL STROBE', color: '#e2e8f0', accent: '#fde047', duration: 0.85, fovBoost: 8, rollAmt: 0.05, slow: 0.7 },
      frost: { subtitle: 'ABSOLUTE ZERO', color: '#38bdf8', accent: '#e0f2fe', duration: 1.15, fovBoost: -8, rollAmt: 0.06, slow: 0.28 },
      smoke: { subtitle: 'SHADOW SCREEN', color: '#94a3b8', accent: '#cbd5e1', duration: 0.75, fovBoost: 5, rollAmt: -0.04, slow: 0.85 },
      poison: { subtitle: 'VENOM PLAGUE', color: '#84cc16', accent: '#bef264', duration: 1.25, fovBoost: -7, rollAmt: 0.07, slow: 0.32 },
      thunder: { subtitle: 'SKY JUDGMENT', color: '#facc15', accent: '#38bdf8', duration: 1.25, fovBoost: 15, rollAmt: -0.1, slow: 0.22 },
      heal: { subtitle: 'VITAL RESTORE', color: '#22c55e', accent: '#fde047', duration: 1.05, fovBoost: -6, rollAmt: 0.04, slow: 0.5 },
      asura: {
        subtitle: evo.isDemonTimeStop ? 'AWAKEN THE DEMON BLADE' : 'UNSHEATHE THE BLADE',
        color: evo.isDemonTimeStop ? '#dc2626' : '#ef4444',
        accent: '#facc15',
        duration: 2.2,
        fovBoost: -14,
        rollAmt: 0.09,
        slow: 0.0,
      },
      cosmic: { subtitle: 'SUPERNOVA RIFT', color: '#a855f7', accent: '#38bdf8', duration: 1.65, fovBoost: 18, rollAmt: -0.11, slow: 0.14 },
      windwalk: { subtitle: 'GALE TEMPEST', color: '#22d3ee', accent: '#bae6fd', duration: 0.75, fovBoost: 15, rollAmt: 0.07, slow: 0.75 },
      ironwall: { subtitle: 'AEGIS CITADEL', color: '#94a3b8', accent: '#e2e8f0', duration: 0.9, fovBoost: -6, rollAmt: -0.05, slow: 0.65 },
      shockwave: { subtitle: 'TECTONIC SLAM', color: '#f97316', accent: '#fde047', duration: 1.05, fovBoost: 12, rollAmt: 0.08, slow: 0.4 },
      bloodlust: { subtitle: 'SCARLET HUNGER', color: '#dc2626', accent: '#fda4af', duration: 0.95, fovBoost: 10, rollAmt: -0.08, slow: 0.55 },
      ricochet: { subtitle: 'MIRAGE ECHO', color: '#38bdf8', accent: '#a5f3fc', duration: 0.85, fovBoost: 11, rollAmt: 0.06, slow: 0.65 },
      magnet: { subtitle: 'MIDAS VORTEX', color: '#fbbf24', accent: '#fef08a', duration: 0.95, fovBoost: -8, rollAmt: 0.06, slow: 0.5 },
      berserk: { subtitle: 'BLOOD FRENZY', color: '#ef4444', accent: '#f97316', duration: 1.05, fovBoost: 16, rollAmt: -0.09, slow: 0.45 },
      vortex: { subtitle: 'GRAVITY COLLAPSE', color: '#6366f1', accent: '#c084fc', duration: 1.15, fovBoost: -10, rollAmt: 0.08, slow: 0.3 },
      phantom: { subtitle: 'SPECTER BARRAGE', color: '#a855f7', accent: '#e9d5ff', duration: 1.0, fovBoost: 14, rollAmt: -0.07, slow: 0.42 },
      chain: { subtitle: 'TESLA LATTICE', color: '#0ea5e9', accent: '#fde047', duration: 1.1, fovBoost: 12, rollAmt: 0.09, slow: 0.32 },
      chrono_slow: { subtitle: 'STASIS HORIZON', color: '#0284c7', accent: '#7dd3fc', duration: 1.15, fovBoost: -10, rollAmt: -0.07, slow: 0.2 },
      meteor: { subtitle: 'ASTRAL STARFALL', color: '#ea580c', accent: '#fde047', duration: 1.35, fovBoost: 16, rollAmt: 0.1, slow: 0.22 },
      overdrive: { subtitle: 'HYPER REACTOR', color: '#06b6d4', accent: '#fef08a', duration: 0.95, fovBoost: 18, rollAmt: -0.08, slow: 0.6 },
      crimson_scythe: { subtitle: 'CRIMSON CLEAVE', color: '#be123c', accent: '#fda4af', duration: 1.1, fovBoost: 14, rollAmt: 0.11, slow: 0.32 },
      turret_overcharge: { subtitle: 'FORTRESS PROTOCOL', color: '#2563eb', accent: '#93c5fd', duration: 1.0, fovBoost: -7, rollAmt: -0.05, slow: 0.55 },
      phoenix: { subtitle: 'IMMORTAL REBIRTH', color: '#f97316', accent: '#fef08a', duration: 1.3, fovBoost: 15, rollAmt: 0.08, slow: 0.25 },
      void_rift: { subtitle: 'ABYSS SINGULARITY', color: '#7c3aed', accent: '#f0abfc', duration: 1.45, fovBoost: -12, rollAmt: -0.1, slow: 0.18 },
      dragon_breath: { subtitle: 'WYRM TEMPEST', color: '#dc2626', accent: '#fbbf24', duration: 1.4, fovBoost: 17, rollAmt: 0.1, slow: 0.22 },
      celestial: { subtitle: 'SERAPHIM JUDGMENT', color: '#eab308', accent: '#ffffff', duration: 1.5, fovBoost: -10, rollAmt: -0.09, slow: 0.15 },
      eclipse: { subtitle: 'DEMON ECLIPSE', color: '#9333ea', accent: '#f43f5e', duration: 1.5, fovBoost: 16, rollAmt: 0.11, slow: 0.16 },
    };
    const m = meta[id];
    this.skillCutscene = {
      id,
      name: evo.evolvedName.toUpperCase(),
      subtitle: m.subtitle,
      color: m.color,
      accent: m.accent,
      elapsed: 0,
      duration: m.duration,
      fovBoost: m.fovBoost,
      rollAmt: m.rollAmt,
      isPreview,
      evolutionTier: evo.tier,
      evolutionLabel: evo.tierLabel,
    };
    if (!this.asuraRunning && m.slow < 0.9) {
      this.worldTime = m.slow;
    }
    this.emitSnapshot(true);
  }

  public previewSkillCutscene(id: AbilityId): void {
    sound.unlock();
    this.closeLocker();
    if (id === 'asura' || id === 'eclipse' || id === 'crimson_scythe' || id === 'void_rift') sound.playAsura();
    else if (id === 'thunder' || id === 'cosmic' || id === 'frost' || id === 'meteor' || id === 'celestial' || id === 'dragon_breath') sound.playStorm();
    else if (id === 'heal' || id === 'phoenix' || id === 'turret_overcharge') sound.playCrateOpen(3);
    else if (id === 'poison' || id === 'smoke' || id === 'flash') sound.playSmoke();
    else sound.playDash();
    this.shakeTimer = Math.max(this.shakeTimer, id === 'thunder' || id === 'cosmic' || id === 'meteor' ? 0.55 : 0.25);
    this.triggerSkillCutscene(id, true);
  }

  private startAsura(): void {
    const evo = getSkillEvolutionInfo('asura', this.save.skillLevel);
    const demonMode = evo.isDemonTimeStop;
    this.clearAsuraTimers();
    this.cutscene = true;
    this.worldTime = 0.0;
    this.shadeColor = demonMode ? 'rgba(69, 10, 10, 0.72)' : 'rgba(0,0,0,0.58)';
    this.bannerText = '';
    sound.playAsura();
    this.triggerSkillCutscene('asura', false);
    this.emitSnapshot(true);

    const t1 = window.setTimeout(() => {
      this.playerPitch = Math.max(-0.85, this.playerPitch - 0.32);
      this.shakeTimer = 0.35;
      this.emitSnapshot(true);
    }, 800);

    const t2 = window.setTimeout(() => {
      this.cutscene = false;
      this.playerPitch = 0;
      this.shadeColor = demonMode ? 'rgba(153, 27, 27, 0.24)' : 'rgba(26, 90, 180, 0.22)';
      this.asuraDemonActive = demonMode;
      this.worldTime = demonMode ? 0.0 : 0.25;
      this.asuraRunning = true;
      this.asuraActiveLeft = evo.durationSec;
      if (demonMode) {
        this.showToast(`${evo.evolvedName}: ${evo.durationSec}s FULL TIME STOP — ONLY YOU CAN MOVE!`, '#ef4444');
      }
      this.emitSnapshot(true);
    }, 2200);

    this.asuraTimers.push(t1, t2);
  }

  // ================= Medkits & [R] Quick Repair =================

  private spawnMedkitPickup(pos: THREE.Vector3): void {
    const g = new THREE.Group();
    const boxMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3, metalness: 0.12 });
    const crossMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      emissive: '#ef4444',
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });
    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.62, 20),
      new THREE.MeshBasicMaterial({ color: '#4ade80', transparent: true, opacity: 0.6, side: THREE.DoubleSide })
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.y = 0.06;
    g.add(glowRing);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 0.36), boxMat);
    body.position.y = 0.55;
    body.castShadow = true;
    g.add(body);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.4), crossMat);
    crossV.position.y = 0.55;
    g.add(crossV);
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.4), crossMat);
    crossH.position.y = 0.55;
    g.add(crossH);

    g.position.set(pos.x, 0, pos.z);
    this.wavesGroup.add(g);
    this.medkitsWorld.push({ mesh: g, pos: new THREE.Vector3(pos.x, 0, pos.z), life: 24, bobPhase: Math.random() * 6 });
  }

  private updateMedkits(dt: number): void {
    for (let i = this.medkitsWorld.length - 1; i >= 0; i--) {
      const mk = this.medkitsWorld[i];
      mk.life -= dt;
      mk.bobPhase += dt * 3.2;
      mk.mesh.rotation.y += dt * 1.4;
      mk.mesh.position.y = Math.sin(mk.bobPhase) * 0.1;

      const dist = Math.hypot(this.playerPos.x - mk.pos.x, this.playerPos.z - mk.pos.z);
      if (dist < 1.85) {
        if (this.playerHealth < PLAYER_MAX_HEALTH) {
          this.playerHealth = Math.min(PLAYER_MAX_HEALTH, this.playerHealth + MEDKIT_HEAL_AMOUNT);
          sound.playCrateOpen(2);
          this.showToast(`MEDKIT PICKUP! +${MEDKIT_HEAL_AMOUNT} HP`, '#4ade80');
        } else if (this.save.medkits < MAX_MEDKITS) {
          this.save.medkits += 1;
          sound.playCrateOpen(1);
          this.showToast(`MEDKIT STORED! (${this.save.medkits}/${MAX_MEDKITS}) Press [H]`, '#4ade80');
          this.saveCurrentProgress();
        } else {
          this.showToast('Medkit pouch full (20/20)!', '#fbbf24');
        }
        this.wavesGroup.remove(mk.mesh);
        this.medkitsWorld.splice(i, 1);
        this.emitSnapshot(true);
        continue;
      }

      if (mk.life <= 0) {
        this.wavesGroup.remove(mk.mesh);
        this.medkitsWorld.splice(i, 1);
      }
    }
  }

  public buyMedkit(): void {
    sound.unlock();
    if (this.save.medkits >= MAX_MEDKITS) {
      this.shopMessage = `Medkit pouch is full (${MAX_MEDKITS}/${MAX_MEDKITS}).`;
      this.emitSnapshot(true);
      return;
    }
    if (this.save.coins < MEDKIT_COST) {
      this.shopMessage = `Need ${MEDKIT_COST} coins to buy a Medkit.`;
      this.emitSnapshot(true);
      return;
    }
    this.save.coins -= MEDKIT_COST;
    this.save.medkits += 1;
    sound.playCrateOpen(1);
    this.shopMessage = `Bought 1 Medkit! (${this.save.medkits}/${MAX_MEDKITS} carried · Press [H] anytime)`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public useMedkit(): void {
    sound.unlock();
    if (this.playerHealth >= PLAYER_MAX_HEALTH) {
      this.showToast('Health is already full (100/100)!', '#38bdf8');
      return;
    }
    if (this.save.medkits <= 0) {
      this.showToast(`No Medkits left! Buy in Upgrades [U] (${MEDKIT_COST} coins)`, '#f87171');
      return;
    }
    this.save.medkits -= 1;
    const before = this.playerHealth;
    this.playerHealth = Math.min(PLAYER_MAX_HEALTH, this.playerHealth + MEDKIT_HEAL_AMOUNT);
    const gained = this.playerHealth - before;
    sound.playCrateOpen(2);
    this.shadeColor = 'rgba(34, 197, 94, 0.25)';
    window.setTimeout(() => {
      if (!this.asuraRunning && !this.cutscene && !this.skillCutscene) this.shadeColor = 'rgba(0,0,0,0)';
    }, 260);
    this.showToast(`Used Medkit! +${gained} HP (${this.save.medkits} left)`, '#4ade80');
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public repairAllWithR(): void {
    sound.unlock();
    const waveGunsActive = this.gameMode === 'wave';
    const maxArm = getArmorMax(this.save.armorLevel);
    const turretCost = waveGunsActive && this.guns ? this.guns.getTotalRepairCost() : 0;
    const plan = evaluateAutoRepair(
      this.save.coins,
      this.save.armorHp,
      maxArm,
      turretCost,
      (c) => c
    );
    if (plan.totalCost <= 0) {
      this.showToast(
        waveGunsActive ? 'Armor & all 6 Defense Guns are at full HP!' : 'Armor is already at full durability!',
        '#38bdf8'
      );
      return;
    }
    const parts: string[] = [];
    let spent = 0;
    if (plan.armorCost > 0 && this.save.coins >= plan.armorCost) {
      this.save.coins -= plan.armorCost;
      this.save.armorHp = maxArm;
      spent += plan.armorCost;
      parts.push('Armor');
    }
    if (waveGunsActive && plan.turretCost > 0 && this.save.coins >= plan.turretCost && this.guns) {
      this.save.coins -= plan.turretCost;
      this.guns.repairAll();
      spent += plan.turretCost;
      parts.push('Turrets');
    }
    if (parts.length > 0) {
      sound.playStick(true);
      this.showToast(`Repaired ${parts.join(' & ')}! (-${spent.toLocaleString()} coins)`, '#4ade80');
      this.saveCurrentProgress();
      this.emitSnapshot(true);
    } else {
      this.showToast(
        `Need ${plan.totalCost.toLocaleString()} coins to repair ${waveGunsActive ? 'Armor & Turrets' : 'Armor'}!`,
        '#f87171'
      );
    }
  }

  // ================= NPC Interaction =================

  private nearestNpc(): NpcZone | null {
    let best: NpcZone | null = null;
    let bestD = 3.6;
    const waveGunsActive = this.gameMode === 'wave';
    for (const n of this.npcs) {
      if (n.cityZone?.hidden) continue;
      if (n.kind === 'gun' && !waveGunsActive) continue;
      const d = Math.hypot(this.playerPos.x - n.pos.x, this.playerPos.z - n.pos.z);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    if (best && best.kind === 'gun' && best.gunIndex !== undefined && this.guns) {
      return { ...best, prompt: this.guns.getStatusPrompt(best.gunIndex) };
    }
    if (!best && !this.battleActive && !this.inDuelRoom && this.spawnRooms) {
      const portal = this.spawnRooms.checkPlayerNearPortals(this.playerPos);
      if (portal) {
        return {
          pos: this.playerPos.clone(),
          kind: 'crates',
          prompt: portal.prompt,
        };
      }
    }
    return best;
  }

  private interact(): void {
    if (!this.battleActive && !this.inDuelRoom && this.spawnRooms) {
      const portal = this.spawnRooms.checkPlayerNearPortals(this.playerPos);
      if (portal) {
        this.portalCooldown = 1.6;
        this.startMode(portal.mode, 1, this.pvpRoomCode || 'PVP_ARENA');
        return;
      }
    }
    const npc = this.nearestNpc();
    if (!npc) return;
    if (npc.kind === 'crates') {
      this.openLocker();
    } else if (npc.kind === 'guide') {
      this.openGuide();
    } else if (npc.kind === 'gun') {
      if (npc.gunIndex !== undefined && this.guns) {
        const repairCost = this.guns.getRepairCostFor(npc.gunIndex);
        if (repairCost > 0) {
          if (this.save.coins < repairCost) {
            this.showToast(`Need ${repairCost.toLocaleString()} coins to repair this Gun.`, '#f87171');
            return;
          }
          this.save.coins -= repairCost;
          this.guns.repairTurret(npc.gunIndex);
          sound.playStick(true);
          this.showToast(`Defense Gun repaired! (-${repairCost.toLocaleString()} coins)`, '#4ade80');
          this.saveCurrentProgress();
          this.emitSnapshot(true);
          return;
        }
      }
      this.upgradeGuns();
      this.showToast(this.shopMessage, '#38bdf8');
    } else {
      const pool = npc.lines && npc.lines.length > 0 ? npc.lines : [...TRAINER_LINES];
      const line = pool[Math.floor(Math.random() * pool.length)];
      this.dialogueSpeaker = npc.speaker ?? 'Citizen';
      this.dialogueText = line;
      this.dialogueTimer = 3.8;
      this.emitSnapshot(true);
    }
  }

  // ================= Public Actions for React UI =================

  public setPvpHandlers(handlers: {
    onJoin?: (roomCode: string, characterName: string, knifeLabel: string) => void;
    onLeave?: () => void;
    onThrow?: (origin: [number, number, number], dir: [number, number, number], knifeType: number, knifeSkin: number) => void;
    onHit?: (targetUid: string, damage: number) => void;
    onRematch?: () => void;
  }): void {
    this.onPvpJoin = handlers.onJoin;
    this.onPvpLeave = handlers.onLeave;
    this.onPvpThrow = handlers.onThrow;
    this.onPvpHit = handlers.onHit;
    this.onPvpRematch = handlers.onRematch;
  }

  public applyPvpMatchState(state: PvpMatchState, myUid: string | null): void {
    if (this.gameMode !== 'pvp') return;
    this.pvpRoomCode = state.roomCode;
    this.pvpTimeLeft = state.remainingSec;
    this.pvpMatchEnded = state.ended;
    this.pvpWinnerName = state.winnerName || '';
    this.pvpLeaderboard = state.players.map((p) => ({
      uid: p.uid,
      displayName: p.displayName,
      kills: p.kills,
      deaths: p.deaths,
      streak: p.streak,
    }));
    const me = myUid ? state.players.find((p) => p.uid === myUid) : undefined;
    if (me) {
      this.pvpKills = me.kills;
      this.pvpDeaths = me.deaths;
      this.duelStreak = me.streak;
      if (me.health > 0 && me.health < this.playerHealth) {
        this.damageFlash = 0.7;
        sound.playHurt();
      }
      this.playerHealth = Math.max(1, me.health);
    }
    this.syncRemotePlayers(
      state.players.map((p) => ({
        uid: p.uid,
        displayName: p.displayName,
        status: 'approved',
        characterName: p.characterName,
        knifeLabel: p.knifeLabel,
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: p.yaw,
        kills: p.kills,
      })),
      myUid
    );
    this.emitSnapshot(false);
  }

  public handlePvpKillEvent(evt: PvpKillEvent, myUid: string | null): void {
    if (this.gameMode !== 'pvp') return;
    if (myUid && evt.killerUid === myUid) {
      sound.playKill();
      const badgeMults = this.getBadgeMults();
      const reward = Math.round(450 * GAME_MODES.pvp.rewardMult * badgeMults.coinMult * this.balanceConfig.coinMult);
      this.save.coins = Math.min(MAX_COINS, this.save.coins + reward);
      this.save.stats.pvpKills += 1;
      this.save.stats.totalKills += 1;
      this.save.stats.totalCoinsEarned += reward;
      recordQuestProgress(this.save.quests, 'pvpKills', 1);
      recordQuestProgress(this.save.quests, 'kills', 1);
      this.duelStreak = evt.killerStreak;
      if (this.duelStreak > (this.save.bestDuelStreak ?? 0)) {
        this.save.bestDuelStreak = this.duelStreak;
      }
      this.checkAndUnlockTitles();
      this.saveCurrentProgress();
      this.showToast(`ELIMINATED ${evt.victimName}! +${reward.toLocaleString()} coins`, '#38bdf8');
    } else if (myUid && evt.victimUid === myUid) {
      this.duelStreak = 0;
      this.playerHealth = PLAYER_MAX_HEALTH;
      if (this.duelArena) {
        const spawns = this.duelArena.getSpawnPositions();
        const sp = spawns[evt.respawnIdx % spawns.length];
        if (sp) {
          this.playerPos.copy(sp.pos);
          this.playerYaw = sp.yaw;
        }
      }
      this.playerVel.set(0, 0, 0);
      this.showToast(`Eliminated by ${evt.killerName}! Respawned`, '#f87171');
    } else {
      this.showToast(`${evt.killerName} eliminated ${evt.victimName}`, '#94a3b8');
    }
    this.emitSnapshot(true);
  }

  public requestPvpRematch(): void {
    if (this.gameMode !== 'pvp') return;
    this.onPvpRematch?.();
  }

  public setTurretSkin(turretIndex: number, skinId: number): void {
    const idx = Math.max(0, Math.min(5, Math.floor(turretIndex)));
    const safeSkin = Math.max(0, Math.min(TURRET_SKINS.length - 1, Math.floor(skinId)));
    this.save.turretSkins[idx] = safeSkin;
    this.guns?.setTurretSkin(idx, safeSkin);
    const tName = TURRET_NAMES[idx] ?? `Turret ${idx + 1}`;
    const skin = TURRET_SKINS[safeSkin];
    this.showToast(`${tName} skin set to ${skin?.name ?? 'Default'}!`, skin?.ringColor || '#38bdf8');
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public setTurretBulletType(turretIndex: number, bulletType: TurretBulletType): void {
    const idx = Math.max(0, Math.min(5, Math.floor(turretIndex)));
    const safeType: TurretBulletType = bulletType === 'rare' || bulletType === 'mythic' ? bulletType : 'normal';
    this.save.turretBulletTypes[idx] = safeType;
    this.guns?.setTurretBulletType(idx, safeType);
    const tName = TURRET_NAMES[idx] ?? `Turret ${idx + 1}`;
    const bDef = TURRET_BULLET_DEFS[safeType];
    this.showToast(`${tName} loaded ${bDef.name} (${bDef.label})!`, bDef.tracerColor);
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public startMode(mode: GameModeId, startWaveNum = 1, pvpRoom = 'PVP_ARENA'): void {
    sound.unlock();
    this.stopWave();
    this.resetPlayer();
    this.gameMode = mode;
    this.duelStreak = 0;
    this.duelRespawnQueue = [];
    const def = GAME_MODES[mode];

    if (mode === 'pvp') {
      // Teleport player into the dedicated Stronghold Sky Arena (z = -240) for real-time 10-min PvP
      const roomCode = (pvpRoom || 'PVP_ARENA').trim().toUpperCase() || 'PVP_ARENA';
      this.pvpRoomCode = roomCode;
      this.pvpTimeLeft = PVP_MATCH_DURATION_SEC;
      this.pvpMatchEnded = false;
      this.pvpWinnerName = '';
      this.pvpKills = 0;
      this.pvpDeaths = 0;
      this.pvpLeaderboard = [];
      this.inDuelRoom = true;
      this.duelArena?.setActive(true);
      this.guns?.setVisible(false);
      this.scene.background = new THREE.Color('#0f172a');
      this.scene.fog = new THREE.FogExp2('#1e293b', 0.0085);
      this.currentDiff = def.internalDiff;
      this.diffSettings = DIFFICULTIES[def.internalDiff];
      this.waveNumber = 1;
      this.toSpawn = 0;
      this.enemiesKilled = 0;
      this.enemiesTarget = 0;
      this.inWave = true;
      this.battleActive = true;
      this.menuOpen = false;
      this.lockerOpen = false;
      this.shopOpen = false;
      this.guideOpen = false;
      this.progressionOpen = false;
      this.adminOpen = false;
      this.abilityCd = 0;
      this.slideCd = 0;

      const spawns = this.duelArena ? this.duelArena.getSpawnPositions() : [];
      const sp = spawns[Math.floor(Math.random() * Math.max(1, spawns.length))];
      if (sp) {
        this.playerPos.copy(sp.pos);
        this.playerYaw = sp.yaw;
      }
      const myChar = this.save.equippedCharacter || 'Rookie';
      this.onPvpJoin?.(roomCode, myChar, knifeName(this.save.equippedKnife));
      this.warningText =
        `10-MINUTE MULTIPLAYER PVP — ROOM ${roomCode}\n` +
        `Stronghold Sky Arena · Real Players · Most Kills in 10:00 Wins!`;
      this.warningTimer = 5.5;
      sound.playWarning();
      this.setStatus(`PvP Arena (${roomCode}) — 10:00 Match`);
      this.emitSnapshot(true);
      if (this.deviceProfile.supportsPointerLock) {
        try {
          this.renderer.domElement.requestPointerLock?.();
        } catch {
          // Safe fallback
        }
      }
      return;
    }

    if (mode === 'blitz') {
      this.inDuelRoom = false;
      this.duelArena?.setActive(false);
      this.guns?.setVisible(false);
      this.scene.background = new THREE.Color('#8cb4dc');
      this.scene.fog = new THREE.FogExp2('#9ebee0', 0.0046);
      this.currentDiff = def.internalDiff;
      this.diffSettings = DIFFICULTIES[def.internalDiff];
      this.waveNumber = 1;
      this.toSpawn = 0;
      this.enemiesKilled = 0;
      this.enemiesTarget = 0;
      this.inWave = true;
      this.battleActive = true;
      this.menuOpen = false;
      this.lockerOpen = false;
      this.shopOpen = false;
      this.guideOpen = false;
      this.progressionOpen = false;
      this.adminOpen = false;
      for (let i = 0; i < 12; i++) this.spawnBot();
      this.warningText = `BLITZ STRONGHOLD — 12 PRO RIVALS HUNTING YOU!\nNo Turrets · Slide Arches · Double Jump Ready · 1.5× Coins`;
      this.warningTimer = 4.8;
      sound.playWarning();
      this.setStatus('Blitz Stronghold!');
      this.emitSnapshot(true);
      return;
    }

    if (mode === 'practice') {
      this.inDuelRoom = false;
      this.duelArena?.setActive(false);
      this.guns?.setVisible(false);
      this.scene.background = new THREE.Color('#7cc4ea');
      this.scene.fog = new THREE.FogExp2('#96d0f0', 0.0038);
      this.currentDiff = def.internalDiff;
      this.diffSettings = DIFFICULTIES[def.internalDiff];
      this.waveNumber = 1;
      this.toSpawn = 0;
      this.enemiesKilled = 0;
      this.enemiesTarget = 0;
      this.inWave = true;
      this.battleActive = true;
      this.menuOpen = false;
      this.lockerOpen = false;
      this.shopOpen = false;
      this.guideOpen = false;
      this.progressionOpen = false;
      this.adminOpen = false;
      this.resetPracticeStats();
      // Spawn 8 running non-hostile bots across close (stab), mid, and far (charged throw) rings
      const rings = [3.6, 8, 12, 16, 20, 25, 30, 36].slice(0, PRACTICE_BOT_COUNT);
      rings.forEach((dist, idx) => {
        const ang = (idx / rings.length) * Math.PI * 2 + 0.35;
        const pos = new THREE.Vector3(
          THREE.MathUtils.clamp(this.playerPos.x + Math.cos(ang) * dist, -48, 48),
          0,
          THREE.MathUtils.clamp(this.playerPos.z + Math.sin(ang) * dist, -48, 48)
        );
        this.spawnBot({ pos });
      });
      this.warningText =
        `PRACTICE TRAINING ZONE — 8 RUNNING TARGETS\n` +
        `Close = Stab · Hold Far = 100% Power (2× Damage, Same Distance) · Bots Never Attack`;
      this.warningTimer = 5.5;
      sound.playWarning();
      this.setStatus('Practice Training Zone — Aim, Stab & Charge!');
      this.emitSnapshot(true);
      if (this.deviceProfile.supportsPointerLock) {
        try {
          this.renderer.domElement.requestPointerLock?.();
        } catch {
          // Safe fallback
        }
      }
      return;
    }

    this.deployWave(def.internalDiff, Math.max(1, Math.floor(startWaveNum)), mode);
  }

  public startWave(diff: DifficultyId, startWaveNum = 1): void {
    sound.unlock();
    this.stopWave();
    this.resetPlayer();
    const mappedMode: GameModeId = diff === 'Impossible' ? 'boss' : 'wave';
    this.gameMode = mappedMode;
    this.deployWave(diff, Math.max(1, Math.floor(startWaveNum)), mappedMode);
  }

  private deployWave(diff: DifficultyId, wave: number, modeOverride?: GameModeId): void {
    const firstBattleWave = !this.battleActive;
    this.inDuelRoom = false;
    this.duelArena?.setActive(false);
    this.scene.background = new THREE.Color('#8cb4dc');
    this.scene.fog = new THREE.FogExp2('#9ebee0', 0.0046);
    this.gameMode = modeOverride ?? this.gameMode ?? 'wave';
    this.guns?.setVisible(this.gameMode === 'wave');
    this.currentDiff = diff;
    this.diffSettings = DIFFICULTIES[diff];
    this.waveNumber = wave;
    this.nextWaveTimer = 0;
    const isBoss = this.gameMode === 'boss';
    const baseCount = isBoss ? 6 : 8;
    const count = baseCount + Math.floor((wave - 1) * (isBoss ? 2 : 3));
    this.toSpawn = count;
    this.enemiesKilled = 0;
    this.enemiesTarget = count;
    this.inWave = true;
    this.battleActive = true;
    this.cutscene = false;
    this.spawnAcc = 0;
    this.abilityCd = 0;
    this.slideCd = 0;
    this.dashCd = 0;
    this.menuOpen = false;
    this.lockerOpen = false;
    this.shopOpen = false;
    this.guideOpen = false;
    this.progressionOpen = false;
    this.adminOpen = false;
    const modeMult = GAME_MODES[this.gameMode].rewardMult;
    const badgeMults = this.getBadgeMults();
    const reward = Math.round(getWaveKillReward(diff, wave) * modeMult * badgeMults.coinMult * this.balanceConfig.coinMult);
    if (isBoss) {
      this.warningText = `BOSS RUSH STRONGHOLD — WAVE ${wave} (${count} ARMORED CHAMPIONS)\nPure Blade Combat (No Turrets) · 2.5× Coins (+${reward.toLocaleString()}/kill)`;
      this.warningTimer = 5.5;
    } else if (firstBattleWave) {
      this.shakeTimer = 2.1;
      this.warningText =
        `WARNING: INFINITE WAVE ${wave} — TURRETS DEPLOYED!\n` +
        `Stronghold Arena Rising · Pro Bots Target You & Turrets · +${reward.toLocaleString()} coins/kill`;
      this.warningTimer = 6.5;
    } else {
      this.warningText =
        `WARNING: WAVE ${wave} — ${count} ENEMIES INCOMING!\n` +
        `Endless scaling · +${reward.toLocaleString()} coins/kill`;
      this.warningTimer = 4.6;
    }
    this.damageFlash = 0.45;
    sound.playWarning();
    this.setStatus(isBoss ? `Boss Rush Wave ${wave}` : `Wave ${wave} started`);
    this.spawnBatch();
    this.emitSnapshot(true);
    if (this.deviceProfile.supportsPointerLock) {
      try {
        this.renderer.domElement.requestPointerLock?.();
      } catch {
        // Safe fallback
      }
    }
  }

  public stopWave(): void {
    if (this.gameMode === 'pvp') {
      this.onPvpLeave?.();
    }
    this.clearAsuraTimers();
    this.asuraRunning = false;
    this.asuraDemonActive = false;
    this.buffWindwalkLeft = 0;
    this.buffBloodlustLeft = 0;
    this.buffRicochetLeft = 0;
    this.buffMagnetLeft = 0;
    this.buffBerserkLeft = 0;
    this.buffOverdriveLeft = 0;
    this.buffOverchargeLeft = 0;
    this.buffEclipseLeft = 0;
    this.shieldAbsorb = 0;
    this.chronoSlowLeft = 0;
    this.inWave = false;
    this.inDuelRoom = false;
    this.pvpMatchEnded = false;
    this.pvpWinnerName = '';
    this.pvpLeaderboard = [];
    this.duelRespawnQueue = [];
    this.duelArena?.setActive(false);
    this.guns?.setVisible(false);
    this.scene.background = new THREE.Color('#8cb4dc');
    this.scene.fog = new THREE.FogExp2('#9ebee0', 0.0046);
    this.battleActive = false;
    this.waveNumber = 0;
    this.nextWaveTimer = 0;
    this.shakeTimer = 0;
    this.currentDiff = null;
    this.gameMode = null;
    this.toSpawn = 0;
    this.enemiesKilled = 0;
    this.enemiesTarget = 0;
    this.warningText = '';
    this.warningTimer = 0;
    this.worldTime = 1.0;
    this.bannerText = '';
    this.shadeColor = 'rgba(0,0,0,0)';
    for (const sp of this.sparks) {
      this.wavesGroup.remove(sp.sprite);
      sp.mat.dispose();
    }
    this.sparks = [];
    for (const r of this.fxRings) {
      this.wavesGroup.remove(r.mesh);
      r.mesh.geometry.dispose();
      r.mat.dispose();
    }
    this.fxRings = [];
    for (const b of this.fxBeams) {
      this.wavesGroup.remove(b.mesh);
      b.mesh.geometry.dispose();
      b.mat.dispose();
    }
    this.fxBeams = [];
    while (this.wavesGroup.children.length > 0) {
      this.wavesGroup.remove(this.wavesGroup.children[0]);
    }
    this.bots = [];
    this.knives = [];
    this.smokes = [];
    this.stormRings = [];
    this.medkitsWorld = [];
    this.skillCutscene = null;
    this.guns?.resetAll();
  }

  public resetPlayer(): void {
    this.playerHealth = PLAYER_MAX_HEALTH;
    this.playerPos.copy(START_POS);
    this.playerVel.set(0, 0, 0);
    this.playerYaw = 0;
    this.playerPitch = 0;
    this.slideTimer = 0;
    this.dashTimer = 0;
    this.throwCd = 0;
    this.doubleJumpCd = 0;
    this.doubleJumpUsed = false;
    this.attackHolding = false;
    this.attackCharge = 0;
    this.stabSwingTimer = 0;
  }

  public leaveToLobby(): void {
    this.stopWave();
    this.resetPlayer();
    this.cutscene = false;
    this.portalCooldown = 2.0;
    this.menuOpen = false;
    this.lockerOpen = false;
    this.shopOpen = false;
    this.adminOpen = false;
    this.guideOpen = false;
    this.progressionOpen = false;
    if (typeof document !== 'undefined' && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.showToast('Returned to Lobby.', '#38bdf8');
    this.setStatus('Spawn Lobby — Walk into a mode portal or press [P]');
    this.emitSnapshot(true);
  }

  public openMenu(title = 'Paused — press P or choose a mode'): void {
    this.menuTitle = title;
    this.menuOpen = true;
    this.lockerOpen = false;
    this.shopOpen = false;
    this.adminOpen = false;
    this.guideOpen = false;
    this.progressionOpen = false;
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.emitSnapshot(true);
  }

  public closeMenu(): void {
    this.menuOpen = false;
    this.emitSnapshot(true);
  }

  public openLocker(): void {
    this.lockerOpen = true;
    this.menuOpen = false;
    this.shopOpen = false;
    this.adminOpen = false;
    this.guideOpen = false;
    this.progressionOpen = false;
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.emitSnapshot(true);
  }

  public closeLocker(): void {
    this.lockerOpen = false;
    this.emitSnapshot(true);
  }

  public openShop(): void {
    this.shopOpen = true;
    this.menuOpen = false;
    this.lockerOpen = false;
    this.adminOpen = false;
    this.guideOpen = false;
    this.progressionOpen = false;
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.emitSnapshot(true);
  }

  public closeShop(): void {
    this.shopOpen = false;
    this.emitSnapshot(true);
  }

  public openGuide(): void {
    this.guideOpen = true;
    this.menuOpen = false;
    this.lockerOpen = false;
    this.shopOpen = false;
    this.adminOpen = false;
    this.progressionOpen = false;
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.emitSnapshot(true);
  }

  public closeGuide(): void {
    this.guideOpen = false;
    this.emitSnapshot(true);
  }

  public openProgression(): void {
    this.save.quests = syncQuestPeriods(this.save.quests);
    this.checkAndUnlockTitles(true);
    this.progressionOpen = true;
    this.menuOpen = false;
    this.lockerOpen = false;
    this.shopOpen = false;
    this.adminOpen = false;
    this.guideOpen = false;
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.emitSnapshot(true);
  }

  public closeProgression(): void {
    this.progressionOpen = false;
    this.emitSnapshot(true);
  }

  private getBadgeMults() {
    return getBadgeMultipliers(this.save.ownedBadges, this.save.platinumEmperor);
  }

  private buildProgressionContext(): ProgressionEvalContext {
    const uniqueSkins = new Set<number>();
    for (const item of this.save.inventory) {
      uniqueSkins.add(item.skin);
    }
    return {
      coins: this.save.coins,
      armorLevel: this.save.armorLevel,
      damageLevel: this.save.damageLevel,
      gunLevel: this.save.gunLevel,
      skillLevel: this.save.skillLevel,
      bestDuelStreak: this.save.bestDuelStreak,
      uniqueSkinsOwned: uniqueSkins.size,
      totalKnivesOwned: this.save.inventory.length,
      ownedAbilitiesCount: this.save.ownedAbilities.length,
      ownedCharactersCount: this.save.ownedCharacters.length,
      platinumEmperor: this.save.platinumEmperor || this.save.ownedBadges.includes('platinum_emperor'),
      ownedBadges: this.save.ownedBadges,
      stats: this.save.stats,
    };
  }

  private checkAndUnlockTitles(silent = false): boolean {
    const ctx = this.buildProgressionContext();
    const newly = getNewlyUnlockedTitles(this.save.unlockedTitles, ctx);
    if (newly.length === 0) return false;
    let unlockedDivine = false;
    for (const t of newly) {
      this.save.unlockedTitles.push(t.id);
      if (t.tier === 'divine') unlockedDivine = true;
    }
    if (!silent) {
      const top = newly[newly.length - 1];
      const meta = TITLE_TIER_META[top.tier];
      this.showToast(
        newly.length > 1
          ? `UNLOCKED ${newly.length} TITLES! Latest: ${top.name} (${meta.label})`
          : `TITLE UNLOCKED: ${top.name} (${meta.label})`,
        meta.color
      );
    }
    if (unlockedDivine) {
      this.recomputeEffectiveAccess();
      const hasPlat = this.save.platinumEmperor || this.save.ownedBadges.includes('platinum_emperor');
      if (hasPlat && hasAllDivineTitles(this.save.unlockedTitles, ctx)) {
        this.showToast('ALL 8 DIVINE TITLES + PLATINUM EMPEROR! Tester (25%) Power Unlocked!', '#fde047');
      }
    }
    return true;
  }

  public claimQuest(period: QuestPeriod, questId: string): void {
    sound.unlock();
    this.save.quests = syncQuestPeriods(this.save.quests);
    const def = QUEST_DEFS.find((q) => q.period === period && q.id === questId);
    if (!def) {
      this.progressionMessage = 'Quest not found.';
      this.emitSnapshot(true);
      return;
    }
    const bucket = this.save.quests[period];
    if (bucket.claimed.includes(questId)) {
      this.progressionMessage = `"${def.title}" was already claimed.`;
      this.emitSnapshot(true);
      return;
    }
    const progress = bucket.progress[def.metric] ?? 0;
    if (progress < def.target) {
      this.progressionMessage = `Complete "${def.title}" first (${progress.toLocaleString()}/${def.target.toLocaleString()}).`;
      this.emitSnapshot(true);
      return;
    }
    bucket.claimed.push(questId);
    this.save.coins = Math.min(MAX_COINS, this.save.coins + def.reward.coins);
    this.save.stats.totalCoinsEarned += def.reward.coins;
    this.save.stats.questsClaimed += 1;
    for (const c of def.reward.crates) {
      this.save.crates.push(c);
    }
    if (def.reward.medkits) {
      this.save.medkits = Math.min(MAX_MEDKITS, this.save.medkits + def.reward.medkits);
    }
    if (def.reward.skillLevels) {
      this.save.skillLevel = Math.min(1_000_000, this.save.skillLevel + def.reward.skillLevels);
    }
    if (period === 'daily' || period === 'weekly') {
      recordQuestProgress(this.save.quests, 'questsClaimed', 1);
    }
    const parts: string[] = [`+${def.reward.coins.toLocaleString()} coins`];
    if (def.reward.crates.length > 0) parts.push(`${def.reward.crates.length} crate${def.reward.crates.length > 1 ? 's' : ''}`);
    if (def.reward.medkits) parts.push(`+${def.reward.medkits} medkit${def.reward.medkits > 1 ? 's' : ''}`);
    if (def.reward.skillLevels) parts.push(`+${def.reward.skillLevels} Skill Lv`);
    this.progressionMessage = `Claimed "${def.title}": ${parts.join(' · ')}!`;
    this.showToast(`QUEST CLAIMED: ${def.title} (${parts.join(' · ')})`, '#4ade80');
    sound.playCrateOpen(period === 'monthly' ? 3 : period === 'weekly' ? 2 : 1);
    this.checkAndUnlockTitles();
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public equipTitle(titleId: string): void {
    sound.unlock();
    if (!titleId) {
      this.save.equippedTitle = '';
      this.progressionMessage = 'Title unequipped.';
      this.saveCurrentProgress();
      this.emitSnapshot(true);
      return;
    }
    const def = getTitleById(titleId);
    if (!def || !this.save.unlockedTitles.includes(titleId)) {
      this.progressionMessage = 'Unlock this title before equipping it.';
      this.emitSnapshot(true);
      return;
    }
    this.save.equippedTitle = titleId;
    this.progressionMessage = `Equipped title: ${def.name}`;
    this.showToast(`Equipped Title: ${def.name}`, TITLE_TIER_META[def.tier].color);
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public buyBadge(badgeId: BadgeId): void {
    sound.unlock();
    const badge = getBadgeById(badgeId);
    if (!badge) return;
    this.checkAndUnlockTitles(true);
    const ctx = this.buildProgressionContext();
    const status = getBadgeStatus(badge, this.save.unlockedTitles, ctx);
    if (status.owned) {
      const msg = `${badge.name} Badge is already owned and active!`;
      this.progressionMessage = msg;
      this.shopMessage = msg;
      this.emitSnapshot(true);
      return;
    }
    if (!status.requirementsMet) {
      const missing = status.reqs.filter((r) => !r.met).map((r) => `${r.label} (${r.current.toLocaleString()}/${r.target.toLocaleString()})`);
      const msg = `Requirements not met for ${badge.name}: ${missing.join(' · ')}`;
      this.progressionMessage = msg;
      this.shopMessage = msg;
      this.showToast(`Complete requirements for ${badge.name} first!`, '#f87171');
      this.emitSnapshot(true);
      return;
    }
    if (!status.canAfford) {
      const msg = `Need ${badge.cost.toLocaleString()} coins to claim ${badge.name}!`;
      this.progressionMessage = msg;
      this.shopMessage = msg;
      this.showToast(msg, '#f87171');
      this.emitSnapshot(true);
      return;
    }
    this.save.coins -= badge.cost;
    if (!this.save.ownedBadges.includes(badge.id)) {
      this.save.ownedBadges.push(badge.id);
    }
    if (badge.id === 'platinum_emperor') {
      this.save.platinumEmperor = true;
    }
    this.recomputeEffectiveAccess();
    sound.playCrateOpen(badge.id === 'celestial_omnipotent' || badge.id === 'platinum_emperor' ? 4 : 3);
    const testerBonus =
      badge.id === 'platinum_emperor' && hasAllDivineTitles(this.save.unlockedTitles, this.buildProgressionContext())
        ? ' · TESTER (25%) UNLOCKED!'
        : badge.id === 'celestial_omnipotent'
          ? ' · TESTER (25%) ACTIVE!'
          : '';
    const msg = `${badge.name.toUpperCase()} UNLOCKED! ${badge.perks.join(' · ')}${testerBonus}`;
    this.progressionMessage = msg;
    this.shopMessage = msg;
    this.showToast(`${badge.name} BADGE CLAIMED!${testerBonus}`, badge.accent);
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  private recomputeEffectiveAccess(): void {
    const hasPlat = this.save.platinumEmperor || this.save.ownedBadges.includes('platinum_emperor');
    const hasCelestial = this.save.ownedBadges.includes('celestial_omnipotent');
    const divineUnlocked = hasAllDivineTitles(this.save.unlockedTitles, this.buildProgressionContext());
    const testerEarned = !this.isAccountBanned && ((hasPlat && divineUnlocked) || hasCelestial);

    if (this.isSuperAdmin) {
      this.adminAuthorized = true;
      this.isCoOwner = false;
      this.adminRole = 'owner';
      this.adminPermissions = [];
    } else if (this.grantedAdminFlag && !this.isAccountBanned && this.grantedPermissions.length > 0) {
      this.adminAuthorized = true;
      this.isCoOwner = this.grantedRole === 'co_owner';
      this.adminRole = this.grantedRole !== 'none' ? this.grantedRole : 'admin';
      const perms = new Set<AdminCommand>(this.grantedPermissions);
      if (testerEarned) {
        perms.add('coins');
        perms.add('crates');
        perms.add('repair');
      } else if (hasPlat) {
        perms.add('coins');
        perms.add('repair');
      }
      this.adminPermissions = Array.from(perms);
    } else if (testerEarned) {
      this.adminAuthorized = true;
      this.isCoOwner = false;
      this.adminRole = 'helper';
      this.adminPermissions = ['coins', 'crates', 'repair'];
    } else if (hasPlat && !this.isAccountBanned) {
      this.adminAuthorized = true;
      this.isCoOwner = false;
      this.adminRole = 'emperor';
      this.adminPermissions = ['coins', 'repair'];
    } else {
      this.adminAuthorized = false;
      this.isCoOwner = false;
      this.adminRole = 'none';
      this.adminPermissions = [];
    }
    if (!this.adminAuthorized && this.adminOpen) {
      this.adminOpen = false;
    }
  }

  public setAdminAccess(
    isAdmin: boolean,
    isSuperAdmin: boolean,
    permissions: AdminCommand[] = [],
    role: AdminRole | 'owner' | 'none' = 'none',
    isBanned = false
  ): void {
    this.grantedAdminFlag = isAdmin;
    this.isSuperAdmin = isSuperAdmin;
    this.isAccountBanned = isBanned;
    this.grantedPermissions = [...permissions];
    this.grantedRole = role === 'owner' ? 'none' : role;
    this.recomputeEffectiveAccess();
    this.emitSnapshot(true);
  }

  public setBalanceConfig(partial: Partial<GameBalanceConfig>): void {
    if (!this.isSuperAdmin && !this.isCoOwner) {
      this.showToast('Only Owner or Co-Owner (99%) can edit live game balance.', '#f87171');
      return;
    }
    this.balanceConfig = normalizeBalanceConfig({ ...this.balanceConfig, ...partial });
    this.adminMessage = 'Live server balance updated!';
    this.emitSnapshot(true);
  }

  public resetBalanceConfig(): void {
    if (!this.isSuperAdmin && !this.isCoOwner) return;
    this.balanceConfig = { ...DEFAULT_BALANCE_CONFIG };
    this.adminMessage = 'Live balance reset to default 1.0× values.';
    this.emitSnapshot(true);
  }

  private hasAdminCommand(cmd: AdminCommand): boolean {
    return this.isSuperAdmin || (this.adminAuthorized && this.adminPermissions.includes(cmd));
  }

  private requireAdminCommand(cmd: AdminCommand): boolean {
    if (this.hasAdminCommand(cmd)) return true;
    this.adminMessage = `Permission denied: your role does not include "${cmd}".`;
    this.showToast(`Command "${cmd}" is not allowed for your role.`, '#f87171');
    this.emitSnapshot(true);
    return false;
  }

  public setSaveSyncHandler(handler?: (save: SaveData) => void): void {
    this.onSaveChange = handler;
  }

  public cloneSaveSnapshot(): SaveData {
    return {
      ...this.save,
      crates: [...this.save.crates],
      inventory: this.save.inventory.map((e) => ({ ...e })),
      equippedKnife: { ...this.save.equippedKnife },
      ownedAbilities: [...this.save.ownedAbilities],
      abilityUses: { ...this.save.abilityUses },
      ownedCharacters: [...this.save.ownedCharacters],
      customCharacter: this.save.customCharacter ? { ...this.save.customCharacter } : undefined,
      pity: { ...this.save.pity },
      stats: { ...this.save.stats },
      quests: {
        daily: { ...this.save.quests.daily, progress: { ...this.save.quests.daily.progress }, claimed: [...this.save.quests.daily.claimed] },
        weekly: { ...this.save.quests.weekly, progress: { ...this.save.quests.weekly.progress }, claimed: [...this.save.quests.weekly.claimed] },
        monthly: { ...this.save.quests.monthly, progress: { ...this.save.quests.monthly.progress }, claimed: [...this.save.quests.monthly.claimed] },
      },
      unlockedTitles: [...this.save.unlockedTitles],
      ownedBadges: [...this.save.ownedBadges],
    };
  }

  private computeSaveChecksum(s: SaveData): string {
    return `${s.coins}|${s.armorLevel}|${s.damageLevel}|${s.gunLevel}|${s.skillLevel}|${s.platinumEmperor ? 1 : 0}|${s.inventory.length}|${s.crates.length}`;
  }

  private checkIntegrity(): void {
    if (!this.accountKey || this.isSuperAdmin) return;
    if (this.playerHealth > PLAYER_MAX_HEALTH + 1 || !Number.isFinite(this.playerHealth)) {
      this.playerHealth = PLAYER_MAX_HEALTH;
      if (!this.tamperFlags.includes('hp_tamper')) this.tamperFlags.push('hp_tamper');
    }
    const maxSpd = PLAYER_DASH_SPEED * Math.max(1, this.balanceConfig.playerSpeedMult) * 2.4;
    if (Math.hypot(this.playerVel.x, this.playerVel.z) > maxSpd) {
      this.playerVel.set(0, this.playerVel.y, 0);
      if (!this.tamperFlags.includes('speed_hack')) this.tamperFlags.push('speed_hack');
    }
    const expect = this.computeSaveChecksum(this.save);
    if (this.integrityHash && this.integrityHash !== expect) {
      if (!this.tamperFlags.includes('memory_tamper')) this.tamperFlags.push('memory_tamper');
      this.integrityHash = expect;
    }
  }

  public setVisionHighRate(enabled: boolean): void {
    this.visionHighRate = enabled;
    if (enabled) {
      this.lastVisionCaptureAt = 0;
    }
  }

  private captureVisionFrame(now: number): void {
    if (!this.accountKey || this.authBlocked) return;
    const minInterval = this.visionHighRate ? 200 : 750;
    if (now - this.lastVisionCaptureAt < minInterval) return;
    this.lastVisionCaptureAt = now;
    const w = this.visionHighRate ? 320 : 192;
    const h = this.visionHighRate ? 180 : 108;
    const quality = this.visionHighRate ? 0.56 : 0.45;
    try {
      if (!this.visionCanvas && typeof document !== 'undefined') {
        this.visionCanvas = document.createElement('canvas');
        this.visionCanvas.width = w;
        this.visionCanvas.height = h;
        this.visionCtx = this.visionCanvas.getContext('2d');
      }
      if (this.visionCanvas && this.visionCtx) {
        if (this.visionCanvas.width !== w || this.visionCanvas.height !== h) {
          this.visionCanvas.width = w;
          this.visionCanvas.height = h;
        }
        this.visionCtx.drawImage(this.renderer.domElement, 0, 0, w, h);
        this.lastVisionFrame = this.visionCanvas.toDataURL('image/jpeg', quality);
      }
    } catch {
      // Ignore WebGL readback restrictions if canvas context is lost
    }
  }

  public getTelemetrySnapshot(): {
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
    tamperFlags: string[];
  } {
    const ab = this.save.equippedAbility;
    const evoName = ab ? getSkillEvolutionInfo(ab, this.save.skillLevel).evolvedName : 'None';
    const flags = this.tamperFlags.splice(0, this.tamperFlags.length);
    const activeMode = this.inWave ? (this.gameMode ?? 'wave') : 'lobby';
    const anyPauseModal =
      this.menuOpen || this.lockerOpen || this.shopOpen || this.adminOpen || this.guideOpen || this.externalModalOpen;
    const status: 'playing' | 'lobby' | 'paused' =
      anyPauseModal ? 'paused' : activeMode === 'lobby' ? 'lobby' : 'playing';
    const roomCode = this.gameMode === 'pvp' ? this.pvpRoomCode : '';
    return {
      mode: activeMode,
      status,
      roomCode,
      wave: this.waveNumber,
      health: Math.round(this.playerHealth),
      armorHp: Math.round(this.save.armorHp),
      armorMax: getArmorMax(this.save.armorLevel),
      coins: this.save.coins,
      skillLevel: this.save.skillLevel,
      equippedKnife: knifeName(this.save.equippedKnife),
      equippedAbility: ab || 'None',
      abilityEvoName: evoName,
      x: Math.round(this.playerPos.x * 100) / 100,
      y: Math.round(this.playerPos.y * 100) / 100,
      z: Math.round(this.playerPos.z * 100) / 100,
      yaw: Math.round(this.playerYaw * 100) / 100,
      pitch: Math.round(this.playerPitch * 100) / 100,
      kills: this.enemiesKilled,
      platinumEmperor: this.save.platinumEmperor,
      frameDataUrl: this.lastVisionFrame,
      tamperFlags: flags,
    };
  }

  private saveCurrentProgress(): void {
    this.integrityHash = this.computeSaveChecksum(this.save);
    persistSave(this.save, this.accountKey);
    this.onSaveChange?.(this.cloneSaveSnapshot());
  }

  public setAccountScope(accountKey: string | null, serverSave?: SaveData): void {
    this.accountKey = accountKey;
    this.authBlocked = !accountKey;
    this.tamperFlags = [];
    this.lastVisionFrame = '';
    this.lastVisionCaptureAt = 0;
    this.stopWave();
    this.resetPlayer();
    this.abilityCd = 0;
    this.slideCd = 0;
    this.dashCd = 0;
    this.stormCharges = 0;
    this.killProgress = 0;
    this.skillKillXp = 0;
    this.duelStreak = 0;
    this.lastUnboxedKnife = null;
    this.lastRolledSkill = null;
    this.menuOpen = false;
    this.lockerOpen = false;
    this.shopOpen = false;
    this.adminOpen = false;
    this.guideOpen = false;
    this.progressionOpen = false;

    if (accountKey) {
      this.save = serverSave ? normalizeSaveData(serverSave) : loadSave(accountKey);
      this.save.quests = syncQuestPeriods(this.save.quests);
      this.checkAndUnlockTitles(true);
      this.integrityHash = this.computeSaveChecksum(this.save);
      persistSave(this.save, accountKey);
    } else {
      this.save = defaultSave();
      this.integrityHash = '';
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    }

    this.refreshViewmodel();
    this.refreshShowcase();
    this.recomputeEffectiveAccess();
    this.lastTime = performance.now();
    this.emitSnapshot(true);
  }

  public applyServerSave(serverSave: SaveData): void {
    this.save = normalizeSaveData(serverSave);
    this.save.quests = syncQuestPeriods(this.save.quests);
    this.checkAndUnlockTitles(true);
    this.integrityHash = this.computeSaveChecksum(this.save);
    persistSave(this.save, this.accountKey);
    this.refreshViewmodel();
    this.refreshShowcase();
    this.recomputeEffectiveAccess();
    this.emitSnapshot(true);
  }

  public claimOfflineDailyLogin(): DailyLoginClaimResult | null {
    const res = applyDailyLoginClaim(this.save, new Date());
    if (!res) return null;
    this.save = res.nextSave;
    this.saveCurrentProgress();
    sound.playCrateOpen(Math.max(0, Math.min(4, (res.claim.claimedDay >= 7 ? 4 : res.claim.claimedDay >= 5 ? 3 : 1))));
    this.showToast(`Day ${res.claim.claimedDay} Bonus claimed! +${res.claim.coinsGranted.toLocaleString()} coins`, '#34d399');
    this.emitSnapshot(true);
    return res.claim;
  }

  public playDailyClaimFx(claim: DailyLoginClaimResult): void {
    sound.unlock();
    sound.playCrateOpen(claim.claimedDay >= 7 ? 4 : claim.claimedDay >= 5 ? 3 : claim.claimedDay >= 3 ? 2 : 1);
    this.showToast(
      `Day ${claim.claimedDay} Bonus: +${claim.coinsGranted.toLocaleString()}c & ${claim.cratesGranted.length} crate${claim.cratesGranted.length === 1 ? '' : 's'}!`,
      '#34d399'
    );
  }

  public setExternalModalOpen(open: boolean): void {
    this.externalModalOpen = open;
    if (open && document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    this.emitSnapshot(true);
  }

  public spendCoins(amount: number): boolean {
    const cost = Math.max(0, Math.floor(amount));
    if (this.save.coins < cost) return false;
    this.save.coins -= cost;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
    return true;
  }

  public refundCoins(amount: number): void {
    const refund = Math.max(0, Math.floor(amount));
    this.save.coins += refund;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public getLocalPresence(): {
    x: number;
    y: number;
    z: number;
    yaw: number;
    health: number;
    kills: number;
    characterName: string;
    knifeLabel: string;
  } {
    return {
      x: this.playerPos.x,
      y: this.playerPos.y,
      z: this.playerPos.z,
      yaw: this.playerYaw,
      health: this.playerHealth,
      kills: this.enemiesKilled,
      characterName: this.save.equippedCharacter,
      knifeLabel: knifeName(this.save.equippedKnife),
    };
  }

  public syncRemotePlayers(
    members: Array<{
      uid: string;
      displayName: string;
      status: string;
      characterName: string;
      knifeLabel: string;
      x: number;
      y: number;
      z: number;
      yaw: number;
      kills?: number;
    }>,
    myUid: string | null
  ): void {
    const seen = new Set<string>();
    for (const m of members) {
      if (m.uid === myUid || m.status !== 'approved') continue;
      seen.add(m.uid);
      const streak = Math.max(0, Math.floor(Number(m.kills ?? 0)));
      const labelText = `${m.displayName} · ${streak}`;
      let actor = this.remotePlayers.get(m.uid);
      if (!actor) {
        const group = new THREE.Group();
        group.position.set(m.x, m.y, m.z);
        const rig = new RobloxRig3D(this.textures.contactShadow);
        rig.build(getCharacter(m.characterName));
        group.add(rig.root);
        const label = createStreakSprite(streak, m.displayName, '#38bdf8');
        label.position.set(0, 2.9, 0);
        label.scale.set(2.8, 0.82, 1);
        group.add(label);
        this.remoteGroup.add(group);
        actor = {
          group,
          rig,
          label,
          characterName: m.characterName,
          labelText,
          targetPos: new THREE.Vector3(m.x, m.y, m.z),
          targetYaw: m.yaw,
        };
        this.remotePlayers.set(m.uid, actor);
      } else {
        if (actor.characterName !== m.characterName) {
          actor.rig.build(getCharacter(m.characterName));
          actor.characterName = m.characterName;
        }
        if (actor.labelText !== labelText) {
          actor.group.remove(actor.label);
          actor.label.material.map?.dispose();
          actor.label.material.dispose();
          const nextLabel = createStreakSprite(streak, m.displayName, '#38bdf8');
          nextLabel.position.set(0, 2.9, 0);
          nextLabel.scale.set(2.8, 0.82, 1);
          actor.group.add(nextLabel);
          actor.label = nextLabel;
          actor.labelText = labelText;
        }
        actor.targetPos.set(m.x, m.y, m.z);
        actor.targetYaw = m.yaw;
      }
    }

    for (const [uid, actor] of this.remotePlayers.entries()) {
      if (!seen.has(uid)) {
        this.remoteGroup.remove(actor.group);
        actor.label.material.dispose();
        this.remotePlayers.delete(uid);
      }
    }

    this.hasFriendConnected = this.remotePlayers.size > 0;
    this.spawnRooms?.setFriendOnline(this.hasFriendConnected);
  }

  private animateRemotePlayers(dt: number): void {
    for (const actor of this.remotePlayers.values()) {
      const prevX = actor.group.position.x;
      const prevZ = actor.group.position.z;
      actor.group.position.x = THREE.MathUtils.damp(prevX, actor.targetPos.x, 8, dt);
      actor.group.position.y = THREE.MathUtils.damp(actor.group.position.y, actor.targetPos.y, 10, dt);
      actor.group.position.z = THREE.MathUtils.damp(prevZ, actor.targetPos.z, 8, dt);
      actor.group.rotation.y = THREE.MathUtils.damp(actor.group.rotation.y, actor.targetYaw, 10, dt);
      const speed = Math.hypot(actor.group.position.x - prevX, actor.group.position.z - prevZ) / Math.max(0.001, dt);
      actor.rig.animate(dt, speed, false, false);
    }
  }

  public openAdmin(): void {
    if (!this.adminAuthorized) {
      return;
    }
    this.adminOpen = true;
    this.menuOpen = false;
    this.lockerOpen = false;
    this.shopOpen = false;
    if (document.pointerLockElement) document.exitPointerLock?.();
    this.emitSnapshot(true);
  }

  public closeAdmin(): void {
    this.adminOpen = false;
    this.emitSnapshot(true);
  }

  public buyOrUpgradeArmor(count = 1): void {
    sound.unlock();
    const steps = Math.max(1, Math.min(10000, Math.floor(count)));
    const cost = getBulkUpgradeCost(getArmorUpgradeCost, this.save.armorLevel, steps);
    if (this.save.coins < cost) {
      this.shopMessage = `Need ${cost.toLocaleString()} coins to upgrade Armor +${steps}.`;
      this.emitSnapshot(true);
      return;
    }
    this.save.coins -= cost;
    this.save.armorLevel += steps;
    const maxArm = getArmorMax(this.save.armorLevel);
    this.save.armorHp = maxArm;
    sound.playCrateOpen(this.save.armorLevel >= 3 ? 3 : 1);
    this.shopMessage = `Armor upgraded to Level ${this.save.armorLevel.toLocaleString()}! (${maxArm.toLocaleString()} max armor, fully restored)`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public repairArmor(): void {
    sound.unlock();
    const maxArm = getArmorMax(this.save.armorLevel);
    if (this.save.armorLevel <= 0) {
      this.shopMessage = 'Buy Armor Level 1 first!';
      this.emitSnapshot(true);
      return;
    }
    if (this.save.armorHp >= maxArm) {
      this.shopMessage = 'Armor is already at full durability.';
      this.emitSnapshot(true);
      return;
    }
    const cost = getArmorRepairCost(this.save.armorHp, maxArm);
    if (this.save.coins < cost) {
      this.shopMessage = `Need ${cost.toLocaleString()} coins to repair Armor.`;
      this.emitSnapshot(true);
      return;
    }
    this.save.coins -= cost;
    this.save.armorHp = maxArm;
    sound.playStick(true);
    this.shopMessage = `Armor repaired to ${maxArm}/${maxArm}!`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public healPlayer(): void {
    sound.unlock();
    if (this.playerHealth >= PLAYER_MAX_HEALTH) {
      this.shopMessage = 'Health is already full.';
      this.emitSnapshot(true);
      return;
    }
    if (this.save.coins < HEAL_HP_COST) {
      this.shopMessage = `Need ${HEAL_HP_COST} coins to heal HP.`;
      this.emitSnapshot(true);
      return;
    }
    this.save.coins -= HEAL_HP_COST;
    this.playerHealth = PLAYER_MAX_HEALTH;
    sound.playCrateOpen(1);
    this.shopMessage = 'Health fully healed (100/100)!';
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public upgradeDamage(count = 1): void {
    sound.unlock();
    const steps = Math.max(1, Math.min(10000, Math.floor(count)));
    const cost = getBulkUpgradeCost(getDamageUpgradeCost, this.save.damageLevel, steps);
    if (this.save.coins < cost) {
      this.shopMessage = `Need ${cost.toLocaleString()} coins to upgrade Damage +${steps}.`;
      this.emitSnapshot(true);
      return;
    }
    this.save.coins -= cost;
    this.save.damageLevel += steps;
    sound.playCrateOpen(this.save.damageLevel >= 4 ? 4 : 2);
    this.shopMessage = `Knife & Storm Damage upgraded to Level ${this.save.damageLevel.toLocaleString()}!`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public upgradeGuns(count = 1): void {
    sound.unlock();
    const steps = Math.max(1, Math.min(10000, Math.floor(count)));
    const cost = getBulkUpgradeCost(getGunUpgradeCost, this.save.gunLevel, steps);
    if (this.save.coins < cost) {
      this.shopMessage = `Need ${cost.toLocaleString()} coins to upgrade Defense Guns +${steps}.`;
      this.emitSnapshot(true);
      return;
    }
    this.save.coins -= cost;
    this.save.gunLevel += steps;
    this.guns?.setLevel(this.save.gunLevel);
    sound.playCrateOpen(this.save.gunLevel >= 4 ? 4 : 2);
    this.shopMessage = `All 6 Defense Guns upgraded to Level ${this.save.gunLevel.toLocaleString()}!`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public repairAllGuns(): void {
    sound.unlock();
    if (!this.guns) return;
    const cost = this.guns.getTotalRepairCost();
    if (cost <= 0) {
      this.shopMessage = 'All 6 Defense Guns are already at full HP.';
      this.emitSnapshot(true);
      return;
    }
    if (this.save.coins < cost) {
      this.shopMessage = `Need ${cost.toLocaleString()} coins to repair all Defense Guns.`;
      this.emitSnapshot(true);
      return;
    }
    this.save.coins -= cost;
    this.guns.repairAll();
    sound.playStick(true);
    this.shopMessage = `All 6 Defense Guns repaired to full HP! (-${cost.toLocaleString()} coins)`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public upgradeSkillLevel(count = 1): void {
    sound.unlock();
    const steps = Math.max(1, Math.min(10000, Math.floor(count)));
    const cost = getBulkUpgradeCost(getSkillLevelUpgradeCost, this.save.skillLevel, steps);
    if (this.save.coins < cost) {
      this.shopMessage = `Need ${cost.toLocaleString()} coins to upgrade Skill Level +${steps}.`;
      this.emitSnapshot(true);
      return;
    }
    const prevTier = Math.floor(this.save.skillLevel / SKILL_EVOLVE_STEP);
    this.save.coins -= cost;
    this.save.skillLevel = Math.min(1_000_000, this.save.skillLevel + steps);
    const nextTier = Math.floor(this.save.skillLevel / SKILL_EVOLVE_STEP);
    sound.playCrateOpen(nextTier > prevTier ? 4 : 2);
    if (nextTier > prevTier) {
      this.shopMessage = `SKILL EVOLVED to Lv.${this.save.skillLevel}! Demon Asura (20s Time Stop) & Evolved Skills unlocked!`;
      this.showToast(`EVOLUTION TIER ${nextTier} UNLOCKED at Skill Lv.${this.save.skillLevel}!`, '#ef4444');
    } else {
      this.shopMessage = `Skill Mastery upgraded to Lv.${this.save.skillLevel.toLocaleString()}! (Evolves every 50 Lv)`;
    }
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public buyPlatinumEmperor(): void {
    this.buyBadge('platinum_emperor');
  }

  public rollSkill(free = false): void {
    sound.unlock();
    if (free && !this.requireAdminCommand('skills')) return;
    if (!free && this.save.coins < SKILL_ROLL_COST) {
      this.lockerInfo = `Need ${SKILL_ROLL_COST.toLocaleString()} coins to roll a skill.`;
      this.emitSnapshot(true);
      return;
    }
    if (!free) {
      this.save.coins -= SKILL_ROLL_COST;
    }
    const rolled = rollRandomAbility(this.getBadgeMults().luckBoost);
    if (!this.save.ownedAbilities.includes(rolled)) {
      this.save.ownedAbilities.push(rolled);
    }
    this.save.abilityUses[rolled] = SKILL_MAX_USES;
    this.save.equippedAbility = rolled;
    this.save.stats.skillsRolled += 1;
    recordQuestProgress(this.save.quests, 'skillsRolled', 1);
    this.checkAndUnlockTitles();
    sound.playCrateOpen(ABILITIES[rolled].rarity);
    this.lastRolledSkill = { rolledId: rolled, timestamp: Date.now() };
    const evo = getSkillEvolutionInfo(rolled, this.save.skillLevel);
    const msg = `Rolled skill: ${evo.evolvedName} (${RARITY_NAMES[ABILITIES[rolled].rarity]}) — ${SKILL_MAX_USES}/${SKILL_MAX_USES} uses ready!`;
    this.lockerInfo = msg;
    this.adminMessage = msg;
    this.showToast(msg, RARITY_COLORS[ABILITIES[rolled].rarity]);
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public clearSkillRollCutscene(): void {
    if (this.lastRolledSkill) {
      this.lastRolledSkill = null;
      this.emitSnapshot(true);
    }
  }

  // ================= Admin Access Actions =================

  public adminAddCoins(amount: number): void {
    if (!this.requireAdminCommand('coins')) return;
    sound.unlock();
    const safe = Math.max(1, Math.min(MAX_COINS, Math.floor(amount)));
    this.save.coins = Math.min(MAX_COINS, this.save.coins + safe);
    sound.playCrateOpen(1);
    this.adminMessage = `Added +${safe.toLocaleString()} coins (Balance: ${this.save.coins.toLocaleString()}).`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public adminSetLevels(target: 'armor' | 'damage' | 'guns' | 'skill' | 'all', level: number): void {
    if (!this.requireAdminCommand('levels')) return;
    sound.unlock();
    const lv = Math.max(1, Math.min(1_000_000, Math.floor(level)));
    if (target === 'armor' || target === 'all') {
      this.save.armorLevel = lv;
      this.save.armorHp = getArmorMax(lv);
    }
    if (target === 'damage' || target === 'all') {
      this.save.damageLevel = lv;
    }
    if (target === 'guns' || target === 'all') {
      this.save.gunLevel = lv;
      this.guns?.setLevel(lv);
    }
    if (target === 'skill' || target === 'all') {
      this.save.skillLevel = lv;
    }
    sound.playCrateOpen(4);
    const label =
      target === 'all'
        ? 'Armor, Damage, Guns & Skill'
        : target === 'armor'
          ? 'Armor'
          : target === 'damage'
            ? 'Damage'
            : target === 'guns'
              ? 'Defense Guns'
              : 'Skill Mastery';
    this.adminMessage = `Set ${label} to Level ${lv.toLocaleString()}!`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public adminStartWave(waveNum: number, diff?: DifficultyId): void {
    if (!this.requireAdminCommand('waves')) return;
    sound.unlock();
    const w = Math.max(1, Math.min(1_000_000, Math.floor(waveNum)));
    const chosenDiff = diff ?? this.currentDiff ?? 'Normal';
    this.startWave(chosenDiff, w);
    this.showToast(`Jumped to ${chosenDiff} Wave ${w.toLocaleString()}!`, '#c4b5fd');
  }

  public adminGiveCrate(rarity: number): void {
    if (!this.requireAdminCommand('crates')) return;
    sound.unlock();
    const r = Math.max(0, Math.min(RARITY_NAMES.length - 1, Math.floor(rarity)));
    this.save.crates.push(r);
    sound.playCrateOpen(r);
    this.adminMessage = `Granted 1 ${RARITY_NAMES[r]} crate (${this.save.crates.length} in stock).`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public adminGiveRandomCrates(count: number): void {
    if (!this.requireAdminCommand('crates')) return;
    sound.unlock();
    const n = Math.max(1, Math.min(50, Math.floor(count)));
    for (let i = 0; i < n; i++) {
      this.save.crates.push(rollRarity());
    }
    sound.playCrateOpen(3);
    this.adminMessage = `Granted ${n} random crates (${this.save.crates.length} in stock).`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public adminGiveKnifeSkin(typeIdx: number, skinIdx: number): void {
    if (!this.requireAdminCommand('weapons')) return;
    sound.unlock();
    const t = Math.max(0, Math.min(KNIFE_TYPES.length - 1, Math.floor(typeIdx)));
    const s = Math.max(0, Math.min(SKINS.length - 1, Math.floor(skinIdx)));
    const entry = { type: t, skin: s };
    if (!this.save.inventory.some((e) => sameKnife(e, entry))) {
      this.save.inventory.push(entry);
    }
    this.save.equippedKnife = { ...entry };
    this.refreshViewmodel();
    sound.playCrateOpen(SKINS[s].rarity);
    this.adminMessage = `Granted & equipped ${knifeName(entry)}.`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public adminUnlockAllKnives(): void {
    if (!this.requireAdminCommand('weapons')) return;
    sound.unlock();
    for (let t = 0; t < KNIFE_TYPES.length; t++) {
      for (let s = 0; s < SKINS.length; s++) {
        const entry = { type: t, skin: s };
        if (!this.save.inventory.some((e) => sameKnife(e, entry))) {
          this.save.inventory.push(entry);
        }
      }
    }
    sound.playCrateOpen(4);
    this.adminMessage = `Unlocked all ${KNIFE_TYPES.length * SKINS.length} knife & skin combos!`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public adminGiveCharacter(name: string): void {
    if (!this.requireAdminCommand('characters')) return;
    sound.unlock();
    const ch = getCharacter(name, this.save.customCharacter);
    if (!this.save.ownedCharacters.includes(ch.name)) {
      this.save.ownedCharacters.push(ch.name);
    }
    this.save.equippedCharacter = ch.name;
    this.refreshShowcase();
    sound.playCrateOpen(ch.rarity);
    this.adminMessage = `Granted & equipped character skin: ${ch.name}.`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public adminUnlockAllCharacters(): void {
    if (!this.requireAdminCommand('characters')) return;
    sound.unlock();
    for (const ch of CHARACTERS) {
      if (!this.save.ownedCharacters.includes(ch.name)) {
        this.save.ownedCharacters.push(ch.name);
      }
    }
    sound.playCrateOpen(4);
    this.adminMessage = `Unlocked all ${CHARACTERS.length} character skins!`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public adminGiveAbility(id: AbilityId): void {
    if (!this.requireAdminCommand('skills')) return;
    sound.unlock();
    if (!this.save.ownedAbilities.includes(id)) {
      this.save.ownedAbilities.push(id);
    }
    this.save.abilityUses[id] = SKILL_MAX_USES;
    this.save.equippedAbility = id;
    this.abilityCd = 0;
    sound.playCrateOpen(ABILITIES[id].rarity);
    this.adminMessage = `Granted & equipped ${ABILITIES[id].name} (${SKILL_MAX_USES}/${SKILL_MAX_USES} uses).`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public adminRefillCurrentAbility(): void {
    if (!this.requireAdminCommand('skills')) return;
    sound.unlock();
    const ab = this.save.equippedAbility;
    if (!ab) {
      this.adminMessage = 'No skill equipped — grant a skill below first.';
      this.emitSnapshot(true);
      return;
    }
    this.save.abilityUses[ab] = SKILL_MAX_USES;
    this.abilityCd = 0;
    sound.playCrateOpen(1);
    this.adminMessage = `Refilled ${ABILITIES[ab].name} to ${SKILL_MAX_USES}/${SKILL_MAX_USES} uses.`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public adminFullRepairAndHeal(): void {
    if (!this.requireAdminCommand('repair')) return;
    sound.unlock();
    this.playerHealth = PLAYER_MAX_HEALTH;
    const maxArm = getArmorMax(this.save.armorLevel);
    if (this.save.armorLevel > 0) this.save.armorHp = maxArm;
    this.guns?.repairAll();
    this.abilityCd = 0;
    this.slideCd = 0;
    this.dashCd = 0;
    sound.playCrateOpen(2);
    this.adminMessage = 'Full HP, Armor, Defense Guns, and cooldowns restored!';
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public adminUnlockAll(): void {
    if (!this.requireAdminCommand('unlockAll')) return;
    sound.unlock();
    this.save.coins += 50000;
    for (let i = 0; i < RARITY_NAMES.length; i++) this.save.crates.push(i);
    for (let t = 0; t < KNIFE_TYPES.length; t++) {
      for (let s = 0; s < SKINS.length; s++) {
        const entry = { type: t, skin: s };
        if (!this.save.inventory.some((e) => sameKnife(e, entry))) {
          this.save.inventory.push(entry);
        }
      }
    }
    for (const ch of CHARACTERS) {
      if (!this.save.ownedCharacters.includes(ch.name)) {
        this.save.ownedCharacters.push(ch.name);
      }
    }
    for (const ab of Object.keys(ABILITIES) as AbilityId[]) {
      if (!this.save.ownedAbilities.includes(ab)) {
        this.save.ownedAbilities.push(ab);
      }
      this.save.abilityUses[ab] = SKILL_MAX_USES;
    }
    for (const td of TITLE_DEFS) {
      if (!this.save.unlockedTitles.includes(td.id)) {
        this.save.unlockedTitles.push(td.id);
      }
    }
    for (const bd of BADGE_DEFS) {
      if (!this.save.ownedBadges.includes(bd.id)) {
        this.save.ownedBadges.push(bd.id);
      }
    }
    this.save.platinumEmperor = true;
    this.recomputeEffectiveAccess();
    if (!this.save.equippedAbility) this.save.equippedAbility = 'asura';
    sound.playCrateOpen(4);
    this.adminMessage = 'Unlocked ALL 100 Titles, All Badges (Platinum Emperor), skins, characters, and skills!';
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public adminUnlockAllTitles(): void {
    if (!this.requireAdminCommand('unlockAll') && !this.requireAdminCommand('levels')) return;
    sound.unlock();
    let count = 0;
    for (const td of TITLE_DEFS) {
      if (!this.save.unlockedTitles.includes(td.id)) {
        this.save.unlockedTitles.push(td.id);
        count++;
      }
    }
    this.recomputeEffectiveAccess();
    sound.playCrateOpen(4);
    this.adminMessage = `Unlocked ${count} new titles (${this.save.unlockedTitles.length}/${TITLE_DEFS.length} total)!`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public adminUnlockAllBadges(): void {
    if (!this.requireAdminCommand('unlockAll') && !this.requireAdminCommand('levels')) return;
    sound.unlock();
    let count = 0;
    for (const bd of BADGE_DEFS) {
      if (!this.save.ownedBadges.includes(bd.id)) {
        this.save.ownedBadges.push(bd.id);
        count++;
      }
    }
    this.save.platinumEmperor = true;
    this.recomputeEffectiveAccess();
    sound.playCrateOpen(4);
    this.adminMessage = `Unlocked ${count} badges & Platinum Emperor (${this.save.ownedBadges.length}/${BADGE_DEFS.length} total)!`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public adminTestClaimDailyLogin(): void {
    if (!this.requireAdminCommand('coins') && !this.requireAdminCommand('crates')) return;
    sound.unlock();
    const nextDay = ((this.save.dailyLogin.streak % 7) + 1);
    this.save.dailyLogin.streak += 1;
    this.save.dailyLogin.bestStreak = Math.max(this.save.dailyLogin.bestStreak, this.save.dailyLogin.streak);
    this.save.dailyLogin.totalClaims += 1;
    this.save.dailyLogin.lastClaimDay = '2099-01-01'; // bypass daily lockout for testing
    this.save.coins += 500_000;
    this.save.crates.push(3);
    this.adminMessage = `Tested Daily Login Day ${nextDay} claim! Streak: ${this.save.dailyLogin.streak}, +500K coins & Legendary crate.`;
    sound.playCrateOpen(3);
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public adminSetDailyStreak(streak: number): void {
    if (!this.requireAdminCommand('coins') && !this.requireAdminCommand('unlockAll')) return;
    sound.unlock();
    const s = Math.max(0, Math.min(100_000, Math.floor(streak)));
    this.save.dailyLogin.streak = s;
    this.save.dailyLogin.bestStreak = Math.max(this.save.dailyLogin.bestStreak, s);
    this.adminMessage = `Set Daily Login Streak to ${s} days (Cycle Bonus multiplier active)!`;
    sound.playCrateOpen(2);
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public buyChest(chestRarity: number): void {
    sound.unlock();
    const r = Math.max(0, Math.min(CHEST_DEFS.length - 1, Math.floor(chestRarity)));
    const chest = CHEST_DEFS[r];
    if (this.save.coins < chest.price) {
      this.lockerInfo = `Need ${chest.price.toLocaleString()} coins to buy a ${chest.name}.`;
      this.emitSnapshot(true);
      return;
    }
    this.save.coins -= chest.price;
    this.save.crates.push(r);
    sound.playCrateOpen(Math.max(0, r - 1));
    this.lockerInfo = `Purchased 1 ${chest.name} (${RARITY_NAMES[r]})! Click Open to unbox.`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public openChest(chestRarity?: number, fastMode = false): void {
    this.openMultipleChests(chestRarity, 1, fastMode);
  }

  public openMultipleChests(chestRarity?: number, count = 1, fastMode = false): void {
    sound.unlock();
    if (this.save.crates.length === 0) {
      this.lockerInfo = 'No chests in stock yet. Buy one below or defeat bots for a crate drop.';
      this.emitSnapshot(true);
      return;
    }
    const targetCount = Math.max(1, Math.min(20, Math.floor(count)));
    let openedCount = 0;
    let totalCoinsRefund = 0;
    let bestRarity = -1;
    let bestResult: HudSnapshot['lastUnboxedKnife'] = null;
    const summaryLines: string[] = [];

    for (let step = 0; step < targetCount; step++) {
      let idx = -1;
      if (typeof chestRarity === 'number') {
        idx = this.save.crates.indexOf(chestRarity);
      } else {
        let best = -1;
        for (let i = 0; i < this.save.crates.length; i++) {
          if (this.save.crates[i] > best) {
            best = this.save.crates[i];
            idx = i;
          }
        }
      }
      if (idx < 0) break;

      openedCount += 1;
      const crateTier = this.save.crates.splice(idx, 1)[0];
      const chest = CHEST_DEFS[crateTier] ?? CHEST_DEFS[0];
      const drop = rollChestDrop(crateTier, this.save.pity, Math.random, this.getBadgeMults().luckBoost);
      this.save.pity = drop.nextPity;
      const r = drop.rarity;

      const typeIdx = Math.floor(Math.random() * KNIFE_TYPES.length);
      const skinPool: number[] = [];
      SKINS.forEach((s, i) => {
        if (s.rarity === r) skinPool.push(i);
      });
      const skinIdx = skinPool.length > 0
        ? skinPool[Math.floor(Math.random() * skinPool.length)]
        : Math.floor(Math.random() * SKINS.length);

      const entry = { type: typeIdx, skin: skinIdx };
      const alreadyOwned = this.save.inventory.some((e) => sameKnife(e, entry));
      if (!alreadyOwned) {
        this.save.inventory.push(entry);
      }

      const oddsInfo = computeChestPullOdds(
        drop.effectiveOdds,
        r,
        KNIFE_TYPES.length,
        skinPool.length
      );
      const pityNote =
        drop.pityTriggered === 'mythic'
          ? ' [MYTHIC PITY!]'
          : drop.pityTriggered === 'legendary'
            ? ' [LEGENDARY PITY!]'
            : drop.pityTriggered === 'epic'
              ? ' [EPIC+ PITY!]'
              : '';

      const extraLines: string[] = [];
      summaryLines.push(`${knifeName(entry)} (${RARITY_NAMES[r]} · ${oddsInfo.oneInRarity})${pityNote}`);
      let fresh = !alreadyOwned;

      const ab = abilityForRarity(r);
      if (ab) {
        const hadIt = this.save.ownedAbilities.includes(ab);
        if (!hadIt) {
          this.save.ownedAbilities.push(ab);
          this.save.abilityUses[ab] = SKILL_MAX_USES;
          if (!this.save.equippedAbility) this.save.equippedAbility = ab;
          const msg = `New skill: ${ABILITIES[ab].name}`;
          extraLines.push(msg);
          fresh = true;
        } else if ((this.save.abilityUses[ab] ?? 0) < SKILL_MAX_USES) {
          this.save.abilityUses[ab] = SKILL_MAX_USES;
          extraLines.push(`Refilled skill: ${ABILITIES[ab].name}`);
          fresh = true;
        }
      }

      for (const ch of CHARACTERS) {
        if (ch.rarity === r && !this.save.ownedCharacters.includes(ch.name)) {
          this.save.ownedCharacters.push(ch.name);
          extraLines.push(`New character: ${ch.name}`);
          fresh = true;
          break;
        }
      }

      if (alreadyOwned) {
        const refund = getDuplicateKnifeRefund(crateTier);
        this.save.coins = Math.min(MAX_COINS, this.save.coins + refund);
        totalCoinsRefund += refund;
        extraLines.push(`Duplicate refund: +${refund.toLocaleString()} coins`);
      } else if (!fresh) {
        this.save.coins = Math.min(MAX_COINS, this.save.coins + DUPLICATE_REFUND);
        totalCoinsRefund += DUPLICATE_REFUND;
        extraLines.push(`Duplicate bonus: +${DUPLICATE_REFUND} coins`);
      }

      if (r >= bestRarity) {
        bestRarity = r;
        bestResult = {
          entry,
          chestRarity: crateTier,
          rolledRarity: r,
          pityTriggered: drop.pityTriggered,
          rarityPct: oddsInfo.rarityPct,
          oneInRarity: oddsInfo.oneInRarity,
          exactItemPct: oddsInfo.exactItemPct,
          oneInExactItem: oddsInfo.oneInExactItem,
          extraLines,
          showCutscene: true,
          fastMode: fastMode || targetCount > 1,
          openedCount,
          timestamp: Date.now(),
        };
      }
    }

    if (openedCount === 0 || !bestResult) {
      this.lockerInfo =
        typeof chestRarity === 'number'
          ? `You have no ${RARITY_NAMES[chestRarity]} chests in stock.`
          : 'No chests in stock.';
      this.emitSnapshot(true);
      return;
    }

    sound.playCrateOpen(Math.max(0, bestRarity));
    if (openedCount > 1) {
      bestResult.openedCount = openedCount;
      bestResult.extraLines = [
        `Batch opened ${openedCount} crates (${totalCoinsRefund > 0 ? `+${totalCoinsRefund.toLocaleString()} duplicate coins` : 'all fresh!'})`,
        ...summaryLines.slice(0, 4),
      ];
    }
    this.save.stats.cratesOpened += openedCount;
    recordQuestProgress(this.save.quests, 'cratesOpened', openedCount);
    this.checkAndUnlockTitles();
    this.lastUnboxedKnife = bestResult;
    this.lockerInfo =
      openedCount > 1
        ? `Opened ${openedCount} crates! Top pull: ${knifeName(bestResult.entry)} (${RARITY_NAMES[bestRarity]})`
        : `Opened ${CHEST_DEFS[bestResult.chestRarity]?.name ?? 'Crate'} → ${summaryLines[0]}`;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public clearChestCutscene(): void {
    if (this.lastUnboxedKnife && this.lastUnboxedKnife.showCutscene) {
      this.lastUnboxedKnife = { ...this.lastUnboxedKnife, showCutscene: false };
      this.emitSnapshot(true);
    }
  }

  public setTouchMove(x: number, y: number): void {
    this.touchMoveX = THREE.MathUtils.clamp(x, -1, 1);
    this.touchMoveY = THREE.MathUtils.clamp(y, -1, 1);
  }

  public triggerThrow(): void {
    if (this.isMenusOpen() || this.cutscene) return;
    sound.unlock();
    const stabTarget = this.findStabTarget();
    if (stabTarget) this.performStab(stabTarget, 0);
    else this.throwKnife(0);
  }

  public triggerJump(): void {
    if (this.isMenusOpen() || this.cutscene) return;
    sound.unlock();
    this.touchJumpQueued = true;
  }

  public triggerSlide(): void {
    if (this.isMenusOpen() || this.cutscene) return;
    sound.unlock();
    this.touchSlideQueued = true;
  }

  public triggerStorm(): void {
    if (this.isMenusOpen() || this.cutscene) return;
    sound.unlock();
    this.useStorm();
  }

  public triggerAbility(): void {
    if (this.isMenusOpen() || this.cutscene) return;
    sound.unlock();
    this.useAbility();
  }

  public triggerDash(): void {
    if (this.isMenusOpen() || this.cutscene) return;
    sound.unlock();
    this.useQuickDash();
  }

  public triggerInteract(): void {
    if (this.isMenusOpen() || this.cutscene) return;
    sound.unlock();
    this.interact();
  }

  public openCrate(): void {
    this.openChest();
  }

  public equipAbility(id: AbilityId): void {
    if (!this.save.ownedAbilities.includes(id) || (this.save.abilityUses[id] ?? 0) <= 0) {
      this.lockerInfo = 'That skill has no uses left — roll it again!';
      this.emitSnapshot(true);
      return;
    }
    this.save.equippedAbility = id;
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public equipCharacter(name: string): void {
    this.save.equippedCharacter = name;
    this.refreshShowcase();
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public saveCustomCharacter(custom: CharacterDef): void {
    sound.unlock();
    const normalized = normalizeCustomCharacter(custom);
    this.save.customCharacter = normalized;
    if (!this.save.ownedCharacters.includes(CUSTOM_CHAR_NAME)) {
      this.save.ownedCharacters.unshift(CUSTOM_CHAR_NAME);
    }
    this.save.equippedCharacter = CUSTOM_CHAR_NAME;
    this.refreshShowcase();
    sound.playCrateOpen(4);
    this.setStatus('Custom character skin saved & equipped!');
    this.lockerInfo = 'Custom character skin saved & equipped on your plaza pedestal!';
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public equipKnife(index: number): void {
    const entry = this.save.inventory[index];
    if (!entry) return;
    this.save.equippedKnife = { type: entry.type, skin: entry.skin };
    this.refreshViewmodel();
    this.saveCurrentProgress();
    this.emitSnapshot(true);
  }

  public toggleMute(): void {
    sound.muted = !sound.muted;
    this.emitSnapshot(true);
  }

  private refreshShowcase(): void {
    this.showcaseRig.build(getCharacter(this.save.equippedCharacter, this.save.customCharacter));
  }

  private refreshViewmodel(): void {
    if (this.viewmodelMesh) {
      this.handGroup.remove(this.viewmodelMesh);
    }
    const t = KNIFE_TYPES[this.save.equippedKnife.type] ?? KNIFE_TYPES[0];
    const s = SKINS[this.save.equippedKnife.skin] ?? SKINS[0];
    const v = createKnifeVisual(t, s);
    this.viewmodelMesh = v;
    this.handGroup.add(v);
  }

  private setStatus(text: string): void {
    this.statusText = text;
    this.statusTimer = 2.6;
  }

  private showToast(text: string, color: string): void {
    this.toastText = text;
    this.toastColor = color;
    this.toastTimer = 2.8;
  }

  private emitSnapshot(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastSnapshotTime < 60) return;
    this.lastSnapshotTime = now;

    const npc = !this.isMenusOpen() && !this.cutscene ? this.nearestNpc() : null;
    const aliveBots = this.bots.filter((b) => !b.dead).length;
    const effectiveShade = this.damageFlash > 0.05
      ? `rgba(220, 38, 38, ${(this.damageFlash * 0.35).toFixed(2)})`
      : this.shadeColor;

    const equippedAb = this.save.equippedAbility;
    const abilityUsesLeft = equippedAb ? (this.save.abilityUses[equippedAb] ?? 0) : 0;
    const abEvo = equippedAb ? getSkillEvolutionInfo(equippedAb, this.save.skillLevel) : null;
    const buffTags: string[] = [];
    if (this.asuraDemonActive) buffTags.push(`DEMON TIME STOP ${this.asuraActiveLeft.toFixed(1)}s`);
    else if (this.asuraRunning) buffTags.push(`ASURA ${this.asuraActiveLeft.toFixed(1)}s`);
    if (this.buffWindwalkLeft > 0) buffTags.push(`WIND ${this.buffWindwalkLeft.toFixed(0)}s`);
    if (this.buffBloodlustLeft > 0) buffTags.push(`VAMP ${this.buffBloodlustLeft.toFixed(0)}s`);
    if (this.buffRicochetLeft > 0) buffTags.push(`ECHO ${this.buffRicochetLeft.toFixed(0)}s`);
    if (this.buffMagnetLeft > 0) buffTags.push(`1.5×COIN ${this.buffMagnetLeft.toFixed(0)}s`);
    if (this.buffBerserkLeft > 0) buffTags.push(`FURY ${this.buffBerserkLeft.toFixed(0)}s`);
    if (this.buffOverdriveLeft > 0) buffTags.push(`OVERDRIVE ${this.buffOverdriveLeft.toFixed(0)}s`);
    if (this.buffOverchargeLeft > 0) buffTags.push(`TURRET+5 ${this.buffOverchargeLeft.toFixed(0)}s`);
    if (this.buffEclipseLeft > 0) buffTags.push(`ECLIPSE ${this.buffEclipseLeft.toFixed(0)}s`);
    if (this.chronoSlowLeft > 0) buffTags.push(`CHRONO ${this.chronoSlowLeft.toFixed(0)}s`);
    if (this.shieldAbsorb > 0) buffTags.push(`SHIELD ${Math.round(this.shieldAbsorb)}`);

    const badgeMults = this.getBadgeMults();
    const eqTitleDef = this.save.equippedTitle ? getTitleById(this.save.equippedTitle) : null;
    const eqTitleMeta = eqTitleDef ? TITLE_TIER_META[eqTitleDef.tier] : null;
    const syncedQuests = syncQuestPeriods(this.save.quests);
    const divProg = getDivineProgress(this.save.unlockedTitles, this.buildProgressionContext());
    const hasPlatBadge = this.save.platinumEmperor || this.save.ownedBadges.includes('platinum_emperor');
    const testerUnlockedByDivine =
      (hasPlatBadge && divProg.allUnlocked) || this.save.ownedBadges.includes('celestial_omnipotent');
    const dailyEval = evaluateDailyLogin(this.save.dailyLogin);
    const stabPreview = !this.isMenusOpen() && !this.cutscene ? this.findStabTarget() : null;

    this.onSnapshot({
      health: this.playerHealth,
      maxHealth: PLAYER_MAX_HEALTH,
      armorHp: Math.round(this.save.armorHp * badgeMults.armorMult),
      armorMax: Math.round(getArmorMax(this.save.armorLevel) * badgeMults.armorMult),
      armorLevel: this.save.armorLevel,
      damageLevel: this.save.damageLevel,
      gunLevel: this.save.gunLevel,
      skillLevel: this.save.skillLevel,
      gunsAlive: this.guns ? this.guns.getAliveCount() : 6,
      gunsTotal: this.guns ? this.guns.getTotalCount() : 6,
      gunsRepairCost: this.guns ? this.guns.getTotalRepairCost() : 0,
      coins: this.save.coins,
      inWave: this.inWave,
      battleActive: this.battleActive,
      waveNumber: this.waveNumber,
      waveKillReward: this.currentDiff ? Math.round(getWaveKillReward(this.currentDiff, Math.max(1, this.waveNumber)) * (this.gameMode ? GAME_MODES[this.gameMode].rewardMult : 1) * badgeMults.coinMult) : 100,
      nextWaveIn: this.nextWaveTimer,
      difficulty: this.currentDiff,
      gameMode: this.gameMode,
      inDuelRoom: this.inDuelRoom,
      duelStreak: this.duelStreak,
      pvpRoomCode: this.pvpRoomCode,
      pvpTimeLeft: this.pvpTimeLeft,
      pvpMatchEnded: this.pvpMatchEnded,
      pvpWinnerName: this.pvpWinnerName,
      pvpKills: this.pvpKills,
      pvpDeaths: this.pvpDeaths,
      pvpLeaderboard: this.pvpLeaderboard,
      botsLeft: aliveBots + this.toSpawn,
      enemiesKilled: this.enemiesKilled,
      enemiesTarget: this.enemiesTarget,
      stormCharges: this.stormCharges,
      killProgress: this.killProgress,
      killsPerStorm: KILLS_PER_STORM,
      equippedAbility: equippedAb,
      abilityUsesLeft,
      abilityMaxUses: SKILL_MAX_USES,
      abilityCooldown: this.abilityCd,
      skillEvolvedName: abEvo ? abEvo.evolvedName : '',
      skillEvolutionTier: abEvo ? abEvo.tier : 0,
      asuraDemonActive: this.asuraDemonActive,
      asuraTimeLeft: this.asuraRunning ? Math.max(0, this.asuraActiveLeft) : 0,
      activeBuffText: buffTags.join(' · '),
      slideCooldown: this.slideCd,
      dashCooldown: this.dashCd,
      doubleJumpCooldown: this.doubleJumpCd,
      controllerConnected: this.controllerConnected,
      promptText: npc ? npc.prompt : '',
      statusText: this.statusText,
      warningText: this.warningText,
      toastText: this.toastText,
      toastColor: this.toastColor,
      dialogueSpeaker: this.dialogueSpeaker,
      dialogueText: this.dialogueText,
      bannerText: this.bannerText,
      shadeColor: effectiveShade,
      menuOpen: this.menuOpen,
      menuTitle: this.menuTitle,
      lockerOpen: this.lockerOpen,
      lockerInfo: this.lockerInfo,
      shopOpen: this.shopOpen,
      shopMessage: this.shopMessage,
      guideOpen: this.guideOpen,
      progressionOpen: this.progressionOpen,
      progressionMessage: this.progressionMessage,
      equippedTitleName: eqTitleDef ? eqTitleDef.name : '',
      equippedTitleColor: eqTitleMeta ? eqTitleMeta.color : '#cbd5e1',
      claimableQuestCount: countClaimableQuests(syncedQuests),
      divineTitlesUnlocked: divProg.unlocked,
      divineTitlesTotal: divProg.total,
      hasAllDivineTitles: divProg.allUnlocked,
      testerUnlockedByDivine,
      dailyLogin: dailyEval.state,
      dailyLoginClaimable: dailyEval.canClaim,
      ownedBadges: [...this.save.ownedBadges],
      badgeCoinMult: badgeMults.coinMult,
      badgeDmgMult: badgeMults.damageMult,
      badgeArmorMult: badgeMults.armorMult,
      adminOpen: this.adminOpen,
      adminMessage: this.adminMessage,
      adminAuthorized: this.adminAuthorized,
      isSuperAdmin: this.isSuperAdmin,
      isCoOwner: this.isCoOwner,
      adminRole: this.adminRole,
      adminPermissions: [...this.adminPermissions],
      balanceConfig: { ...this.balanceConfig },
      pointerLocked: this.pointerLocked,
      hitMarker: this.hitMarker,
      muted: sound.muted,
      medkits: this.save.medkits,
      armorNeedsRepair: this.save.armorLevel > 0 && this.save.armorHp < getArmorMax(this.save.armorLevel),
      turretsNeedRepair: this.gameMode === 'wave' && (this.guns ? this.guns.getTotalRepairCost() : 0) > 0,
      totalRepairCostR:
        (this.save.armorLevel > 0 && this.save.armorHp < getArmorMax(this.save.armorLevel)
          ? getArmorRepairCost(this.save.armorHp, getArmorMax(this.save.armorLevel))
          : 0) + (this.gameMode === 'wave' && this.guns ? this.guns.getTotalRepairCost() : 0),
      skillCutscene: this.skillCutscene
        ? {
            id: this.skillCutscene.id,
            name: this.skillCutscene.name,
            subtitle: this.skillCutscene.subtitle,
            color: this.skillCutscene.color,
            accent: this.skillCutscene.accent,
            progress: Math.min(1, this.skillCutscene.elapsed / Math.max(0.01, this.skillCutscene.duration)),
            duration: this.skillCutscene.duration,
            isPreview: this.skillCutscene.isPreview,
            evolutionTier: this.skillCutscene.evolutionTier,
            evolutionLabel: this.skillCutscene.evolutionLabel,
          }
        : null,
      lastUnboxedKnife: this.lastUnboxedKnife,
      lastRolledSkill: this.lastRolledSkill,
      damageStats: this.damageTracker.getSnapshot(),
      isAiming: this.isAiming,
      turretSkins: [...this.save.turretSkins],
      turretBulletTypes: [...this.save.turretBulletTypes],
      attackCharge: this.attackCharge,
      attackCharging: this.attackHolding,
      inStabRange: Boolean(stabPreview),
      targetDistance: stabPreview ? Math.round(stabPreview.distance * 10) / 10 : null,
      hitLabel: this.hitLabel,
      hitLabelTimer: this.hitLabelTimer,
      practiceStats: { ...this.practiceStats },
      save: {
        ...this.save,
        crates: [...this.save.crates],
        inventory: this.save.inventory.map((e) => ({ ...e })),
        equippedKnife: { ...this.save.equippedKnife },
        ownedAbilities: [...this.save.ownedAbilities],
        abilityUses: { ...this.save.abilityUses },
        ownedCharacters: [...this.save.ownedCharacters],
        customCharacter: this.save.customCharacter ? { ...this.save.customCharacter } : undefined,
        pity: { ...this.save.pity },
        stats: { ...this.save.stats },
        quests: {
          daily: { ...syncedQuests.daily, progress: { ...syncedQuests.daily.progress }, claimed: [...syncedQuests.daily.claimed] },
          weekly: { ...syncedQuests.weekly, progress: { ...syncedQuests.weekly.progress }, claimed: [...syncedQuests.weekly.claimed] },
          monthly: { ...syncedQuests.monthly, progress: { ...syncedQuests.monthly.progress }, claimed: [...syncedQuests.monthly.claimed] },
        },
        unlockedTitles: [...this.save.unlockedTitles],
        ownedBadges: [...this.save.ownedBadges],
      },
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.clearAsuraTimers();

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    if (this.scene.environment) {
      this.scene.environment.dispose();
      this.scene.environment = null;
    }
    this.composer?.dispose();
    this.textures.dispose();
    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
