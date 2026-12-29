import * as THREE from 'three';
import { KnifeSkin } from './gameData';

interface SkinTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture | null;
}

const skinTexCache = new Map<string, SkinTextureSet>();
let handleGripTex: { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } | null = null;
let fadeRingTex: THREE.CanvasTexture | null = null;

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTex(c: HTMLCanvasElement, isColor: boolean): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

export function getHandleGripTextures(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  if (handleGripTex) return handleGripTex;
  const size = 256;
  const [ac, actx] = makeCanvas(size);
  const [bc, bctx] = makeCanvas(size);

  // Deep jet-black tactical polymer recess matching realistic Karambit grip scales
  actx.fillStyle = '#07090d';
  actx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#181818';
  bctx.fillRect(0, 0, size, size);

  // Sharp raised diamond knurling pyramids with crisp specular bevel highlight
  const step = 12;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const shade = 22 + Math.floor(hash2d(x, y, 3) * 16);
      actx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 6})`;
      actx.beginPath();
      actx.moveTo(x + step * 0.5, y + 1);
      actx.lineTo(x + step - 1, y + step * 0.5);
      actx.lineTo(x + step * 0.5, y + step - 1);
      actx.lineTo(x + 1, y + step * 0.5);
      actx.closePath();
      actx.fill();

      actx.strokeStyle = 'rgba(180,200,225,0.22)';
      actx.lineWidth = 1;
      actx.beginPath();
      actx.moveTo(x + 1.5, y + step * 0.5);
      actx.lineTo(x + step * 0.5, y + 1.5);
      actx.lineTo(x + step - 1.5, y + step * 0.5);
      actx.stroke();

      bctx.fillStyle = '#f2f2f2';
      bctx.beginPath();
      bctx.moveTo(x + step * 0.5, y + 1.5);
      bctx.lineTo(x + step - 1.5, y + step * 0.5);
      bctx.lineTo(x + step * 0.5, y + step - 1.5);
      bctx.lineTo(x + 1.5, y + step * 0.5);
      bctx.closePath();
      bctx.fill();
    }
  }

  const map = new THREE.CanvasTexture(ac);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 3);

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  handleGripTex = { map, bumpMap };
  return handleGripTex;
}

export function getFadeRingTexture(): THREE.CanvasTexture {
  if (fadeRingTex) return fadeRingTex;
  const [c, ctx] = makeCanvas(256);
  const g = ctx.createLinearGradient(0, 0, 256, 256);
  g.addColorStop(0.0, '#047857');
  g.addColorStop(0.24, '#0284c7');
  g.addColorStop(0.46, '#7c3aed');
  g.addColorStop(0.68, '#db2777');
  g.addColorStop(0.86, '#d97706');
  g.addColorStop(1.0, '#10b981');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // Subtle metallic brushed grain
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(0, (i * 7) % 256, 256, 1);
  }
  fadeRingTex = finalizeTex(c, true);
  return fadeRingTex;
}

export function getSkinTextureSet(s: KnifeSkin): SkinTextureSet {
  const key = `${s.name}|${s.pattern}|${s.color}|${s.secondary}|${s.accent}`;
  const cached = skinTexCache.get(key);
  if (cached) return cached;

  const size = 256;
  const [ac, ctx] = makeCanvas(size);
  const [bc, bctx] = makeCanvas(size);
  let ec: HTMLCanvasElement | null = null;
  let ectx: CanvasRenderingContext2D | null = null;

  const ensureEmissive = () => {
    if (!ec) {
      [ec, ectx] = makeCanvas(size);
      ectx.fillStyle = '#000000';
      ectx.fillRect(0, 0, size, size);
    }
    return ectx!;
  };

  // Seed derived deterministically from skin name
  let seed = 1;
  for (let i = 0; i < s.name.length; i++) seed += s.name.charCodeAt(i) * (i + 3);

  // Neutral bump baseline
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Base metallic gradient
  const baseGrad = ctx.createLinearGradient(0, 0, size, size);
  baseGrad.addColorStop(0, s.secondary);
  baseGrad.addColorStop(0.55, s.color);
  baseGrad.addColorStop(1, s.secondary);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  switch (s.pattern) {
    case 'fade': {
      // Rich anodized rainbow Fade matching realistic titanium-coated karambit reference
      const g = ctx.createLinearGradient(0, 0, size, size * 0.85);
      if (s.name === 'Neon Vapor') {
        g.addColorStop(0.0, '#0f172a');
        g.addColorStop(0.28, '#06b6d4');
        g.addColorStop(0.62, '#a855f7');
        g.addColorStop(1.0, '#f472b6');
      } else {
        // High-saturation anodized titanium Rainbow Fade matching user's Karambit reference photo
        g.addColorStop(0.0, '#65a30d');
        g.addColorStop(0.14, '#ca8a04');
        g.addColorStop(0.32, '#e11d48');
        g.addColorStop(0.52, '#9333ea');
        g.addColorStop(0.72, '#2563eb');
        g.addColorStop(0.88, '#0891b2');
        g.addColorStop(1.0, '#059669');
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);

      // Subtle dark bevel vignette so rainbow hues pop like real heat-treated titanium
      const sheen = ctx.createRadialGradient(size * 0.38, size * 0.32, 16, size * 0.5, size * 0.5, size * 0.78);
      sheen.addColorStop(0, 'rgba(255,255,255,0.14)');
      sheen.addColorStop(0.6, 'rgba(255,255,255,0.0)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.34)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, size, size);

      // Fine satin grind lines across the bevel
      for (let y = 0; y < size; y += 2) {
        ctx.fillStyle = y % 4 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, y, size, 1);
        bctx.fillStyle = y % 4 === 0 ? '#949494' : '#6c6c6c';
        bctx.fillRect(0, y, size, 1);
      }
      break;
    }

    case 'venom':
    case 'biohazard': {
      // Dark acid-etched obsidian-emerald steel with high-contrast glowing toxic venom veins & wet pooling edge
      const bg = ctx.createLinearGradient(0, 0, 0, size);
      bg.addColorStop(0, '#030d07');
      bg.addColorStop(0.45, '#072713');
      bg.addColorStop(0.8, '#0f5126');
      bg.addColorStop(1, '#3f6212');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);

      const em = ensureEmissive();
      // Acid-etched pitting & dark metallic swirl
      for (let i = 0; i < 65; i++) {
        const px = hash2d(i, 1, seed) * size;
        const py = hash2d(i, 2, seed) * size;
        const rad = 6 + hash2d(i, 3, seed) * 24;
        const pg = ctx.createRadialGradient(px, py, 1, px, py, rad);
        pg.addColorStop(0, 'rgba(2, 12, 5, 0.72)');
        pg.addColorStop(1, 'rgba(2, 12, 5, 0)');
        ctx.fillStyle = pg;
        ctx.fillRect(px - rad, py - rad, rad * 2, rad * 2);
      }

      // Vivid branching poison veins (kept rich lime-emerald so they never blow out to white)
      ctx.lineCap = 'round';
      em.lineCap = 'round';
      for (let v = 0; v < 16; v++) {
        let vx = hash2d(v, 4, seed) * size;
        let vy = 0;
        ctx.strokeStyle = v % 3 === 0 ? '#84cc16' : '#22c55e';
        ctx.lineWidth = 2.5 + hash2d(v, 5, seed) * 4;
        em.strokeStyle = v % 3 === 0 ? '#65a30d' : '#16a34a';
        em.lineWidth = ctx.lineWidth + 1.2;
        bctx.strokeStyle = '#e0e0e0';
        bctx.lineWidth = ctx.lineWidth + 1;

        ctx.beginPath();
        em.beginPath();
        bctx.beginPath();
        ctx.moveTo(vx, vy);
        em.moveTo(vx, vy);
        bctx.moveTo(vx, vy);
        for (let step = 0; step < 8; step++) {
          vx += (hash2d(v, step + 10, seed) - 0.5) * 34;
          vy += size / 7.5;
          ctx.lineTo(vx, vy);
          em.lineTo(vx, vy);
          bctx.lineTo(vx, vy);
        }
        ctx.stroke();
        em.stroke();
        bctx.stroke();
      }

      // Heavy wet venom coating pooling along the cutting edges
      const poolGrad = ctx.createLinearGradient(0, size * 0.58, 0, size);
      poolGrad.addColorStop(0, 'rgba(74, 222, 128, 0)');
      poolGrad.addColorStop(0.55, 'rgba(101, 163, 13, 0.85)');
      poolGrad.addColorStop(1, '#84cc16');
      ctx.fillStyle = poolGrad;
      ctx.fillRect(0, size * 0.56, size, size * 0.44);

      em.fillStyle = poolGrad;
      em.fillRect(0, size * 0.62, size, size * 0.38);

      // Glossy poison bubbles
      for (let b = 0; b < 28; b++) {
        const bx = hash2d(b, 30, seed) * size;
        const by = size * 0.25 + hash2d(b, 31, seed) * size * 0.72;
        const br = 2.5 + hash2d(b, 32, seed) * 6.5;
        ctx.fillStyle = 'rgba(190, 242, 100, 0.78)';
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.arc(bx - br * 0.3, by - br * 0.3, br * 0.3, 0, Math.PI * 2);
        ctx.fill();

        em.fillStyle = '#bef264';
        em.beginPath();
        em.arc(bx, by, br * 0.85, 0, Math.PI * 2);
        em.fill();
        bctx.fillStyle = '#f5f5f5';
        bctx.beginPath();
        bctx.arc(bx, by, br, 0, Math.PI * 2);
        bctx.fill();
      }

      if (s.pattern === 'biohazard') {
        // Dark hazard warning stripes along spine
        ctx.fillStyle = 'rgba(15, 23, 6, 0.85)';
        for (let sx = -size; sx < size * 2; sx += 36) {
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx + 16, 0);
          ctx.lineTo(sx - 18, 56);
          ctx.lineTo(sx - 34, 56);
          ctx.closePath();
          ctx.fill();
        }
      }
      break;
    }

    case 'damascus': {
      ctx.fillStyle = s.secondary;
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y += 3) {
        for (let x = 0; x < size; x += 3) {
          const v = Math.sin(x * 0.045 + Math.sin(y * 0.065) * 2.6 + seed) * Math.cos(y * 0.04 + Math.sin(x * 0.05) * 2.1);
          const norm = (v + 1) * 0.5;
          if (norm > 0.58) {
            ctx.fillStyle = s.accent;
            ctx.globalAlpha = 0.6;
            ctx.fillRect(x, y, 3, 3);
            bctx.fillStyle = '#b4b4b4';
            bctx.fillRect(x, y, 3, 3);
          } else if (norm > 0.35) {
            ctx.fillStyle = s.color;
            ctx.globalAlpha = 0.85;
            ctx.fillRect(x, y, 3, 3);
          }
        }
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'marble': {
      const m = ctx.createLinearGradient(0, 0, size, size);
      m.addColorStop(0, s.secondary);
      m.addColorStop(0.5, s.color);
      m.addColorStop(1, s.accent);
      ctx.fillStyle = m;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 42; i++) {
        const x = hash2d(i, 1, seed) * size;
        const y = hash2d(i, 2, seed) * size;
        const r = 18 + hash2d(i, 3, seed) * 52;
        const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
        const col = i % 3 === 0 ? s.accent : i % 3 === 1 ? s.secondary : s.color;
        rg.addColorStop(0, col);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = rg;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'casehardened': {
      for (let i = 0; i < 55; i++) {
        const x = hash2d(i, 1, seed) * size;
        const y = hash2d(i, 2, seed) * size;
        const r = 14 + hash2d(i, 3, seed) * 38;
        const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
        const palette = [s.color, s.secondary, s.accent, '#f8fafc'];
        rg.addColorStop(0, palette[i % palette.length]);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.58;
        ctx.fillStyle = rg;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'web': {
      const wg = ctx.createRadialGradient(size * 0.5, size * 0.5, 10, size * 0.5, size * 0.5, size * 0.72);
      wg.addColorStop(0, s.color);
      wg.addColorStop(1, s.secondary);
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, size, size);

      ctx.strokeStyle = '#09090b';
      bctx.strokeStyle = '#383838';
      ctx.lineWidth = 2.6;
      bctx.lineWidth = 3;
      const centers = [
        [size * 0.36, size * 0.45],
        [size * 0.74, size * 0.62],
      ];
      for (const [cx, cy] of centers) {
        for (let a = 0; a < 9; a++) {
          const ang = (a / 9) * Math.PI * 2 + seed * 0.1;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(ang) * size, cy + Math.sin(ang) * size);
          ctx.stroke();
          bctx.beginPath();
          bctx.moveTo(cx, cy);
          bctx.lineTo(cx + Math.cos(ang) * size, cy + Math.sin(ang) * size);
          bctx.stroke();
        }
        for (let ring = 22; ring < size * 0.75; ring += 26) {
          ctx.beginPath();
          for (let a = 0; a <= 9; a++) {
            const ang = (a / 9) * Math.PI * 2 + seed * 0.1;
            const px = cx + Math.cos(ang) * ring;
            const py = cy + Math.sin(ang) * ring;
            if (a === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }
      break;
    }

    case 'tiger': {
      const tg = ctx.createLinearGradient(0, 0, size, size);
      tg.addColorStop(0, s.accent);
      tg.addColorStop(0.5, s.color);
      tg.addColorStop(1, s.secondary);
      ctx.fillStyle = tg;
      ctx.fillRect(0, 0, size, size);

      for (let i = 0; i < 12; i++) {
        const y0 = (i / 11) * size;
        ctx.fillStyle = s.secondary;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(0, y0);
        ctx.quadraticCurveTo(size * 0.35, y0 + (hash2d(i, 1, seed) - 0.5) * 42, size, y0 + 18);
        ctx.lineTo(size, y0 + 30);
        ctx.quadraticCurveTo(size * 0.5, y0 + 8, 0, y0 + 14);
        ctx.closePath();
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'carbon': {
      const cell = 16;
      for (let y = 0; y < size; y += cell) {
        for (let x = 0; x < size; x += cell) {
          const even = ((x / cell) + (y / cell)) % 2 === 0;
          ctx.fillStyle = even ? '#2d3138' : '#121418';
          ctx.fillRect(x, y, cell, cell);
          ctx.fillStyle = even ? 'rgba(255,255,255,0.08)' : s.accent;
          ctx.globalAlpha = even ? 0.65 : 0.14;
          ctx.fillRect(x + 2, y + 2, cell - 4, cell * 0.35);
          bctx.fillStyle = even ? '#c8c8c8' : '#4a4a4a';
          bctx.fillRect(x, y, cell, cell);
        }
      }
      ctx.globalAlpha = 1;
      break;
    }

    case 'magma': {
      ctx.fillStyle = '#181110';
      ctx.fillRect(0, 0, size, size);
      const em = ensureEmissive();
      for (let i = 0; i < 20; i++) {
        let vx = hash2d(i, 1, seed) * size;
        let vy = hash2d(i, 2, seed) * size;
        ctx.strokeStyle = i % 2 === 0 ? s.accent : '#f97316';
        ctx.lineWidth = 3 + hash2d(i, 3, seed) * 5;
        em.strokeStyle = ctx.strokeStyle;
        em.lineWidth = ctx.lineWidth + 2;
        bctx.strokeStyle = '#1e1e1e';
        bctx.lineWidth = ctx.lineWidth;
        ctx.beginPath();
        em.beginPath();
        bctx.beginPath();
        ctx.moveTo(vx, vy);
        em.moveTo(vx, vy);
        bctx.moveTo(vx, vy);
        for (let k = 0; k < 5; k++) {
          vx += (hash2d(i, k + 7, seed) - 0.5) * 60;
          vy += (hash2d(i, k + 17, seed) - 0.5) * 60;
          ctx.lineTo(vx, vy);
          em.lineTo(vx, vy);
          bctx.lineTo(vx, vy);
        }
        ctx.stroke();
        em.stroke();
        bctx.stroke();
      }
      break;
    }

    case 'frost': {
      const fg = ctx.createLinearGradient(0, 0, size, size);
      fg.addColorStop(0, s.secondary);
      fg.addColorStop(0.5, s.color);
      fg.addColorStop(1, s.accent);
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, size, size);
      const em = ensureEmissive();
      for (let i = 0; i < 24; i++) {
        const cx = hash2d(i, 1, seed) * size;
        const cy = hash2d(i, 2, seed) * size;
        const r = 18 + hash2d(i, 3, seed) * 38;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(12,45,72,0.26)';
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r * 0.6, cy);
        ctx.lineTo(cx, cy + r * 0.8);
        ctx.lineTo(cx - r * 0.6, cy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(224,242,254,0.65)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        em.strokeStyle = s.accent;
        em.lineWidth = 1;
        em.stroke();
      }
      break;
    }

    case 'cosmic':
    case 'aurora': {
      const cg = ctx.createLinearGradient(0, 0, size, size);
      cg.addColorStop(0, s.secondary);
      cg.addColorStop(0.45, s.color);
      cg.addColorStop(0.75, s.accent);
      cg.addColorStop(1, s.secondary);
      ctx.fillStyle = cg;
      ctx.fillRect(0, 0, size, size);
      const em = ensureEmissive();
      for (let i = 0; i < 12; i++) {
        const rx = hash2d(i, 1, seed) * size;
        const ry = hash2d(i, 2, seed) * size;
        const rr = 35 + hash2d(i, 3, seed) * 65;
        const rg = ctx.createRadialGradient(rx, ry, 2, rx, ry, rr);
        rg.addColorStop(0, s.accent);
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = rg;
        ctx.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
        em.globalAlpha = 0.45;
        em.fillStyle = rg;
        em.fillRect(rx - rr, ry - rr, rr * 2, rr * 2);
      }
      ctx.globalAlpha = 1;
      em.globalAlpha = 1;
      // Crisp twinkling starfield
      for (let st = 0; st < 85; st++) {
        const sx = hash2d(st, 12, seed) * size;
        const sy = hash2d(st, 13, seed) * size;
        const sr = 0.8 + hash2d(st, 14, seed) * 2.2;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
        em.fillStyle = st % 4 === 0 ? s.accent : '#ffffff';
        em.beginPath();
        em.arc(sx, sy, sr * 1.1, 0, Math.PI * 2);
        em.fill();
      }
      break;
    }

    case 'lightning': {
      ctx.fillStyle = s.secondary;
      ctx.fillRect(0, 0, size, size);
      const em = ensureEmissive();
      for (let b = 0; b < 8; b++) {
        let lx = hash2d(b, 1, seed) * size;
        let ly = 0;
        ctx.strokeStyle = s.color;
        ctx.lineWidth = 4;
        em.strokeStyle = s.accent;
        em.lineWidth = 3;
        ctx.beginPath();
        em.beginPath();
        ctx.moveTo(lx, ly);
        em.moveTo(lx, ly);
        for (let k = 0; k < 8; k++) {
          lx += (hash2d(b, k + 9, seed) - 0.5) * 48;
          ly += size / 7;
          ctx.lineTo(lx, ly);
          em.lineTo(lx, ly);
        }
        ctx.stroke();
        em.stroke();
      }
      break;
    }

    case 'circuit': {
      ctx.fillStyle = s.secondary;
      ctx.fillRect(0, 0, size, size);
      const em = ensureEmissive();
      ctx.strokeStyle = s.accent;
      em.strokeStyle = s.accent;
      ctx.lineWidth = 2.5;
      em.lineWidth = 2;
      for (let i = 0; i < 20; i++) {
        const sx = Math.floor(hash2d(i, 1, seed) * 8) * 32 + 16;
        const sy = Math.floor(hash2d(i, 2, seed) * 8) * 32 + 16;
        const ex = sx + (Math.floor(hash2d(i, 3, seed) * 5) - 2) * 32;
        const ey = sy + (Math.floor(hash2d(i, 4, seed) * 5) - 2) * 32;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        em.beginPath();
        em.moveTo(sx, sy);
        em.lineTo(ex, sy);
        em.lineTo(ex, ey);
        em.stroke();
        ctx.fillStyle = s.accent;
        ctx.beginPath();
        ctx.arc(ex, ey, 4, 0, Math.PI * 2);
        ctx.fill();
        em.fillStyle = s.accent;
        em.beginPath();
        em.arc(ex, ey, 4, 0, Math.PI * 2);
        em.fill();
      }
      break;
    }

    case 'sakura': {
      const sg = ctx.createLinearGradient(0, 0, size, size);
      sg.addColorStop(0, s.secondary);
      sg.addColorStop(1, '#1c1018');
      ctx.fillStyle = sg;
      ctx.fillRect(0, 0, size, size);
      // Dark branch silhouette
      ctx.strokeStyle = '#1f1215';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(0, size * 0.8);
      ctx.quadraticCurveTo(size * 0.4, size * 0.45, size, size * 0.25);
      ctx.stroke();
      for (let i = 0; i < 28; i++) {
        const px = hash2d(i, 1, seed) * size;
        const py = hash2d(i, 2, seed) * size;
        const r = 6 + hash2d(i, 3, seed) * 9;
        ctx.fillStyle = i % 2 === 0 ? s.color : s.accent;
        ctx.beginPath();
        ctx.ellipse(px, py, r, r * 0.55, hash2d(i, 4, seed) * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'scales': {
      ctx.fillStyle = s.secondary;
      ctx.fillRect(0, 0, size, size);
      const r = 18;
      for (let row = -1; row < size / 14 + 2; row++) {
        for (let col = -1; col < size / 24 + 2; col++) {
          const cx = col * 24 + (row % 2) * 12;
          const cy = row * 14;
          const sg = ctx.createRadialGradient(cx, cy - 4, 2, cx, cy, r);
          sg.addColorStop(0, s.accent);
          sg.addColorStop(0.55, s.color);
          sg.addColorStop(1, s.secondary);
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.45)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          bctx.fillStyle = '#cfcfcf';
          bctx.beginPath();
          bctx.arc(cx, cy, r * 0.65, 0, Math.PI * 2);
          bctx.fill();
        }
      }
      break;
    }

    case 'goldfiligree': {
      ctx.fillStyle = s.secondary;
      ctx.fillRect(0, 0, size, size);
      ctx.strokeStyle = s.color;
      bctx.strokeStyle = '#efefef';
      ctx.lineWidth = 4;
      bctx.lineWidth = 4;
      for (let i = 0; i < 12; i++) {
        const y = i * 24;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(size * 0.3, y - 16, size * 0.7, y + 16, size, y);
        ctx.stroke();
        bctx.beginPath();
        bctx.moveTo(0, y);
        bctx.bezierCurveTo(size * 0.3, y - 16, size * 0.7, y + 16, size, y);
        bctx.stroke();
      }
      ctx.fillStyle = s.accent;
      for (let i = 0; i < 20; i++) {
        const cx = hash2d(i, 5, seed) * size;
        const cy = hash2d(i, 6, seed) * size;
        ctx.beginPath();
        ctx.arc(cx, cy, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'digital': {
      const cell = 16;
      const palette = [s.secondary, s.color, s.accent];
      for (let y = 0; y < size; y += cell) {
        for (let x = 0; x < size; x += cell) {
          const pick = Math.floor(hash2d(x, y, seed) * palette.length);
          ctx.fillStyle = palette[pick];
          ctx.fillRect(x, y, cell, cell);
        }
      }
      break;
    }

    case 'camo': {
      const palette = [s.secondary, s.color, s.accent, '#1c1f1a'];
      ctx.fillStyle = s.color;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 38; i++) {
        const cx = hash2d(i, 1, seed) * size;
        const cy = hash2d(i, 2, seed) * size;
        const rx = 16 + hash2d(i, 3, seed) * 44;
        const ry = 10 + hash2d(i, 4, seed) * 28;
        ctx.fillStyle = palette[i % palette.length];
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, hash2d(i, 5, seed) * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'prismatic': {
      const pg = ctx.createLinearGradient(0, 0, size, size);
      pg.addColorStop(0.0, s.secondary);
      pg.addColorStop(0.32, s.color);
      pg.addColorStop(0.65, s.accent);
      pg.addColorStop(1.0, '#22d3ee');
      ctx.fillStyle = pg;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 18; i++) {
        const cx = hash2d(i, 1, seed) * size;
        const cy = hash2d(i, 2, seed) * size;
        const r = 24 + hash2d(i, 3, seed) * 48;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.18)';
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r, cy + r * 0.6);
        ctx.lineTo(cx - r * 0.8, cy + r * 0.4);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }

    case 'bloodmoon': {
      const bg = ctx.createRadialGradient(size * 0.6, size * 0.38, 10, size * 0.5, size * 0.5, size * 0.72);
      bg.addColorStop(0, s.accent);
      bg.addColorStop(0.35, s.color);
      bg.addColorStop(1, s.secondary);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
      const em = ensureEmissive();
      em.fillStyle = s.color;
      em.beginPath();
      em.arc(size * 0.6, size * 0.38, 42, 0, Math.PI * 2);
      em.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 12; i++) {
        ctx.beginPath();
        ctx.moveTo(hash2d(i, 1, seed) * size, 0);
        ctx.lineTo(hash2d(i, 2, seed) * size, size);
        ctx.stroke();
      }
      break;
    }

    case 'obsidian': {
      const og = ctx.createLinearGradient(0, 0, size, size);
      og.addColorStop(0, '#09090d');
      og.addColorStop(0.5, s.color);
      og.addColorStop(1, '#09090d');
      ctx.fillStyle = og;
      ctx.fillRect(0, 0, size, size);
      const em = ensureEmissive();
      for (let i = 0; i < 10; i++) {
        const x1 = hash2d(i, 1, seed) * size;
        const y1 = hash2d(i, 2, seed) * size;
        const x2 = x1 + (hash2d(i, 3, seed) - 0.5) * 90;
        const y2 = y1 + (hash2d(i, 4, seed) - 0.5) * 90;
        ctx.strokeStyle = s.accent;
        em.strokeStyle = s.accent;
        ctx.lineWidth = 2.5;
        em.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        em.beginPath();
        em.moveTo(x1, y1);
        em.lineTo(x2, y2);
        em.stroke();
      }
      break;
    }

    case 'brushed':
    default: {
      for (let y = 0; y < size; y += 2) {
        const alpha = 0.04 + hash2d(y, 1, seed) * 0.1;
        ctx.fillStyle = y % 4 === 0 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
        ctx.fillRect(0, y, size, 1);
        bctx.fillStyle = y % 4 === 0 ? '#969696' : '#6c6c6c';
        bctx.fillRect(0, y, size, 1);
      }
      // Subtle diagonal specular glint
      const glint = ctx.createLinearGradient(0, 0, size, size);
      glint.addColorStop(0.35, 'rgba(255,255,255,0)');
      glint.addColorStop(0.5, 'rgba(255,255,255,0.22)');
      glint.addColorStop(0.65, 'rgba(255,255,255,0)');
      ctx.fillStyle = glint;
      ctx.fillRect(0, 0, size, size);
      break;
    }
  }

  const out: SkinTextureSet = {
    map: finalizeTex(ac, true),
    bumpMap: finalizeTex(bc, false),
    emissiveMap: ec ? finalizeTex(ec, true) : null,
  };
  skinTexCache.set(key, out);
  return out;
}
