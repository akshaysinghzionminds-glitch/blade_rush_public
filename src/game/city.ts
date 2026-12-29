import * as THREE from 'three';
import { CharacterDef, CHARACTERS } from './gameData';
import { RobloxRig3D } from './models';
import { TexturePack } from './textures';

export interface CityAABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface CityNpcZone {
  pos: THREE.Vector3;
  name: string;
  role: string;
  prompt: string;
  lines: string[];
  kind: 'talk' | 'guide';
  hidden?: boolean;
}

export interface SolidCircle {
  x: number;
  z: number;
  radius: number;
}

interface CitizenActor {
  rig: RobloxRig3D;
  name: string;
  role: string;
  lines: string[];
  waypoints: THREE.Vector3[];
  wpIndex: number;
  speed: number;
  pauseTimer: number;
  idleFacing: number;
  isStatic: boolean;
  homePos: THREE.Vector3;
  hideTarget: THREE.Vector3;
  hidden: boolean;
  zone: CityNpcZone;
}

interface CruisingCar {
  group: THREE.Group;
  laneOffset: number;
  dist: number; // distance along square loop perimeter
  speed: number;
  sideLen: number;
  collider: CityAABB;
}

const CITIZEN_PROFILES: { role: string; look: CharacterDef; lines: string[] }[] = [
  {
    role: 'Barista',
    look: { name: 'Barista', rarity: 0, skin: '#e6b89c', shirt: '#1f4e3d', pants: '#27272a', face: 'eyes', faceColor: '#111111', acc: 'scarf', accColor: '#f5efe6', glow: 0, glowColor: '#fff' },
    lines: ['Espresso machine is running hot all day.', 'Watch the crosswalk—traffic gets busy after noon.', 'You look sharp with that blade. Rough wave coming?'],
  },
  {
    role: 'Officer',
    look: { name: 'Officer', rarity: 1, skin: '#c6906a', shirt: '#1e3a5f', pants: '#172554', face: 'visor', faceColor: '#1e293b', acc: 'none', accColor: '#fff', glow: 0, glowColor: '#fff' },
    lines: ['Central plaza is cleared for training duels.', 'Keep your fights inside the courtyard blocks.', 'Open the Locker (B) if you earned a supply crate.'],
  },
  {
    role: 'Courier',
    look: { name: 'Courier', rarity: 0, skin: '#8d5524', shirt: '#d97706', pants: '#334155', face: 'eyes', faceColor: '#111111', acc: 'cape', accColor: '#92400e', glow: 0, glowColor: '#fff' },
    lines: ['Got three rush parcels across downtown.', 'Word travels fast—heard you cleared a whole squad.', 'I saw a rare crate drop near the fountain earlier.'],
  },
  {
    role: 'Commuter',
    look: { name: 'Commuter', rarity: 0, skin: '#f1c27d', shirt: '#64748b', pants: '#1f2937', face: 'eyes', faceColor: '#111111', acc: 'none', accColor: '#fff', glow: 0, glowColor: '#fff' },
    lines: ['Nice afternoon to cut through the plaza.', 'The glass tower down east always catches the sun.', 'Keep those defense guns repaired when waves hit!'],
  },
  {
    role: 'Architect',
    look: { name: 'Architect', rarity: 1, skin: '#e0ac69', shirt: '#f8fafc', pants: '#3f3f46', face: 'eyes', faceColor: '#111111', acc: 'scarf', accColor: '#0284c7', glow: 0, glowColor: '#fff' },
    lines: ['We resurfaced this whole block with warm granite pavers.', 'Notice how the afternoon light bounces off the steel?'],
  },
  {
    role: 'Chef',
    look: { name: 'Chef', rarity: 0, skin: '#f0c8a0', shirt: '#f8fafc', pants: '#18181b', face: 'eyes', faceColor: '#111111', acc: 'scarf', accColor: '#dc2626', glow: 0, glowColor: '#fff' },
    lines: ['Fresh ramen opens at five on the west avenue.', 'Always respect a good blade—sharp edge, steady wrist.'],
  },
  {
    role: 'Jogger',
    look: { name: 'Jogger', rarity: 0, skin: '#a67352', shirt: '#0ea5e9', pants: '#0f172a', face: 'eyes', faceColor: '#111111', acc: 'none', accColor: '#fff', glow: 0, glowColor: '#fff' },
    lines: ['Ten laps around the city ring keeps my cardio up.', 'Try pressing C to slide—fastest way around a corner!'],
  },
  {
    role: 'Shopkeeper',
    look: { name: 'Shopkeeper', rarity: 1, skin: '#d9a077', shirt: '#7c2d12', pants: '#292524', face: 'eyes', faceColor: '#111111', acc: 'none', accColor: '#fff', glow: 0, glowColor: '#fff' },
    lines: ['Window shopping is free on this avenue!', 'Stay out of the street when the sedans cruise by.'],
  },
  {
    role: 'Tourist',
    look: { name: 'Tourist', rarity: 0, skin: '#ffd1aa', shirt: '#eab308', pants: '#1d4ed8', face: 'eyes', faceColor: '#111111', acc: 'none', accColor: '#fff', glow: 0, glowColor: '#fff' },
    lines: ['This fountain is the best spot in the whole city!', 'Wait—are those training bots really armored?'],
  },
  {
    role: 'Mechanic',
    look: { name: 'Mechanic', rarity: 0, skin: '#8d6e52', shirt: '#374151', pants: '#1e293b', face: 'visor', faceColor: '#38bdf8', acc: 'none', accColor: '#fff', glow: 0, glowColor: '#fff' },
    lines: ['Tuning the street fleet all morning.', 'Those armored bots take way more hits—keep throwing!'],
  },
  {
    role: 'Student',
    look: { name: 'Student', rarity: 0, skin: '#ecc29f', shirt: '#4f46e5', pants: '#334155', face: 'eyes', faceColor: '#111111', acc: 'scarf', accColor: '#f43f5e', glow: 0, glowColor: '#fff' },
    lines: ['Just finished class across the plaza.', 'Whoa, nice knife skin—did you pull that from a crate?'],
  },
  {
    role: 'Security',
    look: { name: 'Security', rarity: 1, skin: '#b58460', shirt: '#0f172a', pants: '#1e293b', face: 'visor', faceColor: '#475569', acc: 'none', accColor: '#fff', glow: 0, glowColor: '#fff' },
    lines: ['Cameras cover the whole avenue. Good luck in your wave.', 'Press [F] for your active Skill and [Q] to Dash past enemy blades!'],
  },
  {
    role: 'Firefighter',
    look: { name: 'Firefighter', rarity: 1, skin: '#d4a373', shirt: '#b91c1c', pants: '#18181b', face: 'visor', faceColor: '#fbbf24', acc: 'scarf', accColor: '#facc15', glow: 0.15, glowColor: '#f59e0b' },
    lines: ['Hydrants are checked every morning.', 'Press [R] to repair damaged turrets and armor fast!'],
  },
  {
    role: 'Paramedic',
    look: { name: 'Paramedic', rarity: 1, skin: '#f2c9a8', shirt: '#0d9488', pants: '#134e4a', face: 'eyes', faceColor: '#111111', acc: 'scarf', accColor: '#f8fafc', glow: 0, glowColor: '#fff' },
    lines: ['Keep a Medkit ready — press [H] to patch yourself up!', 'Enemies sometimes drop glowing medkits mid-wave.'],
  },
  {
    role: 'Street DJ',
    look: { name: 'Street DJ', rarity: 2, skin: '#7c4a2d', shirt: '#6d28d9', pants: '#0f172a', face: 'visor', faceColor: '#f472b6', acc: 'cape', accColor: '#ec4899', glow: 0.45, glowColor: '#e879f9' },
    lines: ['Spinning beats by the crosswalk till sunset!', 'Heard that new Rainbow Fade Karambit gleams under the sun.'],
  },
  {
    role: 'Botanist',
    look: { name: 'Botanist', rarity: 0, skin: '#e8be9e', shirt: '#3f6212', pants: '#44403c', face: 'eyes', faceColor: '#111111', acc: 'scarf', accColor: '#84cc16', glow: 0, glowColor: '#fff' },
    lines: ['The plaza planters just bloomed this morning.', 'Careful with that Poison blade near my hedges!'],
  },
  {
    role: 'Skater',
    look: { name: 'Skater', rarity: 1, skin: '#c99771', shirt: '#ea580c', pants: '#1e3a8a', face: 'eyes', faceColor: '#111111', acc: 'cape', accColor: '#0f172a', glow: 0, glowColor: '#fff' },
    lines: ['Slide [C] into Dash [Q] makes the sickest combo!', 'Try beating Wave 5 on Hard mode.'],
  },
  {
    role: 'Painter',
    look: { name: 'Painter', rarity: 1, skin: '#f5d0b5', shirt: '#db2777', pants: '#374151', face: 'eyes', faceColor: '#111111', acc: 'scarf', accColor: '#fde047', glow: 0, glowColor: '#fff' },
    lines: ['I paint murals along the east brick block.', 'The sunset sky reflects right off anodized blades.'],
  },
  {
    role: 'Reporter',
    look: { name: 'Reporter', rarity: 1, skin: '#9d6b47', shirt: '#0369a1', pants: '#1e293b', face: 'eyes', faceColor: '#111111', acc: 'scarf', accColor: '#e2e8f0', glow: 0, glowColor: '#fff' },
    lines: ['Live coverage of today’s plaza defense!', 'Viewers love seeing those Mythic Relic Coffers open.'],
  },
  {
    role: 'Scientist',
    look: { name: 'Scientist', rarity: 2, skin: '#ecc6a8', shirt: '#f1f5f9', pants: '#334155', face: 'visor', faceColor: '#22d3ee', acc: 'halo', accColor: '#38bdf8', glow: 0.4, glowColor: '#22d3ee' },
    lines: ['Our auto-repair drones restore turrets when you have coins.', 'Pity trackers guarantee high-tier drops eventually!'],
  },
  {
    role: 'Musician',
    look: { name: 'Musician', rarity: 1, skin: '#b07a52', shirt: '#9f1239', pants: '#1c1917', face: 'eyes', faceColor: '#111111', acc: 'cape', accColor: '#4c0519', glow: 0, glowColor: '#fff' },
    lines: ['Nothing beats acoustic chords by the fountain.', 'Every blade here sings when it slices the air!'],
  },
  {
    role: 'Pilot',
    look: { name: 'Pilot', rarity: 2, skin: '#d6a47c', shirt: '#1d4ed8', pants: '#0f172a', face: 'visor', faceColor: '#fde047', acc: 'scarf', accColor: '#f59e0b', glow: 0.25, glowColor: '#fbbf24' },
    lines: ['Clear skies above downtown today.', 'Wait till you unleash Cosmic Nova in the arena!'],
  },
];

