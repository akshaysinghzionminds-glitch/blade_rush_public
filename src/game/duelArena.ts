import * as THREE from 'three';
import type { TexturePack } from './textures';

export interface DuelAABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

/**
 * Isolated floating PvP / Combat Arena located far from the sunlit City Lobby
 * so entering PvP 10m, Blitz, or Boss Rush teleports combatants into a dedicated symmetrical fortress.
 */
export const DUEL_ROOM_CENTER = new THREE.Vector3(0, 0, -240);
export const DUEL_ROOM_HALF = 46.0;

export class DuelArenaRoom {
  public readonly group = new THREE.Group();
  public readonly colliders: DuelAABB[] = [];
  private readonly beacons: THREE.Mesh[] = [];
  private centerPulseRing: THREE.Mesh | null = null;
  private pulseTime = 0;

  constructor(textures?: TexturePack) {
    this.group.position.copy(DUEL_ROOM_CENTER);

    const floorMat = new THREE.MeshStandardMaterial({
      color: textures ? '#ffffff' : '#1e293b',
      map: textures?.arenaDeck ?? null,
      bumpMap: textures?.arenaDeckBump ?? null,
      bumpScale: 0.05,
      roughnessMap: textures?.arenaDeckRough ?? null,
      roughness: 0.65,
      metalness: 0.35,
    });
    const innerTileMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.3,
      metalness: 0.55,
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: textures ? '#d4dbea' : '#334155',
      map: textures?.arenaTrim ?? null,
      roughness: 0.38,
      metalness: 0.58,
    });
    const fortressMat = new THREE.MeshStandardMaterial({
      color: textures ? '#b6c2d6' : '#1e2536',
      map: textures?.arenaTrim ?? null,
      roughness: 0.42,
      metalness: 0.68,
    });
    const goldTrimMat = new THREE.MeshStandardMaterial({
      color: '#f59e0b',
      emissive: '#d97706',
      emissiveIntensity: 0.6,
      roughness: 0.22,
      metalness: 0.8,
    });
    const cyanNeonMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0ea5e9',
      emissiveIntensity: 1.35,
      roughness: 0.15,
      metalness: 0.4,
    });
    const magentaNeonMat = new THREE.MeshStandardMaterial({
      color: '#e879f9',
      emissive: '#c026d3',
      emissiveIntensity: 1.15,
      roughness: 0.15,
      metalness: 0.4,
    });

    // Solid expanded main arena platform (92m x 92m)
    const size = DUEL_ROOM_HALF * 2;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(size, 2.4, size), floorMat);
    deck.position.set(0, -1.2, 0);
    deck.receiveShadow = true;
    this.group.add(deck);

    // Lower floating monolith hull underneath
    const hull = new THREE.Mesh(
      new THREE.CylinderGeometry(DUEL_ROOM_HALF * 0.9, DUEL_ROOM_HALF * 0.44, 14, 8),
      innerTileMat
    );
    hull.position.set(0, -9.4, 0);
    this.group.add(hull);

    // Checkered tactical arena lane inlays
    const laneCross1 = new THREE.Mesh(new THREE.PlaneGeometry(size - 6, 5.2), innerTileMat);
    laneCross1.rotation.x = -Math.PI / 2;
    laneCross1.position.y = 0.02;
    laneCross1.receiveShadow = true;
    this.group.add(laneCross1);

    const laneCross2 = new THREE.Mesh(new THREE.PlaneGeometry(5.2, size - 6), innerTileMat);
    laneCross2.rotation.x = -Math.PI / 2;
    laneCross2.position.y = 0.02;
    laneCross2.receiveShadow = true;
    this.group.add(laneCross2);

    // Center arena circle ring & animated pulse ring
    const centerRing = new THREE.Mesh(new THREE.RingGeometry(5.2, 5.9, 48), cyanNeonMat);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.y = 0.04;
    this.group.add(centerRing);

    const pulseMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
    });
    const pulseRing = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.05, 48), pulseMat);
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.y = 0.05;
    this.group.add(pulseRing);
    this.centerPulseRing = pulseRing;

    const strongholdRing = new THREE.Mesh(new THREE.RingGeometry(15.4, 16.0, 64), magentaNeonMat);
    strongholdRing.rotation.x = -Math.PI / 2;
    strongholdRing.position.y = 0.035;
    this.group.add(strongholdRing);

    const outerRing = new THREE.Mesh(new THREE.RingGeometry(30.6, 31.2, 64), goldTrimMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.03;
    this.group.add(outerRing);

    const centerPlate = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.4, 0.08, 24), innerTileMat);
    centerPlate.position.y = 0.02;
    centerPlate.receiveShadow = true;
    this.group.add(centerPlate);

    // Perimeter containment walls
    const wallH = 3.6;
    const wallThick = 1.4;
    const rails: Array<[number, number, number, number]> = [
      [0, -DUEL_ROOM_HALF - wallThick * 0.5, size + wallThick * 2, wallThick],
      [0, DUEL_ROOM_HALF + wallThick * 0.5, size + wallThick * 2, wallThick],
      [-DUEL_ROOM_HALF - wallThick * 0.5, 0, wallThick, size],
      [DUEL_ROOM_HALF + wallThick * 0.5, 0, wallThick, size],
    ];
    for (const [rx, rz, rw, rd] of rails) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(rw, wallH, rd), wallMat);
      w.position.set(rx, wallH * 0.5, rz);
      w.castShadow = true;
      w.receiveShadow = true;
      this.group.add(w);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(rw + 0.05, 0.24, rd + 0.05), cyanNeonMat);
      strip.position.set(rx, wallH + 0.05, rz);
      this.group.add(strip);
      this.beacons.push(strip);
    }

    // Central Stronghold Citadel Walls (4 corner L-bastions around center radius ~15m with open gateways & slide lanes)
    const citadelWalls: Array<[number, number, number, number]> = [
      [-11.5, -14.5, 8.2, 1.4],
      [11.5, -14.5, 8.2, 1.4],
      [-11.5, 14.5, 8.2, 1.4],
      [11.5, 14.5, 8.2, 1.4],
      [-14.5, -10.5, 1.4, 8.2],
      [14.5, -10.5, 1.4, 8.2],
      [-14.5, 10.5, 1.4, 8.2],
      [14.5, 10.5, 1.4, 8.2],
    ];
    for (const [bx, bz, bw, bd] of citadelWalls) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(bw, 3.8, bd), fortressMat);
      wall.position.set(bx, 1.9, bz);
      wall.castShadow = true;
      wall.receiveShadow = true;
      this.group.add(wall);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.12, 0.24, bd + 0.12), goldTrimMat);
      trim.position.set(bx, 3.85, bz);
      this.group.add(trim);

      this.colliders.push({
        minX: DUEL_ROOM_CENTER.x + bx - bw * 0.5,
        maxX: DUEL_ROOM_CENTER.x + bx + bw * 0.5,
        minY: 0,
        maxY: 4.1,
        minZ: DUEL_ROOM_CENTER.z + bz - bd * 0.5,
        maxZ: DUEL_ROOM_CENTER.z + bz + bd * 0.5,
      });
    }

    // 4 Dedicated Stronghold Slide Gates (low-clearance overhead beams: slide [C / B] goes right under!)
    const slideGates: Array<[number, number, number, number]> = [
      [0, -14.5, 5.4, 1.5],
      [0, 14.5, 5.4, 1.5],
      [-14.5, 0, 1.5, 5.4],
      [14.5, 0, 1.5, 5.4],
    ];
    for (const [gx, gz, gw, gd] of slideGates) {
      // Overhead beam sits from y = 1.25 to y = 2.85 (standing player height 1.8 hits; sliding height 1.15 passes!)
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(gw, 1.5, gd), fortressMat);
      lintel.position.set(gx, 2.05, gz);
      lintel.castShadow = true;
      lintel.receiveShadow = true;
      this.group.add(lintel);

      const slideGlow = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.12, 0.16, gd + 0.12), cyanNeonMat);
      slideGlow.position.set(gx, 1.28, gz);
      this.group.add(slideGlow);

      const topTrim = new THREE.Mesh(new THREE.BoxGeometry(gw + 0.16, 0.22, gd + 0.16), goldTrimMat);
      topTrim.position.set(gx, 2.85, gz);
      this.group.add(topTrim);

      this.colliders.push({
        minX: DUEL_ROOM_CENTER.x + gx - gw * 0.5,
        maxX: DUEL_ROOM_CENTER.x + gx + gw * 0.5,
        minY: 1.25,
        maxY: 3.0,
        minZ: DUEL_ROOM_CENTER.z + gz - gd * 0.5,
        maxZ: DUEL_ROOM_CENTER.z + gz + gd * 0.5,
      });
    }

    // 4 Outer Stronghold Bastion Pillars + 8 Outer Cover Walls
    const pillarOffsets: Array<[number, number]> = [
      [-24, -24],
      [24, -24],
      [-24, 24],
      [24, 24],
    ];
    for (const [px, pz] of pillarOffsets) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 5.4, 3.8), wallMat);
      pillar.position.set(px, 2.7, pz);
      pillar.castShadow = true;
      pillar.receiveShadow = true;
      this.group.add(pillar);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.42, 4.3), goldTrimMat);
      cap.position.set(px, 5.55, pz);
      this.group.add(cap);

      const band = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.24, 3.96), magentaNeonMat);
      band.position.set(px, 1.5, pz);
      this.group.add(band);

      this.colliders.push({
        minX: DUEL_ROOM_CENTER.x + px - 1.9,
        maxX: DUEL_ROOM_CENTER.x + px + 1.9,
        minY: 0,
        maxY: 5.8,
        minZ: DUEL_ROOM_CENTER.z + pz - 1.9,
        maxZ: DUEL_ROOM_CENTER.z + pz + 1.9,
      });
    }

    const barrierSpecs: Array<[number, number, number, number]> = [
      [0, -28, 8.0, 1.4],
      [0, 28, 8.0, 1.4],
      [-28, 0, 1.4, 8.0],
      [28, 0, 1.4, 8.0],
      [-22, -37, 7.2, 1.4],
      [22, -37, 7.2, 1.4],
      [-22, 37, 7.2, 1.4],
      [22, 37, 7.2, 1.4],
      [-37, -18, 1.4, 7.2],
      [37, 18, 1.4, 7.2],
    ];
    for (const [bx, bz, bw, bd] of barrierSpecs) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(bw, 2.35, bd), innerTileMat);
      b.position.set(bx, 1.175, bz);
      b.castShadow = true;
      b.receiveShadow = true;
      this.group.add(b);

      const top = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.14, 0.16, bd + 0.14), cyanNeonMat);
      top.position.set(bx, 2.4, bz);
      this.group.add(top);

      this.colliders.push({
        minX: DUEL_ROOM_CENTER.x + bx - bw * 0.5,
        maxX: DUEL_ROOM_CENTER.x + bx + bw * 0.5,
        minY: 0,
        maxY: 2.55,
        minZ: DUEL_ROOM_CENTER.z + bz - bd * 0.5,
        maxZ: DUEL_ROOM_CENTER.z + bz + bd * 0.5,
      });
    }

    // 4 Tall Corner Stadium Floodlight Pylons
    const corners: Array<[number, number]> = [
      [-DUEL_ROOM_HALF, -DUEL_ROOM_HALF],
      [DUEL_ROOM_HALF, -DUEL_ROOM_HALF],
      [-DUEL_ROOM_HALF, DUEL_ROOM_HALF],
      [DUEL_ROOM_HALF, DUEL_ROOM_HALF],
    ];
    for (const [cx, cz] of corners) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(2.6, 20, 2.6), innerTileMat);
      tower.position.set(cx, 10, cz);
      this.group.add(tower);

      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), cx * cz > 0 ? cyanNeonMat : goldTrimMat);
      orb.position.set(cx, 21.8, cz);
      this.group.add(orb);
      this.beacons.push(orb);
    }

    // Overhead dramatic sky halo ring framing the Duel Room
    const halo = new THREE.Mesh(new THREE.TorusGeometry(DUEL_ROOM_HALF * 0.85, 0.42, 10, 56), goldTrimMat);
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, 22.5, 0);
    this.group.add(halo);
    this.beacons.push(halo);

    // Local Arena Lighting
    const arenaLight = new THREE.PointLight('#38bdf8', 2.8, 130, 1.3);
    arenaLight.position.set(0, 18, 0);
    this.group.add(arenaLight);

    const warmRim = new THREE.PointLight('#f59e0b', 1.8, 110, 1.4);
    warmRim.position.set(28, 10, -28);
    this.group.add(warmRim);

    const coolRim = new THREE.PointLight('#c084fc', 1.8, 110, 1.4);
    coolRim.position.set(-28, 10, 28);
    this.group.add(coolRim);

    // Hidden when players are in the City Lobby
    this.group.visible = false;
  }

  public setActive(active: boolean): void {
    this.group.visible = active;
  }

  public update(dt: number): void {
    if (!this.group.visible) return;
    this.pulseTime += dt;
    if (this.centerPulseRing) {
      const s = 1 + ((this.pulseTime * 0.7) % 1) * 1.15;
      this.centerPulseRing.scale.set(s, s, 1);
      const m = this.centerPulseRing.material as THREE.MeshBasicMaterial;
      m.opacity = Math.max(0.02, 0.55 * (1 - ((this.pulseTime * 0.7) % 1)));
    }
    for (let i = 0; i < this.beacons.length; i++) {
      const m = this.beacons[i];
      if (i >= 4 && i < 8) {
        m.rotation.y += dt * 1.4;
        m.position.y = 21.8 + Math.sin(this.pulseTime * 2.5 + i) * 0.55;
      } else if (i === this.beacons.length - 1) {
        m.rotation.z += dt * 0.08;
      }
    }
  }

  /**
   * Returns 10 evenly spaced spawn positions around the outer Duel Arena ring
   * (slot 0 for the player, slots 1..9 for the 9 FFA bots).
   */
  public getSpawnPositions(): Array<{ pos: THREE.Vector3; yaw: number }> {
    const out: Array<{ pos: THREE.Vector3; yaw: number }> = [];
    const count = 10;
    const radius = 32.0;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const x = DUEL_ROOM_CENTER.x + Math.sin(angle) * radius;
      const z = DUEL_ROOM_CENTER.z + Math.cos(angle) * radius;
      const yaw = Math.atan2(x - DUEL_ROOM_CENTER.x, z - DUEL_ROOM_CENTER.z);
      out.push({ pos: new THREE.Vector3(x, 0, z), yaw });
    }
    return out;
  }
}
