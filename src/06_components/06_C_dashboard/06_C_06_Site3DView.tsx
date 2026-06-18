import { useState, useMemo, useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Html, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { Play, Building, X } from 'lucide-react';
import { BuildingInfo } from '../../types/floor';

interface SiteItem {
  id: string;
  name: string;
  category: string;
  status: string;
  load: string;
  lat?: number;
  lng?: number;
  color?: string;
  buildingData?: BuildingInfo[];
}

/* ───────── Coordinate Parser Helper ───────── */
function parseCoord(coord: string | number | undefined | null): number | null {
  if (coord === undefined || coord === null) return null;
  if (typeof coord === 'number') return coord;
  const match = coord.match(/-?[\d.]+/);
  if (!match) return null;
  let val = parseFloat(match[0]);
  const upper = coord.toUpperCase();
  if (upper.includes('S') || upper.includes('W') || coord.includes('-')) {
    val = -val;
  }
  return val;
}

/* ───────── Slippy Map Tile Coordinate Helper ───────── */
function getTileCoords(lat: number, lng: number, zoom: number) {
  const latRad = (lat * Math.PI) / 180;
  const n = Math.pow(2, zoom);
  const x = Math.floor(((lng + 180) / 360) * n);
  const y = Math.floor(
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
  );
  return { x, y, z: zoom };
}

/* ───────── Ground Plane with Key-Free Google Satellite Tile ───────── */
function GroundPlane({ lat, lng }: { lat: number; lng: number }) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [error, setError] = useState(false);

  const tileInfo = useMemo(() => {
    const zoom = 18;
    const n = Math.pow(2, zoom);
    const latRad = (lat * Math.PI) / 180;
    const xf = ((lng + 180) / 360) * n;
    const yf = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
    const x = Math.floor(xf);
    const y = Math.floor(yf);

    // Circumference of the Earth in meters
    const C = 40075016.686;
    const W = (C * Math.cos(latRad)) / n;

    const dx_meters = (xf - x - 0.5) * W;
    const dy_meters = (yf - y - 0.5) * W;

    return { x, y, W, dx_meters, dy_meters };
  }, [lat, lng]);

  useEffect(() => {
    const tileUrl = `https://mt1.google.com/vt/lyrs=s&x=${tileInfo.x}&y=${tileInfo.y}&z=18`;

    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');

    loader.load(
      tileUrl,
      (tex) => {
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        setTexture(tex);
        setError(false);
      },
      undefined,
      (err) => {
        console.warn("Failed to load satellite tile texture. Using neon digital grid fallback.", err);
        setError(true);
      }
    );
  }, [tileInfo.x, tileInfo.y]);

  if (error || !texture) {
    return (
      <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
          <planeGeometry args={[140, 140]} />
          <meshStandardMaterial color="#0B1329" roughness={0.9} />
        </mesh>
        <gridHelper args={[140, 140, '#3B82F6', '#1E293B']} position={[0, 0, 0]} />
      </group>
    );
  }

  return (
    <group>
      <mesh 
        rotation={[-Math.PI / 2, 0, 0]} 
        position={[-tileInfo.dx_meters, -0.01, tileInfo.dy_meters]} 
        receiveShadow
      >
        <planeGeometry args={[tileInfo.W, tileInfo.W]} />
        <meshStandardMaterial map={texture} roughness={0.8} />
      </mesh>
      {/* Overlay faint architectural grid helper */}
      <gridHelper args={[140, 140, 'rgba(59, 130, 246, 0.2)', 'rgba(30, 41, 59, 0.1)']} position={[0, 0.005, 0]} />
    </group>
  );
}