function createCar(color: string): THREE.Group {
  const car = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.62 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.12, metalness: 0.85 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.9, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.3, metalness: 0.85 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#fef9c3', emissive: '#fde68a', emissiveIntensity: 1.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 1.0 });

  // Lower chassis
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.62, 4.1), bodyMat);
  lower.position.y = 0.62;
  lower.castShadow = true;
  lower.receiveShadow = true;
  car.add(lower);

  // Cabin upper greenhouse
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 2.2), glassMat);
  cabin.position.set(0, 1.18, -0.15);
  cabin.castShadow = true;
  car.add(cabin);

  // Roof cap
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 1.95), bodyMat);
  roof.position.set(0, 1.48, -0.15);
  car.add(roof);

  // Wheels + alloy rims
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 14);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.28, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  rimGeo.rotateZ(Math.PI / 2);
  for (const sx of [-0.94, 0.94]) {
    for (const sz of [-1.25, 1.25]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(sx, 0.36, sz);
      w.castShadow = true;
      car.add(w);
      const r = new THREE.Mesh(rimGeo, rimMat);
      r.position.set(sx, 0.36, sz);
      car.add(r);
    }
  }

  // Headlights (+Z front) & Taillights (-Z rear)
  for (const sx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), headMat);
    hl.position.set(sx, 0.66, 2.06);
    car.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), tailMat);
    tl.position.set(sx, 0.66, -2.06);
    car.add(tl);
  }
  return car;
}

function createBench(pos: THREE.Vector3, rotY: number): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);
  g.rotation.y = rotY;
  const wood = new THREE.MeshStandardMaterial({ color: '#7c5333', roughness: 0.85, metalness: 0.04 });
  const iron = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.48, metalness: 0.72 });

  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.52), wood);
  seat.position.y = 0.48;
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);

  const back = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.46, 0.09), wood);
  back.position.set(0, 0.82, -0.22);
  back.rotation.x = -0.15;
  back.castShadow = true;
  g.add(back);

  for (const sx of [-0.82, 0.82]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.46), iron);
    leg.position.set(sx, 0.24, 0);
    leg.castShadow = true;
    g.add(leg);
  }
  return g;
}

