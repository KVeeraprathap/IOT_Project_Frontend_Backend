import { useRef, useMemo, useEffect, DragEvent, useState, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import type { PlacedEquipment } from './06_D_01_FloorPlan2D';
import { Zap, Droplet, Thermometer, Gauge, Flame } from 'lucide-react';


import { RoomSpace } from '../../types/floor';

/* ───────── Equipment colors ───────── */
const EQ_COLORS: Record<string, string> = {
  hvac: '#3B82F6',
  boiler: '#EF4444',
  water_pump: '#06B6D4',
  temp_sensor: '#F97316',
  steam_gauge: '#EC4899',
  energy_meter: '#22C55E',
};

const EQ_DOT_COLORS: Record<string, string> = {
  normal: '#22C55E',
  warning: '#F59E0B',
  critical: '#EF4444',
};

/* ───────── Ground Component ───────── */
function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
      <planeGeometry args={[60, 60]} />
      <meshStandardMaterial color="#E5E9ED" roughness={0.95} />
    </mesh>
  );
}

/* ───────── Building Floor ───────── */
function BuildingFloor({ heatmapEnabled, floorW, floorD }: { heatmapEnabled: boolean, floorW: number, floorD: number }) {
  return (
    <mesh position={[0, 0.05, 0]} receiveShadow castShadow>
      <boxGeometry args={[floorW, 0.1, floorD]} />
      <meshStandardMaterial
        color={heatmapEnabled ? '#E0F2FE' : '#F8FAFC'}
        roughness={0.8}
        metalness={0.02}
      />
    </mesh>
  );
}

/* ───────── Room Floor Tile ───────── */
interface RoomDef {
  id: string;
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  floorColor: string;
}

function RoomFloor({
  room,
  heatmapEnabled,
  displayName,
  onUpdateRoomName,
}: {
  room: RoomDef;
  heatmapEnabled: boolean;
  displayName: string;
  onUpdateRoomName: (roomId: string, name: string) => void;
}) {
  const handleRename = (e: any) => {
    e.stopPropagation();
    const newName = window.prompt(`Enter room name:`, displayName);
    if (newName !== null) {
      onUpdateRoomName(room.id, newName.trim());
    }
  };

  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[room.x, 0.105, room.z]}
        receiveShadow
        onClick={handleRename}
        onPointerOver={(e) => {
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'default';
        }}
      >
        <planeGeometry args={[room.w, room.d]} />
        <meshStandardMaterial
          color={heatmapEnabled ? '#BFDBFE' : room.floorColor}
          roughness={0.8}
          opacity={0.6}
          transparent
        />
      </mesh>
      {/* Room label */}
      <Html
        position={[room.x, 0.15, room.z]}
        center
        distanceFactor={22}
        zIndexRange={[5, 0]}
      >
        <span
          className="text-[7px] font-semibold select-none whitespace-nowrap px-1 py-0.5 rounded cursor-pointer bg-white/60 hover:bg-white/90 border border-slate-200/50 shadow-sm transition-all"
          style={{
            color: heatmapEnabled ? '#1E40AF' : '#64748B',
            opacity: displayName ? 1 : 0.4,
          }}
          onClick={handleRename}
        >
          {displayName || '+ Add Name'}
        </span>
      </Html>
    </group>
  );
}

