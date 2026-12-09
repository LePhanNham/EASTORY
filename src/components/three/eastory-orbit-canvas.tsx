"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { DashboardTelemetry } from "@/lib/repositories/types";
import {
  getPaletteMeta,
  type EditorialPaletteId,
} from "@/lib/theme/palettes";
import { cn } from "@/lib/utils";
import type { LanguageCode } from "@/types/domain";

interface EastoryOrbitCanvasProps {
  skills: DashboardTelemetry["skillBalance"];
  languageCode: LanguageCode;
  palette: EditorialPaletteId;
  retentionRate: number;
  selectedKey?: string;
  onSelectSkill?: (key: string) => void;
}

export function EastoryOrbitCanvas({
  skills,
  languageCode,
  palette,
  retentionRate,
  selectedKey,
  onSelectSkill,
}: EastoryOrbitCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglReady, setWebglReady] = useState(true);
  const [activeIdx, setActiveIdx] = useState(0);

  const selectedIndex = selectedKey
    ? Math.max(
        0,
        skills.findIndex((s) => s.key === selectedKey)
      )
    : activeIdx;

  const activeSkill = skills[selectedIndex] ?? skills[0];

  const skillsRef = useRef(skills);
  const selectedIndexRef = useRef(selectedIndex);
  const onSelectRef = useRef(onSelectSkill);

  useEffect(() => {
    skillsRef.current = skills;
    selectedIndexRef.current = selectedIndex;
    onSelectRef.current = onSelectSkill;
  }, [skills, selectedIndex, onSelectSkill]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      queueMicrotask(() => setWebglReady(false));
      return;
    }

    const meta = getPaletteMeta(palette);
    const accentHex =
      languageCode === "ja" ? meta.threeNodeJa : meta.threeNodeZh;
    const width = container.clientWidth || 340;
    const height = container.clientHeight || 250;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);

    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.25, 4.9);

    const root = new THREE.Group();
    scene.add(root);

    // 1. Sculptural outer geodesic wireframe
    const geoSphere = new THREE.IcosahedronGeometry(1.38, 1);
    const wireGeo = new THREE.WireframeGeometry(geoSphere);
    const wireMat = new THREE.LineBasicMaterial({
      color: meta.threeWire,
      transparent: true,
      opacity: meta.polarity === "dark" ? 0.34 : 0.26,
    });
    const wireMesh = new THREE.LineSegments(wireGeo, wireMat);
    root.add(wireMesh);

    // 2. Inner Hanko Prism Core rotating opposite direction
    const coreGeo = new THREE.OctahedronGeometry(0.56, 0);
    const coreEdgeGeo = new THREE.EdgesGeometry(coreGeo);
    const coreEdgeMat = new THREE.LineBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.9,
    });
    const coreWire = new THREE.LineSegments(coreEdgeGeo, coreEdgeMat);
    const coreSolidMat = new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: meta.polarity === "dark" ? 0.14 : 0.08,
    });
    const coreSolid = new THREE.Mesh(coreGeo, coreSolidMat);
    coreWire.add(coreSolid);
    root.add(coreWire);

    // 3. Tilted orbital calligraphy rings
    const ringConfigs = [
      { radius: 1.85, tiltX: Math.PI / 2.6, tiltZ: 0.32, color: accentHex },
      { radius: 2.15, tiltX: -Math.PI / 3.2, tiltZ: -0.42, color: meta.threeGold },
    ];
    const ringMeshes: THREE.Mesh[] = [];
    for (const rc of ringConfigs) {
      const ringGeo = new THREE.TorusGeometry(rc.radius, 0.009, 8, 96);
      const ringMat = new THREE.MeshBasicMaterial({
        color: rc.color,
        transparent: true,
        opacity: 0.42,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = rc.tiltX;
      ring.rotation.z = rc.tiltZ;
      root.add(ring);
      ringMeshes.push(ring);
    }

    // 4. Floating ambient knowledge starfield
    const particleCount = 120;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / particleCount);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.65 + (i % 5) * 0.14;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const ptsGeo = new THREE.BufferGeometry();
    ptsGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const ptsMat = new THREE.PointsMaterial({
      color: meta.threeGold,
      size: 0.04,
      transparent: true,
      opacity: 0.65,
    });
    const particles = new THREE.Points(ptsGeo, ptsMat);
    root.add(particles);

    // 5. Five interactive Telemetry Nodes driven by real skillBalance
    const nodeGeo = new THREE.IcosahedronGeometry(0.13, 0);
    const nodeMeshes: THREE.Mesh[] = [];
    const currentSkills = skillsRef.current;
    for (let i = 0; i < Math.max(1, currentSkills.length); i++) {
      const s = currentSkills[i];
      const angle = (i / Math.max(1, currentSkills.length)) * Math.PI * 2;
      const scoreRatio = Math.max(0.15, (s?.score ?? 20) / 100);
      const orbitRadius = 1.48 + scoreRatio * 0.58;
      const isSelected = i === selectedIndexRef.current;

      const mat = new THREE.MeshBasicMaterial({
        color: isSelected ? meta.threeGold : accentHex,
        transparent: true,
        opacity: isSelected ? 1 : 0.78,
      });
      const mesh = new THREE.Mesh(nodeGeo, mat);
      mesh.position.set(
        Math.cos(angle) * orbitRadius,
        Math.sin(angle * 2) * 0.55,
        Math.sin(angle) * orbitRadius
      );
      mesh.scale.setScalar(isSelected ? 1.45 : 0.85 + scoreRatio * 0.4);
      mesh.userData = { skillIndex: i };
      root.add(mesh);
      nodeMeshes.push(mesh);
    }

    // Pointer interaction (smooth parallax + node picking)
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let targetRotX = 0.14;
    let targetRotY = 0.3;
    const pointer = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();

    const handlePointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        targetRotY += dx * 0.008;
        targetRotX = Math.max(-0.85, Math.min(0.85, targetRotX + dy * 0.006));
        lastX = e.clientX;
        lastY = e.clientY;
      } else {
        targetRotY += pointer.x * 0.002;
      }
    };

    const handlePointerUp = () => {
      isDragging = false;
    };

    const handleClick = (e: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(nodeMeshes, false);
      if (hits.length > 0) {
        const idx = Number(hits[0].object.userData.skillIndex ?? 0);
        setActiveIdx(idx);
        const picked = skillsRef.current[idx];
        if (picked && onSelectRef.current) onSelectRef.current(picked.key);
      }
    };

    renderer.domElement.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    renderer.domElement.addEventListener("click", handleClick);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = entry.contentRect.width || 340;
      const h = entry.contentRect.height || 250;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let rafId = 0;
    const startTime = performance.now();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = (performance.now() - startTime) * 0.001;

      if (!reducedMotion) {
        if (!isDragging) {
          targetRotY += 0.0028;
        }
        coreWire.rotation.y = -elapsed * 0.55;
        coreWire.rotation.x = Math.sin(elapsed * 0.4) * 0.25;
        particles.rotation.y = elapsed * 0.06;
        ringMeshes[0].rotation.z = 0.32 + Math.sin(elapsed * 0.25) * 0.08;
        ringMeshes[1].rotation.z = -0.42 + Math.cos(elapsed * 0.2) * 0.08;
      }

      root.rotation.y += (targetRotY - root.rotation.y) * 0.08;
      root.rotation.x += (targetRotX - root.rotation.x) * 0.08;

      for (let i = 0; i < nodeMeshes.length; i++) {
        const mesh = nodeMeshes[i];
        const isSel = i === selectedIndexRef.current;
        const mat = mesh.material as THREE.MeshBasicMaterial;
        mat.color.setHex(isSel ? meta.threeGold : accentHex);
        mat.opacity = isSel ? 1 : 0.72;
        const pulse =
          !reducedMotion && isSel ? 1 + Math.sin(elapsed * 3.5) * 0.12 : 1;
        mesh.scale.setScalar((isSel ? 1.45 : 0.92) * pulse);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      renderer.domElement.removeEventListener("click", handleClick);

      geoSphere.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      coreGeo.dispose();
      coreEdgeGeo.dispose();
      coreEdgeMat.dispose();
      coreSolidMat.dispose();
      nodeGeo.dispose();
      for (const m of nodeMeshes) {
        (m.material as THREE.Material).dispose();
      }
      for (const r of ringMeshes) {
        r.geometry.dispose();
        (r.material as THREE.Material).dispose();
      }
      ptsGeo.dispose();
      ptsMat.dispose();
      renderer.dispose();
    };
  }, [languageCode, palette, skills]);

  return (
    <div className="relative flex flex-col justify-between rounded-[2px] border border-border bg-surface p-4 overflow-hidden">
      <div className="flex items-center justify-between gap-2 z-10">
        <div>
          <p className="font-mono-tech text-[10px] uppercase tracking-widest text-muted">
            THREE.JS · KHỐI NĂNG LỰC 3D
          </p>
          <p className="font-display text-base font-semibold">
            Vòng tròn Kiến thức
          </p>
        </div>
        <span className="border border-border bg-background px-2 py-0.5 font-mono-tech text-[11px] font-medium">
          FSRS {retentionRate}%
        </span>
      </div>

      {webglReady ? (
        <div
          ref={containerRef}
          className="relative my-1 h-52 w-full cursor-grab active:cursor-grabbing"
          aria-label="Mô hình 3D vòng tròn kiến thức Eastory"
        />
      ) : (
        <div className="my-1 flex h-52 w-full items-center justify-center">
          <svg
            viewBox="0 0 180 180"
            className="h-44 w-44 text-primary/70"
            aria-label="Biểu đồ hình học vòng tròn kiến thức"
          >
            <circle
              cx="90"
              cy="90"
              r="72"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
            <polygon
              points="90,22 155,70 130,145 50,145 25,70"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            />
            <circle cx="90" cy="90" r="10" fill="currentColor" opacity="0.25" />
          </svg>
        </div>
      )}

      {/* Interactive 5-Node Selector Bar synced with 3D nodes */}
      <div className="space-y-2 z-10 border-t border-border pt-3">
        {activeSkill ? (
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-medium text-foreground">
              {activeSkill.label}:{" "}
              <span className="text-muted font-normal">
                {activeSkill.detail}
              </span>
            </span>
            <span className="font-mono-tech font-semibold text-primary">
              {activeSkill.score}%
            </span>
          </div>
        ) : null}

        <div className="grid grid-cols-5 gap-1">
          {skills.map((s, idx) => {
            const isSel = idx === selectedIndex;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => {
                  setActiveIdx(idx);
                  onSelectSkill?.(s.key);
                }}
                className={cn(
                  "rounded-[2px] border px-1.5 py-1 text-center font-mono-tech text-[10px] transition-colors cursor-pointer truncate",
                  isSel
                    ? "border-primary bg-primary text-white"
                    : "border-border bg-background text-muted hover:text-foreground"
                )}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
