import * as THREE from 'three';
import { CityAABB } from './city';
import { getGunDamage, getGunFireInterval, getGunMaxHp, getGunRange, getGunRepairCost } from './gameData';
import { createSignSprite } from './textures';
import {
  TURRET_BULLET_DEFS,
  TURRET_NAMES,
  getTurretSkinById,
  type TurretBulletType,
} from './turretData';

export interface TargetableBot {
  id: number;
  group: THREE.Group;
  dead: boolean;
}

export class BattleRoyaleArena {
  public readonly group = new THREE.Group();
  public readonly groundCrackGroup = new THREE.Group();
  public readonly colliders: CityAABB[] = [];
  public riseProgress = 0; // 0 = underground, 1 = fully risen

  private readonly crackMat: THREE.MeshBasicMaterial;
  private readonly dustRings: THREE.Mesh[] = [];
  private readonly beacons: THREE.Mesh[] = [];
  private elapsed = 0;

  constructor() {
    this.group.position.y = -18;
    this.group.visible = false;

    const concreteMat = new THREE.MeshStandardMaterial({ color: '#4b5563', roughness: 0.88, metalness: 0.14 });
    const steelMat = new THREE.MeshStandardMaterial({ color: '#27303c', roughness: 0.48, metalness: 0.72 });
    const hazardMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.52, metalness: 0.25 });
    const neonRed = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    const neonCyan = new THREE.MeshBasicMaterial({ color: '#38bdf8' });

    // Ground fissure crack rings (sit at ground level y = 0.03 and glow when breaking open)
    this.crackMat = new THREE.MeshBasicMaterial({
      color: '#ff6b1a',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const fissureRadii: [number, number][] = [
      [11, 12.2],
      [22, 23.1],
      [34, 35.4],
    ];
    for (const [inner, outer] of fissureRadii) {
      const ring = new THREE.Mesh(new THREE.RingGeometry(inner, outer, 32), this.crackMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.035;
      this.groundCrackGroup.add(ring);
    }
    // Radial crack lines shooting out from the arena core
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const crack = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 36), this.crackMat);
      crack.rotation.x = -Math.PI / 2;
      crack.rotation.z = ang;
      crack.position.set(Math.sin(ang) * 18, 0.038, Math.cos(ang) * 18);
      this.groundCrackGroup.add(crack);
    }

    // Rising dust shockwave rings around base
    const dustMat = new THREE.MeshBasicMaterial({
      color: '#d6d3d1',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 3; i++) {
      const d = new THREE.Mesh(new THREE.RingGeometry(8 + i * 9, 11 + i * 9, 28), dustMat.clone());
      d.rotation.x = -Math.PI / 2;
      d.position.y = 0.35 + i * 0.2;
      this.groundCrackGroup.add(d);
      this.dustRings.push(d);
    }

    // Central Battle Royale Supply Drop Platform (flush octagon pad, walkable)
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.7, 0.14, 8), steelMat);
    pad.position.set(0, 0.07, 4);
    pad.receiveShadow = true;
    this.group.add(pad);
    const padRing = new THREE.Mesh(new THREE.RingGeometry(4.5, 5.0, 24), neonCyan);
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.set(0, 0.16, 4);
    this.group.add(padRing);

    // 4 Corner Battle Royale Watchtowers (fully solid bases)
    const towers: [number, number][] = [
      [-28, -28],
      [28, -28],
      [-28, 28],
      [28, 28],
    ];
    for (const [tx, tz] of towers) {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);

      const base = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.2, 5.6), concreteMat);
      base.position.y = 2.6;
      base.castShadow = true;
      base.receiveShadow = true;
      tg.add(base);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.48, 6.0), hazardMat);
      trim.position.y = 5.2;
      tg.add(trim);

      // Steel upper cage pillars & roof
      for (const sx of [-2.4, 2.4]) {
        for (const sz of [-2.4, 2.4]) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.4, 0.45), steelMat);
          p.position.set(sx, 7.1, sz);
          p.castShadow = true;
          tg.add(p);
        }
      }
      const roof = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.45, 6.2), steelMat);
      roof.position.y = 8.95;
      roof.castShadow = true;
      tg.add(roof);

      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 10), neonRed);
      beacon.position.y = 9.65;
      tg.add(beacon);
      this.beacons.push(beacon);

      this.group.add(tg);
      this.colliders.push({
        minX: tx - 2.9,
        maxX: tx + 2.9,
        minY: 0,
        maxY: 9.2,
        minZ: tz - 2.9,
        maxZ: tz + 2.9,
      });
    }

    // 8 Reinforced Tactical Barricades / Jersey Barriers for Battle Royale gunfights
    const barrierSpecs: [number, number, number, number][] = [
      [-10, 4, 1.1, 6.0],
      [10, 4, 1.1, 6.0],
      [0, -10, 6.8, 1.1],
      [0, 18, 6.8, 1.1],
      [-22, 4, 1.2, 7.2],
      [22, 4, 1.2, 7.2],
      [-14, -22, 7.2, 1.2],
      [14, 22, 7.2, 1.2],
    ];
    for (const [bx, bz, bw, bd] of barrierSpecs) {
      const bg = new THREE.Group();
      bg.position.set(bx, 0, bz);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(bw, 1.75, bd), concreteMat);
      wall.position.y = 0.875;
      wall.castShadow = true;
      wall.receiveShadow = true;
      bg.add(wall);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.08, 0.28, bd + 0.08), hazardMat);
      stripe.position.y = 1.65;
      bg.add(stripe);

      const topPlate = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.14, 0.14, bd + 0.14), steelMat);
      topPlate.position.y = 1.82;
      bg.add(topPlate);

      this.group.add(bg);
      this.colliders.push({
        minX: bx - bw / 2 - 0.08,
        maxX: bx + bw / 2 + 0.08,
        minY: 0,
        maxY: 1.95,
        minZ: bz - bd / 2 - 0.08,
        maxZ: bz + bd / 2 + 0.08,
      });
    }

    // 4 Outer Reinforced Bunker Gate Walls along ±37m road perimeter (all 4 sides)
    const gateWalls: [number, number, number, number][] = [
      [-18, -37.5, 13.0, 1.5],
      [18, -37.5, 13.0, 1.5],
      [-18, 37.5, 13.0, 1.5],
      [18, 37.5, 13.0, 1.5],
      [-37.5, -18, 1.5, 13.0],
      [-37.5, 18, 1.5, 13.0],
      [37.5, -18, 1.5, 13.0],
      [37.5, 18, 1.5, 13.0],
    ];
    for (const [gx, gz, gw, gd] of gateWalls) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(gw, 3.4, gd), steelMat);
      wall.position.set(gx, 1.7, gz);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.group.add(wall);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.2, 0.3, gd + 0.2), hazardMat);
      cap.position.set(gx, 3.5, gz);
      this.group.add(cap);

      this.colliders.push({
        minX: gx - gw / 2 - 0.1,
        maxX: gx + gw / 2 + 0.1,
        minY: 0,
        maxY: 3.7,
        minZ: gz - gd / 2 - 0.1,
        maxZ: gz + gd / 2 + 0.1,
      });
    }

    // Stronghold Citadel Bastions & Low-Clearance Slide Tunnel Arches around plaza (slide [C] passes under!)
    const strongholdSlideArches: [number, number, number, number][] = [
      [0, -37.5, 6.2, 1.6],
      [0, 37.5, 6.2, 1.6],
      [-37.5, 0, 1.6, 6.2],
      [37.5, 0, 1.6, 6.2],
    ];
    for (const [sx, sz, sw, sd] of strongholdSlideArches) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(sw, 1.55, sd), steelMat);
      beam.position.set(sx, 2.05, sz);
      beam.castShadow = true;
      beam.receiveShadow = true;
      this.group.add(beam);

      const neon = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.15, 0.16, sd + 0.15), neonCyan);
      neon.position.set(sx, 1.28, sz);
      this.group.add(neon);

      const crest = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.2, 0.24, sd + 0.2), hazardMat);
      crest.position.set(sx, 2.9, sz);
      this.group.add(crest);

      this.colliders.push({
        minX: sx - sw / 2,
        maxX: sx + sw / 2,
        minY: 1.25,
        maxY: 3.1,
        minZ: sz - sd / 2,
        maxZ: sz + sd / 2,
      });
    }

    // 4 Outer Stronghold Corner Citadels (±53m along avenues, keeping city ring open)
    const bastionWalls: [number, number, number, number][] = [
      [-52, -32, 2.2, 9.0],
      [52, -32, 2.2, 9.0],
      [-52, 32, 2.2, 9.0],
      [52, 32, 2.2, 9.0],
    ];
    for (const [bx, bz, bw, bd] of bastionWalls) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(bw, 3.2, bd), concreteMat);
      wall.position.set(bx, 1.6, bz);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.group.add(wall);
      const top = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.18, 0.28, bd + 0.18), hazardMat);
      top.position.set(bx, 3.3, bz);
      this.group.add(top);
      this.colliders.push({
        minX: bx - bw / 2 - 0.1,
        maxX: bx + bw / 2 + 0.1,
        minY: 0,
        maxY: 3.5,
        minZ: bz - bd / 2 - 0.1,
        maxZ: bz + bd / 2 + 0.1,
      });
    }
  }

  public getActiveColliders(): CityAABB[] {
    return this.riseProgress > 0.2 ? this.colliders : [];
  }

  public update(dt: number, active: boolean): void {
    this.elapsed += dt;
    const prev = this.riseProgress;
    if (active) {
      this.riseProgress = Math.min(1, this.riseProgress + dt * 0.48);
    } else {
      this.riseProgress = Math.max(0, this.riseProgress - dt * 0.55);
    }

    const risingNow = active && this.riseProgress < 0.99;
    this.group.visible = this.riseProgress > 0.01;
    // Ease-out cubic rise from -18m underground to 0m surface
    const eased = 1 - Math.pow(1 - this.riseProgress, 3);
    this.group.position.y = -18 * (1 - eased);

    // Glow ground fissures intensely while breaking open, then fade to subtle perimeter ember
    const crackOpacity = risingNow
      ? 0.85
      : active
        ? 0.22 + Math.sin(this.elapsed * 3.5) * 0.08
        : 0;
    this.crackMat.opacity = crackOpacity;
    this.groundCrackGroup.visible = crackOpacity > 0.02;

    // Expanding dust shockwave rings during emergence
    for (let i = 0; i < this.dustRings.length; i++) {
      const r = this.dustRings[i];
      const mat = r.material as THREE.MeshBasicMaterial;
      if (risingNow || (this.riseProgress > 0 && prev !== this.riseProgress)) {
        const wave = (this.elapsed * 0.85 + i * 0.33) % 1;
        r.scale.setScalar(0.8 + wave * 1.45);
        mat.opacity = (1 - wave) * (active ? 0.48 : 0.22);
      } else {
        mat.opacity = 0;
      }
    }

    // Pulse tower warning beacons
    const pulse = 0.82 + Math.sin(this.elapsed * 5.2) * 0.25;
    for (const b of this.beacons) {
      b.scale.setScalar(pulse);
    }
  }
}

