import { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import {
  generateHeartParticleTargets,
  type GalaxyStarNode,
  type NebulaPalette,
} from '../../utils/memoryUniverse';

interface StarGalaxyCanvasProps {
  mode: 'heart' | 'galaxy';
  palette: NebulaPalette;
  nodes: GalaxyStarNode[];
  visitedIds: Set<string>;
  activeNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
}

interface ProjectedHitNode {
  id: string;
  sx: number;
  sy: number;
  radius: number;
  depth: number;
}

interface SpiralDustPoint {
  x: number;
  y: number;
  z: number;
  size: number;
  isPrimary: boolean;
  phase: number;
}

export function StarGalaxyCanvas({
  mode,
  palette,
  nodes,
  visitedIds,
  activeNodeId,
  onSelectNode,
}: StarGalaxyCanvasProps) {
  const prefersReducedMotion = Boolean(useReducedMotion());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Store reactive props in refs so RAF loop never restarts or jolts camera
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const paletteRef = useRef(palette);
  paletteRef.current = palette;
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const visitedRef = useRef(visitedIds);
  visitedRef.current = visitedIds;
  const activeNodeIdRef = useRef(activeNodeId);
  activeNodeIdRef.current = activeNodeId;
  const onSelectNodeRef = useRef(onSelectNode);
  onSelectNodeRef.current = onSelectNode;

  // Interactive 3D camera & gesture state
  const cameraRef = useRef({
    yaw: 0.2,
    pitch: 0.42,
    targetYaw: 0.2,
    targetPitch: 0.42,
    zoom: 1,
    targetZoom: 1,
    focusX: 0,
    focusY: 0,
    focusZ: 0,
    morphToGalaxy: mode === 'galaxy' ? 1 : 0,
    heartAssemble: 0,
  });

  const projectedHitsRef = useRef<ProjectedHitNode[]>([]);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const scheduleRenderRef = useRef<(() => void) | null>(null);

  // Preload circular photo orb thumbnails cleanly
  useEffect(() => {
    for (const node of nodes) {
      if (node.kind === 'photo' && node.imageUrl && !imageCacheRef.current.has(node.imageUrl)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => scheduleRenderRef.current?.();
        img.src = node.imageUrl;
        imageCacheRef.current.set(node.imageUrl, img);
      }
    }
  }, [nodes]);

  // Wake settled reduced-motion canvas when interactive props change
  useEffect(() => {
    scheduleRenderRef.current?.();
  }, [mode, palette, nodes, visitedIds, activeNodeId]);

  // Smoothly fly camera toward focused star node when selected
  useEffect(() => {
    const cam = cameraRef.current;
    if (mode !== 'galaxy') {
      cam.targetZoom = 1;
      return;
    }
    if (!activeNodeId) {
      cam.targetZoom = 1;
      cam.targetPitch = 0.44;
      return;
    }
    const target = nodes.find((n) => n.id === activeNodeId);
    if (target) {
      // Orient camera so the target star rotates toward the viewer
      cam.targetYaw = -Math.atan2(target.x, target.z);
      cam.targetPitch = 0.26;
      cam.targetZoom = 1.32;
    }
  }, [activeNodeId, mode, nodes]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isMobile = window.innerWidth < 640;
    const heartTargets = generateHeartParticleTargets(isMobile ? 640 : 960);

    // Deterministic outer scatter positions for swirling inward into the 3D Heart
    const scatterOrigins = heartTargets.map((_, idx) => {
      const a = idx * 2.399963;
      const dist = 290 + (idx % 17) * 24;
      return {
        x: Math.cos(a) * dist,
        y: Math.sin(idx * 1.13) * 210,
        z: Math.sin(a) * dist,
      };
    });

    // Multi-arm spiral galaxy stardust
    const dustCount = isMobile ? 480 : 760;
    const spiralDust: SpiralDustPoint[] = Array.from({ length: dustCount }, (_, i) => {
      const arm = i % 3;
      const t = i / dustCount;
      const radius = 32 + t * 310;
      const twist = t * Math.PI * 2.1;
      const spread = (Math.sin(i * 19.31) * 0.5) * (0.28 + t * 0.34);
      const angle = (arm * Math.PI * 2) / 3 + twist + spread;
      return {
        x: Math.cos(angle) * radius,
        y: Math.sin(i * 7.13) * (18 + (1 - t) * 22),
        z: Math.sin(angle) * radius,
        size: 0.85 + (i % 4) * 0.48,
        isPrimary: i % 3 !== 0,
        phase: (i * 0.61) % (Math.PI * 2),
      };
    });

    // Deep background starfield
    const deepStars = Array.from({ length: 160 }, (_, i) => ({
      nx: ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1,
      ny: ((Math.cos(i * 78.233) * 19341.123) % 1 + 1) % 1,
      r: 0.55 + (i % 4) * 0.4,
      twinkle: (i * 0.9) % (Math.PI * 2),
    }));

    let width = window.innerWidth;
    let height = window.innerHeight;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    // 1-finger touch drag & mouse drag orbit + tap hit-test
    let dragging = false;
    let dragMoved = 0;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (modeRef.current !== 'galaxy') return;
      dragging = true;
      dragMoved = 0;
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging || modeRef.current !== 'galaxy') return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      dragMoved += Math.hypot(dx, dy);

      const cam = cameraRef.current;
      cam.targetYaw += dx * 0.0068;
      cam.targetPitch = Math.max(-0.35, Math.min(1.05, cam.targetPitch + dy * 0.0055));
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;

      // Tap / Click hit-test on Photo Orbs & Milestone Planets
      if (dragMoved < 10 && modeRef.current === 'galaxy') {
        const rect = canvas.getBoundingClientRect();
        const cx = e.clientX - rect.left;
        const cy = e.clientY - rect.top;
        const hits = projectedHitsRef.current;
        // Front-most nodes have largest depth factor
        let bestId: string | null = null;
        let bestDepth = -Infinity;
        for (const hit of hits) {
          const dist = Math.hypot(cx - hit.sx, cy - hit.sy);
          if (dist <= Math.max(24, hit.radius + 10) && hit.depth > bestDepth) {
            bestDepth = hit.depth;
            bestId = hit.id;
          }
        }
        if (bestId) {
          onSelectNodeRef.current(bestId);
        }
      }
    };

    let rafId = 0;
    let rafActive = false;
    let lastTs = performance.now();

    const scheduleFrame = () => {
      if (!rafActive) {
        rafActive = true;
        lastTs = performance.now();
        rafId = window.requestAnimationFrame(render);
      }
    };

    const handleResize = () => {
      resize();
      scheduleFrame();
    };
    window.removeEventListener('resize', resize);
    window.addEventListener('resize', handleResize);

    const onPointerDownWrapped = (e: PointerEvent) => {
      onPointerDown(e);
      scheduleFrame();
    };
    const onPointerMoveWrapped = (e: PointerEvent) => {
      onPointerMove(e);
      if (dragging) scheduleFrame();
    };
    const onPointerUpWrapped = (e: PointerEvent) => {
      onPointerUp(e);
      scheduleFrame();
    };

    canvas.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointerdown', onPointerDownWrapped);
    window.addEventListener('pointermove', onPointerMoveWrapped);
    window.addEventListener('pointerup', onPointerUpWrapped);
    scheduleRenderRef.current = scheduleFrame;

    const project3D = (
      x: number,
      y: number,
      z: number,
      yaw: number,
      pitch: number,
      fov: number,
      camDist: number,
      cx: number,
      cy: number
    ) => {
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const rx = x * cosY + z * sinY;
      const rz = -x * sinY + z * cosY;

      const cosP = Math.cos(pitch);
      const sinP = Math.sin(pitch);
      const ry = y * cosP - rz * sinP;
      const fz = y * sinP + rz * cosP;

      const depth = camDist + fz;
      if (depth <= 30) return null;
      const scale = fov / depth;
      return {
        sx: cx + rx * scale,
        sy: cy + ry * scale,
        scale,
        depth: -fz,
      };
    };

    const render = (ts: number) => {
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const t = ts * 0.001;
      const pal = paletteRef.current;
      const cam = cameraRef.current;
      const isGalaxy = modeRef.current === 'galaxy';

      // Smooth transitions for heart assembly & morphing to spiral galaxy
      cam.heartAssemble = Math.min(
        1,
        cam.heartAssemble + dt * (prefersReducedMotion ? 4 : 0.72)
      );
      const targetMorph = isGalaxy ? 1 : 0;
      cam.morphToGalaxy += (targetMorph - cam.morphToGalaxy) * Math.min(1, dt * 3.4);

      // Gentle idle auto-orbit
      if (!dragging && !activeNodeIdRef.current && !prefersReducedMotion) {
        cam.targetYaw += dt * (isGalaxy ? 0.14 : 0.34);
      }

      cam.yaw += (cam.targetYaw - cam.yaw) * Math.min(1, dt * 6.5);
      cam.pitch += (cam.targetPitch - cam.pitch) * Math.min(1, dt * 6.5);
      cam.zoom += (cam.targetZoom - cam.zoom) * Math.min(1, dt * 4.5);

      // Focus offset interpolation
      const focusedNode = activeNodeIdRef.current
        ? nodesRef.current.find((n) => n.id === activeNodeIdRef.current)
        : null;
      const wantFx = focusedNode && isGalaxy ? focusedNode.x * 0.42 : 0;
      const wantFy = focusedNode && isGalaxy ? focusedNode.y * 0.42 : 0;
      const wantFz = focusedNode && isGalaxy ? focusedNode.z * 0.42 : 0;
      cam.focusX += (wantFx - cam.focusX) * Math.min(1, dt * 4.5);
      cam.focusY += (wantFy - cam.focusY) * Math.min(1, dt * 4.5);
      cam.focusZ += (wantFz - cam.focusZ) * Math.min(1, dt * 4.5);

      const cx = width * 0.5;
      const cy = height * (isGalaxy ? 0.5 : 0.47);
      const fov = Math.min(width, height) * 0.88 * cam.zoom;
      const camDist = isGalaxy ? 520 : 460;

      // 1. Deep Cosmic Gradient Background
      const bgGrad = ctx.createRadialGradient(
        cx,
        cy,
        14,
        cx,
        cy,
        Math.max(width, height) * 0.82
      );
      bgGrad.addColorStop(0, pal.bgMid);
      bgGrad.addColorStop(0.55, pal.bgTop);
      bgGrad.addColorStop(1, pal.bgBottom);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Soft central nebula glow
      const nebR = Math.min(width, height) * (0.44 + cam.morphToGalaxy * 0.14);
      const neb = ctx.createRadialGradient(cx, cy, 4, cx, cy, nebR);
      neb.addColorStop(0, `${pal.nebulaCore}38`);
      neb.addColorStop(0.45, `${pal.nebulaArm}1E`);
      neb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = neb;
      ctx.fillRect(0, 0, width, height);

      // 2. Twinkling Background Stars (ultra-fast batched quads)
      ctx.fillStyle = '#FFF9F0';
      for (const s of deepStars) {
        const a = 0.22 + 0.56 * (0.5 + 0.5 * Math.sin(t * 1.1 + s.twinkle));
        ctx.globalAlpha = a;
        const d = s.r * 2;
        ctx.fillRect(s.nx * width - s.r, s.ny * height - s.r, d, d);
      }
      ctx.globalAlpha = 1;

      // 3. Stage 2: 3D Volumetric Particle Heart + Tilted Saturn Rings
      const heartAlpha = Math.max(0, 1 - cam.morphToGalaxy * 1.35);
      if (heartAlpha > 0.01) {
        const ease = 1 - Math.pow(1 - cam.heartAssemble, 3);
        const pulse = prefersReducedMotion ? 1 : 1 + Math.sin(t * 2.1) * 0.025;
        const heartYaw = cam.yaw;
        const heartPitch = 0.16;

        // Soft glowing core halo inside the heart silhouette
        const innerHaloR = Math.min(width, height) * 0.24 * ease;
        if (innerHaloR > 4) {
          const hGlow = ctx.createRadialGradient(cx, cy - 8, 4, cx, cy - 8, innerHaloR);
          hGlow.addColorStop(0, `${pal.heartPrimary}${Math.round(0.22 * heartAlpha * 255).toString(16).padStart(2, '0')}`);
          hGlow.addColorStop(0.55, `${pal.nebulaCore}${Math.round(0.09 * heartAlpha * 255).toString(16).padStart(2, '0')}`);
          hGlow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = hGlow;
          ctx.beginPath();
          ctx.arc(cx, cy - 8, innerHaloR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.save();
        for (let i = 0; i < heartTargets.length; i += 1) {
          const target = heartTargets[i];
          const origin = scatterOrigins[i];
          const px = (origin.x + (target.x - origin.x) * ease) * pulse;
          const py = (origin.y + (target.y - origin.y) * ease) * pulse;
          const pz = (origin.z + (target.z - origin.z) * ease) * pulse;

          const proj = project3D(px, py, pz, heartYaw, heartPitch, fov, camDist, cx, cy);
          if (!proj) continue;

          const twinkle = 0.65 + 0.35 * Math.sin(t * 2.4 + target.phase);
          const alpha = Math.min(1, heartAlpha * twinkle * (0.48 + proj.scale * 0.42));
          const r = Math.max(0.85, target.size * proj.scale * 0.9);

          ctx.globalAlpha = alpha;
          ctx.fillStyle =
            target.layer === 'ring'
              ? i % 3 === 0
                ? pal.heartHighlight
                : pal.heartSecondary
              : i % 5 === 0
                ? pal.heartHighlight
                : i % 2 === 0
                  ? pal.heartPrimary
                  : pal.heartSecondary;

          if (r > 2.2) {
            ctx.beginPath();
            ctx.arc(proj.sx, proj.sy, r, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const d = r * 2;
            ctx.fillRect(proj.sx - r, proj.sy - r, d, d);
          }
        }
        ctx.restore();
      }

      // 4. Stage 3: Multi-Arm 3D Spiral Galaxy + Photo Orbs + Milestone Planets
      const galaxyAlpha = Math.max(0, Math.min(1, cam.morphToGalaxy * 1.15));
      const nextHits: ProjectedHitNode[] = [];

      if (galaxyAlpha > 0.02) {
        // Subtle spiral stardust arms
        ctx.save();
        for (let i = 0; i < spiralDust.length; i += 1) {
          const d = spiralDust[i];
          const proj = project3D(
            d.x - cam.focusX,
            d.y - cam.focusY,
            d.z - cam.focusZ,
            cam.yaw,
            cam.pitch,
            fov,
            camDist,
            cx,
            cy
          );
          if (!proj) continue;
          const twinkle = 0.55 + 0.45 * Math.sin(t * 1.8 + d.phase);
          ctx.globalAlpha = galaxyAlpha * twinkle * Math.min(0.85, 0.25 + proj.scale * 0.45);
          ctx.fillStyle = d.isPrimary ? pal.nebulaCore : pal.nebulaArm;
          const r = Math.max(0.75, d.size * proj.scale * 0.85);
          if (r > 1.8) {
            ctx.beginPath();
            ctx.arc(proj.sx, proj.sy, r, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(proj.sx - r, proj.sy - r, r * 2, r * 2);
          }
        }
        ctx.restore();

        // Luminous galactic core star
        const coreProj = project3D(
          -cam.focusX,
          -cam.focusY,
          -cam.focusZ,
          cam.yaw,
          cam.pitch,
          fov,
          camDist,
          cx,
          cy
        );
        if (coreProj) {
          const coreR = Math.max(18, 42 * coreProj.scale);
          const cg = ctx.createRadialGradient(
            coreProj.sx,
            coreProj.sy,
            0,
            coreProj.sx,
            coreProj.sy,
            coreR
          );
          cg.addColorStop(0, `rgba(255, 250, 240, ${0.85 * galaxyAlpha})`);
          cg.addColorStop(0.35, `${pal.heartPrimary}${Math.round(0.45 * galaxyAlpha * 255).toString(16).padStart(2, '0')}`);
          cg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          ctx.arc(coreProj.sx, coreProj.sy, coreR, 0, Math.PI * 2);
          ctx.fill();
        }

        // Project interactive memory nodes and painter-sort back-to-front
        const projectedNodes = nodesRef.current
          .map((node) => {
            const proj = project3D(
              node.x - cam.focusX,
              node.y - cam.focusY,
              node.z - cam.focusZ,
              cam.yaw,
              cam.pitch,
              fov,
              camDist,
              cx,
              cy
            );
            return proj ? { node, proj } : null;
          })
          .filter((entry): entry is NonNullable<typeof entry> => entry !== null)
          .sort((a, b) => a.proj.depth - b.proj.depth);

        for (const { node, proj } of projectedNodes) {
          const visited = visitedRef.current.has(node.id);
          const isActive = activeNodeIdRef.current === node.id;
          const baseRadius = node.kind === 'photo' ? 23 : 16;
          const r = Math.max(12, Math.min(36, baseRadius * proj.scale * (isActive ? 1.2 : 1)));

          nextHits.push({
            id: node.id,
            sx: proj.sx,
            sy: proj.sy,
            radius: r,
            depth: proj.depth,
          });

          ctx.save();
          ctx.globalAlpha = galaxyAlpha;

          // Outer glow aura
          const auraR = r * (isActive ? 2.4 : visited ? 2.1 : 1.75);
          const aura = ctx.createRadialGradient(proj.sx, proj.sy, r * 0.4, proj.sx, proj.sy, auraR);
          aura.addColorStop(
            0,
            visited
              ? `${pal.haloHex}66`
              : node.kind === 'photo'
                ? `${pal.heartPrimary}55`
                : `${pal.accentHex}66`
          );
          aura.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = aura;
          ctx.beginPath();
          ctx.arc(proj.sx, proj.sy, auraR, 0, Math.PI * 2);
          ctx.fill();

          if (node.kind === 'photo') {
            // Circular clipped Photo Orb
            const img = node.imageUrl ? imageCacheRef.current.get(node.imageUrl) : undefined;
            ctx.save();
            ctx.beginPath();
            ctx.arc(proj.sx, proj.sy, r, 0, Math.PI * 2);
            ctx.clip();

            if (img && img.complete && img.naturalWidth > 0) {
              const aspect = img.naturalWidth / img.naturalHeight;
              const drawW = aspect >= 1 ? r * 2 * aspect : r * 2;
              const drawH = aspect >= 1 ? r * 2 : (r * 2) / aspect;
              ctx.drawImage(img, proj.sx - drawW / 2, proj.sy - drawH / 2, drawW, drawH);
            } else {
              ctx.fillStyle = pal.heartPrimary;
              ctx.fillRect(proj.sx - r, proj.sy - r, r * 2, r * 2);
            }
            ctx.restore();

            // Stardust orb border
            ctx.beginPath();
            ctx.arc(proj.sx, proj.sy, r, 0, Math.PI * 2);
            ctx.strokeStyle = isActive
              ? '#FFF8EC'
              : visited
                ? pal.haloHex
                : pal.heartHighlight;
            ctx.lineWidth = isActive ? 3 : visited ? 2.4 : 1.6;
            ctx.stroke();
          } else {
            // Glowing Milestone Story Planet with tilted orbital ring
            const planetGrad = ctx.createRadialGradient(
              proj.sx - r * 0.3,
              proj.sy - r * 0.3,
              r * 0.15,
              proj.sx,
              proj.sy,
              r
            );
            planetGrad.addColorStop(0, pal.heartHighlight);
            planetGrad.addColorStop(0.5, pal.accentHex);
            planetGrad.addColorStop(1, pal.nebulaCore);

            ctx.fillStyle = planetGrad;
            ctx.beginPath();
            ctx.arc(proj.sx, proj.sy, r, 0, Math.PI * 2);
            ctx.fill();

            // Delicate tilted planet ring
            ctx.save();
            ctx.translate(proj.sx, proj.sy);
            ctx.rotate(-0.32);
            ctx.beginPath();
            ctx.ellipse(0, 0, r * 1.55, r * 0.44, 0, 0, Math.PI * 2);
            ctx.strokeStyle = visited ? pal.haloHex : 'rgba(255, 246, 232, 0.7)';
            ctx.lineWidth = visited ? 1.8 : 1.2;
            ctx.stroke();
            ctx.restore();
          }

          // Visited golden halo ring
          if (visited) {
            ctx.beginPath();
            ctx.arc(proj.sx, proj.sy, r + 5.5, 0, Math.PI * 2);
            ctx.strokeStyle = pal.haloHex;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 3]);
            ctx.stroke();
            ctx.setLineDash([]);
          }

          // Floating date / label pill beneath Milestone Planets (or dated photos)
          if (node.dateLabel && galaxyAlpha > 0.5) {
            ctx.font = '600 11px "Plus Jakarta Sans", system-ui, sans-serif';
            const labelText = node.dateLabel.slice(0, 22);
            const textW = ctx.measureText(labelText).width;
            const pillW = textW + 14;
            const pillH = 20;
            const pillX = proj.sx - pillW / 2;
            const pillY = proj.sy + r + 8;

            ctx.fillStyle = 'rgba(12, 9, 22, 0.72)';
            ctx.strokeStyle = visited ? `${pal.haloHex}BB` : 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.roundRect(pillX, pillY, pillW, pillH, 10);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#FAF7F0';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(labelText, proj.sx, pillY + pillH / 2 + 0.5);
          }

          ctx.restore();
        }
      }

      projectedHitsRef.current = nextHits;
      rafActive = false;

      const stillTransitioning =
        dragging ||
        cam.heartAssemble < 0.999 ||
        Math.abs(targetMorph - cam.morphToGalaxy) > 0.004 ||
        Math.abs(cam.targetYaw - cam.yaw) > 0.004 ||
        Math.abs(cam.targetPitch - cam.pitch) > 0.004 ||
        Math.abs(cam.targetZoom - cam.zoom) > 0.004 ||
        Math.abs(wantFx - cam.focusX) > 0.5 ||
        Math.abs(wantFy - cam.focusY) > 0.5 ||
        Math.abs(wantFz - cam.focusZ) > 0.5;

      if (!prefersReducedMotion || stillTransitioning) {
        rafActive = true;
        rafId = window.requestAnimationFrame(render);
      }
    };

    scheduleFrame();
    return () => {
      scheduleRenderRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('pointerdown', onPointerDownWrapped);
      window.removeEventListener('pointermove', onPointerMoveWrapped);
      window.removeEventListener('pointerup', onPointerUpWrapped);
    };
  }, [prefersReducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="star-galaxy-canvas"
      data-universe-mode={mode}
      aria-label={
        mode === 'heart'
          ? 'Rotating 3D star particle heart'
          : 'Interactive 3D orbiting spiral memory galaxy. Drag to orbit and tap stars to view memories.'
      }
      style={{ touchAction: 'none' }}
      className="fixed inset-0 h-full w-full cursor-grab active:cursor-grabbing"
    />
  );
}