function createStreetLamp(pos: THREE.Vector3, rotY: number): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);
  g.rotation.y = rotY;
  const metal = new THREE.MeshStandardMaterial({ color: '#27303c', roughness: 0.45, metalness: 0.78 });
  const bulb = new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffcf6b', emissiveIntensity: 1.4 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.5, 8), metal);
  base.position.y = 0.25;
  g.add(base);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 5.4, 8), metal);
  pole.position.y = 3.0;
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.3), metal);
  arm.position.set(0, 5.65, 0.58);
  g.add(arm);

  const housing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.46), metal);
  housing.position.set(0, 5.68, 1.15);
  g.add(housing);

  const lens = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.38), bulb);
  lens.position.set(0, 5.56, 1.15);
  g.add(lens);

  return g;
}

function createTree(pos: THREE.Vector3, scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);
  const soil = new THREE.MeshStandardMaterial({ color: '#3b2f24', roughness: 0.96 });
  const curb = new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.85 });
  const bark = new THREE.MeshStandardMaterial({ color: '#5b402a', roughness: 0.94 });
  const leaf1 = new THREE.MeshStandardMaterial({ color: '#3d6b3b', roughness: 0.88 });
  const leaf2 = new THREE.MeshStandardMaterial({ color: '#4d7f46', roughness: 0.86 });

  const pit = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.24, 1.7), curb);
  pit.position.y = 0.12;
  pit.receiveShadow = true;
  g.add(pit);

  const dirt = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.26, 1.42), soil);
  dirt.position.y = 0.12;
  g.add(dirt);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.26 * scale, 2.8 * scale, 8), bark);
  trunk.position.y = 1.4 * scale;
  trunk.castShadow = true;
  g.add(trunk);

  const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.55 * scale, 0), leaf1);
  c1.position.set(0, 3.6 * scale, 0);
  c1.castShadow = true;
  g.add(c1);

  const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1 * scale, 0), leaf2);
  c2.position.set(0.65 * scale, 4.15 * scale, 0.35 * scale);
  c2.castShadow = true;
  g.add(c2);

  const c3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.0 * scale, 0), leaf2);
  c3.position.set(-0.55 * scale, 3.9 * scale, -0.4 * scale);
  c3.castShadow = true;
  g.add(c3);

  return g;
}

function createFountain(pos: THREE.Vector3): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(pos);
  const stone = new THREE.MeshStandardMaterial({ color: '#c4beb2', roughness: 0.8, metalness: 0.06 });
  const water = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: 0.78,
  });

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.05, 0.65, 24), stone);
  rim.position.y = 0.325;
  rim.castShadow = true;
  rim.receiveShadow = true;
  g.add(rim);

  const pool = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.45, 0.56, 24), water);
  pool.position.y = 0.34;
  g.add(pool);

  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 1.55, 16), stone);
  column.position.y = 0.95;
  column.castShadow = true;
  g.add(column);

  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.42, 0.36, 18), stone);
  bowl.position.y = 1.68;
  bowl.castShadow = true;
  g.add(bowl);

  const topWater = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.08, 18), water);
  topWater.position.y = 1.84;
  g.add(topWater);

  const jet = new THREE.Mesh(
    new THREE.ConeGeometry(0.28, 0.95, 12),
    new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.68 })
  );
  jet.rotation.x = Math.PI;
  jet.position.y = 2.32;
  g.add(jet);

  return g;
}

export class CityEnvironment {
  public readonly group = new THREE.Group();
  public readonly colliders: CityAABB[] = [];
  public readonly dynamicColliders: CityAABB[] = [];
  public readonly npcZones: CityNpcZone[] = [];

  private readonly citizens: CitizenActor[] = [];
  private readonly cars: CruisingCar[] = [];
  private readonly clouds: THREE.Group[] = [];
  private readonly hideSpots: THREE.Vector3[] = [];
  private fountainJet: THREE.Object3D | null = null;
  private elapsed = 0;

  constructor(textures: TexturePack) {
    this.buildSkyDome();
    this.buildGroundAndRoads(textures);
    this.buildCitySkyline(textures);
    this.buildPlazaDecor(textures);
    this.buildVehicles();
    this.spawnCityCitizens(textures.contactShadow);
  }

  public getSolidCitizens(): SolidCircle[] {
    const out: SolidCircle[] = [];
    for (const c of this.citizens) {
      if (c.hidden) continue;
      out.push({ x: c.rig.root.position.x, z: c.rig.root.position.z, radius: 0.44 });
    }
    return out;
  }

  private nearestHideSpot(pos: THREE.Vector3): THREE.Vector3 {
    let best = this.hideSpots[0] ?? new THREE.Vector3(0, 0, -40);
    let bestD = Infinity;
    for (const s of this.hideSpots) {
      const d = (s.x - pos.x) ** 2 + (s.z - pos.z) ** 2;
      if (d < bestD) {
        bestD = d;
        best = s;
      }
    }
    return best.clone();
  }

