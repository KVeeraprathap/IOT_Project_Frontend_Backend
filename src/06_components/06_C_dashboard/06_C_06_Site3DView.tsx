import { useRef, useState, useMemo, useEffect } from 'react';
import { Canvas, useFrame, ThreeEvent } from '@react-three/fiber';
import { OrbitControls, Html, Environment, ContactShadows } from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';
import * as THREE from 'three';

/* ───────── building data ───────── */
interface BuildingData {
  id: string;
  name: string;
  color: string;
  emissive: string;
  riskScore: number;
  alertsCount: number;
  prediction: string;
  position: [number, number, number];
  size: [number, number, number];
}

const SLOTS = [
  { position: [3.5, 0, 1.5] as [number, number, number], size: [2.5, 5.5, 2.5] as [number, number, number] },
  { position: [-2.5, 0, -1.5] as [number, number, number], size: [2.8, 4.8, 2.8] as [number, number, number] },
  { position: [0.5, 0, 3.5] as [number, number, number], size: [2.2, 3.2, 2.2] as [number, number, number] },
  { position: [-5.5, 0, 2] as [number, number, number], size: [1.8, 3.5, 1.8] as [number, number, number] },
  { position: [4.5, 0, -4] as [number, number, number], size: [2.0, 4.2, 2.0] as [number, number, number] },
];

const generateBuildingData = (site: any, index: number): BuildingData => {
  const slot = index < SLOTS.length ? SLOTS[index] : {
    position: [(index % 4) * 4 - 6, 0, Math.floor(index / 4) * 4 + 6] as [number, number, number],
    size: [2, 3 + (index % 3), 2] as [number, number, number],
  };

  const color = site.color || (site.status === 'critical' ? '#E11D48' : site.status === 'warning' ? '#F97316' : '#10B981');

  return {
    id: site.id,
    name: site.name,
    color: color,
    emissive: color,
    riskScore: site.status === 'critical' ? 85 : site.status === 'warning' ? 68 : 24,
    alertsCount: site.status === 'critical' ? 7 : site.status === 'warning' ? 1 : 0,
    prediction: site.status === 'critical' ? '14h 30m' : site.status === 'warning' ? '48h' : 'Optimal',
    position: slot.position,
    size: slot.size,
  };
};

/* grey background buildings */
const BG_BUILDINGS: { position: [number, number, number]; size: [number, number, number] }[] = [
  { position: [-4, 0, -5], size: [2.2, 6.2, 2.2] },
  { position: [2, 0, -6], size: [2.4, 4.0, 2.0] },
  { position: [7.5, 0, -2.5], size: [2.0, 7.6, 2.3] },
  { position: [8, 0, 4.5], size: [2.1, 3.8, 2.0] },
  { position: [-6.5, 0, -1], size: [2.3, 2.5, 2.0] },
  { position: [-1, 0, -3], size: [2.3, 3.5, 2.0] },
];

/* ───────── Window Texture Generator ───────── */
function useWindowTexture(color: string, isBg: boolean = false) {
  return useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 256, 256);
      
      // Draw grid
      ctx.fillStyle = isBg ? 'rgba(0,0,0,0.05)' : 'rgba(0,0,0,0.15)';
      for (let i = 0; i < 256; i += 32) {
        ctx.fillRect(i, 0, 4, 256);
        ctx.fillRect(0, i, 256, 4);
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 4);
    return texture;
  }, [color, isBg]);
}

/* ───────── Ground Plane ───────── */
function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
      <planeGeometry args={[50, 50]} />
      <meshStandardMaterial color="#E8EEF2" roughness={0.9} />
    </mesh>
  );
}

