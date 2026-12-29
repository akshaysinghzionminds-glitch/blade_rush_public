import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { KNIFE_TYPES, RARITY_COLORS, SKINS } from '../game/gameData';
import { createKnifeVisual } from '../game/models';

interface KnifePreview3DProps {
  typeIndex: number;
  skinIndex: number;
  height?: number;
  className?: string;
}

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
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

export function KnifePreview3D({
  typeIndex,
  skinIndex,
  height = 220,
  className = '',
}: KnifePreview3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rotRef = useRef({ yaw: -0.78, pitch: 0.16, dragging: false, lastX: 0, lastY: 0, autoSpin: true });
  const stageRef = useRef<{
    pivot: THREE.Group;
    knife: THREE.Group | null;
    rimLight: THREE.PointLight;
    renderNow: () => void;
  } | null>(null);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const width = el.clientWidth || 320;
    const h = height;
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'default',
      preserveDrawingBuffer: true,
    });
    const isSoftwareGl = detectSoftwareGl(renderer.getContext());
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, h);
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    let envTex: THREE.Texture | null = null;
    try {
      const pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;
      pmrem.dispose();
    } catch {
      // Fallback lights below still illuminate cleanly
    }

    const camera = new THREE.PerspectiveCamera(34, width / h, 0.05, 10);
    camera.position.set(0, 0.05, 0.65);
    camera.lookAt(0, -0.015, 0);

    scene.add(new THREE.HemisphereLight('#ffffff', '#1e293b', 1.25));
    const key = new THREE.DirectionalLight('#f8fafc', 1.9);
    key.position.set(1.8, 2.6, 2.4);
    scene.add(key);

    const rim = new THREE.DirectionalLight('#93c5fd', 1.35);
    rim.position.set(-2.2, 1.0, -2.0);
    scene.add(rim);

    const rimLight = new THREE.PointLight('#fbbf24', 1.6, 3);
    rimLight.position.set(0.32, -0.22, 0.48);
    scene.add(rimLight);

    const pivot = new THREE.Group();
    scene.add(pivot);
    const renderNow = () => {
      pivot.rotation.y = rotRef.current.yaw;
      pivot.rotation.x = rotRef.current.pitch;
      renderer.render(scene, camera);
    };
    stageRef.current = { pivot, knife: null, rimLight, renderNow };

    // Build initial knife
    const buildKnife = (tIdx: number, sIdx: number) => {
      const st = stageRef.current;
      if (!st) return;
      if (st.knife) st.pivot.remove(st.knife);
      const t = KNIFE_TYPES[tIdx] ?? KNIFE_TYPES[0];
      const s = SKINS[sIdx] ?? SKINS[0];
      const mesh = createKnifeVisual(t, s);
      // Center bounding box cleanly in turntable
      const box = new THREE.Box3().setFromObject(mesh);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(0.2, size.x, size.y, size.z);
      const fit = 0.54 / maxDim;
      mesh.scale.multiplyScalar(fit);
      mesh.position.set(-center.x * fit, -center.y * fit + 0.018, -center.z * fit);
      st.knife = mesh;
      st.pivot.add(mesh);
      st.rimLight.color.set(s.fx === 'venom' ? '#84cc16' : RARITY_COLORS[s.rarity] ?? '#ffffff');
      st.rimLight.intensity = s.fx === 'venom' ? 1.8 : s.rarity >= 3 ? 1.9 : 1.15;
      rotRef.current.yaw = t.silhouette === 'karambit' ? -Math.PI * 0.52 : -0.45;
      rotRef.current.pitch = t.silhouette === 'karambit' ? 0.08 : 0.78;
    };

    buildKnife(typeIndex, skinIndex);
    renderNow();

    const handleResize = () => {
      if (!el) return;
      const nw = el.clientWidth || 320;
      camera.aspect = nw / h;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, h);
    };
    window.addEventListener('resize', handleResize);

    const dom = renderer.domElement;
    const onDown = (e: PointerEvent) => {
      rotRef.current.dragging = true;
      rotRef.current.autoSpin = false;
      rotRef.current.lastX = e.clientX;
      rotRef.current.lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!rotRef.current.dragging) return;
      const dx = e.clientX - rotRef.current.lastX;
      const dy = e.clientY - rotRef.current.lastY;
      rotRef.current.lastX = e.clientX;
      rotRef.current.lastY = e.clientY;
      rotRef.current.yaw += dx * 0.012;
      rotRef.current.pitch = Math.max(-0.7, Math.min(0.7, rotRef.current.pitch + dy * 0.008));
    };
    const onUp = () => {
      rotRef.current.dragging = false;
    };
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);

    let disposed = false;
    let frameId = 0;
    let last = performance.now();

    const loop = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (rotRef.current.autoSpin) {
        rotRef.current.yaw += dt * 0.52;
      }
      pivot.rotation.y = rotRef.current.yaw;
      pivot.rotation.x = rotRef.current.pitch;
      pivot.position.y = Math.sin(now * 0.002) * 0.012;

      const knife = stageRef.current?.knife;
      if (knife && typeof knife.userData.fxUpdate === 'function') {
        (knife.userData.fxUpdate as (t: number) => void)(now / 1000);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl?.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl?.flush?.();
        const poll = () => {
          if (disposed) return;
          const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (st === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 8);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(loop, 95);
          }
        };
        frameId = window.setTimeout(poll, 8);
      } else {
        frameId = requestAnimationFrame(loop);
      }
    };

    frameId = isSoftwareGl ? window.setTimeout(loop, 30) : requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (envTex) envTex.dispose();
      renderer.dispose();
      stageRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [height]);

  // Hot-swap knife shape/skin without recreating the WebGL context
  useEffect(() => {
    const st = stageRef.current;
    if (!st) return;
    if (st.knife) st.pivot.remove(st.knife);
    const t = KNIFE_TYPES[typeIndex] ?? KNIFE_TYPES[0];
    const s = SKINS[skinIndex] ?? SKINS[0];
    const mesh = createKnifeVisual(t, s);
    const box = new THREE.Box3().setFromObject(mesh);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(0.2, size.x, size.y, size.z);
    const fit = 0.54 / maxDim;
    mesh.scale.multiplyScalar(fit);
    mesh.position.set(-center.x * fit, -center.y * fit + 0.018, -center.z * fit);
    st.knife = mesh;
    st.pivot.add(mesh);
    st.rimLight.color.set(s.fx === 'venom' ? '#84cc16' : RARITY_COLORS[s.rarity] ?? '#ffffff');
    st.rimLight.intensity = s.fx === 'venom' ? 1.8 : s.rarity >= 3 ? 1.9 : 1.15;
    // Match reference karambit claw sweeping right; tilt flat blades to display broad face + venom drips
    rotRef.current.yaw = t.silhouette === 'karambit' ? -Math.PI * 0.52 : -0.45;
    rotRef.current.pitch = t.silhouette === 'karambit' ? 0.08 : 0.78;
    rotRef.current.autoSpin = true;
    st.renderNow();
  }, [typeIndex, skinIndex]);

  return (
    <div
      ref={mountRef}
      data-testid="knife-preview-3d"
      className={`w-full cursor-grab active:cursor-grabbing select-none ${className}`}
      style={{ height }}
      title="Drag to rotate knife in 3D"
    />
  );
}