/* ───────── Equipment 3D Marker ───────── */
function EquipmentMarker3D({
  eq,
  wx,
  wz,
  isSelected,
  onClick,
  onDelete,
}: {
  eq: PlacedEquipment;
  wx: number;
  wz: number;
  isSelected: boolean;
  onClick: (e?: any) => void;
  onDelete?: (id: string) => void;
}) {
  const color = EQ_COLORS[eq.type] || '#3B82F6';
  const statusColor = EQ_DOT_COLORS[eq.sensorData.status] || '#22C55E';

  const val = eq.sensorData.value;
  const unit = eq.sensorData.unit;
  let label = `${val} ${unit}`;
  if (unit === 'kWh') label = `${val.toLocaleString()} kWh`;
  if (unit === '°C') label = `${val}°`;

  // Get matching icon
  let IconComponent = Droplet;
  if (eq.type === 'energy_meter') IconComponent = Zap;
  else if (eq.type === 'temp_sensor') IconComponent = Thermometer;
  else if (eq.type === 'steam_gauge') IconComponent = Gauge;
  else if (eq.type === 'boiler') IconComponent = Flame;

  const handleMarkerClick = (e: any) => {
    e.stopPropagation();
    onClick(e);
  };

  return (
    <group position={[wx, 0.1, wz]}>
      {/* Ground anchor point */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <circleGeometry args={[0.12, 32]} />
        <meshBasicMaterial color={statusColor} transparent opacity={0.6} />
      </mesh>
      
      {/* Small vertical connector line */}
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.012, 0.012, 0.8, 8]} />
        <meshBasicMaterial color={statusColor} transparent opacity={0.4} />
      </mesh>

      {/* Floating UI Badge using Drei HTML */}
      <Html position={[0, 0.8, 0]} center distanceFactor={20} zIndexRange={[100, 0]}>
        <div 
          onClick={handleMarkerClick}
          className={`flex flex-col items-center justify-center select-none pointer-events-auto cursor-pointer transition-all duration-300 ${
            isSelected ? 'scale-110' : 'hover:scale-105'
          }`}
        >
          {eq.type === 'hvac' ? (
            /* Custom HVAC Schematic Badge */
            <div className="relative flex flex-col items-center">
              {/* Badge 1 on top left */}
              <div className="absolute -top-1.5 -left-1.5 bg-white text-blue-600 border border-blue-200 rounded-full w-3.5 h-3.5 flex items-center justify-center text-[7px] font-extrabold shadow-sm z-10">
                1
              </div>
              {/* Header */}
              <div className="bg-blue-50 border border-blue-200 rounded px-1.5 py-0.5 text-[7px] font-bold text-blue-600 shadow-sm whitespace-nowrap mb-0.5">
                HVAC System
              </div>
              {/* Schematic Box */}
              <div className="bg-white border border-dashed border-blue-400 rounded-md p-1.5 flex items-center justify-center shadow-md">
                <svg className="w-12 h-9 text-blue-500" viewBox="0 0 80 50" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="25" y="10" width="30" height="30" rx="3" fill="#EFF6FF" />
                  <line x1="33" y1="15" x2="33" y2="35" strokeWidth="2" />
                  <line x1="47" y1="15" x2="47" y2="35" strokeWidth="2" />
                  <path d="M33 20h14M33 25h14M33 30h14" />
                  <path d="M5 20h15M13 16l7 4-7 4" />
                  <path d="M5 30h15M13 26l7 4-7 4" />
                  <path d="M60 20h15M68 16l7 4-7 4" />
                  <path d="M60 30h15M68 26l7 4-7 4" />
                </svg>
              </div>
            </div>
          ) : (
            /* Circle Icon + Pill Badge */
            <div className="flex flex-col items-center gap-0.5">
              {/* Icon Circle */}
              <div 
                className="w-5.5 h-5.5 rounded-full flex items-center justify-center text-white border border-white/90 shadow-md transition-shadow"
                style={{ backgroundColor: color }}
              >
                <IconComponent className="w-3.5 h-3.5 fill-current" />
              </div>
              {/* Pill Badge */}
              <div 
                className="text-white text-[7.5px] font-extrabold px-1.5 py-0.5 rounded-full shadow-md whitespace-nowrap"
                style={{ backgroundColor: color }}
              >
                {label}
              </div>
            </div>
          )}
        </div>
      </Html>
    </group>
  );
}