/* ───────── Interactive Building ───────── */
function Building({
  data,
  isHovered,
  isSelected,
  onHover,
  onUnhover,
  onClick,
}: {
  data: BuildingData;
  isHovered: boolean;
  isSelected: boolean;
  onHover: () => void;
  onUnhover: () => void;
  onClick: () => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const active = isHovered || isSelected;
  const targetY = data.position[1] + data.size[1] / 2 + (active ? 0.2 : 0);
  
  const texture = useWindowTexture(data.color, false);

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.position.y = THREE.MathUtils.lerp(
        meshRef.current.position.y,
        targetY,
        0.1
      );
    }
  });

  return (
    <group>
      <mesh
        ref={meshRef}
        position={[data.position[0], targetY, data.position[2]]}
        castShadow
        receiveShadow
        onPointerOver={(e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); onHover(); }}
        onPointerOut={onUnhover}
        onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onClick(); }}
      >
        <boxGeometry args={data.size} />
        <meshStandardMaterial
          map={texture}
          color={data.color}
          emissive={data.emissive}
          emissiveIntensity={active ? 0.4 : 0.1}
          roughness={0.6}
          metalness={0.1}
        />
      </mesh>

      {/* Floating HTML Tooltip */}
      {isSelected && (
        <Html
          position={[data.position[0] + data.size[0] / 2 + 0.5, targetY + data.size[1] / 4, data.position[2]]}
          center
          distanceFactor={15}
          zIndexRange={[100, 0]}
        >
          <div className="bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl shadow-2xl p-4 w-64 pointer-events-none transform transition-all duration-300 origin-left">
            <div className="flex items-center gap-2 mb-3">
              <span
                className="px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider text-white shadow-sm flex items-center gap-2"
                style={{ backgroundColor: data.color }}
              >
                {data.name}
                {data.alertsCount > 0 && (
                  <span className="flex gap-0.5">
                    <span className="w-1 h-3 bg-white/90 animate-pulse rounded-full" />
                    <span className="w-1 h-3 bg-white/90 animate-pulse delay-75 rounded-full" />
                    <span className="w-1 h-3 bg-white/90 animate-pulse delay-150 rounded-full" />
                  </span>
                )}
              </span>
            </div>
            <div className="space-y-2 text-[13px]">
              <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                <span className="text-slate-500 font-semibold">Risk Intensity</span>
                <span className="font-black text-red-600 text-sm">{data.riskScore}%</span>
              </div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                <span className="text-slate-500 font-semibold">Active Alerts</span>
                <span className="font-black text-slate-800 text-sm">{data.alertsCount}</span>
              </div>
              <div className="flex items-center justify-between pt-0.5">
                <span className="text-slate-500 font-semibold">Downtime Prediction</span>
                <span className="font-black text-red-600 text-sm">{data.prediction}</span>
              </div>
            </div>
          </div>
        </Html>
      )}
    </group>
  );
}

/* ───────── Background (grey) building ───────── */
function BackgroundBuilding({ position, size }: { position: [number, number, number]; size: [number, number, number] }) {
  const texture = useWindowTexture('#F1F5F9', true);
  return (
    <mesh
      position={[position[0], size[1] / 2, position[2]]}
      castShadow
      receiveShadow
    >
      <boxGeometry args={size} />
      <meshStandardMaterial
        map={texture}
        color="#F8FAFC"
        roughness={0.9}
        metalness={0.0}
      />
    </mesh>
  );
}