/* ───────── 3D Foliage / Trees ───────── */
function Trees() {
  const treePositions = useMemo(() => {
    return [
      [4, 0, 4], [4.5, 0, 3], [5, 0, 5],
      [-4.5, 0, -4.5], [-5, 0, -3.5], [-4, 0, -5],
      [5, 0, -4.5], [5.5, 0, -3.5], [4.5, 0, -5],
      [-4.5, 0, 4.5], [-5, 0, 3.5], [-4, 0, 5],
    ];
  }, []);

  return (
    <group>
      {treePositions.map((pos, idx) => (
        <group key={idx} position={[pos[0], pos[1], pos[2]]}>
          <mesh position={[0, 0.3, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.08, 0.6, 8]} />
            <meshStandardMaterial color="#78350F" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.75, 0]} castShadow>
            <sphereGeometry args={[0.35, 8, 8]} />
            <meshStandardMaterial color="#047857" roughness={0.8} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ───────── Layout Spacing & Positioning Helper ───────── */
function getBuildingPosition(index: number, total: number): [number, number, number] {
  if (total <= 1) return [0, 0, 0];

  // Distribute buildings with clear separation on the campus plane
  const offsets: [number, number, number][] = [
    [0, 0, 0],         // Center building
    [-4.5, 0, -3.0],   // Top-left
    [4.5, 0, 3.0],     // Bottom-right
    [-4.5, 0, 3.0],    // Bottom-left
    [4.5, 0, -3.0],    // Top-right
    [0, 0, -4.5],      // Top-center
    [0, 0, 4.5]        // Bottom-center
  ];

  return offsets[index % offsets.length];
}

/* ───────── Building Model Type Selector ───────── */
function getBuildingType(
  buildingName: string,
  siteName: string,
  index: number
): 'dome' | 'factory' | 'silos' | 'tower' | 'ring' {
  const nameLower = buildingName.toLowerCase();
  if (nameLower.includes('dome')) return 'dome';
  if (nameLower.includes('factory') || nameLower.includes('warehouse')) return 'factory';
  if (nameLower.includes('silo') || nameLower.includes('yard')) return 'silos';
  if (nameLower.includes('tower') || nameLower.includes('hq')) return 'tower';
  if (nameLower.includes('ring') || nameLower.includes('lab') || nameLower.includes('wing') || nameLower.includes('hub')) return 'ring';

  // Fallback to site context
  const siteLower = siteName.toLowerCase();
  if (siteLower.includes('san francisco') || siteLower.includes('google')) {
    return index % 2 === 0 ? 'dome' : 'tower';
  }
  if (siteLower.includes('logos') || siteLower.includes('chennai') || siteLower.includes('site1')) {
    const types: ('factory' | 'silos' | 'ring')[] = ['factory', 'silos', 'ring'];
    return types[index % types.length];
  }
  if (siteLower.includes('brazilia') || siteLower.includes('site2')) {
    return 'tower';
  }
  if (siteLower.includes('lima') || siteLower.includes('site3')) {
    return index % 2 === 0 ? 'ring' : 'dome';
  }

  // Fallback pattern rotation
  const defaultTypes: ('factory' | 'tower' | 'ring' | 'dome' | 'silos')[] = [
    'factory',
    'tower',
    'ring',
    'dome',
    'silos'
  ];
  return defaultTypes[index % defaultTypes.length];
}

/* ───────── Modular Single Building 3D Component ───────── */
function SingleBuildingModel({
  type,
  floors,
  alertFloors = []
}: {
  type: 'dome' | 'factory' | 'silos' | 'tower' | 'ring';
  floors: number;
  alertFloors?: number[];
}) {
  const floorHeight = 0.45;
  const height = Math.max(0.6, (floors || 1) * floorHeight);

  if (type === 'dome') {
    const radius = 1.6;
    const totalHeight = Math.max(0.6, floors * floorHeight);
    return (
      <group>
        {/* Transparent glass dome shell */}
        <mesh position={[0, 0, 0]} scale={[1, totalHeight / radius, 1]} castShadow receiveShadow>
          <sphereGeometry args={[radius, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#60A5FA" transparent opacity={0.3} roughness={0.1} metalness={0.9} />
        </mesh>
        
        {/* Solid floor plates inside the glass dome */}
        {Array.from({ length: floors }).map((_, i) => {
          const floorY = i * floorHeight;
          const heightRatio = floorY / totalHeight;
          const rAtHeight = radius * Math.sqrt(Math.max(0.01, 1 - heightRatio * heightRatio));
          if (rAtHeight <= 0.1) return null;
          
          return (
            <mesh key={i} position={[0, floorY + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[rAtHeight * 0.95, 24]} />
              <meshStandardMaterial color="#A1A8B8" roughness={0.4} />
            </mesh>
          );
        })}
        
        {/* Curved structural loop */}
        <mesh position={[0, totalHeight / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[radius * 1.02, 0.04, 8, 32]} />
          <meshStandardMaterial color="#94A3B8" roughness={0.3} />
        </mesh>
      </group>
    );
  }

  if (type === 'factory') {
    const width = 3.2;
    const depth = 3.2;
    return (
      <group>
        {/* Stack factory levels */}
        {Array.from({ length: floors }).map((_, i) => {
          const floorY = i * floorHeight;
          const hasAlert = alertFloors && alertFloors.includes(i + 1);
          
          return (
            <group key={i} position={[0, floorY, 0]}>
              {/* Floor Slab */}
              <mesh position={[0, 0.01, 0]} castShadow receiveShadow>
                <boxGeometry args={[width + 0.1, 0.02, depth + 0.1]} />
                <meshStandardMaterial color="#475569" roughness={0.5} />
              </mesh>
              {/* Factory Wall Core */}
              <mesh position={[0, floorHeight / 2, 0]} castShadow receiveShadow>
                <boxGeometry args={[width, floorHeight - 0.02, depth]} />
                <meshStandardMaterial color={hasAlert ? '#EF4444' : '#475569'} roughness={0.6} metalness={0.3} />
              </mesh>
              
              {/* Small slot windows for industrial look */}
              {[-1.0, 0, 1.0].map((xOffset, idx) => (
                <mesh key={idx} position={[xOffset, floorHeight / 2, depth / 2 + 0.01]}>
                  <boxGeometry args={[0.5, 0.12, 0.02]} />
                  <meshStandardMaterial 
                    color={hasAlert ? '#EF4444' : '#1E293B'} 
                    emissive={hasAlert ? '#EF4444' : '#60A5FA'} 
                    emissiveIntensity={hasAlert ? 1.5 : 0.2} 
                  />
                </mesh>
              ))}
            </group>
          );
        })}
        {/* Sawtooth Roof Profiles on the top floor */}
        {[-1.0, 0, 1.0].map((z, idx) => (
          <mesh key={idx} position={[0, floors * floorHeight + 0.1, z]} rotation={[0, 0, Math.PI / 6]} castShadow>
            <boxGeometry args={[1.6, 0.3, 0.8]} />
            <meshStandardMaterial color="#64748B" roughness={0.6} />
          </mesh>
        ))}
      </group>
    );
  }

  if (type === 'silos') {
    const silosHeight = height;
    const stackHeight = height * 1.6;
    return (
      <group>
        {/* Left Storage Silo */}
        <mesh position={[-0.8, silosHeight / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.6, 0.6, silosHeight, 16]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.2} />
        </mesh>
        {/* Right Storage Silo */}
        <mesh position={[0.8, silosHeight / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.6, 0.6, silosHeight, 16]} />
          <meshStandardMaterial color="#94A3B8" metalness={0.7} roughness={0.2} />
        </mesh>
        
        {/* Horizontal rings to show floor levels on silos */}
        {Array.from({ length: floors }).map((_, i) => {
          const ringY = i * floorHeight + 0.1;
          if (ringY > silosHeight) return null;
          return (
            <group key={i}>
              <mesh position={[-0.8, ringY, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.61, 0.02, 6, 24]} />
                <meshBasicMaterial color="#475569" />
              </mesh>
              <mesh position={[0.8, ringY, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.61, 0.02, 6, 24]} />
                <meshBasicMaterial color="#475569" />
              </mesh>
            </group>
          );
        })}

        {/* Tall Industrial Smokestack */}
        <mesh position={[0, stackHeight / 2, -0.8]} castShadow receiveShadow>
          <cylinderGeometry args={[0.15, 0.22, stackHeight, 16]} />
          <meshStandardMaterial color="#E2E8F0" roughness={0.4} />
        </mesh>
        {/* Red blinking aircraft safety beacon */}
        <mesh position={[0, stackHeight + 0.05, -0.8]}>
          <sphereGeometry args={[0.08, 8, 8]} />
          <meshBasicMaterial color="#EF4444" />
        </mesh>
      </group>
    );
  }

  if (type === 'tower') {
    const width = 1.6;
    const depth = 1.6;
    return (
      <group>
        {/* Render stacked floors */}
        {Array.from({ length: floors }).map((_, i) => {
          const floorY = i * floorHeight;
          const hasAlert = alertFloors && alertFloors.includes(i + 1);
          
          return (
            <group key={i} position={[0, floorY, 0]}>
              {/* Floor Slab */}
              <mesh position={[0, 0.02, 0]} castShadow receiveShadow>
                <boxGeometry args={[width + 0.1, 0.04, depth + 0.1]} />
                <meshStandardMaterial color="#64748B" roughness={0.5} />
              </mesh>
              
              {/* Floor Core (Golden-yellow corporate glass matching user screenshot) */}
              <mesh position={[0, floorHeight / 2 + 0.02, 0]} castShadow receiveShadow>
                <boxGeometry args={[width, floorHeight - 0.04, depth]} />
                <meshStandardMaterial color="#EAB308" transparent opacity={0.85} metalness={0.8} roughness={0.1} />
              </mesh>
              
              {/* Windows: North, South, East, West */}
              {/* North face windows */}
              <mesh position={[-0.35, floorHeight / 2 + 0.02, depth / 2 + 0.01]} castShadow>
                <boxGeometry args={[0.3, floorHeight * 0.6, 0.02]} />
                <meshStandardMaterial 
                  color={hasAlert ? '#EF4444' : '#1E293B'} 
                  emissive={hasAlert ? '#EF4444' : '#FEF08A'} 
                  emissiveIntensity={hasAlert ? 1.5 : 0.2} 
                />
              </mesh>
              <mesh position={[0.35, floorHeight / 2 + 0.02, depth / 2 + 0.01]} castShadow>
                <boxGeometry args={[0.3, floorHeight * 0.6, 0.02]} />
                <meshStandardMaterial 
                  color={hasAlert ? '#EF4444' : '#1E293B'} 
                  emissive={hasAlert ? '#EF4444' : '#FEF08A'} 
                  emissiveIntensity={hasAlert ? 1.5 : 0.2} 
                />
              </mesh>
              
              {/* South face windows */}
              <mesh position={[-0.35, floorHeight / 2 + 0.02, -depth / 2 - 0.01]} castShadow>
                <boxGeometry args={[0.3, floorHeight * 0.6, 0.02]} />
                <meshStandardMaterial 
                  color={hasAlert ? '#EF4444' : '#1E293B'} 
                  emissive={hasAlert ? '#EF4444' : '#FEF08A'} 
                  emissiveIntensity={hasAlert ? 1.5 : 0.2} 
                />
              </mesh>
              <mesh position={[0.35, floorHeight / 2 + 0.02, -depth / 2 - 0.01]} castShadow>
                <boxGeometry args={[0.3, floorHeight * 0.6, 0.02]} />
                <meshStandardMaterial 
                  color={hasAlert ? '#EF4444' : '#1E293B'} 
                  emissive={hasAlert ? '#EF4444' : '#FEF08A'} 
                  emissiveIntensity={hasAlert ? 1.5 : 0.2} 
                />
              </mesh>

              {/* East face windows */}
              <mesh position={[width / 2 + 0.01, floorHeight / 2 + 0.02, -0.35]} castShadow>
                <boxGeometry args={[0.02, floorHeight * 0.6, 0.3]} />
                <meshStandardMaterial 
                  color={hasAlert ? '#EF4444' : '#1E293B'} 
                  emissive={hasAlert ? '#EF4444' : '#FEF08A'} 
                  emissiveIntensity={hasAlert ? 1.5 : 0.2} 
                />
              </mesh>
              <mesh position={[width / 2 + 0.01, floorHeight / 2 + 0.02, 0.35]} castShadow>
                <boxGeometry args={[0.02, floorHeight * 0.6, 0.3]} />
                <meshStandardMaterial 
                  color={hasAlert ? '#EF4444' : '#1E293B'} 
                  emissive={hasAlert ? '#EF4444' : '#FEF08A'} 
                  emissiveIntensity={hasAlert ? 1.5 : 0.2} 
                />
              </mesh>

              {/* West face windows */}
              <mesh position={[-width / 2 - 0.01, floorHeight / 2 + 0.02, -0.35]} castShadow>
                <boxGeometry args={[0.02, floorHeight * 0.6, 0.3]} />
                <meshStandardMaterial 
                  color={hasAlert ? '#EF4444' : '#1E293B'} 
                  emissive={hasAlert ? '#EF4444' : '#FEF08A'} 
                  emissiveIntensity={hasAlert ? 1.5 : 0.2} 
                />
              </mesh>
              <mesh position={[-width / 2 - 0.01, floorHeight / 2 + 0.02, 0.35]} castShadow>
                <boxGeometry args={[0.02, floorHeight * 0.6, 0.3]} />
                <meshStandardMaterial 
                  color={hasAlert ? '#EF4444' : '#1E293B'} 
                  emissive={hasAlert ? '#EF4444' : '#FEF08A'} 
                  emissiveIntensity={hasAlert ? 1.5 : 0.2} 
                />
              </mesh>
            </group>
          );
        })}
        
        {/* Penthouse structure on the roof */}
        <group position={[0, floors * floorHeight, 0]}>
          <mesh position={[0, 0.1, 0]} castShadow>
            <boxGeometry args={[width * 0.7, 0.2, depth * 0.7]} />
            <meshStandardMaterial color="#A1A8B8" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.21, 0]}>
            <boxGeometry args={[width * 0.75, 0.02, depth * 0.75]} />
            <meshStandardMaterial color="#64748B" />
          </mesh>
          
          {/* Spire / Antenna for high-rise buildings */}
          {floors >= 5 && (
            <>
              <mesh position={[0, 0.5, 0]} castShadow>
                <cylinderGeometry args={[0.02, 0.03, 0.6, 8]} />
                <meshStandardMaterial color="#E2E8F0" roughness={0.2} />
              </mesh>
              <mesh position={[0, 0.8, 0]}>
                <sphereGeometry args={[0.06, 8, 8]} />
                <meshBasicMaterial color="#EF4444" />
              </mesh>
            </>
          )}
        </group>
      </group>
    );
  }

  // default type: 'ring' (Research Facility)
  return (
    <group>
      {/* Stack cylinders representing lab floors */}
      {Array.from({ length: floors }).map((_, i) => {
        const floorY = i * floorHeight;
        const hasAlert = alertFloors && alertFloors.includes(i + 1);
        
        return (
          <group key={i} position={[0, floorY, 0]}>
            {/* Floor Slab */}
            <mesh position={[0, 0.01, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[1.6, 1.6, 0.02, 24]} />
              <meshStandardMaterial color="#475569" />
            </mesh>
            {/* Lab cylinder core */}
            <mesh position={[0, floorHeight / 2, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[1.5, 1.5, floorHeight - 0.02, 24]} />
              <meshStandardMaterial color={hasAlert ? '#EF4444' : '#0F172A'} roughness={0.2} metalness={0.8} />
            </mesh>
          </group>
        );
      })}
      
      {/* Floating glowing energy core on top */}
      <mesh position={[0, floors * floorHeight + 0.4, 0]} castShadow>
        <sphereGeometry args={[0.7, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#38BDF8" transparent opacity={0.85} emissive="#0284C7" emissiveIntensity={0.6} />
      </mesh>
      
      {/* Outer Cyclotron Ring around middle floor */}
      <mesh position={[0, (floors * floorHeight) / 2, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[2.3, 0.08, 8, 64]} />
        <meshStandardMaterial color="#64748B" roughness={0.4} metalness={0.8} />
      </mesh>
    </group>
  );
}

/* ───────── Animated scale-up wrapper on site change ───────── */
function AnimatedGroup({ children }: { children: React.ReactNode }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.scale.x = THREE.MathUtils.lerp(groupRef.current.scale.x, 1, 0.1);
      groupRef.current.scale.y = THREE.MathUtils.lerp(groupRef.current.scale.y, 1, 0.1);
      groupRef.current.scale.z = THREE.MathUtils.lerp(groupRef.current.scale.z, 1, 0.1);
    }
  });

  useEffect(() => {
    if (groupRef.current) {
      groupRef.current.scale.set(0.01, 0.01, 0.01);
    }
  }, [children]);

  return <group ref={groupRef}>{children}</group>;
}

/* ───────── Animated Map Marker Pin & HTML Callout Tooltip ───────── */
function FloatingPin({
  color,
  siteName,
  riskScore,
  alertsCount,
  prediction,
  yOffset = 3.3
}: {
  color: string;
  siteName: string;
  riskScore: string;
  alertsCount: string;
  prediction: string;
  yOffset?: number;
}) {
  const pinRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (pinRef.current) {
      pinRef.current.position.y = yOffset + Math.sin(state.clock.getElapsedTime() * 2.5) * 0.15;
      pinRef.current.rotation.y = state.clock.getElapsedTime() * 0.8;
    }
  });

  return (
    <group ref={pinRef} position={[0, yOffset, 0]}>
      {/* Glowing pin base */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.35} />
      </mesh>
      {/* Core point */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.15, 16, 16]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} roughness={0.1} />
      </mesh>
      {/* Downward cone pointer */}
      <mesh position={[0, -0.3, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.08, 0.4, 16]} />
        <meshStandardMaterial color={color} roughness={0.2} />
      </mesh>

      {/* Floating 3D Map Marker Tooltip Callout - positioned directly over the centered map pin */}
      <Html position={[0, 0.7, 0]} center distanceFactor={14} zIndexRange={[1000, 0]}>
        <div className="pointer-events-auto bg-white/95 border border-slate-100 rounded-[20px] shadow-2xl p-4 w-[250px] flex flex-col gap-2.5 select-none relative">
          {/* Header Pill */}
          <div className="bg-[#B91C1C] text-white px-3 py-1.5 rounded-[10px] font-black text-xs flex items-center justify-between gap-2 shadow-sm">
            <span className="truncate">{siteName}</span>
            <div className="flex items-center gap-0.5 opacity-90 shrink-0">
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
              <Play className="w-3 h-3 fill-white text-white ml-1" />
            </div>
          </div>

          {/* Metrics */}
          <div className="space-y-1.5 text-[11px] font-sans text-slate-500">
            <div className="flex items-center justify-between pb-1 border-b border-slate-100">
              <span className="font-bold text-slate-400">Risk Intensity</span>
              <span className="font-extrabold text-[#EF4444] text-xs">{riskScore}</span>
            </div>
            <div className="flex items-center justify-between pb-1 border-b border-slate-100">
              <span className="font-bold text-slate-400">Active Alerts</span>
              <span className="font-extrabold text-[#EF4444] text-xs">{alertsCount}</span>
            </div>
            <div className="flex items-center justify-between pt-0.5">
              <span className="font-bold text-slate-400">Downtime Prediction</span>
              <span className="font-extrabold text-[#EF4444] text-xs">{prediction}</span>
            </div>
          </div>

          {/* Point indicator tail at the bottom of the speech bubble */}
          <div className="absolute bottom-[-8px] left-1/2 transform -translate-x-1/2 w-4 h-4 bg-white/95 border-r border-b border-slate-100 rotate-45 shadow-[3px_3px_5px_rgba(0,0,0,0.06)]" />
        </div>
      </Html>
    </group>
  );
}

/* ───────── Main Scene Component ───────── */
function ThreeDScene({
  selectedSite,
  riskScore,
  alertsCount,
  prediction,
  zoomCommand
}: {
  selectedSite: SiteItem;
  riskScore: string;
  alertsCount: string;
  prediction: string;
  zoomCommand: { type: 'in' | 'out' | 'reset'; timestamp: number } | null;
}) {
  const controlsRef = useRef<any>(null);
  const lat = selectedSite?.lat ?? 37.4275;
  const lng = selectedSite?.lng ?? -122.0776;
  const siteColor = selectedSite?.color ?? '#EF4444';

  const [selectedBuildingIdx, setSelectedBuildingIdx] = useState<number | null>(null);

  // Reset selected building when switching sites
  useEffect(() => {
    setSelectedBuildingIdx(null);
  }, [selectedSite.id]);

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
      camera.position.set(15, 12, 15);
      controls.target.set(0, 0, 0);
      controls.update();
    }
  }, [zoomCommand]);

  // Derive center building height to float the main site Pin dynamically
  const centerBuilding = selectedSite.buildingData && selectedSite.buildingData[0];
  const centerBuildingFloors = centerBuilding ? centerBuilding.floors : 3;
  const centerBuildingHeight = Math.max(0.6, centerBuildingFloors * 0.45);
  const pinPositionY = Math.max(3.3, centerBuildingHeight + 1.2);

  return (
    <>
      {/* Lighting */}
      <ambientLight intensity={0.85} />
      <directionalLight
        position={[15, 20, 10]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0002}
      />
      <directionalLight position={[-10, 8, -8]} intensity={0.4} color="#DBEAFE" />
      <hemisphereLight groundColor="#ffffff" color="#f0f4f8" intensity={0.4} />

      <fog attach="fog" args={['#090D16', 20, 45]} />

      <ContactShadows
        position={[0, 0, 0]}
        opacity={0.4}
        scale={30}
        blur={2.0}
        far={5}
      />

      {/* Ground Plane with click handler to clear selection */}
      <group onClick={() => setSelectedBuildingIdx(null)}>
        <GroundPlane lat={lat} lng={lng} />
      </group>

      {/* Campus Foliage */}
      <Trees />

      {/* Dynamic Multi-Building Rendering */}
      <AnimatedGroup>
        {(() => {
          const buildings = selectedSite.buildingData && selectedSite.buildingData.length > 0
            ? selectedSite.buildingData
            : [
                { name: 'Main HQ', floors: 3, file: null }
              ];

          return buildings.map((building, idx) => {
            const defaultPosition = getBuildingPosition(idx, buildings.length);
            
            // Try to parse building and site coordinates
            const buildingLatVal = parseCoord(building.lat);
            const buildingLngVal = parseCoord(building.lng);
            const siteLatVal = parseCoord(selectedSite.lat);
            const siteLngVal = parseCoord(selectedSite.lng);
            
            let position: [number, number, number] = defaultPosition;
            
            if (
              buildingLatVal !== null &&
              buildingLngVal !== null &&
              siteLatVal !== null &&
              siteLngVal !== null
            ) {
              const siteLatRad = (siteLatVal * Math.PI) / 180;
              const dy = (buildingLatVal - siteLatVal) * 111139;
              const dx = (buildingLngVal - siteLngVal) * 111139 * Math.cos(siteLatRad);
              
              const distance = Math.sqrt(dx * dx + dy * dy);
              // If the coordinates are reasonably close (within 500 meters), place them accurately.
              // Otherwise, we fallback to default positions.
              if (distance > 0.1 && distance < 500) {
                // In Three.js, x is East-West, z is North-South (negative z is North)
                position = [dx, 0, -dy];
              }
            }

            const type = getBuildingType(building.name, selectedSite.name, idx);
            const bHeight = Math.max(0.6, building.floors * 0.45);
            const isSelected = selectedBuildingIdx === idx;

            return (
              <group
                key={building.name + idx}
                position={position}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedBuildingIdx(idx);
                }}
                onPointerOver={(e) => {
                  e.stopPropagation();
                  document.body.style.cursor = 'pointer';
                }}
                onPointerOut={(e) => {
                  e.stopPropagation();
                  document.body.style.cursor = 'auto';
                }}
              >
                <SingleBuildingModel type={type} floors={building.floors} alertFloors={building.alertFloors} />
                
                {/* Individual floating label: Shown only when NOT selected */}
                {!isSelected && (
                  <Html position={[0, bHeight + 0.35, 0]} center distanceFactor={14}>
                    <div className="bg-slate-900/85 backdrop-blur-sm text-white border border-white/10 rounded-lg px-2 py-0.5 shadow-lg pointer-events-none select-none text-[8px] font-black uppercase whitespace-nowrap flex items-center gap-1.5 opacity-90 transition">
                      <span className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse" />
                      <span>{building.name}</span>
                      <span className="text-slate-400 font-bold">({building.floors}F)</span>
                    </div>
                  </Html>
                )}

                {/* Custom Tooltip Card when selected (matches user mockup screenshot) */}
                {isSelected && (
                  <Html
                    position={[0, bHeight + 0.1, 0]}
                    center
                    distanceFactor={13}
                    zIndexRange={[2000, 1000]}
                  >
                    <div className="pointer-events-auto bg-white border border-slate-100 rounded-[20px] shadow-2xl p-4 w-[240px] flex flex-col gap-2.5 select-none relative animate-in fade-in zoom-in duration-200">
                      {/* Close button */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedBuildingIdx(null);
                        }}
                        className="absolute top-3.5 right-3.5 text-slate-400 hover:text-slate-600 transition active:scale-95"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>

                      {/* Header with red building icon */}
                      <div className="flex items-center gap-2">
                        <div className="text-[#EF4444] shrink-0">
                          <Building className="w-5 h-5" />
                        </div>
                        <span className="font-extrabold text-slate-800 text-sm tracking-tight truncate pr-4">
                          {building.name}
                        </span>
                      </div>

                      {/* Subheader: Site Name & Category */}
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-400 leading-none">
                        {selectedSite.name}
                      </div>

                      {/* Separator line */}
                      <hr className="border-slate-100/80" />

                      {/* Info Table */}
                      <div className="space-y-1.5 text-[11px] font-sans text-slate-500">
                        <div className="flex items-center justify-between pb-1 border-b border-slate-50">
                          <span className="font-bold text-slate-400">Total Floors</span>
                          <span className="font-extrabold text-slate-700">{building.floors} Floors</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-400">Alert</span>
                          <span className={`font-extrabold ${building.alertFloors && building.alertFloors.length > 0 ? 'text-[#EF4444]' : 'text-emerald-500'}`}>
                            {building.alertFloors && building.alertFloors.length > 0
                              ? building.alertFloors.join(',') + ' Floors'
                              : 'None'}
                          </span>
                        </div>
                      </div>

                      {/* Speech bubble pointer pointing down to the building */}
                      <div className="absolute bottom-[-6px] left-[20px] w-3 h-3 bg-white border-r border-b border-slate-100 rotate-45" />
                    </div>
                  </Html>
                )}
              </group>
            );
          });
        })()}
      </AnimatedGroup>

      <OrbitControls
        ref={controlsRef}
        enablePan
        enableZoom
        enableRotate
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI / 2.3}
        minDistance={6}
        maxDistance={28}
        target={[0, 0, 0]}
      />
    </>
  );
}

