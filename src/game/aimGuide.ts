import * as THREE from 'three';
import { KNIFE_TYPES, type KnifeType } from './gameData';
import type { CityAABB } from './city';

export interface TrajectoryHitResult {
  hitPos: THREE.Vector3;
  hitNormal: THREE.Vector3;
  hitEntity: 'ground' | 'collider' | 'bot' | 'none';
  botId?: number;
}

export class AimGuideTrajectory {
  public readonly group = new THREE.Group();
  private readonly lineMesh: THREE.Line;
  private readonly lineGeo: THREE.BufferGeometry;
  private readonly lineMat: THREE.LineBasicMaterial;
  private readonly targetReticle: THREE.Group;
  private readonly outerRing: THREE.Mesh;
  private readonly innerDot: THREE.Mesh;
  private readonly ringMat: THREE.MeshBasicMaterial;
  private readonly dotMat: THREE.MeshBasicMaterial;

  private readonly maxPoints = 48;
  private readonly positions = new Float32Array(48 * 3);
  private visible = false;

  constructor() {
    this.lineGeo = new THREE.BufferGeometry();
    this.lineGeo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.lineMat = new THREE.LineBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.92,
      linewidth: 3,
    });
    this.lineMesh = new THREE.Line(this.lineGeo, this.lineMat);
    this.lineMesh.frustumCulled = false;
    this.group.add(this.lineMesh);

    // Glowing impact reticle
    this.targetReticle = new THREE.Group();
    this.ringMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
    });
    this.dotMat = new THREE.MeshBasicMaterial({
      color: '#f8fafc',
      transparent: true,
      opacity: 1.0,
      side: THREE.DoubleSide,
    });

    this.outerRing = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.44, 24), this.ringMat);
    this.outerRing.rotation.x = -Math.PI / 2;
    this.targetReticle.add(this.outerRing);

    this.innerDot = new THREE.Mesh(new THREE.CircleGeometry(0.09, 16), this.dotMat);
    this.innerDot.rotation.x = -Math.PI / 2;
    this.targetReticle.add(this.innerDot);

    // 4 crosshair ticks around reticle
    const tickMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', side: THREE.DoubleSide });
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      const tick = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.22), tickMat);
      tick.rotation.x = -Math.PI / 2;
      tick.rotation.z = ang;
      tick.position.set(Math.cos(ang) * 0.54, 0, Math.sin(ang) * 0.54);
      this.targetReticle.add(tick);
    }

    this.group.add(this.targetReticle);
    this.group.visible = false;
  }

  public setVisible(show: boolean): void {
    this.visible = show;
    this.group.visible = show;
  }

  public isVisible(): boolean {
    return this.visible;
  }

  public updateTrajectory(
    origin: THREE.Vector3,
    initialDir: THREE.Vector3,
    knifeTypeIndex: number,
    bots: Array<{ id: number; group: THREE.Group; dead: boolean }>,
    colliders: CityAABB[]
  ): TrajectoryHitResult {
    const kType = KNIFE_TYPES[knifeTypeIndex] ?? KNIFE_TYPES[0];
    const speed = kType.speed;
    const gravityScale = kType.gravity;

    const dt = 0.032; // ~30 FPS physics step for trajectory simulation
    let currentPos = origin.clone();
    let currentVel = initialDir.clone().normalize().multiplyScalar(speed);

    const pts: THREE.Vector3[] = [currentPos.clone()];
    let hitResult: TrajectoryHitResult = {
      hitPos: currentPos.clone(),
      hitNormal: new THREE.Vector3(0, 1, 0),
      hitEntity: 'none',
    };

    let didHit = false;

    for (let step = 0; step < this.maxPoints - 1; step++) {
      currentVel.y -= 9.8 * gravityScale * dt;
      const nextPos = currentPos.clone().addScaledVector(currentVel, dt);

      // 1. Check Bot hits (priority: target lock!)
      for (const b of bots) {
        if (b.dead) continue;
        const bPos = b.group.position;
        // Bot cylinder test: radius 0.72m, height 2.0m
        const dx = nextPos.x - bPos.x;
        const dz = nextPos.z - bPos.z;
        const dy = nextPos.y - bPos.y;
        if (Math.hypot(dx, dz) <= 0.75 && dy >= -0.1 && dy <= 2.1) {
          pts.push(nextPos);
          hitResult = {
            hitPos: nextPos,
            hitNormal: new THREE.Vector3(-dx, 0, -dz).normalize(),
            hitEntity: 'bot',
            botId: b.id,
          };
          didHit = true;
          break;
        }
      }
      if (didHit) break;

      // 2. Check Static Colliders
      for (const c of colliders) {
        if (
          nextPos.x >= c.minX &&
          nextPos.x <= c.maxX &&
          nextPos.z >= c.minZ &&
          nextPos.z <= c.maxZ &&
          nextPos.y >= c.minY &&
          nextPos.y <= c.maxY
        ) {
          pts.push(nextPos);
          hitResult = {
            hitPos: nextPos,
            hitNormal: new THREE.Vector3(0, 1, 0),
            hitEntity: 'collider',
          };
          didHit = true;
          break;
        }
      }
      if (didHit) break;

      // 3. Check Ground Hit (y <= 0.05)
      if (nextPos.y <= 0.05) {
        nextPos.y = 0.05;
        pts.push(nextPos);
        hitResult = {
          hitPos: nextPos,
          hitNormal: new THREE.Vector3(0, 1, 0),
          hitEntity: 'ground',
        };
        didHit = true;
        break;
      }

      pts.push(nextPos.clone());
      currentPos = nextPos;
    }

    // Update geometry buffer
    const posAttr = this.lineGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < this.maxPoints; i++) {
      const p = i < pts.length ? pts[i] : pts[pts.length - 1];
      arr[i * 3] = p.x;
      arr[i * 3 + 1] = p.y;
      arr[i * 3 + 2] = p.z;
    }
    posAttr.needsUpdate = true;
    this.lineGeo.setDrawRange(0, pts.length);

    // Style according to target lock
    const isBotLock = hitResult.hitEntity === 'bot';
    const mainColor = isBotLock ? '#f43f5e' : '#38bdf8';
    this.lineMat.color.set(mainColor);
    this.ringMat.color.set(mainColor);

    // Update reticle position
    const endP = pts[pts.length - 1];
    this.targetReticle.position.copy(endP).add(new THREE.Vector3(0, 0.03, 0));
    this.outerRing.scale.setScalar(isBotLock ? 1.35 : 1.0);

    return hitResult;
  }
}