  private buildSkyDome(): void {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, '#2c5da0');
    grad.addColorStop(0.35, '#5f94cc');
    grad.addColorStop(0.54, '#a8c8e8');
    grad.addColorStop(0.62, '#f2d9b6');
    grad.addColorStop(1.0, '#b9c6d2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 16, 256);
    const skyTex = new THREE.CanvasTexture(c);
    skyTex.colorSpace = THREE.SRGBColorSpace;
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(280, 24, 16),
      new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    this.group.add(sky);

    // Warm sun disc glowing in the late-afternoon sky
    const sunDisc = new THREE.Mesh(
      new THREE.CircleGeometry(14, 24),
      new THREE.MeshBasicMaterial({ color: '#fff3c4', fog: false, transparent: true, opacity: 0.92 })
    );
    sunDisc.position.set(85, 118, 70);
    sunDisc.lookAt(0, 0, 0);
    this.group.add(sunDisc);

    // Drifting soft layered cloud puffs
    const cloudMat = new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.72, fog: false });
    for (let i = 0; i < 12; i++) {
      const g = new THREE.Group();
      const puffCount = 3 + (i % 2);
      for (let p = 0; p < puffCount; p++) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(10 + Math.random() * 8, 2.2, 6 + Math.random() * 5), cloudMat);
        m.position.set((p - 1) * 6, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 3);
        g.add(m);
      }
      g.position.set(-90 + Math.random() * 180, 62 + Math.random() * 22, -100 + Math.random() * 200);
      this.group.add(g);
      this.clouds.push(g);
    }
  }

  private buildGroundAndRoads(tex: TexturePack): void {
    // Broad outer city ground base
    const base = new THREE.Mesh(
      new THREE.PlaneGeometry(460, 460),
      new THREE.MeshStandardMaterial({ color: '#42474e', roughness: 0.94 })
    );
    base.rotation.x = -Math.PI / 2;
    base.position.y = -0.14;
    base.receiveShadow = true;
    this.group.add(base);

    // Expanded asphalt avenue ring covering ±105m
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(210, 210),
      new THREE.MeshStandardMaterial({
        map: tex.asphalt,
        bumpMap: tex.asphaltBump,
        bumpScale: 0.04,
        roughness: 0.9,
        metalness: 0.04,
      })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.y = -0.02;
    road.receiveShadow = true;
    this.group.add(road);

    // Expanded Central Civic Plaza ([-36, 36] = 72x72m)
    const plaza = new THREE.Mesh(
      new THREE.BoxGeometry(72, 0.22, 72),
      new THREE.MeshStandardMaterial({
        map: tex.courtyardStone,
        bumpMap: tex.courtyardStoneBump,
        bumpScale: 0.06,
        roughnessMap: tex.courtyardStoneRough,
        roughness: 0.92,
        metalness: 0.03,
      })
    );
    plaza.position.set(0, -0.11, 0);
    plaza.receiveShadow = true;
    this.group.add(plaza);

    // Concrete curb border around plaza
    const curbMat = new THREE.MeshStandardMaterial({ color: '#a8a29e', roughness: 0.85 });
    const outerCurbs: [number, number, number, number][] = [
      [72.6, 0.5, 0, -36.25],
      [72.6, 0.5, 0, 36.25],
      [0.5, 72.6, -36.25, 0],
      [0.5, 72.6, 36.25, 0],
    ];
    for (const [w, d, x, z] of outerCurbs) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.24, d), curbMat);
      m.position.set(x, -0.09, z);
      m.receiveShadow = true;
      this.group.add(m);
    }

    // Outer sidewalk aprons surrounding the expanded ring avenue (±56 to ±68)
    const swMat = new THREE.MeshStandardMaterial({
      map: tex.sidewalk,
      bumpMap: tex.sidewalkBump,
      bumpScale: 0.04,
      roughness: 0.88,
    });
    const aprons: [number, number, number, number][] = [
      [168, 14, 0, -61],
      [168, 14, 0, 61],
      [14, 112, -61, 0],
      [14, 112, 61, 0],
    ];
    for (const [w, d, x, z] of aprons) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.2, d), swMat);
      m.position.set(x, -0.08, z);
      m.receiveShadow = true;
      this.group.add(m);
    }

    // Road center yellow dashed lines & white zebra crosswalks
    const yellowMat = new THREE.MeshBasicMaterial({ color: '#eab308', polygonOffset: true, polygonOffsetFactor: -1 });
    const whiteMat = new THREE.MeshBasicMaterial({ color: '#f1f5f9', polygonOffset: true, polygonOffsetFactor: -1 });

    // Dashed centerline at ±47m ring
    for (let p = -44; p <= 44; p += 5) {
      for (const side of [-47, 47]) {
        const dashH = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.22), yellowMat);
        dashH.rotation.x = -Math.PI / 2;
        dashH.position.set(p, 0.01, side);
        this.group.add(dashH);

        const dashV = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 2.3), yellowMat);
        dashV.rotation.x = -Math.PI / 2;
        dashV.position.set(side, 0.01, p);
        this.group.add(dashV);
      }
    }

    // Zebra crosswalks at the 4 cardinal sides leading out of the plaza
    for (const s of [-1, 1]) {
      for (let i = -3; i <= 3; i++) {
        const zStripe = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 11.2), whiteMat);
        zStripe.rotation.x = -Math.PI / 2;
        zStripe.position.set(i * 1.25, 0.012, s * 47);
        this.group.add(zStripe);

        const xStripe = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 0.65), whiteMat);
        xStripe.rotation.x = -Math.PI / 2;
        xStripe.position.set(s * 47, 0.012, i * 1.25);
        this.group.add(xStripe);
      }
    }
  }

  private buildPlazaDecor(tex: TexturePack): void {
    // Centerpiece Fountain positioned north-center at (0, 0, -18) clear of BR center pad & barricades
    const fountainPos = new THREE.Vector3(0, 0, -18);
    const fountain = createFountain(fountainPos);
    this.fountainJet = fountain.children[fountain.children.length - 1];
    this.group.add(fountain);
    this.colliders.push({
      minX: fountainPos.x - 2.95,
      maxX: fountainPos.x + 2.95,
      minY: 0,
      maxY: 1.9,
      minZ: fountainPos.z - 2.95,
      maxZ: fountainPos.z + 2.95,
    });

    // Park benches facing inward around the expanded plaza (all physical)
    const benchSpecs: [number, number, number][] = [
      [-7.5, -18, Math.PI / 2],
      [7.5, -18, -Math.PI / 2],
      [-31.5, 8, Math.PI / 2],
      [31.5, -8, -Math.PI / 2],
    ];
    for (const [x, z, rot] of benchSpecs) {
      this.group.add(createBench(new THREE.Vector3(x, 0, z), rot));
      const alongZ = Math.abs(Math.sin(rot)) > 0.5;
      this.colliders.push({
        minX: x - (alongZ ? 0.36 : 1.05),
        maxX: x + (alongZ ? 0.36 : 1.05),
        minY: 0,
        maxY: 1.05,
        minZ: z - (alongZ ? 1.05 : 0.36),
        maxZ: z + (alongZ ? 1.05 : 0.36),
      });
    }

    // Realistic stone planters with layered hedges framing the wider plaza
    const planterStone = new THREE.MeshStandardMaterial({
      color: '#d6d0c8',
      map: tex.wallStone,
      bumpMap: tex.wallStoneBump,
      bumpScale: 0.055,
      roughness: 0.88,
      metalness: 0.04,
    });
    const soilMat = new THREE.MeshStandardMaterial({ color: '#3b2f24', roughness: 0.96 });
    const bushDark = new THREE.MeshStandardMaterial({ color: '#2e5930', roughness: 0.9 });
    const bushLight = new THREE.MeshStandardMaterial({ color: '#457a41', roughness: 0.86 });
    const flowerMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.78 });
    const planterSpecs: [number, number, number, number][] = [
      [-23.5, 19.5, 3.2, 1.3],
      [23.5, 19.5, 3.2, 1.3],
      [-22.5, -18.0, 3.0, 1.3],
      [22.5, -18.0, 3.0, 1.3],
    ];
    for (const [px, pz, pw, pd] of planterSpecs) {
      const pg = new THREE.Group();
      pg.position.set(px, 0, pz);
      const box = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.56, pd), planterStone);
      box.position.y = 0.28;
      box.castShadow = true;
      box.receiveShadow = true;
      pg.add(box);
      const soil = new THREE.Mesh(new THREE.BoxGeometry(pw - 0.28, 0.58, pd - 0.28), soilMat);
      soil.position.y = 0.28;
      pg.add(soil);
      for (let i = -1; i <= 1; i++) {
        const bush = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.46 + (i === 0 ? 0.1 : 0), 0),
          i === 0 ? bushLight : bushDark
        );
        bush.position.set(i * (pw * 0.26), 0.72, 0);
        bush.castShadow = true;
        pg.add(bush);
        const blossom = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.14), flowerMat);
        blossom.position.set(i * (pw * 0.26) + 0.12, 1.05, i % 2 === 0 ? 0.12 : -0.1);
        pg.add(blossom);
      }
      this.group.add(pg);
      this.colliders.push({
        minX: px - pw / 2,
        maxX: px + pw / 2,
        minY: 0,
        maxY: 1.15,
        minZ: pz - pd / 2,
        maxZ: pz + pd / 2,
      });
    }

    // Plaza outer corner & avenue shade trees (clear of BR watchtowers at ±28)
    const treeSpecs: [number, number, number][] = [
      [-33.5, -33.5, 1.2],
      [33.5, -33.5, 1.15],
      [-33.5, 33.5, 1.1],
      [33.5, 33.5, 1.22],
      [-58, -22, 1.1],
      [-58, 22, 1.05],
      [58, -22, 1.05],
      [58, 22, 1.15],
    ];
    for (const [x, z, sc] of treeSpecs) {
      this.group.add(createTree(new THREE.Vector3(x, 0, z), sc));
      this.colliders.push({
        minX: x - 0.88,
        maxX: x + 0.88,
        minY: 0,
        maxY: 3.2,
        minZ: z - 0.88,
        maxZ: z + 0.88,
      });
    }

    // Streetlamps ringing the expanded plaza avenue (physical poles)
    const lampSpecs: [number, number, number][] = [
      [-35, -12, Math.PI / 2],
      [-35, 12, Math.PI / 2],
      [35, -12, -Math.PI / 2],
      [35, 12, -Math.PI / 2],
      [-12, -35, Math.PI],
      [12, -35, Math.PI],
      [-12, 35, 0],
      [12, 35, 0],
    ];
    for (const [x, z, rot] of lampSpecs) {
      this.group.add(createStreetLamp(new THREE.Vector3(x, 0, z), rot));
      this.colliders.push({
        minX: x - 0.25,
        maxX: x + 0.25,
        minY: 0,
        maxY: 5.8,
        minZ: z - 0.25,
        maxZ: z + 0.25,
      });
    }

    // Protective steel bollards flanking plaza crosswalk corners (physical)
    const bollardMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.42, metalness: 0.78 });
    const bollardCap = new THREE.MeshStandardMaterial({ color: '#fbbf24', emissive: '#b45309', emissiveIntensity: 0.25, roughness: 0.4 });
    const bollardCoords: [number, number][] = [
      [-5.2, -35.5], [5.2, -35.5],
      [-5.2, 35.5], [5.2, 35.5],
      [-35.5, -5.2], [-35.5, 5.2],
      [35.5, -5.2], [35.5, 5.2],
    ];
    for (const [bx, bz] of bollardCoords) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.85, 10), bollardMat);
      post.position.set(bx, 0.425, bz);
      post.castShadow = true;
      this.group.add(post);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.1, 10), bollardCap);
      ring.position.set(bx, 0.72, bz);
      this.group.add(ring);
      this.colliders.push({
        minX: bx - 0.18,
        maxX: bx + 0.18,
        minY: 0,
        maxY: 0.9,
        minZ: bz - 0.18,
        maxZ: bz + 0.18,
      });
    }

    // 4 intersection traffic signals with glowing lenses (physical poles)
    const metalMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.45, metalness: 0.78 });
    const redMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
    const yellowMat = new THREE.MeshBasicMaterial({ color: '#eab308' });
    const greenMat = new THREE.MeshBasicMaterial({ color: '#22c55e' });
    for (const [cx, cz, ry] of [[-35.8, -35.8, Math.PI * 0.25], [35.8, -35.8, -Math.PI * 0.25], [-35.8, 35.8, Math.PI * 0.75], [35.8, 35.8, -Math.PI * 0.75]]) {
      const tl = new THREE.Group();
      tl.position.set(cx, 0, cz);
      tl.rotation.y = ry;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.4, 8), metalMat);
      pole.position.y = 2.2;
      tl.add(pole);
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.05, 0.34), metalMat);
      box.position.y = 4.35;
      tl.add(box);
      const l1 = new THREE.Mesh(new THREE.CircleGeometry(0.11, 10), redMat);
      l1.position.set(0, 4.65, 0.18);
      const l2 = new THREE.Mesh(new THREE.CircleGeometry(0.11, 10), yellowMat);
      l2.position.set(0, 4.35, 0.18);
      const l3 = new THREE.Mesh(new THREE.CircleGeometry(0.11, 10), greenMat);
      l3.position.set(0, 4.05, 0.18);
      tl.add(l1, l2, l3);
      this.group.add(tl);
      this.colliders.push({
        minX: cx - 0.22,
        maxX: cx + 0.22,
        minY: 0,
        maxY: 4.9,
        minZ: cz - 0.22,
        maxZ: cz + 0.22,
      });
    }

    // Fire hydrants & city trash bins along expanded plaza curbs (all physical)
    const hydrantMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45, metalness: 0.35 });
    const binMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.65, metalness: 0.42 });
    for (const [hx, hz] of [[-35.0, 20], [35.0, -20], [20, 35.0], [-20, -35.0]]) {
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.78, 10), hydrantMat);
      h.position.set(hx, 0.39, hz);
      h.castShadow = true;
      this.group.add(h);
      this.colliders.push({
        minX: hx - 0.26,
        maxX: hx + 0.26,
        minY: 0,
        maxY: 0.85,
        minZ: hz - 0.26,
        maxZ: hz + 0.26,
      });
    }
    for (const [bx, bz] of [[-30.5, 5.2], [30.5, -5.2], [-6.2, -20.2], [6.2, -20.2]]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.92, 12), binMat);
      b.position.set(bx, 0.46, bz);
      b.castShadow = true;
      this.group.add(b);
      this.colliders.push({
        minX: bx - 0.35,
        maxX: bx + 0.35,
        minY: 0,
        maxY: 0.95,
        minZ: bz - 0.35,
        maxZ: bz + 0.35,
      });
    }
  }

  private buildCitySkyline(tex: TexturePack): void {
    const facades = [tex.facadeBrick, tex.facadeGlass, tex.facadeLimestone];
    const awningColors = ['#b91c1c', '#1d4ed8', '#15803d', '#b45309', '#374151'];
    const roofMat = new THREE.MeshStandardMaterial({ color: '#52525b', roughness: 0.92 });
    const hvacMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.55, metalness: 0.45 });
    const shopGlassMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.14, metalness: 0.8 });

    const blocks: { x: number; z: number; w: number; d: number; h: number; style: number; awning?: string }[] = [
      // North row (z = -72)
      { x: -50, z: -72, w: 22, d: 18, h: 28, style: 0, awning: awningColors[0] },
      { x: -24, z: -72, w: 20, d: 18, h: 35, style: 1 },
      { x: 0, z: -72, w: 22, d: 18, h: 23, style: 2, awning: awningColors[2] },
      { x: 25, z: -72, w: 22, d: 18, h: 32, style: 1 },
      { x: 51, z: -72, w: 22, d: 18, h: 25, style: 0, awning: awningColors[3] },
      // South row (z = +72)
      { x: -50, z: 72, w: 22, d: 18, h: 24, style: 2, awning: awningColors[1] },
      { x: -24, z: 72, w: 22, d: 18, h: 30, style: 0 },
      { x: 1, z: 72, w: 22, d: 18, h: 38, style: 1 },
      { x: 26, z: 72, w: 22, d: 18, h: 25, style: 2, awning: awningColors[0] },
      { x: 51, z: 72, w: 22, d: 18, h: 31, style: 0 },
      // West row (x = -72)
      { x: -72, z: -42, w: 18, d: 22, h: 29, style: 1 },
      { x: -72, z: -15, w: 18, d: 22, h: 22, style: 0, awning: awningColors[3] },
      { x: -72, z: 14, w: 18, d: 22, h: 33, style: 2, awning: awningColors[4] },
      { x: -72, z: 42, w: 18, d: 22, h: 27, style: 0 },
      // East row (x = +72)
      { x: 72, z: -42, w: 18, d: 22, h: 26, style: 2, awning: awningColors[1] },
      { x: 72, z: -14, w: 18, d: 22, h: 38, style: 1 },
      { x: 72, z: 15, w: 18, d: 22, h: 23, style: 0, awning: awningColors[2] },
      { x: 72, z: 42, w: 18, d: 22, h: 30, style: 2 },
    ];

    for (const b of blocks) {
      const mat = new THREE.MeshStandardMaterial({
        map: facades[b.style],
        roughness: b.style === 1 ? 0.24 : 0.86,
        metalness: b.style === 1 ? 0.65 : 0.05,
      });

      const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
      body.position.set(b.x, b.h / 2, b.z);
      body.castShadow = true;
      body.receiveShadow = true;
      this.group.add(body);

      // Rooftop parapet trim + HVAC unit
      const cap = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.5, 0.7, b.d + 0.5), roofMat);
      cap.position.set(b.x, b.h + 0.25, b.z);
      this.group.add(cap);

      const hvac = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.4, 2.4), hvacMat);
      hvac.position.set(b.x + (Math.random() - 0.5) * 4, b.h + 1.25, b.z + (Math.random() - 0.5) * 3);
      this.group.add(hvac);

      // Ground-floor storefront glass band + recessed doorway facing inward (where civilians flee & hide)
      const faceZ = b.z < 0 ? b.z + b.d / 2 + 0.08 : b.z > 60 ? b.z - b.d / 2 - 0.08 : b.z;
      const isNS = Math.abs(b.z) > 60;
      const doorFrameMat = new THREE.MeshStandardMaterial({ color: '#18181b', roughness: 0.4, metalness: 0.6 });
      const doorWarmMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 0.55, roughness: 0.3 });
      if (isNS) {
        const glass = new THREE.Mesh(new THREE.BoxGeometry(b.w * 0.78, 3.2, 0.16), shopGlassMat);
        glass.position.set(b.x, 1.65, faceZ);
        this.group.add(glass);

        const door = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.55, 0.24), doorFrameMat);
        door.position.set(b.x, 1.28, faceZ + (b.z < 0 ? 0.06 : -0.06));
        this.group.add(door);
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.2, 0.28), doorWarmMat);
        lintel.position.set(b.x, 2.38, faceZ + (b.z < 0 ? 0.08 : -0.08));
        this.group.add(lintel);

        this.hideSpots.push(new THREE.Vector3(b.x, 0, faceZ + (b.z < 0 ? 1.15 : -1.15)));

        if (b.awning) {
          const awn = new THREE.Mesh(
            new THREE.BoxGeometry(b.w * 0.82, 0.22, 1.7),
            new THREE.MeshStandardMaterial({ color: b.awning, roughness: 0.82 })
          );
          awn.position.set(b.x, 3.35, faceZ + (b.z < 0 ? 0.75 : -0.75));
          awn.rotation.x = b.z < 0 ? 0.22 : -0.22;
          this.group.add(awn);
        }
      } else {
        const faceX = b.x < 0 ? b.x + b.w / 2 + 0.08 : b.x - b.w / 2 - 0.08;
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.16, 3.2, b.d * 0.78), shopGlassMat);
        glass.position.set(faceX, 1.65, b.z);
        this.group.add(glass);

        const door = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.55, 2.1), doorFrameMat);
        door.position.set(faceX + (b.x < 0 ? 0.06 : -0.06), 1.28, b.z);
        this.group.add(door);
        const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 1.75), doorWarmMat);
        lintel.position.set(faceX + (b.x < 0 ? 0.08 : -0.08), 2.38, b.z);
        this.group.add(lintel);

        this.hideSpots.push(new THREE.Vector3(faceX + (b.x < 0 ? 1.15 : -1.15), 0, b.z));

        if (b.awning) {
          const awn = new THREE.Mesh(
            new THREE.BoxGeometry(1.7, 0.22, b.d * 0.82),
            new THREE.MeshStandardMaterial({ color: b.awning, roughness: 0.82 })
          );
          awn.position.set(faceX + (b.x < 0 ? 0.75 : -0.75), 3.35, b.z);
          awn.rotation.z = b.x < 0 ? -0.22 : 0.22;
          this.group.add(awn);
        }
      }

      // Collision box for playable outer sidewalk edges
      this.colliders.push({
        minX: b.x - b.w / 2,
        maxX: b.x + b.w / 2,
        minY: 0,
        maxY: b.h,
        minZ: b.z - b.d / 2,
        maxZ: b.z + b.d / 2,
      });
    }

    // Distant tall skyline silhouettes pushed further out for deep aerial perspective
    const skyMat = new THREE.MeshStandardMaterial({ color: '#536275', roughness: 0.72, metalness: 0.2 });
    const skyPositions: [number, number, number, number, number][] = [
      [-105, -108, 28, 56, 26], [-45, -112, 30, 68, 26], [24, -110, 32, 76, 28], [94, -106, 28, 58, 26],
      [-108, 108, 28, 54, 26], [-28, 112, 30, 72, 26], [42, 110, 28, 62, 26], [106, 106, 28, 52, 26],
      [-112, -32, 28, 66, 28], [-110, 36, 28, 56, 28], [112, -28, 28, 70, 28], [110, 38, 28, 58, 28],
    ];
    for (const [x, z, w, h, d] of skyPositions) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), skyMat);
      m.position.set(x, h / 2, z);
      this.group.add(m);
    }
  }

  private buildVehicles(): void {
    // 4 parked sedans along outer curbs
    const parked: [number, number, number, string][] = [
      [-22, 42.4, Math.PI / 2, '#991b1b'],
      [22, -42.4, -Math.PI / 2, '#1e40af'],
      [42.4, 20, 0, '#e2e8f0'],
      [-42.4, -20, Math.PI, '#15803d'],
    ];
    for (const [x, z, rot, col] of parked) {
      const car = createCar(col);
      car.position.set(x, 0, z);
      car.rotation.y = rot;
      this.group.add(car);
      const isNS = Math.abs(rot) < 0.5 || Math.abs(rot - Math.PI) < 0.5;
      this.colliders.push({
        minX: x - (isNS ? 1.05 : 2.1),
        maxX: x + (isNS ? 1.05 : 2.1),
        minY: 0,
        maxY: 1.5,
        minZ: z - (isNS ? 2.1 : 1.05),
        maxZ: z + (isNS ? 2.1 : 1.05),
      });
    }

    // 4 animated cruising cars around outer lane (±50.4m square loop) with live dynamic colliders
    const sideLen = 100.8;
    const carColors = ['#dc2626', '#f8fafc', '#2563eb', '#d97706'];
    for (let i = 0; i < 4; i++) {
      const group = createCar(carColors[i]);
      this.group.add(group);
      const collider: CityAABB = { minX: 0, maxX: 0, minY: 0, maxY: 1.55, minZ: 0, maxZ: 0 };
      this.dynamicColliders.push(collider);
      this.cars.push({
        group,
        laneOffset: 50.4,
        dist: i * sideLen + 14,
        speed: 9.0 + (i % 2) * 1.6,
        sideLen,
        collider,
      });
    }
    this.syncCars(0);
  }

  private spawnCityCitizens(shadowTex: THREE.Texture): void {
    // Inner plaza sidewalk patrol loop
    const loopA = [
      new THREE.Vector3(-25, 0, -25),
      new THREE.Vector3(25, 0, -25),
      new THREE.Vector3(25, 0, 25),
      new THREE.Vector3(-25, 0, 25),
    ];
    // Outer avenue sidewalk patrol loop
    const loopB = [
      new THREE.Vector3(-58.5, 0, -58.5),
      new THREE.Vector3(58.5, 0, -58.5),
      new THREE.Vector3(58.5, 0, 58.5),
      new THREE.Vector3(-58.5, 0, 58.5),
    ];

    // 16 walking Roblox-build citizens on both inner & outer sidewalks
    for (let i = 0; i < 16; i++) {
      const profile = CITIZEN_PROFILES[i % CITIZEN_PROFILES.length];
      const useOuter = i >= 8;
      const baseLoop = useOuter ? loopB : loopA;
      const idx = i % 4;
      const nextIdx = (idx + 1) % 4;
      const t = (i % 2 === 0 ? 0.25 : 0.7);
      const startPos = new THREE.Vector3().lerpVectors(baseLoop[idx], baseLoop[nextIdx], t);

      const rig = new RobloxRig3D(shadowTex);
      rig.build(profile.look);
      rig.root.position.copy(startPos);
      this.group.add(rig.root);

      const zone: CityNpcZone = {
        pos: startPos.clone(),
        name: profile.role,
        role: profile.role,
        prompt: `Press E / B to talk to ${profile.role}`,
        lines: profile.lines,
        kind: 'talk',
      };
      this.npcZones.push(zone);

      this.citizens.push({
        rig,
        name: profile.role,
        role: profile.role,
        lines: profile.lines,
        waypoints: baseLoop.map((p) => p.clone()),
        wpIndex: nextIdx,
        speed: 1.55 + Math.random() * 0.85,
        pauseTimer: 0,
        idleFacing: 0,
        isStatic: false,
        homePos: startPos.clone(),
        hideTarget: this.nearestHideSpot(startPos),
        hidden: false,
        zone,
      });
    }

    // 6 hanging-out plaza citizens (unique skins #16–#21, zero overlap with walkers #0–#15!)
    const hangouts: [THREE.Vector3, number, number][] = [
      [new THREE.Vector3(-4.6, 0, -15.6), Math.PI * 0.8, 16], // Skater by fountain
      [new THREE.Vector3(4.8, 0, -15.6), -Math.PI * 0.75, 17], // Painter by fountain
      [new THREE.Vector3(-30.2, 0, 6.2), Math.PI * 0.5, 18], // Reporter by west bench
      [new THREE.Vector3(30.2, 0, -6.2), -Math.PI * 0.5, 19], // Scientist by east bench
      [new THREE.Vector3(-23.5, 0, -24.5), Math.PI * 0.15, 20], // Musician near north corner
      [new THREE.Vector3(23.5, 0, 25.5), Math.PI * 0.85, 21], // Pilot south-east corner
    ];
    for (const [pos, rot, profIdx] of hangouts) {
      const profile = CITIZEN_PROFILES[profIdx % CITIZEN_PROFILES.length];
      const rig = new RobloxRig3D(shadowTex);
      rig.build(profile.look);
      rig.root.position.copy(pos);
      rig.root.rotation.y = rot;
      this.group.add(rig.root);

      const zone: CityNpcZone = {
        pos: pos.clone(),
        name: profile.role,
        role: profile.role,
        prompt: `Press E / B to talk to ${profile.role}`,
        lines: profile.lines,
        kind: 'talk',
      };
      this.npcZones.push(zone);

      this.citizens.push({
        rig,
        name: profile.role,
        role: profile.role,
        lines: profile.lines,
        waypoints: [],
        wpIndex: 0,
        speed: 0,
        pauseTimer: 0,
        idleFacing: rot,
        isStatic: true,
        homePos: pos.clone(),
        hideTarget: this.nearestHideSpot(pos),
        hidden: false,
        zone,
      });
    }

    // Guide NPC "Ben" stationed right next to player spawn in plaza
    const benPos = new THREE.Vector3(4.8, 0, 8.2);
    const benRot = Math.atan2(benPos.x - 0, benPos.z - 14);
    const benRig = new RobloxRig3D(shadowTex);
    benRig.build({
      name: 'Guide Ben',
      rarity: 3,
      skin: '#f1c27d',
      shirt: '#0284c7',
      pants: '#0f172a',
      face: 'eyes',
      faceColor: '#111111',
      acc: 'scarf',
      accColor: '#facc15',
      glow: 0.45,
      glowColor: '#38bdf8',
      customHead: 'cap',
    });
    benRig.root.position.copy(benPos);
    benRig.root.rotation.y = benRot;
    this.group.add(benRig.root);

    const benLines = [
      'Hey! I am Ben, your arena guide for PC, Laptop, Controller, and Mobile.',
      'Press E or B near me anytime to open the full controls & Stronghold guide.',
    ];
    const benZone: CityNpcZone = {
      pos: benPos.clone(),
      name: 'Ben',
      role: 'Guide Ben',
      prompt: 'Press E / B to open Guide Ben (PC, Laptop, Controller & Mobile)',
      lines: benLines,
      kind: 'guide',
    };
    this.npcZones.push(benZone);
    this.citizens.push({
      rig: benRig,
      name: 'Ben',
      role: 'Guide Ben',
      lines: benLines,
      waypoints: [],
      wpIndex: 0,
      speed: 0,
      pauseTimer: 0,
      idleFacing: benRot,
      isStatic: true,
      homePos: benPos.clone(),
      hideTarget: this.nearestHideSpot(benPos),
      hidden: false,
      zone: benZone,
    });

    // 4 Cameo hero Roblox rigs strolling the outer avenue
    const cameos = [CHARACTERS[2], CHARACTERS[3], CHARACTERS[4], CHARACTERS[7]];
    cameos.forEach((ch, idx) => {
      const pos = loopB[idx].clone().add(new THREE.Vector3(idx % 2 === 0 ? 4 : -4, 0, 0));
      const rig = new RobloxRig3D(shadowTex);
      rig.build(ch);
      rig.root.position.copy(pos);
      this.group.add(rig.root);

      const lines = [
        `I'm ${ch.name}. Keep opening crates to unlock my outfit.`,
        'The city feels calm... until a wave starts!',
      ];
      const zone: CityNpcZone = {
        pos: pos.clone(),
        name: ch.name,
        role: ch.name,
        prompt: `Press E / B to talk to ${ch.name}`,
        lines,
        kind: 'talk',
      };
      this.npcZones.push(zone);

      this.citizens.push({
        rig,
        name: ch.name,
        role: ch.name,
        lines,
        waypoints: loopB.map((p) => p.clone()),
        wpIndex: (idx + 1) % 4,
        speed: 2.1,
        pauseTimer: 0,
        idleFacing: 0,
        isStatic: false,
        homePos: pos.clone(),
        hideTarget: this.nearestHideSpot(pos),
        hidden: false,
        zone,
      });
    });
  }

  private syncCars(dt: number): void {
    for (const car of this.cars) {
      const total = car.sideLen * 4;
      car.dist = (car.dist + car.speed * dt) % total;
      const seg = Math.floor(car.dist / car.sideLen);
      const t = car.dist % car.sideLen;
      const half = car.laneOffset;

      let x = 0;
      let z = 0;
      let ns = false;
      if (seg === 0) {
        x = -half + t;
        z = -half;
        car.group.rotation.y = Math.PI / 2;
        ns = false;
      } else if (seg === 1) {
        x = half;
        z = -half + t;
        car.group.rotation.y = 0;
        ns = true;
      } else if (seg === 2) {
        x = half - t;
        z = half;
        car.group.rotation.y = -Math.PI / 2;
        ns = false;
      } else {
        x = -half;
        z = half - t;
        car.group.rotation.y = Math.PI;
        ns = true;
      }
      car.group.position.set(x, 0, z);
      const hx = ns ? 1.05 : 2.15;
      const hz = ns ? 2.15 : 1.05;
      car.collider.minX = x - hx;
      car.collider.maxX = x + hx;
      car.collider.minZ = z - hz;
      car.collider.maxZ = z + hz;
    }
  }

  public update(dt: number, inWave: boolean): void {
    this.elapsed += dt;

    // Gentle fountain shimmer
    if (this.fountainJet) {
      const s = 0.92 + Math.sin(this.elapsed * 9) * 0.1;
      this.fountainJet.scale.set(1, s, 1);
    }

    // Gentle cloud drift
    for (const cl of this.clouds) {
      cl.position.x += dt * 1.1;
      if (cl.position.x > 110) cl.position.x = -110;
    }

    // Move cruising cars around the outer square ring road clockwise & update live colliders
    this.syncCars(dt);

    // Animate Roblox-build city citizens (flee & hide inside building doorways during waves)
    for (const c of this.citizens) {
      if (inWave) {
        if (c.hidden) continue;
        const dx = c.hideTarget.x - c.rig.root.position.x;
        const dz = c.hideTarget.z - c.rig.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 1.15) {
          c.hidden = true;
          c.rig.root.visible = false;
          c.zone.hidden = true;
        } else {
          const fleeSpd = 6.2;
          const nx = dx / dist;
          const nz = dz / dist;
          c.rig.root.position.x += nx * fleeSpd * dt;
          c.rig.root.position.z += nz * fleeSpd * dt;
          c.rig.root.rotation.y = Math.atan2(-nx, -nz);
          c.rig.animate(dt, fleeSpd, false, false);
          c.zone.pos.copy(c.rig.root.position);
        }
        continue;
      }

      // Wave ended / Lobby: civilians emerge safely from hiding
      if (c.hidden) {
        c.hidden = false;
        c.rig.root.visible = true;
        c.zone.hidden = false;
        c.rig.root.position.copy(c.homePos);
        c.zone.pos.copy(c.homePos);
      }

      if (c.isStatic) {
        c.rig.animate(dt, 0, false, false);
        c.rig.root.rotation.y = c.idleFacing + Math.sin(this.elapsed * 1.1 + c.homePos.x) * 0.14;
        continue;
      }

      if (c.pauseTimer > 0) {
        c.pauseTimer -= dt;
        c.rig.animate(dt, 0, false, false);
        continue;
      }

      const target = c.waypoints[c.wpIndex];
      const dx = target.x - c.rig.root.position.x;
      const dz = target.z - c.rig.root.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.65) {
        c.wpIndex = (c.wpIndex + 1) % c.waypoints.length;
        c.pauseTimer = 1.0 + Math.random() * 1.6;
        c.rig.animate(dt, 0, false, false);
      } else {
        const nx = dx / dist;
        const nz = dz / dist;
        c.rig.root.position.x += nx * c.speed * dt;
        c.rig.root.position.z += nz * c.speed * dt;
        c.rig.root.rotation.y = Math.atan2(-nx, -nz);
        c.rig.animate(dt, c.speed, false, false);
      }

      c.zone.pos.copy(c.rig.root.position);
    }
  }
}
