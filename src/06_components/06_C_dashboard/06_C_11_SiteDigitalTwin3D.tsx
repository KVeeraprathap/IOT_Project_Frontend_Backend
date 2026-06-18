import { useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Html, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { BuildingInfo } from '../../types/floor';

/* ───────── Types ───────── */
interface SiteItem {
  id: string;
  name: string;
  category: string;
  status: 'critical' | 'optimal' | 'warning' | 'moderate' | 'active' | string;
  load: string;
  lat?: number;
  lng?: number;
  color?: string;
  buildingData?: BuildingInfo[];
}

type RiskLevel = 'critical' | 'warning' | 'moderate' | 'healthy';

const RISK_STYLE: Record<RiskLevel, { color: string; risk: number; alerts: number; downtime: string }> = {
  critical: { color: '#EF4444', risk: 85, alerts: 7, downtime: '14h 30m' },
  warning:  { color: '#F97316', risk: 68, alerts: 3, downtime: '48h' },
  moderate: { color: '#EAB308', risk: 55, alerts: 1, downtime: '72h' },
  healthy:  { color: '#10B981', risk: 24, alerts: 0, downtime: 'Optimal' },
};

// Stable pseudo-random in [0,1) from a number (no Math.random → no flicker on re-render).
function seeded(n: number): number {
  const x = Math.sin(n * 99.13) * 43758.5453;
  return x - Math.floor(x);
}

/* ───────── Window texture (grey grid, multiplies the building colour) ───────── */
function makeWindowTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f2f3f5';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = '#cfd3da';
  for (let y = 8; y < 64; y += 14) {
    for (let x = 8; x < 64; x += 14) {
      ctx.fillRect(x, y, 8, 9);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/* ───────── One stylized building (box + window texture) ───────── */
function Building({
  position,
  width,
  depth,
  height,
  floors,
  color,
  windowTex,
  onHover,
  onOut,
  onClick,
}: {
  position: [number, number, number];
  width: number;
  depth: number;
  height: number;
  floors: number;
  color: string;
  windowTex: THREE.Texture;
  onHover?: () => void;
  onOut?: () => void;
  onClick?: () => void;
}) {
  const tex = useMemo(() => {
    const t = windowTex.clone();
    t.needsUpdate = true;
    // One texture row per floor → you can count the floors on the facade.
    t.repeat.set(Math.max(1, Math.round(width)), Math.max(1, floors));
    return t;
  }, [windowTex, width, floors]);

  return (
    <group position={[position[0], height / 2, position[2]]}>
      <RoundedBox
        args={[width, height, depth]}
        radius={0.06}
        smoothness={2}
        castShadow
        receiveShadow
        onPointerOver={(e) => { e.stopPropagation(); onHover?.(); document.body.style.cursor = onHover ? 'pointer' : 'auto'; }}
        onPointerOut={() => { onOut?.(); document.body.style.cursor = 'auto'; }}
        onClick={(e) => { e.stopPropagation(); onClick?.(); }}
      >
        <meshStandardMaterial color={color} map={tex} roughness={0.65} metalness={0.05} />
      </RoundedBox>
    </group>
  );
}

/* ───────── Background "white city" (decorative, non-interactive) ───────── */
function BackdropCity({ windowTex }: { windowTex: THREE.Texture }) {
  const boxes = useMemo(() => {
    const out: { pos: [number, number, number]; w: number; d: number; h: number }[] = [];
    const step = 8;
    let i = 0;
    for (let x = -64; x <= 64; x += step) {
      for (let z = -64; z <= 64; z += step) {
        i++;
        // leave the centre clear for the site's own (coloured) buildings
        if (Math.abs(x) < 22 && Math.abs(z) < 22) continue;
        const jx = (seeded(i * 1.7) - 0.5) * 3;
        const jz = (seeded(i * 2.3) - 0.5) * 3;
        const h = 4 + seeded(i * 3.1) * 16;
        const w = 3.5 + seeded(i * 4.9) * 2.5;
        out.push({ pos: [x + jx, 0, z + jz], w, d: w, h });
      }
    }
    return out;
  }, []);

  return (
    <group>
      {boxes.map((b, idx) => (
        <Building
          key={idx}
          position={b.pos}
          width={b.w}
          depth={b.d}
          height={b.h}
          floors={Math.max(1, Math.round(b.h / 1.4))}
          color="#ffffff"
          windowTex={windowTex}
        />
      ))}
    </group>
  );
}

/* ───────── Build the site's own buildings (coloured by risk) ───────── */
function buildSiteBuildings(site: SiteItem) {
  const levels: RiskLevel[] = ['critical', 'healthy', 'moderate', 'warning'];
  const count = site.buildingData?.length || 4;

  // Loose cluster layout in the centre.
  const layout: [number, number][] = [
    [0, 0], [10, -2], [-9, 3], [4, 10], [-6, -9], [12, 8], [-12, -3],
  ];

  return Array.from({ length: count }).map((_, i) => {
    const info = site.buildingData?.[i];
    const floors = info?.floors ?? Math.round(8 + seeded(i * 5.5) * 12);
    const level = levels[i % levels.length];
    const style = RISK_STYLE[level];
    const [x, z] = layout[i % layout.length];
    return {
      name: info?.name || `Building ${String(i + 1).padStart(2, '0')}`,
      x, z,
      width: 4.5,
      depth: 4.5,
      height: Math.max(6, floors * 0.95),
      floors,
      level,
      ...style,
    };
  });
}

/* ───────── Scene ───────── */
function Scene({ site }: { site: SiteItem }) {
  const windowTex = useMemo(() => makeWindowTexture(), []);
  const buildings = useMemo(() => buildSiteBuildings(site), [site]);
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <group>
      <ambientLight intensity={0.9} />
      <hemisphereLight args={['#ffffff', '#e2e8f0', 0.6]} />
      <directionalLight position={[40, 60, 30]} intensity={1.1} castShadow
        shadow-mapSize-width={2048} shadow-mapSize-height={2048}
        shadow-camera-left={-90} shadow-camera-right={90} shadow-camera-top={90} shadow-camera-bottom={-90} />

      {/* Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color="#f1f3f5" roughness={1} />
      </mesh>

      <BackdropCity windowTex={windowTex} />

      {/* The site's own buildings */}
      {buildings.map((b, i) => (
        <group key={i}>
          <Building
            position={[b.x, 0, b.z]}
            width={b.width}
            depth={b.depth}
            height={b.height}
            floors={b.floors}
            color={b.color}
            windowTex={windowTex}
            onHover={() => setHovered(i)}
            onOut={() => setHovered((h) => (h === i ? null : h))}
          />

          {/* Floating name label */}
          <Html position={[b.x, b.height + 2.2, b.z]} center distanceFactor={42} zIndexRange={[40, 0]}>
            <div style={{
              background: '#7f1d1d', color: '#fff', fontWeight: 800, fontSize: 11,
              padding: '4px 10px', borderRadius: 8, whiteSpace: 'nowrap',
              boxShadow: '0 4px 12px rgba(0,0,0,.25)', textAlign: 'center',
            }}>
              {b.name}
              <div style={{ fontSize: 9, fontWeight: 700, opacity: 0.85 }}>{b.floors} Floors</div>
            </div>
          </Html>

          {/* Hover tooltip card */}
          {hovered === i && (
            <Html position={[b.x + b.width / 2 + 1, b.height + 1, b.z]} distanceFactor={42} zIndexRange={[60, 0]}>
              <div style={{
                background: '#fff', borderRadius: 12, padding: '10px 12px', minWidth: 190,
                boxShadow: '0 10px 30px rgba(0,0,0,.22)', fontSize: 11, color: '#334155',
              }}>
                <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6, background: b.color,
                  color: '#fff', fontWeight: 800, fontSize: 11, padding: '3px 9px',
                  borderRadius: 7, marginBottom: 8,
                }}>{b.name}</div>
                <Row label="Floors" value={`${b.floors} Floors`} color="#334155" />
                <Row label="Risk Intensity" value={`${b.risk}%`} color={b.color} />
                <Row label="Active Alerts" value={`${b.alerts}`} color={b.color} />
                <Row label="Downtime Prediction" value={b.downtime} color={b.color} />
              </div>
            </Html>
          )}
        </group>
      ))}

      <OrbitControls
        target={[0, 6, 0]}
        enableDamping
        maxPolarAngle={Math.PI / 2.15}
        minDistance={40}
        maxDistance={180}
      />
    </group>
  );
}

