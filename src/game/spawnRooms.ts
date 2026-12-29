import * as THREE from 'three';
import { GameModeId } from './gameData';
import { createSignSprite } from './textures';
import type { CityAABB } from './city';

export interface SpawnPortalRoomDef {
  id: GameModeId;
  title: string;
  badge: string;
  color: string;
  glowColor: string;
  pos: THREE.Vector3;
  rotY: number;
  doorPrompt: string;
  requiresFriend?: boolean;
}

export const SPAWN_PORTAL_ROOMS: readonly SpawnPortalRoomDef[] = [
  {
    id: 'wave',
    title: 'WAVE MODE',
    badge: 'ENDLESS SURVIVAL',
    color: '#38bdf8',
    glowColor: '#0284c7',
    pos: new THREE.Vector3(-12.5, 0, 12),
    rotY: Math.PI / 2, // Facing eastward toward spawn center (0, 0, 12)
    doorPrompt: 'Press [E] or step inside to enter Wave Mode (Endless)',
  },
  {
    id: 'blitz',
    title: 'BLITZ MODE',
    badge: '12 BOTS · 1.5× COINS',
    color: '#34d399',
    glowColor: '#059669',
    pos: new THREE.Vector3(-6.5, 0, 2),
    rotY: Math.PI / 4,
    doorPrompt: 'Press [E] or step inside to enter Blitz Mode (12 Bots)',
  },
  {
    id: 'boss',
    title: 'BOSS RUSH',
    badge: 'COLOSSAL TITANS',
    color: '#f87171',
    glowColor: '#dc2626',
    pos: new THREE.Vector3(6.5, 0, 2),
    rotY: -Math.PI / 4,
    doorPrompt: 'Press [E] or step inside to enter Boss Rush Mode',
  },
  {
    id: 'pvp',
    title: '1v1 DUEL ARENA',
    badge: 'FRIEND SERVER DUEL',
    color: '#c084fc',
    glowColor: '#9333ea',
    pos: new THREE.Vector3(12.5, 0, 12),
    rotY: -Math.PI / 2, // Facing westward toward spawn center
    doorPrompt: 'Press [E] or step inside to duel your friend in 1v1 PvP Arena',
    requiresFriend: true, // Only visible when friend joins your server!
  },
  {
    id: 'practice',
    title: 'TRAINING ZONE',
    badge: 'AIM · STAB · 2× POWER',
    color: '#4ade80',
    glowColor: '#16a34a',
    pos: new THREE.Vector3(0, 0, -1.5),
    rotY: 0, // Facing southward toward spawn center (0, 0, 12)
    doorPrompt: 'Press [E] or step inside to enter Practice Training Zone',
  },
] as const;

interface PortalChamberInstance {
  def: SpawnPortalRoomDef;
  group: THREE.Group;
  portalMesh: THREE.Mesh;
  portalMat: THREE.MeshBasicMaterial;
  ringMesh: THREE.Mesh;
  particles: THREE.Points;
  sign: THREE.Sprite;
  centerPos: THREE.Vector3;
  colliders: CityAABB[];
}

export class SpawnPortalRooms {
  public readonly group = new THREE.Group();
  public readonly colliders: CityAABB[] = [];
  private readonly chambers: PortalChamberInstance[] = [];
  private friendOnline = false;
  private elapsed = 0;

  constructor() {
    this.buildChambers();
  }

