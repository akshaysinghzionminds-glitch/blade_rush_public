import * as THREE from 'three';
import { CharacterDef, KnifeSkin, KnifeType } from './gameData';
import { getFadeRingTexture, getHandleGripTextures, getSkinTextureSet } from './knifeTextures';

export const STUD = 0.36;
const THROW_TIME = 0.35;

const boxGeoCache = new Map<string, THREE.BoxGeometry>();
const matCache = new Map<string, THREE.MeshStandardMaterial>();
const handleMat = new THREE.MeshStandardMaterial({
  color: '#2c1d13',
  roughness: 0.85,
  metalness: 0.05,
});
const bolsterMat = new THREE.MeshStandardMaterial({
  color: '#475569',
  roughness: 0.35,
  metalness: 0.85,
});

function getBoxGeo(w: number, h: number, d: number): THREE.BoxGeometry {
  const key = `${w.toFixed(3)}_${h.toFixed(3)}_${d.toFixed(3)}`;
  let g = boxGeoCache.get(key);
  if (!g) {
    g = new THREE.BoxGeometry(w * STUD, h * STUD, d * STUD);
    boxGeoCache.set(key, g);
  }
  return g;
}

function getRigMat(color: string, glowColor = '#000000', energy = 0, roughness = 0.82, metalness = 0.05): THREE.MeshStandardMaterial {
  const key = `${color}|${glowColor}|${energy.toFixed(2)}|${roughness.toFixed(2)}|${metalness.toFixed(2)}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
    });
    if (energy > 0) {
      m.emissive = new THREE.Color(glowColor);
      m.emissiveIntensity = energy;
    }
    matCache.set(key, m);
  }
  return m;
}

export class RobloxRig3D {
  public readonly root = new THREE.Group();
  private legL: THREE.Group | null = null;
  private legR: THREE.Group | null = null;
  private armL: THREE.Group | null = null;
  private armR: THREE.Group | null = null;
  private armorGroup: THREE.Group | null = null;
  private heldKnife: THREE.Group | null = null;
  private shadowMesh: THREE.Mesh | null = null;
  private animTime = 0;
  private swing = 0;
  private readonly shadowTex: THREE.Texture | null;

  constructor(shadowTex: THREE.Texture | null = null) {
    this.shadowTex = shadowTex;
  }

  public build(d: CharacterDef): void {
    while (this.root.children.length > 0) {
      this.root.remove(this.root.children[0]);
    }
    this.armorGroup = null;
    this.heldKnife = null;

    if (this.shadowTex) {
      const sm = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 1.5),
        new THREE.MeshBasicMaterial({
          map: this.shadowTex,
          transparent: true,
          depthWrite: false,
          opacity: 0.48,
        })
      );
      sm.rotation.x = -Math.PI / 2;
      sm.position.y = 0.025;
      this.root.add(sm);
      this.shadowMesh = sm;
    }

    const skinMat = getRigMat(d.skin, d.glowColor, d.glow * 0.45, 0.58, 0.04);
    const shirtMat = getRigMat(d.shirt, d.glowColor, d.glow * 0.35, 0.72, 0.06);
    const pantsMat = getRigMat(d.pants, d.glowColor, d.glow * 0.25, 0.78, 0.05);
    const beltMat = getRigMat('#1e293b', '#000000', 0, 0.55, 0.25);

    this.legL = this.pivot(-0.5, 2, 0);
    this.legR = this.pivot(0.5, 2, 0);
    this.box(0.96, 1.98, 0.96, 0, -1, 0, pantsMat, this.legL);
    this.box(0.96, 1.98, 0.96, 0, -1, 0, pantsMat, this.legR);
    // Classic Roblox shoe cuff accent
    this.box(1.0, 0.38, 1.04, 0, -1.82, -0.03, beltMat, this.legL);
    this.box(1.0, 0.38, 1.04, 0, -1.82, -0.03, beltMat, this.legR);

    this.armL = this.pivot(-1.5, 4, 0);
    this.armR = this.pivot(1.5, 4, 0);
    this.box(0.94, 1.96, 0.94, 0, -1, 0, skinMat, this.armL);
    this.box(0.94, 1.96, 0.94, 0, -1, 0, skinMat, this.armR);
    // Shirt sleeves for crisp Roblox blocky silhouette
    this.box(1.0, 0.95, 1.0, 0, -0.46, 0, shirtMat, this.armL);
    this.box(1.0, 0.95, 1.0, 0, -0.46, 0, shirtMat, this.armR);

    // Classic 2x2x1 Roblox torso + belt waist trim
    this.box(2, 2, 1, 0, 3, 0, shirtMat, this.root);
    this.box(2.04, 0.22, 1.04, 0, 2.08, 0, beltMat, this.root);
    // Neck cylinder peg
    const neck = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 * STUD, 0.26 * STUD, 0.22 * STUD, 10),
      skinMat
    );
    neck.position.set(0, 4.05 * STUD, 0);
    this.root.add(neck);

    // Classic iconic rounded Roblox cylindrical head
    const head = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58 * STUD, 0.58 * STUD, 1.12 * STUD, 18),
      skinMat
    );
    head.position.set(0, 4.62 * STUD, 0);
    head.castShadow = true;
    head.receiveShadow = true;
    this.root.add(head);

    this.buildFace(d);
    this.buildAccessory(d);
    this.buildUniqueOutfit(d.name, d);
  }

  private buildFace(d: CharacterDef): void {
    const glowing = d.face !== 'eyes';
    const fm = getRigMat(d.faceColor, d.faceColor, glowing ? 1.6 : 0, glowing ? 0.2 : 0.45, 0.1);
    if (d.face === 'visor') {
      this.box(0.95, 0.24, 0.1, 0, 4.68, -0.56, fm, this.root);
      return;
    }
    if (d.face === 'glow_eyes') {
      this.box(0.22, 0.16, 0.08, -0.22, 4.7, -0.56, fm, this.root);
      this.box(0.22, 0.16, 0.08, 0.22, 4.7, -0.56, fm, this.root);
      return;
    }
    // Classic Roblox eyes + friendly smile curve
    this.box(0.15, 0.24, 0.08, -0.22, 4.7, -0.56, fm, this.root);
    this.box(0.15, 0.24, 0.08, 0.22, 4.7, -0.56, fm, this.root);
    // Smile center + lifted corners
    this.box(0.32, 0.06, 0.08, 0, 4.38, -0.56, fm, this.root);
    this.box(0.08, 0.08, 0.08, -0.19, 4.43, -0.55, fm, this.root);
    this.box(0.08, 0.08, 0.08, 0.19, 4.43, -0.55, fm, this.root);
  }

  private hairBlock(color: string, style: 'short' | 'shaggy' | 'bob' | 'spiky' = 'short'): void {
    const hair = getRigMat(color, '#000000', 0, 0.8, 0.04);
    this.box(1.22, 0.36, 1.24, 0, 5.18, 0.04, hair, this.root);
    if (style === 'shaggy') {
      this.box(1.24, 0.78, 0.38, 0, 4.76, 0.48, hair, this.root);
      this.box(0.6, 0.26, 0.24, -0.24, 4.96, -0.52, hair, this.root);
      this.box(0.45, 0.18, 0.22, 0.32, 4.98, -0.5, hair, this.root);
    } else if (style === 'bob') {
      this.box(1.26, 0.92, 0.42, 0, 4.66, 0.46, hair, this.root);
      this.box(0.2, 0.68, 0.8, -0.58, 4.68, 0.12, hair, this.root);
      this.box(0.2, 0.68, 0.8, 0.58, 4.68, 0.12, hair, this.root);
    } else if (style === 'spiky') {
      this.box(1.2, 0.42, 0.38, 0, 4.9, 0.46, hair, this.root);
      for (const sx of [-0.36, 0, 0.36]) {
        const spike = new THREE.Mesh(
          new THREE.ConeGeometry(0.18 * STUD, 0.46 * STUD, 5),
          hair
        );
        spike.position.set(sx * STUD, 5.48 * STUD, -0.04 * STUD);
        spike.rotation.x = -0.2;
        spike.castShadow = true;
        this.root.add(spike);
      }
    } else {
      this.box(1.2, 0.62, 0.32, 0, 4.82, 0.48, hair, this.root);
      this.box(0.55, 0.2, 0.22, -0.26, 5.0, -0.5, hair, this.root);
    }
  }

  private cap(color: string, brimColor?: string, badgeColor?: string): void {
    const capMat = getRigMat(color, '#000000', 0, 0.58, 0.15);
    const bMat = brimColor ? getRigMat(brimColor, '#000000', 0, 0.5, 0.2) : capMat;
    this.box(1.22, 0.34, 1.22, 0, 5.2, 0, capMat, this.root);
    this.box(1.12, 0.08, 0.56, 0, 5.05, -0.64, bMat, this.root);
    if (badgeColor) {
      const bm = getRigMat(badgeColor, '#000000', 0, 0.28, 0.85);
      this.box(0.24, 0.2, 0.08, 0, 5.22, -0.64, bm, this.root);
    }
  }

  private pauldrons(color: string, glowColor = '#000000', glow = 0): void {
    const pm = getRigMat(color, glowColor, glow, 0.4, 0.45);
    this.box(1.12, 0.34, 1.12, -1.5, 4.02, 0, pm, this.root);
    this.box(1.12, 0.34, 1.12, 1.5, 4.02, 0, pm, this.root);
  }

  private buildUniqueOutfit(name: string, d?: CharacterDef): void {
    const gold = getRigMat('#fbbf24', '#000000', 0, 0.28, 0.86);
    const white = getRigMat('#f8fafc', '#000000', 0, 0.72, 0.05);
    const dark = getRigMat('#18181b', '#000000', 0, 0.55, 0.25);

    switch (name) {
      // === 22 UNIQUE CITY NPCS ===
      case 'Barista':
        this.hairBlock('#3b2416', 'short');
        this.box(1.24, 0.14, 1.24, 0, 5.0, 0, getRigMat('#15803d', '#000000', 0, 0.7, 0.05), this.root);
        // Coffee apron + name badge
        this.box(1.55, 1.35, 0.08, 0, 2.75, -0.53, getRigMat('#14532d', '#000000', 0, 0.78, 0.04), this.root);
        this.box(0.45, 0.16, 0.08, 0.35, 3.2, -0.55, white, this.root);
        break;
      case 'Officer':
        this.cap('#1e3a5f', '#0f172a', '#fbbf24');
        this.box(0.22, 0.92, 0.08, 0, 3.3, -0.53, dark, this.root); // tie
        this.box(0.26, 0.26, 0.08, 0.52, 3.4, -0.54, gold, this.root); // chest badge
        break;
      case 'Courier':
        this.cap('#d97706', '#78350f', '#fef3c7');
        // Parcel backpack
        this.box(1.38, 1.25, 0.72, 0, 3.15, 0.86, getRigMat('#b45309', '#000000', 0, 0.82, 0.05), this.root);
        this.box(0.18, 1.26, 0.74, 0, 3.15, 0.86, getRigMat('#fde68a', '#000000', 0, 0.8, 0.02), this.root);
        break;
      case 'Commuter':
        this.hairBlock('#292524', 'short');
        this.box(0.2, 1.1, 0.08, 0, 3.22, -0.53, getRigMat('#dc2626', '#000000', 0, 0.65, 0.1), this.root); // red tie
        this.box(0.32, 0.68, 0.92, 2.08, 2.2, 0, dark, this.root); // briefcase
        break;
      case 'Architect': {
        // Yellow construction hard hat + blueprint tube
        const hat = getRigMat('#facc15', '#000000', 0, 0.35, 0.2);
        this.box(1.26, 0.38, 1.28, 0, 5.22, 0, hat, this.root);
        this.box(1.32, 0.08, 1.48, 0, 5.04, -0.1, hat, this.root);
        const tube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18 * STUD, 0.18 * STUD, 1.9 * STUD, 10),
          getRigMat('#0284c7', '#000000', 0, 0.5, 0.2)
        );
        tube.position.set(0, 3.25 * STUD, 0.68 * STUD);
        tube.rotation.z = 0.65;
        this.root.add(tube);
        break;
      }
      case 'Chef': {
        this.box(1.12, 0.36, 1.12, 0, 5.2, 0, white, this.root);
        const puff = new THREE.Mesh(
          new THREE.CylinderGeometry(0.64 * STUD, 0.52 * STUD, 0.72 * STUD, 12),
          white
        );
        puff.position.set(0, 5.66 * STUD, 0);
        puff.castShadow = true;
        this.root.add(puff);
        // Double-breasted buttons
        for (const bx of [-0.28, 0.28]) {
          for (const by of [2.75, 3.2]) {
            this.box(0.12, 0.12, 0.08, bx, by, -0.53, dark, this.root);
          }
        }
        break;
      }
      case 'Jogger':
        this.hairBlock('#451a03', 'spiky');
        this.box(1.26, 0.18, 1.26, 0, 5.0, 0, getRigMat('#38bdf8', '#000000', 0, 0.6, 0.05), this.root); // sweatband
        this.box(0.32, 1.92, 0.08, 0, 3.05, -0.53, white, this.root); // track stripe
        break;
      case 'Shopkeeper':
        this.hairBlock('#57534e', 'short');
        this.box(1.75, 1.25, 0.08, 0, 2.7, -0.53, getRigMat('#f5f5f4', '#000000', 0, 0.85, 0.02), this.root);
        this.box(0.45, 0.35, 0.08, -0.45, 2.75, -0.56, gold, this.root);
        break;
      case 'Tourist': {
        // Tan sun bucket hat + red camera
        const straw = getRigMat('#eab308', '#000000', 0, 0.85, 0.02);
        this.box(1.18, 0.36, 1.18, 0, 5.22, 0, straw, this.root);
        this.box(1.75, 0.08, 1.75, 0, 5.04, 0, straw, this.root);
        this.box(0.55, 0.4, 0.25, 0, 3.0, -0.62, getRigMat('#ef4444', '#000000', 0, 0.4, 0.3), this.root);
        this.box(0.22, 0.22, 0.12, 0, 3.0, -0.76, dark, this.root);
        break;
      }
      case 'Mechanic':
        this.cap('#334155', '#1e293b');
        // Welding goggles on forehead + tool belt
        this.box(0.42, 0.22, 0.12, -0.25, 5.14, -0.64, getRigMat('#38bdf8', '#0ea5e9', 0.4, 0.2, 0.7), this.root);
        this.box(0.42, 0.22, 0.12, 0.25, 5.14, -0.64, getRigMat('#38bdf8', '#0ea5e9', 0.4, 0.2, 0.7), this.root);
        this.box(2.1, 0.3, 1.12, 0, 2.15, 0, getRigMat('#d97706', '#000000', 0, 0.65, 0.2), this.root);
        break;
      case 'Student':
        this.hairBlock('#1e1b24', 'shaggy');
        // Bright backpack
        this.box(1.36, 1.45, 0.56, 0, 3.08, 0.78, getRigMat('#e11d48', '#000000', 0, 0.75, 0.05), this.root);
        this.box(1.05, 0.55, 0.12, 0, 2.8, 1.08, getRigMat('#fb7185', '#000000', 0, 0.75, 0.05), this.root);
        break;
      case 'Security':
        this.cap('#020617', '#0f172a', '#94a3b8');
        this.box(1.9, 1.45, 0.18, 0, 3.15, -0.56, getRigMat('#1e293b', '#000000', 0, 0.45, 0.4), this.root); // vest
        this.box(0.32, 0.28, 0.1, -0.45, 3.4, -0.66, getRigMat('#cbd5e1', '#000000', 0, 0.25, 0.9), this.root); // silver shield
        this.box(0.14, 0.45, 0.12, -0.66, 4.55, -0.2, dark, this.root); // earpiece mic
        break;
      case 'Firefighter': {
        const red = getRigMat('#b91c1c', '#000000', 0, 0.35, 0.25);
        const hiVis = getRigMat('#facc15', '#f59e0b', 0.35, 0.45, 0.1);
        this.box(1.26, 0.44, 1.28, 0, 5.2, 0, red, this.root);
        this.box(1.38, 0.1, 1.65, 0, 5.02, 0.1, red, this.root);
        this.box(0.3, 0.28, 0.1, 0, 5.22, -0.66, gold, this.root);
        this.box(2.06, 0.2, 1.08, 0, 2.7, 0, hiVis, this.root);
        this.box(2.06, 0.2, 1.08, 0, 3.4, 0, hiVis, this.root);
        break;
      }
      case 'Paramedic': {
        this.cap('#0d9488', '#0f766e', '#ef4444');
        // Crisp red cross emblem on chest + medical pack
        this.box(0.68, 0.2, 0.1, 0, 3.25, -0.53, white, this.root);
        this.box(0.2, 0.68, 0.1, 0, 3.25, -0.53, white, this.root);
        this.box(0.56, 0.14, 0.12, 0, 3.25, -0.56, getRigMat('#ef4444', '#dc2626', 0.25, 0.4, 0.1), this.root);
        this.box(0.14, 0.56, 0.12, 0, 3.25, -0.56, getRigMat('#ef4444', '#dc2626', 0.25, 0.4, 0.1), this.root);
        this.box(1.25, 1.05, 0.5, 0, 3.1, 0.72, white, this.root);
        break;
      }
      case 'Street DJ': {
        this.hairBlock('#18181b', 'spiky');
        const neon = getRigMat('#f472b6', '#ec4899', 1.1, 0.25, 0.4);
        // Over-ear DJ headphones
        this.box(1.36, 0.12, 0.2, 0, 5.36, 0, neon, this.root);
        this.box(0.24, 0.48, 0.48, -0.68, 4.72, 0, neon, this.root);
        this.box(0.24, 0.48, 0.48, 0.68, 4.72, 0, neon, this.root);
        this.box(1.25, 0.24, 0.08, 0, 3.15, -0.53, neon, this.root); // chest equalizer
        break;
      }
      case 'Botanist': {
        const straw = getRigMat('#d9f99d', '#000000', 0, 0.85, 0.02);
        this.box(1.18, 0.34, 1.18, 0, 5.2, 0, straw, this.root);
        this.box(1.82, 0.08, 1.82, 0, 5.04, 0, straw, this.root);
        this.box(1.22, 0.12, 1.22, 0, 5.1, 0, getRigMat('#4d7c0f', '#000000', 0, 0.75, 0.05), this.root);
        this.box(0.32, 0.32, 0.12, -0.55, 3.3, -0.54, getRigMat('#f472b6', '#000000', 0, 0.6, 0.05), this.root); // flower pin
        break;
      }
      case 'Skater':
        // Backwards bright orange cap + jacket stripe
        this.box(1.22, 0.34, 1.22, 0, 5.2, 0, getRigMat('#f97316', '#000000', 0, 0.55, 0.1), this.root);
        this.box(1.06, 0.08, 0.54, 0, 5.06, 0.62, getRigMat('#1e3a8a', '#000000', 0, 0.55, 0.1), this.root);
        this.box(0.28, 1.9, 0.08, -0.45, 3.05, -0.53, white, this.root);
        break;
      case 'Painter': {
        // Magenta tilted beret + paint splatter chest
        const beret = getRigMat('#be185d', '#000000', 0, 0.75, 0.05);
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.76 * STUD, 0.66 * STUD, 0.28 * STUD, 14), beret);
        disc.position.set(0.1 * STUD, 5.25 * STUD, 0);
        disc.rotation.z = -0.22;
        this.root.add(disc);
        this.box(0.24, 0.24, 0.08, -0.42, 3.3, -0.53, getRigMat('#fde047', '#000000', 0, 0.5, 0.05), this.root);
        this.box(0.22, 0.22, 0.08, 0.3, 2.75, -0.53, getRigMat('#38bdf8', '#000000', 0, 0.5, 0.05), this.root);
        break;
      }
      case 'Reporter':
        this.hairBlock('#3b1f14', 'bob');
        this.box(0.32, 0.44, 0.08, 0.45, 3.25, -0.54, white, this.root); // press pass
        this.box(0.14, 0.14, 0.14, -0.32, 3.55, -0.56, dark, this.root); // lapel mic
        break;
      case 'Scientist':
        this.hairBlock('#e2e8f0', 'spiky');
        this.box(1.9, 1.85, 0.08, 0, 2.95, -0.52, white, this.root); // lab coat front
        this.box(0.14, 0.42, 0.1, 0.48, 3.35, -0.56, getRigMat('#0284c7', '#000000', 0, 0.3, 0.4), this.root); // pocket pen
        break;
      case 'Musician': {
        this.hairBlock('#09090b', 'shaggy');
        // Acoustic guitar strapped across back
        const wood = getRigMat('#b45309', '#000000', 0, 0.45, 0.2);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62 * STUD, 0.62 * STUD, 0.22 * STUD, 12), wood);
        body.rotation.x = Math.PI / 2;
        body.position.set(-0.25 * STUD, 2.85 * STUD, 0.66 * STUD);
        this.root.add(body);
        const neck = this.box(0.22, 1.85, 0.14, 0.38, 3.9, 0.66, dark, this.root);
        neck.rotation.z = -0.42;
        break;
      }
      case 'Pilot':
        this.cap('#1e3a8a', '#0f172a', '#fde047');
        this.pauldrons('#facc15', '#fbbf24', 0.25); // gold epaulettes
        this.box(0.82, 0.2, 0.08, 0, 3.35, -0.54, gold, this.root); // pilot wings pin
        break;

      // === 8 UNIQUE HERO / CAMEO CHARACTERS ===
      case 'Rookie':
        this.hairBlock('#92400e', 'short');
        this.box(1.35, 0.24, 0.08, 0, 3.52, -0.52, white, this.root); // rookie collar stripe
        break;
      case 'Desert Scout':
        this.box(1.24, 0.44, 1.24, 0, 5.2, 0, getRigMat('#a8a29e', '#000000', 0, 0.85, 0.05), this.root);
        this.box(1.26, 0.24, 0.22, 0, 4.98, -0.56, getRigMat('#78350f', '#000000', 0, 0.5, 0.3), this.root); // desert goggles
        this.pauldrons('#78716c');
        break;
      case 'Ranger':
        // Forest hood + quiver
        this.box(1.3, 1.24, 1.3, 0, 4.92, 0.08, getRigMat('#14532d', '#000000', 0, 0.82, 0.04), this.root);
        this.pauldrons('#3f6212');
        this.box(0.42, 1.65, 0.42, 0.45, 3.3, 0.72, getRigMat('#78350f', '#000000', 0, 0.75, 0.1), this.root);
        break;
      case 'Sky Pilot':
        this.box(1.28, 0.96, 1.28, 0, 4.95, 0, getRigMat('#e0f2fe', '#0ea5e9', 0.2, 0.3, 0.5), this.root); // flight helmet
        this.pauldrons('#0284c7', '#38bdf8', 0.45);
        break;
      case 'Frost Warden':
        this.pauldrons('#7dd3fc', '#38bdf8', 0.85);
        this.box(0.55, 0.55, 0.14, 0, 3.2, -0.56, getRigMat('#a5f3fc', '#22d3ee', 1.2, 0.15, 0.8), this.root);
        break;
      case 'Inferno Monk':
        this.hairBlock('#ea580c', 'spiky');
        this.pauldrons('#f97316', '#f97316', 0.9);
        this.box(0.35, 1.9, 0.1, 0, 3.05, -0.54, gold, this.root);
        break;
      case 'Shadow Ninja': {
        this.box(1.26, 1.2, 1.26, 0, 4.78, 0, getRigMat('#09090b', '#000000', 0, 0.7, 0.1), this.root);
        this.box(1.3, 0.16, 1.3, 0, 4.98, 0, getRigMat('#dc2626', '#ef4444', 0.65, 0.4, 0.2), this.root); // red headband
        const katana = this.box(0.18, 2.8, 0.12, 0, 3.45, 0.68, getRigMat('#1f2937', '#ef4444', 0.3, 0.3, 0.8), this.root);
        katana.rotation.z = -0.55;
        break;
      }
      case 'Storm Duelist':
        this.hairBlock('#cbd5e1', 'spiky');
        this.pauldrons('#38bdf8', '#0ea5e9', 0.9);
        this.box(1.9, 0.24, 0.1, 0, 3.15, -0.54, getRigMat('#38bdf8', '#0ea5e9', 0.9, 0.25, 0.6), this.root);
        break;
      case 'Cyber Scout':
        this.box(1.3, 1.05, 1.3, 0, 4.92, 0, getRigMat('#0f172a', '#22d3ee', 0.65, 0.25, 0.75), this.root);
        this.box(0.18, 0.42, 1.36, 0, 5.45, 0, getRigMat('#22d3ee', '#06b6d4', 1.3, 0.15, 0.6), this.root);
        this.pauldrons('#0891b2', '#22d3ee', 0.95);
        break;
      case 'Jade Ronin':
        this.hairBlock('#052e16', 'shaggy');
        this.box(1.34, 0.18, 1.34, 0, 4.98, 0, getRigMat('#22c55e', '#4ade80', 0.85, 0.3, 0.3), this.root);
        this.pauldrons('#14532d', '#4ade80', 0.85);
        this.box(0.16, 2.7, 0.12, 0.18, 3.4, 0.68, getRigMat('#4ade80', '#22c55e', 0.8, 0.2, 0.7), this.root);
        break;
      case 'Chrono Mage': {
        this.hairBlock('#e0f2fe', 'spiky');
        this.pauldrons('#312e81', '#38bdf8', 1.15);
        const chronoRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.68 * STUD, 0.07 * STUD, 8, 20),
          getRigMat('#38bdf8', '#6366f1', 1.4, 0.2, 0.6)
        );
        chronoRing.position.set(0, 3.3 * STUD, 0.68 * STUD);
        this.root.add(chronoRing);
        break;
      }
      case 'Crimson Knight':
        this.box(1.34, 1.15, 1.34, 0, 4.9, 0, getRigMat('#475569', '#ef4444', 0.4, 0.3, 0.8), this.root);
        this.box(0.22, 0.55, 1.1, 0, 5.55, 0.1, getRigMat('#dc2626', '#ef4444', 0.9, 0.3, 0.2), this.root);
        this.pauldrons('#7f1d1d', '#ef4444', 0.9);
        break;
      case 'Void Walker': {
        this.box(1.32, 1.24, 1.32, 0, 4.86, 0.06, getRigMat('#09090b', '#a855f7', 0.7, 0.4, 0.4), this.root);
        for (const side of [-1, 1]) {
          const spike = new THREE.Mesh(
            new THREE.ConeGeometry(0.15 * STUD, 0.82 * STUD, 6),
            getRigMat('#e879f9', '#a855f7', 1.35, 0.15, 0.6)
          );
          spike.position.set(side * 0.55 * STUD, 5.58 * STUD, 0);
          spike.rotation.z = side * -0.4;
          this.root.add(spike);
        }
        this.pauldrons('#3b0764', '#c084fc', 1.2);
        break;
      }
      case 'Solar Paladin':
        this.box(1.3, 1.1, 1.3, 0, 4.9, 0, getRigMat('#fde68a', '#facc15', 0.8, 0.2, 0.85), this.root);
        this.pauldrons('#b45309', '#fde047', 1.15);
        this.box(0.6, 0.9, 0.16, 0, 3.15, -0.56, getRigMat('#fef08a', '#f59e0b', 1.4, 0.15, 0.5), this.root);
        break;
      case 'Demon Overlord': {
        this.hairBlock('#090205', 'spiky');
        for (const side of [-1, 1]) {
          const horn = new THREE.Mesh(
            new THREE.ConeGeometry(0.2 * STUD, 1.1 * STUD, 6),
            getRigMat('#ef4444', '#dc2626', 1.5, 0.2, 0.7)
          );
          horn.position.set(side * 0.62 * STUD, 5.65 * STUD, -0.05 * STUD);
          horn.rotation.z = side * -0.42;
          this.root.add(horn);
        }
        this.pauldrons('#7f1d1d', '#ef4444', 1.45);
        this.box(0.65, 0.65, 0.18, 0, 3.18, -0.58, getRigMat('#fde047', '#ef4444', 1.7, 0.1, 0.4), this.root);
        break;
      }
      case 'Celestial Seraph': {
        this.hairBlock('#f8fafc', 'shaggy');
        this.pauldrons('#0284c7', '#bae6fd', 1.3);
        for (const side of [-1, 1]) {
          const wing = this.box(0.22, 2.35, 1.05, side * 1.15, 3.35, 0.72, getRigMat('#e0f2fe', '#38bdf8', 1.35, 0.2, 0.4), this.root);
          wing.rotation.z = side * -0.35;
          wing.rotation.y = side * 0.35;
        }
        break;
      }

      // === 12 UNIQUE ENEMY SKINS ===
      case 'Street Raider':
        this.hairBlock('#18181b', 'spiky');
        this.box(1.26, 0.22, 1.26, 0, 4.95, 0, getRigMat('#dc2626', '#ef4444', 0.4, 0.5, 0.1), this.root);
        this.box(0.22, 1.9, 0.1, 0, 3.05, -0.55, dark, this.root);
        break;
      case 'Scrapper Punk': {
        // Tall blazing orange mohawk
        const mMat = getRigMat('#f97316', '#ea580c', 0.7, 0.4, 0.2);
        this.box(0.24, 0.68, 1.26, 0, 5.45, 0, mMat, this.root);
        this.box(1.12, 0.36, 1.12, -1.5, 4.02, 0, getRigMat('#78716c', '#000000', 0, 0.35, 0.8), this.root);
        break;
      }
      case 'Neon Stalker':
        this.box(1.26, 1.1, 1.26, 0, 4.88, 0, getRigMat('#0f172a', '#06b6d4', 0.3, 0.25, 0.75), this.root);
        this.box(0.14, 0.45, 1.35, 0, 5.45, 0, getRigMat('#22d3ee', '#06b6d4', 1.4, 0.15, 0.7), this.root);
        this.pauldrons('#0891b2', '#22d3ee', 0.9);
        break;
      case 'Venom Striker':
        this.box(1.26, 1.15, 1.26, 0, 4.85, 0.04, getRigMat('#14532d', '#84cc16', 0.5, 0.4, 0.25), this.root);
        this.box(0.35, 0.35, 0.32, 0, 4.42, -0.62, getRigMat('#a3e635', '#84cc16', 1.2, 0.2, 0.4), this.root); // toxic breather
        this.pauldrons('#365314', '#a3e635', 0.8);
        break;
      case 'Frost Runner':
        this.hairBlock('#38bdf8', 'spiky');
        this.pauldrons('#bae6fd', '#7dd3fc', 0.85);
        break;
      case 'Shadow Assassin': {
        this.box(1.3, 1.24, 1.3, 0, 4.85, 0.08, getRigMat('#09090b', '#9333ea', 0.25, 0.55, 0.2), this.root);
        for (const side of [-1, 1]) {
          const blade = this.box(0.16, 1.85, 0.12, side * 0.35, 3.3, 0.68, getRigMat('#c084fc', '#a855f7', 1.1, 0.2, 0.7), this.root);
          blade.rotation.z = side * 0.48;
        }
        break;
      }
      case 'Riot Enforcer':
        this.box(1.32, 1.05, 1.32, 0, 4.92, 0, getRigMat('#0f172a', '#000000', 0, 0.35, 0.6), this.root);
        this.pauldrons('#334155', '#facc15', 0.2);
        this.box(1.85, 1.35, 0.22, 0, 3.1, -0.58, getRigMat('#1e293b', '#000000', 0, 0.35, 0.65), this.root);
        break;
      case 'Hazmat Trooper': {
        this.box(1.28, 1.18, 1.28, 0, 4.85, 0, getRigMat('#eab308', '#a3e635', 0.3, 0.35, 0.2), this.root);
        for (const tx of [-0.36, 0.36]) {
          const tank = new THREE.Mesh(
            new THREE.CylinderGeometry(0.24 * STUD, 0.24 * STUD, 1.3 * STUD, 10),
            getRigMat('#84cc16', '#84cc16', 0.7, 0.25, 0.5)
          );
          tank.position.set(tx * STUD, 3.15 * STUD, 0.72 * STUD);
          this.root.add(tank);
        }
        break;
      }
      case 'Crimson Vanguard': {
        this.box(1.3, 1.08, 1.3, 0, 4.9, 0, getRigMat('#7f1d1d', '#ef4444', 0.45, 0.3, 0.7), this.root);
        for (const side of [-1, 1]) {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16 * STUD, 0.72 * STUD, 6), gold);
          horn.position.set(side * 0.58 * STUD, 5.45 * STUD, 0);
          horn.rotation.z = side * -0.45;
          this.root.add(horn);
        }
        this.pauldrons('#b91c1c', '#ef4444', 0.75);
        break;
      }
      case 'Magma Brute':
        this.pauldrons('#7c2d12', '#f97316', 1.25);
        this.box(0.75, 0.75, 0.18, 0, 3.15, -0.58, getRigMat('#fde047', '#f97316', 1.5, 0.15, 0.2), this.root);
        this.hairBlock('#f97316', 'spiky');
        break;
      case 'Plague Warden': {
        this.box(1.28, 1.18, 1.28, 0, 4.86, 0, getRigMat('#052e16', '#84cc16', 0.35, 0.5, 0.3), this.root);
        // Plague beak mask
        const beak = new THREE.Mesh(
          new THREE.ConeGeometry(0.22 * STUD, 0.85 * STUD, 6),
          getRigMat('#bef264', '#84cc16', 0.9, 0.3, 0.2)
        );
        beak.rotation.x = -Math.PI / 2;
        beak.position.set(0, 4.48 * STUD, -0.85 * STUD);
        this.root.add(beak);
        this.pauldrons('#1a2e05', '#a3e635', 1.1);
        break;
      }
      case 'Void Revenant': {
        this.pauldrons('#4c1d95', '#a855f7', 1.35);
        for (const side of [-1, 1]) {
          const horn = new THREE.Mesh(
            new THREE.ConeGeometry(0.18 * STUD, 0.95 * STUD, 6),
            getRigMat('#c084fc', '#9333ea', 1.3, 0.15, 0.75)
          );
          horn.position.set(side * 0.6 * STUD, 5.65 * STUD, 0.04 * STUD);
          horn.rotation.z = side * -0.35;
          this.root.add(horn);
        }
        this.box(0.62, 0.62, 0.18, 0, 3.18, -0.58, getRigMat('#e879f9', '#a855f7', 1.6, 0.1, 0.6), this.root);
        break;
      }
      case 'Custom Hero': {
        const headStyle = d?.customHead ?? 'spiky';
        const accent = d?.accColor ?? '#f59e0b';
        const shirt = d?.shirt ?? '#0ea5e9';
        const glowColor = d?.glowColor ?? accent;
        const glowAmt = d?.glow ?? 0;
        if (headStyle === 'cap') {
          this.cap(accent, '#0f172a', '#fde047');
        } else if (headStyle === 'hood') {
          this.box(1.32, 1.24, 1.32, 0, 4.9, 0.08, getRigMat(accent, glowColor, glowAmt * 0.4, 0.75, 0.1), this.root);
        } else if (headStyle === 'horns') {
          this.hairBlock(accent, 'short');
          for (const side of [-1, 1]) {
            const horn = new THREE.Mesh(
              new THREE.ConeGeometry(0.17 * STUD, 0.85 * STUD, 6),
              getRigMat(glowColor, glowColor, Math.max(0.35, glowAmt * 1.4), 0.2, 0.65)
            );
            horn.position.set(side * 0.56 * STUD, 5.56 * STUD, 0.02 * STUD);
            horn.rotation.z = side * -0.38;
            horn.castShadow = true;
            this.root.add(horn);
          }
        } else if (headStyle === 'headphones') {
          this.hairBlock('#18181b', 'spiky');
          const cans = getRigMat(accent, glowColor, Math.max(0.5, glowAmt * 1.3), 0.25, 0.5);
          this.box(1.38, 0.14, 0.22, 0, 5.38, 0, cans, this.root);
          this.box(0.24, 0.52, 0.52, -0.68, 4.7, 0, cans, this.root);
          this.box(0.24, 0.52, 0.52, 0.68, 4.7, 0, cans, this.root);
        } else {
          this.hairBlock(accent, headStyle);
        }
        // Custom chest emblem stripe
        this.box(1.32, 0.26, 0.1, 0, 3.25, -0.54, getRigMat(accent, glowColor, glowAmt * 0.9, 0.35, 0.4), this.root);
        if (glowAmt > 0) {
          this.pauldrons(shirt, glowColor, glowAmt * 1.2);
        }
        break;
      }
      default:
        break;
    }
  }

  private buildAccessory(d: CharacterDef): void {
    const ae = d.glow > 0 ? 0.85 : 0;
    const am = getRigMat(d.accColor, d.accColor, ae, 0.55, d.acc === 'crown' ? 0.7 : 0.12);
    switch (d.acc) {
      case 'scarf':
        this.box(2.18, 0.42, 1.18, 0, 3.82, 0, am, this.root);
        this.box(0.42, 1.05, 0.14, 0.6, 3.12, -0.62, am, this.root);
        break;
      case 'cape':
        this.box(2.05, 2.25, 0.12, 0, 2.95, 0.58, am, this.root);
        break;
      case 'crown':
        for (const x of [-0.35, 0, 0.35]) {
          const cone = new THREE.Mesh(
            new THREE.ConeGeometry(0.12 * STUD, 0.5 * STUD, 6),
            am
          );
          cone.position.set(x * STUD, 5.38 * STUD, 0);
          cone.castShadow = true;
          this.root.add(cone);
        }
        break;
      case 'halo': {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.42 * STUD, 0.06 * STUD, 10, 24),
          am
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0, 5.65 * STUD, 0);
        this.root.add(ring);
        break;
      }
      case 'arms':
        for (const side of [-1, 1]) {
          const p = this.pivot(side * 2.25, 3.45, 0.22);
          p.rotation.z = side * 0.32;
          this.box(0.95, 1.9, 0.95, 0, -0.95, 0, am, p);
        }
        break;
      default:
        break;
    }
  }

  public setArmor(on: boolean): void {
    if (on && !this.armorGroup) {
      this.armorGroup = new THREE.Group();
      const plateMat = getRigMat('#4b5563', '#000000', 0, 0.38, 0.82);
      const trimMat = getRigMat('#94a3b8', '#000000', 0, 0.28, 0.9);
      this.box(2.26, 2.12, 1.28, 0, 3.0, 0, plateMat, this.armorGroup);
      // Pauldron shoulder plates
      this.box(1.18, 0.52, 1.22, -1.55, 3.92, 0, trimMat, this.armorGroup);
      this.box(1.18, 0.52, 1.22, 1.55, 3.92, 0, trimMat, this.armorGroup);
      // Chest buckle
      this.box(0.6, 0.38, 1.38, 0, 3.2, 0, trimMat, this.armorGroup);
      this.root.add(this.armorGroup);
    }
    if (this.armorGroup) {
      this.armorGroup.visible = on;
    }
  }

  public setHeldKnife(knifeType: KnifeType, skin: KnifeSkin): void {
    if (!this.armR) return;
    if (this.heldKnife) {
      this.armR.remove(this.heldKnife);
      this.heldKnife = null;
    }
    const mesh = createKnifeVisual(knifeType, skin);
    mesh.scale.setScalar(1.45);
    mesh.position.set(0, -1.85 * STUD, -0.24 * STUD);
    mesh.rotation.set(0.28, 0, Math.PI * 0.5);
    this.armR.add(mesh);
    this.heldKnife = mesh;
  }

  public playSwing(): void {
    this.swing = THROW_TIME;
  }

  public animate(delta: number, groundSpeed: number, airborne: boolean, sliding: boolean): void {
    if (!this.legL || !this.legR || !this.armL || !this.armR) return;
    this.animTime += delta;
    const walk = Math.min(1, Math.max(0, groundSpeed / 5.5));
    const s = Math.sin(this.animTime * 10.5) * 0.85 * walk;
    let lLeg = s;
    let rLeg = -s;
    let lArm = -s;
    let rArm = s;

    if (airborne) {
      lLeg = 0.3;
      rLeg = -0.3;
      lArm = -2.4;
      rArm = -2.4;
    }

    if (this.swing > 0) {
      this.swing = Math.max(0, this.swing - delta);
      const p = 1 - this.swing / THROW_TIME;
      rArm = THREE.MathUtils.lerp(-1.9, 1.15, p);
    }

    const k = 1 - Math.exp(-12 * delta);
    this.legL.rotation.x = THREE.MathUtils.lerp(this.legL.rotation.x, lLeg, k);
    this.legR.rotation.x = THREE.MathUtils.lerp(this.legR.rotation.x, rLeg, k);
    this.armL.rotation.x = THREE.MathUtils.lerp(this.armL.rotation.x, lArm, k);
    this.armR.rotation.x = THREE.MathUtils.lerp(this.armR.rotation.x, rArm, k);
    this.root.rotation.x = THREE.MathUtils.lerp(this.root.rotation.x, sliding ? -0.9 : 0, k);
    if (this.shadowMesh) {
      this.shadowMesh.visible = !airborne;
    }
  }

  private pivot(x: number, y: number, z: number): THREE.Group {
    const p = new THREE.Group();
    p.position.set(x * STUD, y * STUD, z * STUD);
    this.root.add(p);
    return p;
  }

  private box(
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    parent: THREE.Object3D
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(getBoxGeo(w, h, d), mat);
    mesh.position.set(x * STUD, y * STUD, z * STUD);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
}

/**
 * Maps ExtrudeGeometry UVs cleanly onto [0, 1] x [0, 1] across the XY blade profile
 * so procedural Fade gradients, Damascus waves, Spiderwebs, and Venom drips map cleanly.
 */
function normalizeBladeUVs(geo: THREE.BufferGeometry): void {
  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  if (!bb) return;
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  if (!pos || !uv) return;
  const dx = Math.max(0.0001, bb.max.x - bb.min.x);
  const dy = Math.max(0.0001, bb.max.y - bb.min.y);
  for (let i = 0; i < pos.count; i++) {
    const u = (pos.getX(i) - bb.min.x) / dx;
    const v = 1 - (pos.getY(i) - bb.min.y) / dy;
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
}

function makeKnifeGripMat(s: KnifeSkin): THREE.MeshStandardMaterial {
  const gripTex = getHandleGripTextures();
  const isDefaultDark = !s.handleColor || s.handleColor.toLowerCase() < '#333333';
  return new THREE.MeshStandardMaterial({
    color: isDefaultDark ? '#d8e0ea' : s.handleColor,
    map: gripTex.map,
    bumpMap: gripTex.bumpMap,
    bumpScale: 0.015,
    roughness: 0.42,
    metalness: 0.28,
  });
}

function makeKnifeRingMat(s: KnifeSkin): THREE.MeshStandardMaterial {
  if (s.pattern === 'fade' || s.pattern === 'prismatic' || s.pattern === 'aurora') {
    return new THREE.MeshStandardMaterial({
      map: getFadeRingTexture(),
      metalness: 0.96,
      roughness: 0.16,
      emissive: s.glow > 0 ? new THREE.Color(s.accent) : new THREE.Color('#000000'),
      emissiveIntensity: s.glow * 0.25,
    });
  }
  return new THREE.MeshStandardMaterial({
    color: s.ringColor ?? s.accent ?? '#94a3b8',
    metalness: 0.92,
    roughness: 0.22,
    emissive: s.fx !== 'none' ? new THREE.Color(s.ringColor ?? s.accent) : new THREE.Color('#000000'),
    emissiveIntensity: s.fx !== 'none' ? Math.min(0.85, s.glow * 0.45) : 0,
  });
}

function makeSteelHardwareMat(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    metalness: 0.98,
    roughness: 0.18,
  });
}

function makeHonedEdgeMat(s: KnifeSkin): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: s.edgeColor ?? '#eef2f6',
    metalness: 0.98,
    roughness: 0.12,
    emissive: s.fx === 'venom' || s.fx === 'fire' || s.fx === 'electric' || s.fx === 'plasma' || s.fx === 'ice'
      ? new THREE.Color(s.edgeColor ?? s.accent)
      : new THREE.Color('#000000'),
    emissiveIntensity: s.fx === 'venom' ? 1.1 : s.fx !== 'none' ? Math.min(0.9, s.glow * 0.55) : 0,
  });
}

interface FxDrop {
  mesh: THREE.Mesh;
  anchor: THREE.Vector3;
  phase: number;
  speed: number;
  fallDist: number;
  kind: 'drip' | 'rise' | 'orbit' | 'jitter';
  radius: number;
}

function attachKnifeFx(
  root: THREE.Group,
  s: KnifeSkin,
  dripAnchors: THREE.Vector3[]
): void {
  if (s.fx === 'none' || dripAnchors.length === 0) return;

  const drops: FxDrop[] = [];
  const fxGroup = new THREE.Group();
  root.add(fxGroup);

  if (s.fx === 'venom' || s.fx === 'blood') {
    const isVenom = s.fx === 'venom';
    const liquidColor = isVenom ? '#4ade80' : '#dc2626';
    const glowColor = isVenom ? '#65a30d' : '#b91c1c';
    const liquidMat = new THREE.MeshPhysicalMaterial({
      color: liquidColor,
      emissive: new THREE.Color(glowColor),
      emissiveIntensity: isVenom ? 0.85 : 0.45,
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    });

    // Sculpted glossy slime/venom ooze beads, hanging tendrils & animated falling teardrops
    for (let i = 0; i < dripAnchors.length; i++) {
      const a = dripAnchors[i];
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(isVenom ? 0.0155 + (i % 2) * 0.0055 : 0.01, 10, 8),
        liquidMat
      );
      bead.scale.set(1.05, 1.45, 1.05);
      bead.position.copy(a);
      fxGroup.add(bead);

      // Static hanging liquid tendril connecting blade edge down into swelling drop
      if (isVenom) {
        const strandLen = 0.036 + (i % 2) * 0.02;
        const strand = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0045, 0.0085, strandLen, 8),
          liquidMat
        );
        strand.position.set(a.x, a.y - strandLen * 0.45, a.z);
        fxGroup.add(strand);
      }

      // Animated falling liquid teardrop (bulbous bottom + tapered tail!)
      const dropGroup = new THREE.Mesh(new THREE.SphereGeometry(isVenom ? 0.0145 : 0.0095, 10, 8), liquidMat);
      dropGroup.scale.set(0.85, 1.55, 0.85);
      dropGroup.position.copy(a);
      fxGroup.add(dropGroup);

      drops.push({
        mesh: dropGroup,
        anchor: a.clone(),
        phase: (i / dripAnchors.length) * 1.15,
        speed: isVenom ? 0.68 + (i % 3) * 0.14 : 0.86 + (i % 2) * 0.15,
        fallDist: 0.2 + (i % 2) * 0.08,
        kind: 'drip',
        radius: 0.012,
      });
    }

    // Extra toxic rising vapor motes for Poison/Venom/Biohazard/Plaguebearer
    if (isVenom) {
      const vaporMat = new THREE.MeshBasicMaterial({
        color: '#84cc16',
        transparent: true,
        opacity: 0.65,
      });
      for (let v = 0; v < 6; v++) {
        const a = dripAnchors[v % dripAnchors.length];
        const mote = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 8, 8), vaporMat);
        mote.position.copy(a);
        fxGroup.add(mote);
        drops.push({
          mesh: mote,
          anchor: a.clone(),
          phase: v * 0.34,
          speed: 0.6 + v * 0.07,
          fallDist: 0.17,
          kind: 'rise',
          radius: 0.018,
        });
      }
    }
  } else if (s.fx === 'fire' || s.fx === 'sakura' || s.fx === 'holy' || s.fx === 'ice') {
    const colorMap: Record<string, string> = {
      fire: '#fb923c',
      sakura: '#f9a8d4',
      holy: '#fde047',
      ice: '#bae6fd',
    };
    const mat = new THREE.MeshBasicMaterial({
      color: colorMap[s.fx],
      transparent: true,
      opacity: 0.85,
    });
    const count = 6;
    for (let i = 0; i < count; i++) {
      const a = dripAnchors[i % dripAnchors.length];
      const geo =
        s.fx === 'ice'
          ? new THREE.OctahedronGeometry(0.009)
          : s.fx === 'sakura'
            ? new THREE.BoxGeometry(0.016, 0.004, 0.011)
            : new THREE.SphereGeometry(0.0075, 6, 6);
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(a);
      fxGroup.add(m);
      drops.push({
        mesh: m,
        anchor: a.clone(),
        phase: (i / count) * 1.5,
        speed: s.fx === 'fire' ? 1.15 + (i % 3) * 0.2 : 0.65 + (i % 3) * 0.15,
        fallDist: 0.15,
        kind: s.fx === 'sakura' ? 'drip' : 'rise',
        radius: 0.018,
      });
    }
  } else {
    // Cosmic / Electric / Plasma / Shadow / Glitch orbiting/crackling energy motes
    const mat = new THREE.MeshBasicMaterial({
      color: s.accent,
      transparent: true,
      opacity: 0.9,
    });
    const count = 6;
    for (let i = 0; i < count; i++) {
      const a = dripAnchors[i % dripAnchors.length];
      const geo =
        s.fx === 'glitch'
          ? new THREE.BoxGeometry(0.012, 0.012, 0.012)
          : new THREE.OctahedronGeometry(0.0085);
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(a);
      fxGroup.add(m);
      drops.push({
        mesh: m,
        anchor: a.clone(),
        phase: (i / count) * Math.PI * 2,
        speed: s.fx === 'electric' || s.fx === 'glitch' ? 4.5 : 2.1,
        fallDist: 0.04,
        kind: s.fx === 'electric' || s.fx === 'glitch' ? 'jitter' : 'orbit',
        radius: 0.036 + (i % 2) * 0.012,
      });
    }
  }

  root.userData.fxUpdate = (time: number) => {
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      if (d.kind === 'drip') {
        const cycle = (time * d.speed + d.phase) % 1.0;
        if (cycle < 0.38) {
          // Swell & cling to blade edge before detaching
          const grow = cycle / 0.38;
          d.mesh.position.set(d.anchor.x, d.anchor.y - grow * 0.012, d.anchor.z);
          d.mesh.scale.set(0.55 + grow * 0.65, 0.55 + grow * 1.15, 0.55 + grow * 0.65);
        } else {
          // Accelerate downward under gravity like heavy liquid venom/blood
          const t = (cycle - 0.38) / 0.62;
          const dropY = 0.012 + t * t * d.fallDist;
          const fade = Math.max(0.01, 1 - Math.max(0, t - 0.72) / 0.28);
          d.mesh.position.set(d.anchor.x, d.anchor.y - dropY, d.anchor.z);
          d.mesh.scale.set(0.85 * fade, (1.25 + t * 0.5) * fade, 0.85 * fade);
        }
      } else if (d.kind === 'rise') {
        const cycle = (time * d.speed + d.phase) % 1.0;
        const sway = Math.sin(time * 3.5 + i * 2.1) * d.radius;
        const fade = Math.sin(cycle * Math.PI);
        d.mesh.position.set(d.anchor.x + sway, d.anchor.y + cycle * d.fallDist, d.anchor.z + sway * 0.6);
        d.mesh.scale.setScalar(Math.max(0.05, fade));
      } else if (d.kind === 'orbit') {
        const ang = time * d.speed + d.phase;
        d.mesh.position.set(
          d.anchor.x + Math.cos(ang) * d.radius,
          d.anchor.y + Math.sin(ang * 1.4) * 0.022,
          d.anchor.z + Math.sin(ang) * d.radius
        );
        d.mesh.rotation.set(ang, ang * 0.7, 0);
      } else {
        const j = Math.floor(time * 16 + i * 3);
        const rx = Math.sin(j * 12.7) * d.radius;
        const ry = Math.cos(j * 9.3) * 0.03;
        const rz = Math.sin(j * 7.1) * d.radius;
        d.mesh.position.set(d.anchor.x + rx, d.anchor.y + ry, d.anchor.z + rz);
        d.mesh.rotation.set(j * 0.9, j * 1.4, 0);
      }
    }
  };
  // Prime initial pose
  (root.userData.fxUpdate as (time: number) => void)(0.35);
}

export function createKnifeVisual(t: KnifeType, s: KnifeSkin): THREE.Group {
  const root = new THREE.Group();
  const [bw, bh, bl] = t.blade;
  const texSet = getSkinTextureSet(s);

  const bladeMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    map: texSet.map,
    bumpMap: texSet.bumpMap,
    bumpScale: s.pattern === 'venom' || s.pattern === 'scales' || s.pattern === 'carbon' ? 0.011 : 0.005,
    metalness: s.pattern === 'venom' ? 0.62 : s.metal,
    roughness: s.pattern === 'venom' ? 0.24 : s.rough,
    clearcoat: s.clearcoat ?? (s.rarity >= 3 ? 0.85 : s.rarity >= 2 ? 0.45 : 0.15),
    clearcoatRoughness: 0.14,
    iridescence: s.iridescence ?? (s.pattern === 'fade' ? 0.95 : 0),
    iridescenceIOR: 1.45,
    emissive: texSet.emissiveMap
      ? new THREE.Color(s.fx === 'venom' ? '#a3e635' : '#ffffff')
      : s.glow > 0
        ? new THREE.Color(s.accent || s.color)
        : new THREE.Color('#000000'),
    emissiveIntensity: texSet.emissiveMap
      ? Math.min(0.85, Math.max(0.55, s.glow * 0.68))
      : Math.min(0.28, s.glow * 0.22),
  });
  if (texSet.emissiveMap) {
    bladeMat.emissiveMap = texSet.emissiveMap;
  }

  const gripMat = makeKnifeGripMat(s);
  const ringMat = makeKnifeRingMat(s);
  const hwMat = makeSteelHardwareMat();
  const edgeMat = makeHonedEdgeMat(s);
  const dripAnchors: THREE.Vector3[] = [];

  if (t.silhouette === 'karambit') {
    // Reference-accurate sculpted Tactical Karambit (ergonomic finger grooves, jimping, screws, anodized ring, hawkbill claw)
    const scale = 1.05;
    const karambitGroup = new THREE.Group();
    karambitGroup.scale.setScalar(scale);
    root.add(karambitGroup);

    // 1. Curved Raptor-Claw Hawkbill Blade (built in XY plane, rotated so blade sweeps forward & down)
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.0, 0.048); // Spine base
    bladeShape.bezierCurveTo(0.09, 0.068, 0.195, 0.038, 0.258, -0.078); // Swept outer spine to razor claw tip
    bladeShape.bezierCurveTo(0.185, -0.015, 0.095, -0.008, 0.012, -0.022); // Deep concave hawkbill edge
    bladeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.007,
      bevelSize: 0.004,
      bevelSegments: 3,
      curveSegments: 24,
    });
    bladeGeo.translate(0, 0, -0.006);
    normalizeBladeUVs(bladeGeo);
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.castShadow = true;
    karambitGroup.add(blade);

    // 2. Gleaming Honed Inner Cutting Edge Ribbon
    const edgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.014, -0.023, 0),
      new THREE.Vector3(0.088, -0.013, 0),
      new THREE.Vector3(0.175, -0.02, 0),
      new THREE.Vector3(0.256, -0.076, 0),
    ]);
    const edgeGeo = new THREE.TubeGeometry(edgeCurve, 22, 0.0038, 6, false);
    const edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);
    karambitGroup.add(edgeMesh);

    // 3. Sculpted Curved Secondary Grind / Fuller Ridge on both sides
    const ridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, 0.022, 0),
      new THREE.Vector3(0.11, 0.026, 0),
      new THREE.Vector3(0.19, 0.004, 0),
      new THREE.Vector3(0.245, -0.056, 0),
    ]);
    const ridgeGeo = new THREE.TubeGeometry(ridgeCurve, 18, 0.0022, 6, false);
    const ridgeMat = s.fx === 'venom'
      ? edgeMat
      : new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.88, roughness: 0.34 });
    const ridge = new THREE.Mesh(ridgeGeo, ridgeMat);
    ridge.scale.set(1, 1, 3.6);
    karambitGroup.add(ridge);

    // 4. Sculpted Curved Knurled Polymer Handle with 3 Ergonomic Finger Grooves
    const gripShape = new THREE.Shape();
    gripShape.moveTo(0.018, 0.045); // Front bolster top
    gripShape.lineTo(0.012, 0.068); // Thumb ramp rise
    gripShape.bezierCurveTo(-0.045, 0.088, -0.115, 0.072, -0.175, 0.005); // Curved spine arc
    gripShape.lineTo(-0.185, -0.02); // Butt end top
    gripShape.lineTo(-0.145, -0.052); // Butt transition to ring
    // 3 distinct carved finger notches along underside
    gripShape.quadraticCurveTo(-0.125, -0.018, -0.105, -0.036); // Groove 3
    gripShape.quadraticCurveTo(-0.082, 0.008, -0.058, -0.022);  // Groove 2
    gripShape.quadraticCurveTo(-0.032, 0.02, -0.008, -0.026);   // Groove 1
    gripShape.lineTo(0.018, -0.036); // Flared finger guard point
    gripShape.closePath();

    const gripGeo = new THREE.ExtrudeGeometry(gripShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.003,
      bevelSegments: 2,
      curveSegments: 20,
    });
    gripGeo.translate(0, 0, -0.013);
    const grip = new THREE.Mesh(gripGeo, gripMat);
    grip.castShadow = true;
    karambitGroup.add(grip);

    // 5. Flared Triangular Bolster Guard Plates (both sides)
    const bolsterShape = new THREE.Shape();
    bolsterShape.moveTo(-0.028, 0.042);
    bolsterShape.lineTo(0.022, 0.054);
    bolsterShape.lineTo(0.022, -0.025);
    bolsterShape.lineTo(-0.036, 0.008);
    bolsterShape.closePath();
    const bolsterGeo = new THREE.ExtrudeGeometry(bolsterShape, {
      depth: 0.042,
      bevelEnabled: true,
      bevelThickness: 0.002,
      bevelSize: 0.002,
      bevelSegments: 1,
    });
    bolsterGeo.translate(0, 0, -0.021);
    const bolster = new THREE.Mesh(bolsterGeo, gripMat);
    karambitGroup.add(bolster);

    // 6. Spine & Butt Jimping Teeth Ridges (matching reference ridges!)
    for (let j = 0; j < 7; j++) {
      const jt = j / 6;
      const jx = 0.005 - jt * 0.068;
      const jy = 0.066 + Math.sin(jt * Math.PI) * 0.014;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.01, 0.031), gripMat);
      tooth.position.set(jx, jy, 0);
      tooth.rotation.z = 0.15 - jt * 0.45;
      karambitGroup.add(tooth);
    }
    for (let j = 0; j < 5; j++) {
      const jt = j / 4;
      const jx = -0.115 - jt * 0.055;
      const jy = 0.058 - jt * 0.056;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.01, 0.031), gripMat);
      tooth.position.set(jx, jy, 0);
      tooth.rotation.z = 0.55 + jt * 0.35;
      karambitGroup.add(tooth);
    }

    // 7. Recessed Metallic Grip Panel + Twin Hex Screw Fasteners
    const inlay = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.016, 0.042), hwMat);
    inlay.position.set(-0.088, 0.034, 0);
    inlay.rotation.z = 0.38;
    karambitGroup.add(inlay);
    const screwPositions = [
      [-0.066, 0.044],
      [-0.112, 0.026],
      [0.014, 0.046],
    ];
    for (const [sx, sy] of screwPositions) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.045, 6), hwMat);
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(sx, sy, 0);
      karambitGroup.add(bolt);
    }

    // 8. Hollow Chamfered Anodized Retention Ring (rainbow Fade ring when Fade skin!)
    const ringPivot = new THREE.Group();
    ringPivot.position.set(-0.184, -0.068, 0);
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.0105, 14, 28), ringMat);
    outerRing.scale.set(1, 1, 1.35);
    outerRing.castShadow = true;
    ringPivot.add(outerRing);
    // Crisp beveled collar lip joining handle into ring
    const ringNeck = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.024, 0.024), ringMat);
    ringNeck.position.set(0.025, 0.026, 0);
    ringNeck.rotation.z = -0.68;
    ringPivot.add(ringNeck);
    karambitGroup.add(ringPivot);

    // Orient karambit cleanly so claw points forward along -Z in first-person & side-profile view
    karambitGroup.rotation.y = Math.PI / 2;

    // Drip anchors along inner curved edge of karambit blade
    dripAnchors.push(
      new THREE.Vector3(0, -0.021 * scale, -0.06 * scale),
      new THREE.Vector3(0, -0.018 * scale, -0.125 * scale),
      new THREE.Vector3(0, -0.032 * scale, -0.188 * scale),
      new THREE.Vector3(0, -0.072 * scale, -0.252 * scale)
    );
  } else if (t.silhouette === 'push') {
    // Sculpted Menacing Punch Dagger (broad diamond spearhead + recessed fuller + serrated shoulders + T-grip)
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0, bl * 0.96); // Razor tip
    bladeShape.quadraticCurveTo(bw * 0.34, bl * 0.56, bw * 0.68, bl * 0.24); // Swept right edge
    bladeShape.lineTo(bw * 0.52, bl * 0.16); // Serration notch
    bladeShape.lineTo(bw * 0.72, bl * 0.08); // Barb tooth
    bladeShape.lineTo(bw * 0.42, 0);
    bladeShape.lineTo(-bw * 0.42, 0);
    bladeShape.lineTo(-bw * 0.72, bl * 0.08); // Barb tooth
    bladeShape.lineTo(-bw * 0.52, bl * 0.16); // Serration notch
    bladeShape.lineTo(-bw * 0.68, bl * 0.24); // Swept left edge
    bladeShape.quadraticCurveTo(-bw * 0.34, bl * 0.56, 0, bl * 0.96);
    bladeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: bh * 0.48,
      bevelEnabled: true,
      bevelThickness: bh * 0.36,
      bevelSize: 0.0045,
      bevelSegments: 3,
      curveSegments: 16,
    });
    bladeGeo.translate(0, 0, -bh * 0.24);
    normalizeBladeUVs(bladeGeo);
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.rotation.x = -Math.PI / 2;
    blade.position.set(0, 0, -0.02);
    blade.castShadow = true;
    root.add(blade);

    // Raised Central Diamond Spine Ridge + Hollow Fuller Groove
    const ridgeGeo = new THREE.ConeGeometry(bw * 0.22, bl * 0.82, 4);
    ridgeGeo.rotateX(-Math.PI / 2);
    ridgeGeo.scale(0.85, 0.42, 1);
    const ridge = new THREE.Mesh(ridgeGeo, s.fx === 'venom' ? edgeMat : hwMat);
    ridge.position.set(0, 0.009, -0.02 - bl * 0.44);
    root.add(ridge);
    const ridgeBottom = ridge.clone();
    ridgeBottom.position.y = -0.009;
    root.add(ridgeBottom);

    // Glowing liquid edge trim rails when special FX (e.g. Poison!)
    if (s.fx === 'venom' || s.fx === 'fire' || s.fx === 'electric' || s.fx === 'plasma' || s.fx === 'ice') {
      for (const side of [-1, 1]) {
        const edgeCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * bw * 0.68, 0, -0.02 - bl * 0.24),
          new THREE.Vector3(side * bw * 0.38, 0, -0.02 - bl * 0.58),
          new THREE.Vector3(0, 0, -0.02 - bl * 0.96),
        ]);
        const edgeTube = new THREE.Mesh(new THREE.TubeGeometry(edgeCurve, 14, 0.0046, 6, false), edgeMat);
        root.add(edgeTube);
      }
    }

    // Sculpted Flared Steel Neck & Collar Bolster
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.019, 0.024, 8), ringMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0, -0.012);
    root.add(collar);

    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.024, 0.068), gripMat);
    stem.position.set(0, 0, 0.024);
    root.add(stem);

    // Ergonomic Contoured Knurled T-Grip Handle with Finger Ribs + End Hex Caps
    const tGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, t.handle * 1.28, 12), gripMat);
    tGrip.rotation.z = Math.PI / 2;
    tGrip.position.set(0, 0, 0.066);
    tGrip.castShadow = true;
    root.add(tGrip);

    for (const gx of [-0.042, -0.016, 0.016, 0.042]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.0195, 0.0036, 6, 14), ringMat);
      rib.rotation.y = Math.PI / 2;
      rib.position.set(gx, 0, 0.066);
      root.add(rib);
    }
    for (const sx of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.017, 0.014, 6), hwMat);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(sx * (t.handle * 0.68), 0, 0.066);
      root.add(cap);
    }

    // Drip anchors along punch dagger shoulders, edges, and menacing tip
    dripAnchors.push(
      new THREE.Vector3(bw * 0.62, -0.004, -0.02 - bl * 0.24),
      new THREE.Vector3(-bw * 0.62, -0.004, -0.02 - bl * 0.24),
      new THREE.Vector3(bw * 0.34, -0.004, -0.02 - bl * 0.58),
      new THREE.Vector3(-bw * 0.34, -0.004, -0.02 - bl * 0.58),
      new THREE.Vector3(0, -0.006, -0.02 - bl * 0.94)
    );
  } else if (t.silhouette === 'butterfly') {
    // Dramatic Sculpted Balisong (clip-point curved blade + cutout slots + twin skeletonized channel handles)
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-bw * 0.48, 0);
    bladeShape.lineTo(bw * 0.46, 0);
    bladeShape.lineTo(bw * 0.42, bl * 0.42);
    bladeShape.quadraticCurveTo(bw * 0.38, bl * 0.72, 0.004, bl); // Sweeping curved belly
    bladeShape.lineTo(-bw * 0.14, bl * 0.8); // Aggressive clip swedge
    bladeShape.lineTo(-bw * 0.38, bl * 0.55);
    bladeShape.lineTo(-bw * 0.48, 0);
    bladeShape.closePath();

    // Decorative cutout fuller hole for authentic balisong aesthetic
    const hole = new THREE.Path();
    hole.absellipse(0, bl * 0.28, bw * 0.12, bl * 0.08, 0, Math.PI * 2, false, 0);
    bladeShape.holes.push(hole);

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: bh * 0.52,
      bevelEnabled: true,
      bevelThickness: bh * 0.25,
      bevelSize: 0.0035,
      bevelSegments: 2,
      curveSegments: 16,
    });
    bladeGeo.translate(0, 0, -bh * 0.26);
    normalizeBladeUVs(bladeGeo);
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.rotation.x = -Math.PI / 2;
    blade.position.set(0, 0, -0.01);
    blade.castShadow = true;
    root.add(blade);

    // Honed spine & pivot housing
    const tang = new THREE.Mesh(new THREE.BoxGeometry(bw * 1.48, bh * 1.4, 0.032), ringMat);
    tang.position.set(0, 0, 0.008);
    root.add(tang);

    // Twin skeletonized handles fanned open slightly with weight-reduction holes & pivot pins
    for (const side of [-1, 1]) {
      const hShape = new THREE.Shape();
      hShape.moveTo(-0.011, 0);
      hShape.lineTo(0.011, 0);
      hShape.lineTo(0.013, t.handle);
      hShape.lineTo(-0.013, t.handle);
      hShape.closePath();
      for (const frac of [0.28, 0.52, 0.76]) {
        const slot = new THREE.Path();
        slot.absellipse(0, t.handle * frac, 0.0045, 0.012, 0, Math.PI * 2, false, 0);
        hShape.holes.push(slot);
      }
      const hGeo = new THREE.ExtrudeGeometry(hShape, {
        depth: 0.022,
        bevelEnabled: true,
        bevelThickness: 0.0025,
        bevelSize: 0.0015,
        bevelSegments: 1,
      });
      hGeo.translate(0, 0, -0.011);
      const hMesh = new THREE.Mesh(hGeo, gripMat);
      hMesh.rotation.x = Math.PI / 2;
      hMesh.rotation.z = side * 0.075;
      hMesh.position.set(side * 0.024, 0, 0.018);
      hMesh.castShadow = true;
      root.add(hMesh);

      // Pivot bolt pin
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.036, 8), hwMat);
      pin.position.set(side * 0.022, 0, 0.018);
      root.add(pin);
    }
    // Bite-handle latch clip
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.04), hwMat);
    latch.position.set(0.038, 0, 0.018 + t.handle + 0.018);
    latch.rotation.y = 0.25;
    root.add(latch);

    dripAnchors.push(
      new THREE.Vector3(bw * 0.34, -0.004, -0.01 - bl * 0.35),
      new THREE.Vector3(bw * 0.22, -0.004, -0.01 - bl * 0.68),
      new THREE.Vector3(0, -0.005, -0.01 - bl * 0.96)
    );
  } else if (t.silhouette === 'throwing') {
    // Aerodynamic Kunai / Fang Leaf-Blade with central ridge, spine cutout & cord-wrapped balance ring
    const shape = new THREE.Shape();
    shape.moveTo(0, bl);
    shape.bezierCurveTo(bw * 0.72, bl * 0.64, bw * 0.68, bl * 0.22, bw * 0.22, 0);
    shape.lineTo(-bw * 0.22, 0);
    shape.bezierCurveTo(-bw * 0.68, bl * 0.22, -bw * 0.72, bl * 0.64, 0, bl);
    shape.closePath();

    const slot = new THREE.Path();
    slot.absellipse(0, bl * 0.34, bw * 0.14, bl * 0.13, 0, Math.PI * 2, false, 0);
    shape.holes.push(slot);

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: bh * 0.5,
      bevelEnabled: true,
      bevelThickness: bh * 0.3,
      bevelSize: 0.003,
      bevelSegments: 2,
      curveSegments: 18,
    });
    geo.translate(0, 0, -bh * 0.25);
    normalizeBladeUVs(geo);
    const blade = new THREE.Mesh(geo, bladeMat);
    blade.rotation.x = -Math.PI / 2;
    blade.position.set(0, 0, -0.02);
    blade.castShadow = true;
    root.add(blade);

    // Cord-wrapped grip shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, t.handle, 10), gripMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.set(0, 0, t.handle * 0.5 - 0.018);
    root.add(shaft);
    for (let r = 0; r < 5; r++) {
      const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.0145, 0.0032, 6, 12), ringMat);
      wrap.position.set(0, 0, -0.006 + r * (t.handle * 0.19));
      root.add(wrap);
    }
    // Signature large Kunai balance ring
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.0075, 10, 22), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0, t.handle + 0.014);
    root.add(ring);

    dripAnchors.push(
      new THREE.Vector3(bw * 0.42, -0.004, -0.02 - bl * 0.35),
      new THREE.Vector3(-bw * 0.42, -0.004, -0.02 - bl * 0.35),
      new THREE.Vector3(0, -0.005, -0.02 - bl * 0.96)
    );
  } else {
    // Tactical Combat Dagger (swept spear-point + diamond spine + serrated teeth + S-curved crossguard + crusher pommel)
    const shape = new THREE.Shape();
    shape.moveTo(0, bl); // Point
    shape.quadraticCurveTo(bw * 0.42, bl * 0.72, bw * 0.5, bl * 0.28);
    shape.lineTo(bw * 0.36, bl * 0.22); // Serration
    shape.lineTo(bw * 0.52, bl * 0.14);
    shape.lineTo(bw * 0.44, 0);
    shape.lineTo(-bw * 0.44, 0);
    shape.lineTo(-bw * 0.52, bl * 0.14);
    shape.lineTo(-bw * 0.36, bl * 0.22);
    shape.lineTo(-bw * 0.5, bl * 0.28);
    shape.quadraticCurveTo(-bw * 0.42, bl * 0.72, 0, bl);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: bh * 0.46,
      bevelEnabled: true,
      bevelThickness: bh * 0.32,
      bevelSize: 0.0035,
      bevelSegments: 3,
      curveSegments: 16,
    });
    geo.translate(0, 0, -bh * 0.23);
    normalizeBladeUVs(geo);
    const blade = new THREE.Mesh(geo, bladeMat);
    blade.rotation.x = -Math.PI / 2;
    blade.position.set(0, 0, -0.02);
    blade.castShadow = true;
    root.add(blade);

    // Fuller groove / spine ridge
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(bw * 0.14, bh * 1.15, bl * 0.65), hwMat);
    ridge.position.set(0, 0, -0.02 - bl * 0.38);
    root.add(ridge);

    // Sculpted Curved Crossguard with Quillon Tips
    const guardBar = new THREE.Mesh(new THREE.BoxGeometry(bw * 2.55, bh * 1.5, 0.024), ringMat);
    guardBar.position.set(0, 0, -0.01);
    root.add(guardBar);
    for (const side of [-1, 1]) {
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), hwMat);
      tip.position.set(side * bw * 1.32, 0, -0.018);
      root.add(tip);
    }

    // Ergonomic Grooved Handle with Metallic Spacer Rings
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.021, t.handle, 12), gripMat);
    grip.rotation.x = Math.PI / 2;
    grip.position.set(0, 0, t.handle * 0.5);
    grip.castShadow = true;
    root.add(grip);
    for (const frac of [0.22, 0.5, 0.78]) {
      const spacer = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.0032, 6, 14), ringMat);
      spacer.position.set(0, 0, t.handle * frac);
      root.add(spacer);
    }

    // Spiked Crusher Pommel
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.026), ringMat);
    pommel.scale.set(1, 0.85, 1.35);
    pommel.position.set(0, 0, t.handle + 0.018);
    root.add(pommel);

    dripAnchors.push(
      new THREE.Vector3(bw * 0.42, -0.004, -0.02 - bl * 0.32),
      new THREE.Vector3(-bw * 0.42, -0.004, -0.02 - bl * 0.32),
      new THREE.Vector3(bw * 0.24, -0.004, -0.02 - bl * 0.68),
      new THREE.Vector3(0, -0.005, -0.02 - bl * 0.96)
    );
  }

  // Attach animated venom drips, fire embers, frost crystals, or mythic aura motes
  attachKnifeFx(root, s, dripAnchors);

  return root;
}

export function createCrateKiosk(pos: THREE.Vector3): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);

  const counterMat = new THREE.MeshStandardMaterial({ color: '#d98a1c', roughness: 0.6, metalness: 0.15 });
  const darkWood = new THREE.MeshStandardMaterial({ color: '#4f3520', roughness: 0.85, metalness: 0.05 });
  const goldTrim = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.28, metalness: 0.85 });

  // Base counter
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.15, 1.3), counterMat);
  base.position.y = 0.575;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Tabletop lip
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.14, 1.5), darkWood);
  top.position.y = 1.2;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);

  // Corner posts + awning roof
  for (const sx of [-1.18, 1.18]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.35, 0.14), darkWood);
    post.position.set(sx, 1.9, -0.45);
    post.castShadow = true;
    g.add(post);
  }
  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.18, 1.45), counterMat);
  awning.position.set(0, 2.55, 0.0);
  awning.rotation.x = 0.16;
  awning.castShadow = true;
  g.add(awning);

  // Decorative supply crate sitting on counter
  const miniCrate = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.55), goldTrim);
  miniCrate.position.set(0, 1.55, 0);
  miniCrate.rotation.y = 0.28;
  miniCrate.castShadow = true;
  g.add(miniCrate);

  return g;
}

export function createPedestal(pos: THREE.Vector3): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);

  const stone = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.78, metalness: 0.15 });
  const rim = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.3, metalness: 0.85 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.3, 0.24, 12), stone);
  base.position.y = 0.12;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.05, 0.18, 12), rim);
  deck.position.y = 0.31;
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  return g;
}
