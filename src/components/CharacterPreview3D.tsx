import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { CharacterDef } from '../game/gameData';
import { RobloxRig3D } from '../game/models';

interface CharacterPreview3DProps {
  character: CharacterDef;
  height?: number;
}

export function CharacterPreview3D({ character, height = 150 }: CharacterPreview3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<RobloxRig3D | null>(null);
  const renderNowRef = useRef<(() => void) | null>(null);

  const key = useMemo(
    () =>
      [
        character.name,
        character.skin,
        character.shirt,
        character.pants,
        character.face,
        character.faceColor,
        character.acc,
        character.accColor,
        character.glow,
        character.glowColor,
        character.customHead ?? '',
      ].join('|'),
    [character]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const width = Math.max(120, el.clientWidth || 240);
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
    camera.position.set(0, 1.35, -3.55);
    camera.lookAt(0, 1.0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight('#f8fafc', '#334155', 1.45);
    scene.add(hemi);
    const keyLight = new THREE.DirectionalLight('#ffffff', 1.9);
    keyLight.position.set(-2.5, 4, -3);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight('#38bdf8', 1.1);
    rimLight.position.set(3, 2, 2.5);
    scene.add(rimLight);

    // Subtle pedestal disc
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.9, 1.05, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.65 })
    );
    disc.position.y = -0.07;
    scene.add(disc);

    const rig = new RobloxRig3D(null);
    rig.build(character);
    scene.add(rig.root);
    rigRef.current = rig;

    let raf = 0;
    let last = performance.now();
    const renderFrame = () => {
      renderer.render(scene, camera);
    };
    renderNowRef.current = renderFrame;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      rig.root.rotation.y += dt * 0.85;
      rig.animate(dt, 1.1, false, false);
      renderFrame();
      raf = requestAnimationFrame(tick);
    };
    renderFrame();
    raf = requestAnimationFrame(tick);

    const ro = new ResizeObserver(() => {
      const nw = Math.max(120, el.clientWidth || width);
      camera.aspect = nw / height;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, height);
      renderFrame();
    });
    ro.observe(el);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderNowRef.current = null;
      rigRef.current = null;
      renderer.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [height]);

  useEffect(() => {
    if (rigRef.current) {
      rigRef.current.build(character);
      renderNowRef.current?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className="w-full rounded-xl overflow-hidden border border-amber-400/35 bg-[radial-gradient(circle_at_50%_40%,rgba(51,65,85,0.72),rgba(2,6,23,0.96))]"
      data-testid="custom-character-preview-3d"
    />
  );
}
