import type { AbilityId } from '../game/gameData';

export interface SkillCutscenePayload {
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
}

interface SkillCutsceneOverlayProps {
  cutscene: SkillCutscenePayload | null;
}

const SPEED_LINE_SKILLS = new Set<AbilityId>([
  'blink',
  'cosmic',
  'asura',
  'frost',
  'windwalk',
  'overdrive',
  'phantom',
  'chrono_slow',
  'celestial',
  'eclipse',
]);

const LIGHTNING_SKILLS = new Set<AbilityId>(['thunder', 'chain', 'overdrive', 'turret_overcharge']);
const SLASH_SKILLS = new Set<AbilityId>(['asura', 'crimson_scythe', 'berserk', 'eclipse', 'bloodlust']);
const NOVA_RING_SKILLS = new Set<AbilityId>([
  'cosmic',
  'vortex',
  'void_rift',
  'celestial',
  'shockwave',
  'meteor',
  'chrono_slow',
]);
const CLOUD_SKILLS = new Set<AbilityId>(['poison', 'dragon_breath', 'phoenix', 'meteor']);
const SHARD_SKILLS = new Set<AbilityId>(['frost', 'ironwall', 'ricochet', 'magnet']);
const CROSS_SKILLS = new Set<AbilityId>(['heal', 'phoenix']);