export interface TurretTargetInfo {
  index: number;
  pos: THREE.Vector3;
  destroyed: boolean;
}

interface TurretActor {
  index: number;
  name: string;
  skinId: number;
  bulletType: TurretBulletType;
  root: THREE.Group;
  head: THREE.Group;
  muzzle: THREE.Mesh;
  ringMat: THREE.MeshStandardMaterial;
  bodyMat: THREE.MeshStandardMaterial;
  barrelMat: THREE.MeshStandardMaterial;
  flashMat: THREE.MeshBasicMaterial;
  tracerLine: THREE.Line;
  tracerMat: THREE.LineBasicMaterial;
  tracerTimer: number;
  muzzleTimer: number;
  cooldown: number;
  pos: THREE.Vector3;
  sign: THREE.Sprite;
  hp: number;
  maxHp: number;
  destroyed: boolean;
  hitFlash: number;
  hpBarBg: THREE.Mesh;
  hpBarFill: THREE.Mesh;
  hpBarMat: THREE.MeshBasicMaterial;
  smokePuff: THREE.Mesh;
  smokeTimer: number;
}

function tierColor(level: number): string {
  if (level >= 10) return '#facc15';
  if (level >= 7) return '#f43f5e';
  if (level >= 4) return '#f59e0b';
  if (level >= 2) return '#38bdf8';
  return '#94a3b8';
}