/* ───────── Main Scene ───────── */
function Scene({
  hoveredId,
  selectedId,
  onHover,
  onUnhover,
  onSelect,
  zoomCommand,
  buildings,
}: {
  hoveredId: string | null;
  selectedId: string | null;
  onHover: (id: string) => void;
  onUnhover: () => void;
  onSelect: (id: string) => void;
  zoomCommand: { type: 'in' | 'out' | 'reset', timestamp: number } | null;
  buildings: BuildingData[];
}) {
  const controlsRef = useRef<any>(null);

  useEffect(() => {
    if (!zoomCommand || !controlsRef.current) return;
    const controls = controlsRef.current;
    const camera = controls.object;

    if (zoomCommand.type === 'in') {
      camera.position.lerp(controls.target, 0.2);
      controls.update();
    } else if (zoomCommand.type === 'out') {
      camera.position.lerp(controls.target, -0.2);
      controls.update();
    } else if (zoomCommand.type === 'reset') {
      camera.position.set(16, 14, 16);
      controls.target.set(0, 0, 0);
      controls.update();
    }
  }, [zoomCommand]);

  useEffect(() => {
    if (selectedId && controlsRef.current) {
      const selectedBuilding = buildings.find(b => b.id === selectedId);
      if (selectedBuilding) {
        const controls = controlsRef.current;
        const [bx, by, bz] = selectedBuilding.position;
        controls.target.set(bx, by + selectedBuilding.size[1] / 4, bz);
        controls.update();
      }
    }
  }, [selectedId, buildings]);

  return (
    <>
      {/* Lighting setup to match the bright, soft look of the image */}
      <ambientLight intensity={0.7} />
      <directionalLight
        position={[15, 20, 10]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-15}
        shadow-camera-right={15}
        shadow-camera-top={15}
        shadow-camera-bottom={-15}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[-10, 10, -10]} intensity={0.5} color="#e2e8f0" />
      <hemisphereLight groundColor="#ffffff" color="#ffffff" intensity={0.4} />

      <fog attach="fog" args={['#F8FAFC', 20, 45]} />

      <Ground />

      {/* Soft Contact Shadows */}
      <ContactShadows
        position={[0, 0, 0]}
        opacity={0.4}
        scale={40}
        blur={2}
        far={4}
      />

      {/* Background buildings */}
      {BG_BUILDINGS.map((bg, i) => (
        <BackgroundBuilding key={`bg-${i}`} position={bg.position} size={bg.size} />
      ))}

      {/* Interactive buildings */}
      {buildings.map((b) => (
        <Building
          key={b.id}
          data={b}
          isHovered={hoveredId === b.id}
          isSelected={selectedId === b.id}
          onHover={() => onHover(b.id)}
          onUnhover={onUnhover}
          onClick={() => onSelect(b.id)}
        />
      ))}

      <OrbitControls
        ref={controlsRef}
        enablePan={true}
        enableZoom={true}
        enableRotate={true}
        minPolarAngle={Math.PI / 8}
        maxPolarAngle={Math.PI / 2.2}
        minDistance={10}
        maxDistance={35}
        target={[0, 0, 0]}
      />
    </>
  );
}

/* ───────── Export ───────── */
export function Site3DView({ 
  zoomCommand, 
  sites = [],
  selectedId: propSelectedId,
  onSelect: propOnSelect
}: { 
  zoomCommand?: { type: 'in' | 'out' | 'reset', timestamp: number } | null, 
  sites?: any[],
  selectedId?: string | null,
  onSelect?: (id: string) => void
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const dynamicBuildings = useMemo(() => {
    return sites.map((site, idx) => generateBuildingData(site, idx));
  }, [sites]);

  const [localSelectedId, setLocalSelectedId] = useState<string | null>(dynamicBuildings[0]?.id || null);
  const selectedId = propSelectedId !== undefined ? propSelectedId : localSelectedId;
  
  const setSelectedId = (id: string) => {
    if (propOnSelect) propOnSelect(id);
    else setLocalSelectedId(id);
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#F8FAFC]">
      <Canvas
        shadows
        camera={{ position: [16, 14, 16], fov: 35 }}
        dpr={[1, 2]}
        style={{ position: 'absolute', inset: 0 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <Scene
          hoveredId={hoveredId}
          selectedId={selectedId}
          onHover={setHoveredId}
          onUnhover={() => setHoveredId(null)}
          onSelect={setSelectedId}
          zoomCommand={zoomCommand || null}
          buildings={dynamicBuildings}
        />
      </Canvas>
    </div>
  );
}