/* ───────── Heatmap Floor Overlay ───────── */
function HeatmapFloor3D({ equipment, floorW, floorD }: { equipment: PlacedEquipment[], floorW: number, floorD: number }) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    const size = 1024;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, size, size);

    equipment.forEach((eq) => {
      const px = eq.x * size;
      const py = eq.y * size;
      const radius = size * 0.18;
      const status = eq.sensorData.status;
      let r: number, g: number, b: number;
      
      if (status === 'critical') {
        r = 239; g = 68; b = 68;
      } else if (status === 'warning') {
        r = 245; g = 158; b = 11;
      } else {
        r = 16; g = 185; b = 129;
      }

      const gradient = ctx.createRadialGradient(px, py, 0, px, py, radius);
      gradient.addColorStop(0, `rgba(${r},${g},${b},0.65)`);
      gradient.addColorStop(0.4, `rgba(${r},${g},${b},0.3)`);
      gradient.addColorStop(0.7, `rgba(${r},${g},${b},0.1)`);
      gradient.addColorStop(1, `rgba(${r},${g},${b},0)`);

      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, size, size);
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, [equipment]);

  if (!texture) return null;

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.11, -0.5]}>
      <planeGeometry args={[floorW, floorD]} />
      <meshBasicMaterial map={texture} transparent opacity={0.75} depthWrite={false} />
    </mesh>
  );
}