function Row({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, padding: '2px 0' }}>
      <span style={{ color: '#64748b', fontWeight: 600 }}>{label}</span>
      <span style={{ color, fontWeight: 800 }}>{value}</span>
    </div>
  );
}

interface Site3DViewProps {
  zoomCommand?: { type: 'in' | 'out' | 'reset'; timestamp: number } | null;
  sites?: SiteItem[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}

/* ───────── Main exported component (drop-in replacement) ───────── */
export function Site3DView({ sites = [], selectedId: propSelectedId }: Site3DViewProps) {
  const [localSelectedId] = useState<string | null>(sites[0]?.id || null);
  const selectedId = propSelectedId !== undefined ? propSelectedId : localSelectedId;
  const selected = useMemo(
    () => sites.find((s) => s.id === selectedId) || sites[0] || null,
    [sites, selectedId]
  );

  if (!selected) {
    return (
      <div className="flex items-center justify-center h-full bg-slate-50 text-slate-400 rounded-2xl">
        No site selected
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-gradient-to-b from-[#f8fafc] to-[#eef1f4]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [55, 42, 55], fov: 32, near: 1, far: 2000 }}
        style={{ position: 'absolute', inset: 0 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={['#f5f7f9']} />
        <Scene site={selected} />
      </Canvas>

      <div className="pointer-events-none absolute bottom-3 right-3 z-10 bg-white/80 rounded-md px-2 py-1 text-[9px] font-semibold text-slate-500">
        Drag to rotate · hover a coloured building for details
      </div>
    </div>
  );
}