export class GunEmplacements {
  public readonly group = new THREE.Group();
  public readonly colliders: CityAABB[] = [];
  public readonly interactPositions: THREE.Vector3[] = [];

  private readonly turrets: TurretActor[] = [];
  private shownLevel = 1;

  constructor(initialLevel: number, initialSkins?: number[], initialBullets?: TurretBulletType[]) {
    this.shownLevel = Math.max(1, initialLevel);
    const positions: THREE.Vector3[] = [
      new THREE.Vector3(-16, 0, -4),
      new THREE.Vector3(16, 0, -4),
      new THREE.Vector3(-16, 0, 14),
      new THREE.Vector3(16, 0, 14),
      new THREE.Vector3(0, 0, -24),
      new THREE.Vector3(0, 0, 26),
    ];

    const baseMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.48, metalness: 0.72 });
    const hpBgMat = new THREE.MeshBasicMaterial({ color: '#0f172a', side: THREE.DoubleSide });
    const smokeBaseMat = new THREE.MeshBasicMaterial({
      color: '#475569',
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const maxHp = getGunMaxHp(this.shownLevel);

    for (let i = 0; i < positions.length; i++) {
      const p = positions[i];
      const skinId = initialSkins?.[i] ?? 0;
      const bulletType = initialBullets?.[i] ?? 'normal';
      const skin = getTurretSkinById(skinId);
      const bDef = TURRET_BULLET_DEFS[bulletType] || TURRET_BULLET_DEFS.normal;

      const root = new THREE.Group();
      root.position.copy(p);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: skin.bodyColor,
        roughness: skin.roughness,
        metalness: skin.metalness,
      });
      const barrelMat = new THREE.MeshStandardMaterial({
        color: skin.barrelColor,
        roughness: 0.28,
        metalness: 0.9,
      });
      const flashMat = new THREE.MeshBasicMaterial({
        color: bDef.muzzleColor,
        transparent: true,
        opacity: 0.9,
      });

      // Solid armored turret pedestal
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.92, 0.45, 8), baseMat);
      pad.position.y = 0.225;
      pad.castShadow = true;
      pad.receiveShadow = true;
      root.add(pad);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.92, 8), baseMat);
      post.position.y = 0.82;
      post.castShadow = true;
      root.add(post);

      const ringMat = new THREE.MeshStandardMaterial({
        color: skin.ringColor,
        emissive: skin.ringColor,
        emissiveIntensity: 0.85,
        roughness: 0.28,
        metalness: 0.6,
      });
      const tierRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 8, 18), ringMat);
      tierRing.rotation.x = Math.PI / 2;
      tierRing.position.y = 1.05;
      root.add(tierRing);

      // Rotating twin-barrel gun head
      const head = new THREE.Group();
      head.position.y = 1.48;

      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.44, 0.88), bodyMat);
      chassis.castShadow = true;
      head.add(chassis);

      const ammo = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.28, 0.38), ringMat);
      ammo.position.set(0.42, -0.02, -0.08);
      head.add(ammo);

      for (const sx of [-0.15, 0.15]) {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 1.15, 8), barrelMat);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(sx, 0.04, 0.78);
        barrel.castShadow = true;
        head.add(barrel);
      }

      const muzzle = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.56, 8), flashMat);
      muzzle.rotation.x = Math.PI / 2;
      muzzle.position.set(0, 0.04, 1.5);
      muzzle.visible = false;
      head.add(muzzle);

      root.add(head);

      const turretName = `TURRET ${i + 1}`;
      const sign = createSignSprite(`${turretName} · LV.${this.shownLevel}`, bDef.tracerColor);
      sign.position.set(0, 2.75, 0);
      sign.scale.set(2.4, 0.58, 1);
      root.add(sign);

      // World-space turret health bar beneath the label
      const hpBarBg = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.16), hpBgMat);
      hpBarBg.position.set(0, 2.28, 0);
      root.add(hpBarBg);
      const hpBarMat = new THREE.MeshBasicMaterial({ color: '#22c55e', side: THREE.DoubleSide });
      const hpBarFill = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.11), hpBarMat);
      hpBarFill.position.set(0, 0, 0.01);
      hpBarBg.add(hpBarFill);

      // Damage/destroyed rising smoke puff
      const smokePuff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), smokeBaseMat.clone());
      smokePuff.position.set(0, 1.9, 0);
      smokePuff.visible = false;
      root.add(smokePuff);

      // Tracer beam line (world space inside this.group)
      const tracerGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(),
      ]);
      const tracerMat = new THREE.LineBasicMaterial({
        color: bDef.tracerColor,
        transparent: true,
        opacity: 0,
      });
      const tracerLine = new THREE.Line(tracerGeo, tracerMat);
      tracerLine.frustumCulled = false;
      this.group.add(tracerLine);

      this.group.add(root);
      this.interactPositions.push(p.clone());
      this.colliders.push({
        minX: p.x - 0.88,
        maxX: p.x + 0.88,
        minY: 0,
        maxY: 1.9,
        minZ: p.z - 0.88,
        maxZ: p.z + 0.88,
      });

      this.turrets.push({
        index: i,
        name: turretName,
        skinId,
        bulletType,
        root,
        head,
        muzzle,
        ringMat,
        bodyMat,
        barrelMat,
        flashMat,
        tracerLine,
        tracerMat,
        tracerTimer: 0,
        muzzleTimer: 0,
        cooldown: Math.random() * 0.25,
        pos: p.clone(),
        sign,
        hp: maxHp,
        maxHp,
        destroyed: false,
        hitFlash: 0,
        hpBarBg,
        hpBarFill,
        hpBarMat,
        smokePuff,
        smokeTimer: Math.random() * Math.PI * 2,
      });
    }
  }

  private syncTurretVisual(t: TurretActor): void {
    const pct = t.maxHp > 0 ? Math.max(0, Math.min(1, t.hp / t.maxHp)) : 0;
    t.hpBarFill.scale.x = Math.max(0.001, pct);
    t.hpBarFill.position.x = -0.71 * (1 - pct);
    const skin = getTurretSkinById(t.skinId);
    if (t.destroyed || pct <= 0) {
      t.hpBarMat.color.set('#64748b');
      t.ringMat.color.set('#475569');
      t.ringMat.emissive.set('#ef4444');
      t.ringMat.emissiveIntensity = 0.25;
      t.head.rotation.x = 0.42; // droop barrels when knocked out
      t.smokePuff.visible = true;
    } else {
      t.hpBarMat.color.set(pct > 0.5 ? '#22c55e' : pct > 0.25 ? '#f59e0b' : '#ef4444');
      t.ringMat.color.set(skin.ringColor);
      t.ringMat.emissive.set(skin.ringColor);
      t.ringMat.emissiveIntensity = 0.85;
      t.bodyMat.color.set(skin.bodyColor);
      t.bodyMat.roughness = skin.roughness;
      t.bodyMat.metalness = skin.metalness;
      t.barrelMat.color.set(skin.barrelColor);
      t.head.rotation.x = 0;
      t.smokePuff.visible = pct < 0.45;
    }
  }

  private updateTurretSign(t: TurretActor): void {
    t.root.remove(t.sign);
    t.sign.material.dispose();
    const bDef = TURRET_BULLET_DEFS[t.bulletType || 'normal'] || TURRET_BULLET_DEFS.normal;
    const label = t.destroyed
      ? `TURRET ${t.index + 1} · BROKEN [E]`
      : `TURRET ${t.index + 1} · LV.${this.shownLevel} (${bDef.label})`;
    const col = t.destroyed ? '#f87171' : bDef.tracerColor || tierColor(this.shownLevel);
    const newSign = createSignSprite(label, col);
    newSign.position.set(0, 2.75, 0);
    newSign.scale.set(2.4, 0.58, 1);
    t.root.add(newSign);
    t.sign = newSign;
  }

  public setTurretSkin(index: number, skinId: number): void {
    const t = this.turrets[index];
    if (!t) return;
    t.skinId = skinId;
    this.syncTurretVisual(t);
  }

  public setTurretBulletType(index: number, bulletType: TurretBulletType): void {
    const t = this.turrets[index];
    if (!t) return;
    t.bulletType = bulletType;
    const bDef = TURRET_BULLET_DEFS[bulletType] || TURRET_BULLET_DEFS.normal;
    t.tracerMat.color.set(bDef.tracerColor);
    t.flashMat.color.set(bDef.muzzleColor);
    this.updateTurretSign(t);
  }

  public applyCustomizations(skins?: number[], bulletTypes?: TurretBulletType[]): void {
    for (let i = 0; i < this.turrets.length; i++) {
      if (skins && skins[i] !== undefined) {
        this.setTurretSkin(i, skins[i]);
      }
      if (bulletTypes && bulletTypes[i] !== undefined) {
        this.setTurretBulletType(i, bulletTypes[i]);
      }
    }
  }

  public setVisible(visible: boolean): void {
    this.group.visible = visible;
  }

  public getAliveTurrets(): TurretTargetInfo[] {
    const out: TurretTargetInfo[] = [];
    for (let i = 0; i < this.turrets.length; i++) {
      const t = this.turrets[i];
      if (!t.destroyed) {
        out.push({ index: i, pos: t.pos, destroyed: false });
      }
    }
    return out;
  }

  public getAliveCount(): number {
    let n = 0;
    for (const t of this.turrets) if (!t.destroyed) n += 1;
    return n;
  }

  public getTotalCount(): number {
    return this.turrets.length;
  }

  public getRepairCostFor(index: number): number {
    const t = this.turrets[index];
    if (!t) return 0;
    return getGunRepairCost(t.maxHp - t.hp);
  }

  public getTotalRepairCost(): number {
    let missing = 0;
    for (const t of this.turrets) missing += Math.max(0, t.maxHp - t.hp);
    return getGunRepairCost(missing);
  }

  public getStatusPrompt(index: number): string {
    const t = this.turrets[index];
    if (!t) return 'Press E / B to upgrade Defense Guns';
    const bDef = TURRET_BULLET_DEFS[t.bulletType || 'normal'] || TURRET_BULLET_DEFS.normal;
    if (t.destroyed) {
      return `Press [R] or E to repair BROKEN Turret ${t.index + 1} (${this.getRepairCostFor(index)} coins)`;
    }
    if (t.hp < t.maxHp) {
      return `Press [R] or E to repair Turret ${t.index + 1} ${Math.ceil(t.hp)}/${t.maxHp} (${this.getRepairCostFor(index)} coins)`;
    }
    return `Press E / B to upgrade Turrets to Lv.${this.shownLevel + 1} (${bDef.label})`;
  }

  public damageTurret(index: number, amount: number): boolean {
    const t = this.turrets[index];
    if (!t || t.destroyed) return false;
    t.hp = Math.max(0, t.hp - amount);
    t.hitFlash = 0.22;
    t.bodyMat.emissive.set('#ef4444');
    t.bodyMat.emissiveIntensity = 0.9;
    let destroyedNow = false;
    if (t.hp <= 0) {
      t.destroyed = true;
      destroyedNow = true;
      t.muzzle.visible = false;
      t.tracerMat.opacity = 0;
      this.updateTurretSign(t);
    }
    this.syncTurretVisual(t);
    return destroyedNow;
  }

  public repairTurret(index: number): void {
    const t = this.turrets[index];
    if (!t) return;
    const wasDestroyed = t.destroyed;
    t.hp = t.maxHp;
    t.destroyed = false;
    if (wasDestroyed) this.updateTurretSign(t);
    this.syncTurretVisual(t);
  }

  public repairAll(): void {
    for (let i = 0; i < this.turrets.length; i++) {
      this.repairTurret(i);
    }
  }

  public resetAll(): void {
    this.repairAll();
  }

  public setLevel(level: number): void {
    const lv = Math.max(1, level);
    if (lv === this.shownLevel) return;
    this.shownLevel = lv;
    const newMax = getGunMaxHp(lv);
    for (const t of this.turrets) {
      t.maxHp = newMax;
      t.hp = newMax;
      t.destroyed = false;
      this.updateTurretSign(t);
      this.syncTurretVisual(t);
    }
  }

  public update(
    dt: number,
    inWave: boolean,
    level: number,
    cameraPos: THREE.Vector3,
    bots: TargetableBot[],
    onHitBot: (bot: TargetableBot, damage: number) => void
  ): void {
    this.setLevel(level);
    const range = getGunRange(level);
    const rangeSq = range * range;
    const damage = getGunDamage(level);
    const interval = getGunFireInterval(level);

    for (const t of this.turrets) {
      // Always billboard health bars toward camera
      t.hpBarBg.lookAt(cameraPos);

      if (t.hitFlash > 0) {
        t.hitFlash = Math.max(0, t.hitFlash - dt);
        if (t.hitFlash <= 0) {
          t.bodyMat.emissive.set('#000000');
          t.bodyMat.emissiveIntensity = 0;
        }
      }

      if (t.smokePuff.visible) {
        t.smokeTimer += dt * (t.destroyed ? 2.6 : 1.4);
        const cycle = t.smokeTimer % 1;
        t.smokePuff.position.y = 1.65 + cycle * 1.45;
        t.smokePuff.scale.setScalar(0.75 + cycle * 0.85);
        const sm = t.smokePuff.material as THREE.MeshBasicMaterial;
        sm.opacity = (1 - cycle) * (t.destroyed ? 0.72 : 0.38);
      }

      if (t.muzzleTimer > 0) {
        t.muzzleTimer -= dt;
        t.muzzle.visible = t.muzzleTimer > 0 && !t.destroyed;
      }
      if (t.tracerTimer > 0) {
        t.tracerTimer -= dt;
        t.tracerMat.opacity = Math.max(0, t.tracerTimer / 0.12);
      }

      if (t.destroyed) continue;

      if (!inWave || bots.length === 0) {
        t.head.rotation.y += dt * 0.35;
        continue;
      }

      // Find nearest live enemy inside range
      let target: TargetableBot | null = null;
      let bestDistSq = rangeSq;
      for (const b of bots) {
        if (b.dead) continue;
        const dx = b.group.position.x - t.pos.x;
        const dz = b.group.position.z - t.pos.z;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          target = b;
        }
      }

      if (!target) {
        t.head.rotation.y += dt * 0.45;
        continue;
      }

      const dx = target.group.position.x - t.pos.x;
      const dz = target.group.position.z - t.pos.z;
      const targetYaw = Math.atan2(dx, dz);
      t.head.rotation.y = targetYaw;

      t.cooldown -= dt;
      if (t.cooldown <= 0) {
        t.cooldown = interval;
        t.muzzleTimer = 0.07;
        t.muzzle.visible = true;
        t.tracerTimer = 0.12;

        const bDef = TURRET_BULLET_DEFS[t.bulletType || 'normal'] || TURRET_BULLET_DEFS.normal;
        t.tracerMat.color.set(bDef.tracerColor);
        t.flashMat.color.set(bDef.muzzleColor);
        t.tracerMat.opacity = 0.95;

        const attr = t.tracerLine.geometry.getAttribute('position') as THREE.BufferAttribute;
        attr.setXYZ(0, t.pos.x + Math.sin(targetYaw) * 1.15, 1.52, t.pos.z + Math.cos(targetYaw) * 1.15);
        attr.setXYZ(1, target.group.position.x, 1.1, target.group.position.z);
        attr.needsUpdate = true;

        const effectiveDmg = Math.round(damage * bDef.damageMultiplier);
        onHitBot(target, effectiveDmg);
      }
    }
  }
}