/* ───────── Scene ───────── */
function Scene({
  equipment,
  heatmapEnabled,
  selectedId,
  onSelect,
  zoomCommand,
  roomNames,
  onUpdateRoomName,
  dxfWalls,
  rooms,
  onDelete,
  pendingDrop,
  onResolveDrop,
}: {
  equipment: PlacedEquipment[];
  heatmapEnabled: boolean;
  selectedId: string | null;
  onSelect: (id: string | null, position?: { x: number; y: number }) => void;
  zoomCommand: { type: 'in' | 'out' | 'reset'; timestamp: number } | null;
  roomNames: Record<string, string>;
  onUpdateRoomName: (roomId: string, name: string) => void;
  dxfWalls?: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  rooms: RoomSpace[];
  onDelete?: (id: string) => void;
  pendingDrop: { type: string; name: string; id?: string; mx: number; my: number } | null;
  onResolveDrop: (type: string, name: string, x: number, y: number, assetId?: string) => void;
}) {
  const controlsRef = useRef<any>(null);
  
  // Compute aspect ratio preserving scale and center of DXF blueprint
  const { centerX, centerY, scale3DX, scale3DZ, floorW, floorD } = useMemo(() => {
    const hasRooms = rooms && rooms.length > 0 && (!dxfWalls || dxfWalls.length === 0);
    const hasDXF = dxfWalls && dxfWalls.length > 0;

    if (!hasDXF && !hasRooms) {
      return { centerX: 380, centerY: 134, scale3DX: 1, scale3DZ: 1, floorW: 24.5, floorD: 12 };
    }

    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;

    if (hasDXF) {
      dxfWalls.forEach((w) => {
        if (w.x1 != null && w.x2 != null && w.y1 != null && w.y2 != null) {
          minX = Math.min(minX, w.x1, w.x2);
          maxX = Math.max(maxX, w.x1, w.x2);
          minY = Math.min(minY, w.y1, w.y2);
          maxY = Math.max(maxY, w.y1, w.y2);
        }
      });
    } else {
      rooms.forEach((r) => {
        minX = Math.min(minX, r.x);
        maxX = Math.max(maxX, r.x + r.w);
        minY = Math.min(minY, r.y);
        maxY = Math.max(maxY, r.y + r.h);
      });
    }

    if (!isFinite(minX) || !isFinite(maxX) || !isFinite(minY) || !isFinite(maxY)) {
      return { centerX: 380, centerY: 134, scale3DX: 1, scale3DZ: 1, floorW: 24.5, floorD: 12 };
    }

    const wWidth = Math.max(1, maxX - minX);
    const wHeight = Math.max(1, maxY - minY);

    const target3DWidth = 22;
    const target3DDepth = 10;
    
    // DXF preserves aspect ratio, rooms stretch to fill the 3D floor layout
    const scale3DX = hasDXF ? (Math.min(target3DWidth / wWidth, target3DDepth / wHeight) || 1) : (target3DWidth / wWidth || 1);
    const scale3DZ = hasDXF ? (Math.min(target3DWidth / wWidth, target3DDepth / wHeight) || 1) : (target3DDepth / wHeight || 1);

    const centerX = (minX + maxX) / 2 || 0;
    const centerY = (minY + maxY) / 2 || 0;

    const floorW = (wWidth * scale3DX) + 2;
    const floorD = (wHeight * scale3DZ) + 2;

    return { centerX, centerY, scale3DX, scale3DZ, floorW, floorD };
  }, [dxfWalls, rooms]);

  const solidWalls = useMemo(() => {
    if (!dxfWalls || dxfWalls.length === 0) return [];
    return dxfWalls.map((wall, i) => {
      const x1 = (wall.x1 - centerX) * scale3DX || 0;
      const z1 = (wall.y1 - centerY) * scale3DZ || 0;
      const x2 = (wall.x2 - centerX) * scale3DX || 0;
      const z2 = (wall.y2 - centerY) * scale3DZ || 0;
      
      const length = Math.sqrt((x2 - x1) ** 2 + (z2 - z1) ** 2) || 0.1;
      const cx = (x1 + x2) / 2 || 0;
      const cz = (z1 + z2) / 2 || 0;
      let angle = Math.atan2(z2 - z1, x2 - x1);
      if (isNaN(angle)) angle = 0;
      
      return { key: `wall-${i}`, cx, cz, length, angle };
    });
  }, [dxfWalls, centerX, centerY, scale3DX, scale3DZ]);

  const get3DCoords = (x: number, y: number) => {
    const wx = (x * 760 - centerX) * scale3DX;
    const wz = (y * 268 - centerY) * scale3DZ;
    return [isFinite(wx) ? wx : 0, isFinite(wz) ? wz : 0];
  };

  const { camera, raycaster } = useThree();

  useEffect(() => {
    if (!pendingDrop) return;
    
    // Raycast onto floor plane
    raycaster.setFromCamera(new THREE.Vector2(pendingDrop.mx, pendingDrop.my), camera);
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.1);
    const intersectionPoint = new THREE.Vector3();

    if (raycaster.ray.intersectPlane(floorPlane, intersectionPoint)) {
      const normX = Math.max(0, Math.min(1, (intersectionPoint.x / scale3DX + centerX) / 760));
      const normY = Math.max(0, Math.min(1, (intersectionPoint.z / scale3DZ + centerY) / 268));
      onResolveDrop(pendingDrop.type, pendingDrop.name, normX, normY, pendingDrop.id);
    } else {
      onResolveDrop(pendingDrop.type, pendingDrop.name, 0.5, 0.5, pendingDrop.id);
    }
  }, [pendingDrop, camera, raycaster, scale3DX, scale3DZ, centerX, centerY, onResolveDrop]);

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
      camera.position.set(20, 16, 20);
      controls.target.set(0, 0, 0);
      controls.update();
    }
  }, [zoomCommand]);

  return (
    <>
      {/* Lighting — bright, soft, architectural */}
      <ambientLight intensity={0.75} />
      <directionalLight
        position={[20, 25, 15]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0003}
      />
      <directionalLight position={[-15, 12, -10]} intensity={0.45} color="#DBEAFE" />
      <hemisphereLight groundColor="#ffffff" color="#f0f4f8" intensity={0.5} />

      <fog attach="fog" args={[heatmapEnabled ? '#E0EDFF' : '#F0F4F8', 25, 55]} />

      <Ground />

      <ContactShadows
        position={[0, 0, 0]}
        opacity={0.3}
        scale={50}
        blur={2.5}
        far={6}
      />

      {/* Building floor - render always */}
      <BuildingFloor heatmapEnabled={heatmapEnabled} floorW={floorW} floorD={floorD} />

      {/* Rooms */}
      {(!dxfWalls || dxfWalls.length === 0) && rooms.map((room) => {
        const cx2d = room.x + room.w / 2;
        const cy2d = room.y + room.h / 2;
        const w3d = room.w * scale3DX;
        const d3d = room.h * scale3DZ;
        const x3d = (cx2d - centerX) * scale3DX;
        const z3d = (cy2d - centerY) * scale3DZ;

        const roomDef: RoomDef = {
          id: room.id,
          name: room.name,
          x: x3d,
          z: z3d,
          w: w3d,
          d: d3d,
          floorColor: room.fillColor
        };
        const displayName = roomNames[room.id] || room.name;

        return (
          <RoomFloor
            key={room.id}
            room={roomDef}
            heatmapEnabled={heatmapEnabled}
            displayName={displayName}
            onUpdateRoomName={onUpdateRoomName}
          />
        );
      })}

      {/* Dynamic 3D Walls for Custom Rooms (client created floor plan) */}
      {(!dxfWalls || dxfWalls.length === 0) && rooms.map((room) => {
        const cx2d = room.x + room.w / 2;
        const cy2d = room.y + room.h / 2;
        const w3d = room.w * scale3DX;
        const d3d = room.h * scale3DZ;
        const x3d = (cx2d - centerX) * scale3DX;
        const z3d = (cy2d - centerY) * scale3DZ;

        const wallThickness = 0.08;
        const wallHeight = 2.0;
        const centerYPos = 1.1; // resting on slab top-surface at Y=0.1

        return (
          <group key={`room-walls-${room.id}`}>
            {/* Top Wall */}
            <mesh position={[x3d, centerYPos, z3d - d3d / 2]} castShadow receiveShadow>
              <boxGeometry args={[w3d + wallThickness, wallHeight, wallThickness]} />
              <meshStandardMaterial color="#ffffff" roughness={0.8} />
            </mesh>
            {/* Bottom Wall */}
            <mesh position={[x3d, centerYPos, z3d + d3d / 2]} castShadow receiveShadow>
              <boxGeometry args={[w3d + wallThickness, wallHeight, wallThickness]} />
              <meshStandardMaterial color="#ffffff" roughness={0.8} />
            </mesh>
            {/* Left Wall */}
            <mesh position={[x3d - w3d / 2, centerYPos, z3d]} castShadow receiveShadow>
              <boxGeometry args={[wallThickness, wallHeight, d3d + wallThickness]} />
              <meshStandardMaterial color="#ffffff" roughness={0.8} />
            </mesh>
            {/* Right Wall */}
            <mesh position={[x3d + w3d / 2, centerYPos, z3d]} castShadow receiveShadow>
              <boxGeometry args={[wallThickness, wallHeight, d3d + wallThickness]} />
              <meshStandardMaterial color="#ffffff" roughness={0.8} />
            </mesh>
          </group>
        );
      })}

      {/* Heatmap overlay */}
      {heatmapEnabled && equipment.length > 0 && (
        <HeatmapFloor3D equipment={equipment} floorW={floorW} floorD={floorD} />
      )}

      {/* Equipment markers */}
      {equipment.map((eq) => {
        const [wx, wz] = get3DCoords(eq.x, eq.y);
        return (
          <EquipmentMarker3D
            key={eq.id}
            eq={eq}
            wx={wx}
            wz={wz}
            isSelected={selectedId === eq.id}
            onClick={(e) => onSelect(selectedId === eq.id ? null : eq.id, e ? { x: e.clientX, y: e.clientY } : undefined)}
            onDelete={onDelete}
          />
        );
      })}

      {/* DXF Uploaded Blueprint 3D Solid Walls */}
      {solidWalls.map((w) => (
        <mesh 
          key={w.key} 
          position={[w.cx, 1.1, w.cz]} 
          rotation={[0, w.angle, 0]}
          castShadow 
          receiveShadow
        >
          <boxGeometry args={[w.length, 2.0, 0.12]} />
          <meshStandardMaterial 
            color="#ffffff" 
            roughness={0.8} 
            metalness={0.0} 
            emissive="#ffffff"
            emissiveIntensity={0.05}
          />
        </mesh>
      ))}

      <OrbitControls
        ref={controlsRef}
        enablePan
        enableZoom
        enableRotate
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.5}
        minDistance={10}
        maxDistance={45}
        target={[0, 0, 0]}
      />
    </>
  );
}