  private buildChambers(): void {
    const wallMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.38,
      metalness: 0.75,
    });
    const roofMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.42,
      metalness: 0.85,
    });
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.5,
      metalness: 0.6,
    });

    for (const def of SPAWN_PORTAL_ROOMS) {
      const chamberGroup = new THREE.Group();
      chamberGroup.position.copy(def.pos);
      chamberGroup.rotation.y = def.rotY;

      // Solid Floor Pedestal (3.4m wide x 3.6m deep)
      const floor = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.28, 3.8), floorMat);
      floor.position.y = 0.14;
      floor.receiveShadow = true;
      chamberGroup.add(floor);

      // Back Wall
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.4, 0.35), wallMat);
      backWall.position.set(0, 1.7, -1.75);
      backWall.castShadow = true;
      backWall.receiveShadow = true;
      chamberGroup.add(backWall);

      // Left Wall
      const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.4, 3.5), wallMat);
      leftWall.position.set(-1.65, 1.7, 0);
      leftWall.castShadow = true;
      leftWall.receiveShadow = true;
      chamberGroup.add(leftWall);

      // Right Wall
      const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.4, 3.5), wallMat);
      rightWall.position.set(1.65, 1.7, 0);
      rightWall.castShadow = true;
      rightWall.receiveShadow = true;
      chamberGroup.add(rightWall);

      // Roof Overhang
      const roof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.4, 4.0), roofMat);
      roof.position.set(0, 3.5, 0);
      roof.castShadow = true;
      chamberGroup.add(roof);

      // Archway Pillars (front entrance)
      const pillarGeo = new THREE.CylinderGeometry(0.24, 0.28, 3.4, 8);
      const pillarMat = new THREE.MeshStandardMaterial({
        color: def.color,
        emissive: def.glowColor,
        emissiveIntensity: 0.45,
        roughness: 0.25,
        metalness: 0.8,
      });

      const pLeft = new THREE.Mesh(pillarGeo, pillarMat);
      pLeft.position.set(-1.45, 1.7, 1.7);
      pLeft.castShadow = true;
      chamberGroup.add(pLeft);

      const pRight = new THREE.Mesh(pillarGeo, pillarMat);
      pRight.position.set(1.45, 1.7, 1.7);
      pRight.castShadow = true;
      chamberGroup.add(pRight);

      // Swirling Portal Energy Plane inside back chamber
      const portalMat = new THREE.MeshBasicMaterial({
        color: def.color,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      });
      const portalMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.8), portalMat);
      portalMesh.position.set(0, 1.7, -1.45);
      chamberGroup.add(portalMesh);

      // Glowing Neon Torus Ring in portal
      const ringMat = new THREE.MeshStandardMaterial({
        color: def.color,
        emissive: def.color,
        emissiveIntensity: 1.1,
        roughness: 0.2,
        metalness: 0.8,
      });
      const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.08, 8, 24), ringMat);
      ringMesh.position.set(0, 1.7, -1.4);
      chamberGroup.add(ringMesh);

      // Swirling Portal Sparkles / Dust
      const pCount = 36;
      const pGeo = new THREE.BufferGeometry();
      const pPositions = new Float32Array(pCount * 3);
      for (let i = 0; i < pCount; i++) {
        pPositions[i * 3] = (Math.random() - 0.5) * 2.0;
        pPositions[i * 3 + 1] = 0.5 + Math.random() * 2.4;
        pPositions[i * 3 + 2] = -1.4 + (Math.random() - 0.5) * 0.8;
      }
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
      const pMat = new THREE.PointsMaterial({
        color: def.color,
        size: 0.16,
        transparent: true,
        opacity: 0.85,
      });
      const particles = new THREE.Points(pGeo, pMat);
      chamberGroup.add(particles);

      // High-res Neon Sign Sprite above room entrance
      const signText = `${def.title}\n[ ${def.badge} ]`;
      const sign = createSignSprite(signText, def.color);
      sign.position.set(0, 4.3, 1.7);
      sign.scale.set(3.2, 0.95, 1);
      chamberGroup.add(sign);

      // Initial visibility: Duel Room is hidden unless friend is online!
      if (def.requiresFriend) {
        chamberGroup.visible = false;
      }

      this.group.add(chamberGroup);

      // Collision box for chamber
      const halfSize = 1.8;
      const coll: CityAABB = {
        minX: def.pos.x - halfSize,
        maxX: def.pos.x + halfSize,
        minY: 0,
        maxY: 3.6,
        minZ: def.pos.z - halfSize,
        maxZ: def.pos.z + halfSize,
      };
      this.colliders.push(coll);

      this.chambers.push({
        def,
        group: chamberGroup,
        portalMesh,
        portalMat,
        ringMesh,
        particles,
        sign,
        centerPos: def.pos.clone(),
        colliders: [coll],
      });
    }
  }

  public setFriendOnline(online: boolean): void {
    if (this.friendOnline === online) return;
    this.friendOnline = online;
    for (const c of this.chambers) {
      if (c.def.requiresFriend) {
        c.group.visible = online;
      }
    }
  }

  public getFriendOnline(): boolean {
    return this.friendOnline;
  }

  public checkPlayerNearPortals(playerPos: THREE.Vector3): {
    mode: GameModeId;
    prompt: string;
    distance: number;
    canEnter: boolean;
  } | null {
    let nearest: { mode: GameModeId; prompt: string; distance: number; canEnter: boolean } | null = null;
    let minD = 3.6;

    for (const c of this.chambers) {
      if (c.def.requiresFriend && !this.friendOnline) {
        // Duel mode is hidden until friend joins
        continue;
      }
      const dist = Math.hypot(playerPos.x - c.centerPos.x, playerPos.z - c.centerPos.z);
      if (dist < minD) {
        minD = dist;
        nearest = {
          mode: c.def.id,
          prompt: c.def.doorPrompt,
          distance: dist,
          canEnter: dist < 2.3, // Trigger enter zone
        };
      }
    }
    return nearest;
  }

  public update(dt: number): void {
    this.elapsed += dt;
    for (const c of this.chambers) {
      if (c.def.requiresFriend && !this.friendOnline) continue;

      // Pulse portal opacity & glow
      const wave = Math.sin(this.elapsed * 3.5 + c.def.pos.x) * 0.15 + 0.75;
      c.portalMat.opacity = wave;
      c.ringMesh.rotation.z += dt * 1.8;

      // Animate floating dust in portal
      const posAttr = c.particles.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < arr.length / 3; i++) {
        arr[i * 3 + 1] += dt * 0.45;
        if (arr[i * 3 + 1] > 3.0) {
          arr[i * 3 + 1] = 0.5;
        }
      }
      posAttr.needsUpdate = true;
    }
  }
}