/* ───────── Exported Site3DView Component ───────── */
export function Site3DView({
  sites = [],
  selectedId: propSelectedId,
  onSelect,
  zoomCommand
}: {
  zoomCommand?: { type: 'in' | 'out' | 'reset', timestamp: number } | null;
  sites?: SiteItem[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}) {
  const [localSelectedId, setLocalSelectedId] = useState<string | null>(sites[0]?.id || null);
  const selectedId = propSelectedId !== undefined ? propSelectedId : localSelectedId;

  const selectedSite = useMemo(() => {
    return sites.find(s => s.id === selectedId) || sites[0] || null;
  }, [sites, selectedId]);

  if (!selectedSite) {
    return (
      <div className="flex items-center justify-center h-full bg-slate-900 text-slate-400">
        No site selected
      </div>
    );
  }

  // Dynamic values based on status
  const riskScore = selectedSite.status === 'critical' ? '85%' : selectedSite.status === 'warning' ? '68%' : '24%';
  const alertsCount = selectedSite.status === 'critical' ? '7' : selectedSite.status === 'warning' ? '1' : '0';
  const prediction = selectedSite.status === 'critical' ? '14h 30m' : selectedSite.status === 'warning' ? '48h' : 'Optimal';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#090D16] rounded-2xl">
      <Canvas
        shadows
        camera={{ position: [15, 12, 15], fov: 32 }}
        dpr={[1, 2]}
        style={{ position: 'absolute', inset: 0 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}
      >
        <ThreeDScene
          selectedSite={selectedSite}
          riskScore={riskScore}
          alertsCount={alertsCount}
          prediction={prediction}
          zoomCommand={zoomCommand || null}
        />
      </Canvas>

      {/* Vignette overlay styling */}
      <div className="absolute inset-0 pointer-events-none border border-white/5 rounded-2xl z-10" />
    </div>
  );
}