export function SkillCutsceneOverlay({ cutscene }: SkillCutsceneOverlayProps) {
  if (!cutscene) return null;

  const p = Math.max(0, Math.min(1, cutscene.progress));
  const alpha = p < 0.14 ? p / 0.14 : p > 0.78 ? Math.max(0, (1 - p) / 0.22) : 1;
  const scale = p < 0.18 ? 1.35 - (p / 0.18) * 0.35 : 1 + (p - 0.18) * 0.08;
  const slashX = -120 + p * 280;
  const isUltimate =
    cutscene.id === 'asura' ||
    cutscene.id === 'cosmic' ||
    cutscene.id === 'void_rift' ||
    cutscene.id === 'celestial' ||
    cutscene.id === 'eclipse' ||
    cutscene.id === 'meteor';
  const barHeight = Math.round(alpha * (isUltimate ? 68 : 34));

  const isMajor =
    isUltimate ||
    cutscene.id === 'thunder' ||
    cutscene.id === 'poison' ||
    cutscene.id === 'frost' ||
    cutscene.id === 'heal' ||
    cutscene.id === 'phoenix' ||
    cutscene.id === 'chrono_slow' ||
    cutscene.id === 'crimson_scythe' ||
    cutscene.id === 'dragon_breath';

  const isDemonAsura = cutscene.id === 'asura' && (cutscene.evolutionTier ?? 0) >= 1;

  return (
    <div
      className="fixed inset-0 z-25 pointer-events-none overflow-hidden"
      data-testid="skill-cutscene-overlay"
      data-skill-id={cutscene.id}
      style={{ opacity: alpha }}
    >
      {/* Dynamic tinted energy wash / vignette */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 50%, transparent 28%, ${cutscene.color}44 74%, ${cutscene.color}99 100%)`,
        }}
      />

      {/* Impact flash frame on activation */}
      {p < 0.16 && (
        <div
          className="absolute inset-0"
          style={{
            backgroundColor: cutscene.accent,
            opacity: (1 - p / 0.16) * 0.42,
          }}
        />
      )}

      {/* Cinema letterbox bars */}
      {isMajor && (
        <>
          <div
            className="absolute top-0 inset-x-0 bg-slate-950/90 border-b"
            style={{ height: barHeight, borderColor: `${cutscene.accent}66` }}
          />
          <div
            className="absolute bottom-0 inset-x-0 bg-slate-950/90 border-t"
            style={{ height: barHeight, borderColor: `${cutscene.accent}66` }}
          />
        </>
      )}

      {/* Skill-specific SVG VFX layers */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 1200 720"
        preserveAspectRatio="none"
      >
        {/* Radial anime speed / warp lines */}
        {SPEED_LINE_SKILLS.has(cutscene.id) &&
          Array.from({ length: 18 }).map((_, i) => {
            const ang = (i / 18) * Math.PI * 2 + p * 0.15;
            const r1 = cutscene.id === 'blink' || cutscene.id === 'phantom' ? 180 : 280 - p * 40;
            const r2 = 760;
            const x1 = 600 + Math.cos(ang) * r1;
            const y1 = 360 + Math.sin(ang) * r1 * 0.65;
            const x2 = 600 + Math.cos(ang) * r2;
            const y2 = 360 + Math.sin(ang) * r2 * 0.65;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={i % 2 === 0 ? cutscene.accent : cutscene.color}
                strokeWidth={i % 3 === 0 ? 4 : 2}
                strokeOpacity={0.55}
              />
            );
          })}

        {/* Jagged lightning bolts */}
        {LIGHTNING_SKILLS.has(cutscene.id) && (
          <g stroke={cutscene.accent} strokeWidth="6" fill="none" strokeLinecap="round">
            <polyline
              points={`190,0 145,140 215,175 130,360 195,390 110,720`}
              strokeOpacity={0.85}
            />
            <polyline
              points={`1010,0 1055,150 980,210 1060,390 995,430 1090,720`}
              strokeOpacity={0.85}
            />
            <polyline
              points={`600,0 565,110 625,135 585,260`}
              stroke="#ffffff"
              strokeWidth="4"
              strokeOpacity={0.9}
            />
          </g>
        )}

        {/* Sweeping blade slash + Demon Time-Stop clockwork rings */}
        {SLASH_SKILLS.has(cutscene.id) && (
          <g>
            <polygon
              points={`${slashX * 8 - 180},620 ${slashX * 10 + 180},120 ${slashX * 10 + 210},148 ${slashX * 8 - 140},648`}
              fill={cutscene.accent}
              fillOpacity={0.82}
            />
            <circle
              cx="600"
              cy="360"
              r={120 + p * 180}
              fill="none"
              stroke={cutscene.color}
              strokeWidth="5"
              strokeDasharray="24 14"
              strokeOpacity={0.75}
            />
            {isDemonAsura && (
              <>
                <circle
                  cx="600"
                  cy="360"
                  r={240 - p * 45}
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="4"
                  strokeDasharray="10 16"
                  strokeOpacity={0.85}
                />
                <circle
                  cx="600"
                  cy="360"
                  r={310}
                  fill="none"
                  stroke="#ef4444"
                  strokeWidth="3"
                  strokeOpacity={0.55}
                />
              </>
            )}
          </g>
        )}

        {/* Expanding supernova / gravity / shockwave rings */}
        {NOVA_RING_SKILLS.has(cutscene.id) && (
          <g fill="none">
            {[0, 1, 2].map((ring) => {
              const rad = Math.max(20, ((p + ring * 0.25) % 1) * 520);
              return (
                <circle
                  key={ring}
                  cx="600"
                  cy="360"
                  r={rad}
                  stroke={ring % 2 === 0 ? cutscene.accent : cutscene.color}
                  strokeWidth={6 - ring}
                  strokeOpacity={Math.max(0, 1 - rad / 540) * 0.8}
                />
              );
            })}
          </g>
        )}

        {/* Dripping toxic / flame / magma tendrils along top */}
        {CLOUD_SKILLS.has(cutscene.id) && (
          <g fill={cutscene.color} fillOpacity={0.82}>
            {[60, 180, 310, 440, 580, 720, 860, 1000, 1130].map((tx, idx) => {
              const dropLen = 65 + (idx % 3) * 42 + p * (48 + (idx % 2) * 35);
              return (
                <g key={tx}>
                  <rect x={tx - 10} y={0} width={20} height={dropLen} rx={10} />
                  <circle cx={tx} cy={dropLen + 14} r={10 + (idx % 2) * 4} fill={cutscene.accent} />
                </g>
              );
            })}
          </g>
        )}

        {/* Corner crystal / metallic barrier shards */}
        {SHARD_SKILLS.has(cutscene.id) && (
          <g fill={cutscene.accent} fillOpacity={0.48} stroke="#ffffff" strokeWidth="2">
            <polygon points="0,0 240,60 110,175" />
            <polygon points="1200,0 960,60 1090,175" />
            <polygon points="0,720 220,660 110,545" />
            <polygon points="1200,720 980,660 1090,545" />
          </g>
        )}

        {/* Vital / Rebirth cross pulse */}
        {CROSS_SKILLS.has(cutscene.id) && (
          <g transform={`translate(600, 360) scale(${0.7 + p * 0.85})`} opacity={0.42}>
            <rect x="-26" y="-110" width="52" height="220" rx="14" fill={cutscene.accent} />
            <rect x="-110" y="-26" width="220" height="52" rx="14" fill={cutscene.accent} />
          </g>
        )}
      </svg>

      {/* Center dynamic title slash card */}
      <div className="absolute inset-0 flex flex-col items-center justify-center px-4">
        <div
          className="relative px-8 py-4 text-center"
          style={{
            transform: `scale(${scale}) skewX(-8deg)`,
          }}
        >
          {/* Glowing horizontal accent slash behind title */}
          <div
            className="absolute inset-0 rounded-xl opacity-85 border-y-2"
            style={{
              background: `linear-gradient(90deg, transparent 0%, rgba(2,6,23,0.88) 18%, rgba(2,6,23,0.88) 82%, transparent 100%)`,
              borderColor: cutscene.accent,
              boxShadow: `0 0 42px ${cutscene.color}aa`,
            }}
          />
          <div className="relative z-10">
            {(cutscene.evolutionTier ?? 0) > 0 && (
              <div className="inline-block px-2.5 py-0.5 mb-1 rounded bg-amber-500/25 border border-amber-300/70 text-[10px] font-bold uppercase tracking-[0.22em] text-amber-200 font-mono-num">
                {cutscene.evolutionLabel ?? `EVOLVED TIER ${cutscene.evolutionTier}`}
              </div>
            )}
            <div
              className="text-xs sm:text-sm font-bold tracking-[0.28em] uppercase font-mono-num"
              style={{ color: cutscene.accent }}
            >
              {cutscene.isPreview ? 'SKILL PREVIEW · ' : ''}
              {cutscene.subtitle}
            </div>
            <div
              className="font-display text-4xl sm:text-6xl font-bold tracking-wider text-white leading-none mt-1"
              style={{
                textShadow: `0 0 24px ${cutscene.color}, 0 4px 12px rgba(0,0,0,0.9)`,
              }}
            >
              {cutscene.name}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