/* ───────── Export ───────── */
interface FloorPlan3DProps {
  equipment: PlacedEquipment[];
  heatmapEnabled: boolean;
  onDropEquipment: (type: string, name: string, x: number, y: number, assetId?: string) => void;
  onSelectEquipment: (eq: PlacedEquipment | null, position?: { x: number; y: number }) => void;
  selectedEquipmentId: string | null;
  zoomCommand?: { type: 'in' | 'out' | 'reset'; timestamp: number } | null;
  roomNames: Record<string, string>;
  onUpdateRoomName: (roomId: string, name: string) => void;
  dxfWalls?: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  rooms?: RoomSpace[];
  onDeleteEquipment?: (id: string) => void;
}

export function FloorPlan3D({
  equipment,
  heatmapEnabled,
  onDropEquipment,
  onSelectEquipment,
  selectedEquipmentId,
  zoomCommand,
  roomNames,
  onUpdateRoomName,
  dxfWalls = [],
  rooms = [],
  onDeleteEquipment,
}: FloorPlan3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [pendingDrop, setPendingDrop] = useState<{ type: string; name: string; id?: string; mx: number; my: number } | null>(null);

  const handleResolveDrop = useCallback((type: string, name: string, x: number, y: number, assetId?: string) => {
    onDropEquipment(type, name, x, y, assetId);
    setPendingDrop(null);
  }, [onDropEquipment]);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData('application/json');
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      
      const mx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const my = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      
      setPendingDrop({
        type: data.type,
        name: data.name,
        id: data.id,
        mx,
        my
      });
    } catch { /* ignore */ }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleSelect = (id: string | null, position?: { x: number; y: number }) => {
    if (!id) { onSelectEquipment(null); return; }
    const eq = equipment.find((e) => e.id === id) || null;
    onSelectEquipment(eq, position);
  };

  return (
    <div
      ref={containerRef}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      className="relative h-full w-full overflow-hidden"
      style={{ background: heatmapEnabled ? 'linear-gradient(135deg, #e0e7ff 0%, #dbeafe 100%)' : 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)' }}
    >
      <Canvas
        shadows
        camera={{ position: [20, 16, 20], fov: 30 }}
        dpr={[1, 2]}
        style={{ position: 'absolute', inset: 0 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <Scene
          equipment={equipment}
          heatmapEnabled={heatmapEnabled}
          selectedId={selectedEquipmentId}
          onSelect={handleSelect}
          zoomCommand={zoomCommand || null}
          roomNames={roomNames}
          onUpdateRoomName={onUpdateRoomName}
          dxfWalls={dxfWalls}
          rooms={rooms}
          onDelete={onDeleteEquipment}
          pendingDrop={pendingDrop}
          onResolveDrop={handleResolveDrop}
        />
      </Canvas>

      {/* Empty state overlay */}
      {equipment.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
          <div className="text-center bg-white/60 backdrop-blur-md rounded-2xl px-8 py-5 shadow-lg border border-white/50">
            <div className="w-12 h-12 mx-auto mb-2 rounded-xl bg-blue-50 flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
            </div>
            <p className="text-xs font-bold text-slate-500">Drag system onto the floor plan</p>
            <p className="text-[9px] text-slate-400 mt-0.5">Drop sensors and systems from the panel below</p>
          </div>
        </div>
      )}
    </div>
  );
}
