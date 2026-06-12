import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Bell,
  Clock,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  List,
} from 'lucide-react';
import DxfParser from 'dxf-parser';
import { FloorPlan2D, PlacedEquipment } from '../../06_components/06_D_floorplan/06_D_01_FloorPlan2D';
import { FloorPlan3D } from '../../06_components/06_D_floorplan/06_D_02_FloorPlan3D';
import { SensorPopup, SensorPopupData } from '../../06_components/06_D_floorplan/06_D_04_SensorPopup';
import { StatusBar, StatusData } from '../../06_components/06_D_floorplan/06_D_07_StatusBar';
import { AssetSidebar } from '../../06_components/06_D_floorplan/06_D_06_AssetSidebar';
import { FloorCarousel } from '../../06_components/06_D_floorplan/06_D_07_FloorCarousel';
import { AssetSummaryCards } from '../../06_components/06_D_floorplan/06_D_08_AssetSummaryCards';

const DUMMY_DXF_STRING = `  0
SECTION
  2
ENTITIES
  0
LINE
  8
0
 10
0.0
 20
0.0
 30
0.0
 11
100.0
 21
 0.0
 31
0.0
  0
LINE
  8
0
 10
100.0
 20
 0.0
 30
0.0
 11
100.0
 21
100.0
 31
0.0
  0
LINE
  8
0
 10
100.0
 20
100.0
 30
0.0
 11
 0.0
 21
100.0
 31
0.0
  0
LINE
  8
0
 10
 0.0
 20
100.0
 30
0.0
 11
 0.0
 21
 0.0
 31
0.0
  0
ENDSEC
  0
EOF`;

export interface DXFWall {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function parseDxfToWalls(dxfText: string): DXFWall[] {
  try {
    const parser = new DxfParser();
    const dxf = parser.parseSync(dxfText);
    const lines: DXFWall[] = [];
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    
    const addLine = (x1: number, y1: number, x2: number, y2: number) => {
      minX = Math.min(minX, x1, x2);
      minY = Math.min(minY, y1, y2);
      maxX = Math.max(maxX, x1, x2);
      maxY = Math.max(maxY, y1, y2);
      lines.push({ x1, y1, x2, y2 });
    };

    if (dxf && dxf.entities) {
      dxf.entities.forEach((ent: any) => {
        // Filter: only parse wall, partition, or glass layers
        if (ent.layer && !/partition|wall|glass/i.test(ent.layer)) {
          return;
        }
        if (ent.type === 'LINE') {
          addLine(ent.vertices[0].x, ent.vertices[0].y, ent.vertices[1].x, ent.vertices[1].y);
        } else if (ent.type === 'LWPOLYLINE' || ent.type === 'POLYLINE') {
          const verts = ent.vertices;
          for (let i = 0; i < verts.length - 1; i++) {
            addLine(verts[i].x, verts[i].y, verts[i+1].x, verts[i+1].y);
          }
          if (ent.shape === true || ent.closed === true) {
            addLine(verts[verts.length - 1].x, verts[verts.length - 1].y, verts[0].x, verts[0].y);
          }
        }
      });
    }

    if (lines.length === 0) return [];

    // Scale and center inside the floor plan viewBox (760x268)
    const targetW = 700;
    const targetH = 220;
    const paddingX = 30;
    const paddingY = 24;

    const width = (maxX - minX) || 1;
    const height = (maxY - minY) || 1;
    const scaleX = targetW / width;
    const scaleY = targetH / height;
    const scale = Math.min(scaleX, scaleY);

    const offsetX = (targetW - (width * scale)) / 2 + paddingX;
    const offsetY = (targetH - (height * scale)) / 2 + paddingY;

    return lines.map((l) => ({
      x1: (l.x1 - minX) * scale + offsetX,
      // DXF uses Y-up, SVG uses Y-down, so invert Y
      y1: targetH - ((l.y1 - minY) * scale) + offsetY,
      x2: (l.x2 - minX) * scale + offsetX,
      y2: targetH - ((l.y2 - minY) * scale) + offsetY,
    }));
  } catch (err) {
    console.error('Failed to parse DXF:', err);
    return [];
  }
}

const getCategoryCounts = (
  placedAssets: PlacedEquipment[],
  allSystems: SystemItem[],
  allEquipment: EquipmentItem[],
  allSensors: SensorItem[]
) => {
  let tempCount = 0;
  let waterCount = 0;
  let steamCount = 0;
  let energyCount = 0;

  const countSensor = (sensorType?: string) => {
    const t = (sensorType || '').toLowerCase();
    if (t.includes('temp') || t.includes('hvac')) tempCount++;
    if (t.includes('water') || t.includes('humidity') || t.includes('liquid')) waterCount++;
    if (t.includes('steam') || t.includes('pressure') || t.includes('boiler')) steamCount++;
    if (t.includes('energy') || t.includes('power') || t.includes('gas') || t.includes('electric')) energyCount++;
  };

  placedAssets.forEach((placed) => {
    const assetId = placed.assetId;
    if (!assetId) {
       countSensor(placed.type);
       return;
    }
    
    // Check if it's a System
    const sys = allSystems.find(s => s.id === assetId || s.displayId === assetId);
    if (sys) {
      const eqList = allEquipment.filter(e => e.systemId === sys.id);
      eqList.forEach(eq => {
        const senList = allSensors.filter(s => s.equipmentId === eq.id);
        senList.forEach(sen => countSensor(sen.type));
      });
      return;
    }

    // Check if it's an Equipment
    const eq = allEquipment.find(e => e.id === assetId || e.displayId === assetId);
    if (eq) {
      const senList = allSensors.filter(s => s.equipmentId === eq.id);
      senList.forEach(sen => countSensor(sen.type));
      return;
    }

    // Check if it's a Sensor
    const sen = allSensors.find(s => s.id === assetId || s.displayId === assetId);
    if (sen) {
      countSensor(sen.type);
      return;
    }
    
    // Fallback
    countSensor(placed.type);
  });

  const total = tempCount + waterCount + steamCount + energyCount;

  return [
    { id: 'all', name: 'All', count: total, color: '#3B82F6' },
    { id: 'temperature', name: 'Temperature', count: tempCount, color: '#F97316' },
    { id: 'water', name: 'Water', count: waterCount, color: '#3B82F6' },
    { id: 'steam', name: 'Steam', count: steamCount, color: '#EF4444' },
    { id: 'energy', name: 'Energy', count: energyCount, color: '#3B82F6' },
  ];
};

// Removed hardcoded FLOORS

const DEFAULT_STATUS: StatusData = {
  temperature: { value: '86°C', status: 'Normal' },
  waterLevel: { value: '72 m³', status: 'Stable' },
  steamPressure: { value: '11.8 kg', status: 'Optimal' },
  energy: { value: '428 kWh', status: 'Medium Load' },
};

/* ───────── Pre-populate default equipment for Floor 3 ───────── */
function generateSensorData(type: string, minThreshold: number = 0, maxThreshold: number = 100, unit: string = 'N/A'): PlacedEquipment['sensorData'] {
  const value = Math.round(minThreshold - 5 + Math.random() * (maxThreshold - minThreshold + 10));
  
  let status: 'normal' | 'warning' | 'critical' = 'normal';
  if (value < minThreshold || value > maxThreshold) {
    status = 'critical';
  } else if (value === minThreshold || value === maxThreshold) {
    status = 'warning';
  } else {
    status = 'normal';
  }

  const history = Array.from({ length: 12 }, () =>
    Math.round(minThreshold - 5 + Math.random() * (maxThreshold - minThreshold + 10))
  );
  return { value, unit, status, history };
}

/* ───────── Main Page ───────── */
import { SystemItem, EquipmentItem, SensorItem } from '../../types/asset';
import { BuildingInfo, RoomSpace } from '../../types/floor';

interface FloorPlanPageProps {
  onBack: () => void;
  onLogout: () => void;
  onPublish?: () => void;
  systems?: SystemItem[];
  setSystems?: React.Dispatch<React.SetStateAction<SystemItem[]>>;
  equipment?: EquipmentItem[];
  setEquipment?: React.Dispatch<React.SetStateAction<EquipmentItem[]>>;
  sensors?: SensorItem[];
  setSensors?: React.Dispatch<React.SetStateAction<SensorItem[]>>;
  buildingData?: BuildingInfo[];
}

export function FloorPlanPage({ onBack, onLogout, onPublish, systems = [], setSystems, equipment = [], setEquipment, sensors = [], setSensors, buildingData = [] }: FloorPlanPageProps) {
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('3d');
  const [heatmapEnabled, setHeatmapEnabled] = useState(false);
  // Derive FLOORS from buildingData
  const activeBuilding = buildingData[0]; // For now, use the first building
  const floorPlans = activeBuilding?.floorPlans || {};
  const floorNames = Object.keys(floorPlans);
  
  const FLOORS = floorNames.length > 0 
    ? floorNames.map(name => ({ id: name, name })) 
    : [
        { id: 'floor1', name: 'Floor 1' },
        { id: 'floor2', name: 'Floor 2' },
        { id: 'floor3', name: 'Floor 3' },
        { id: 'floor4', name: 'Floor 4' },
        { id: 'floor5', name: 'Floor 5' },
      ];

  const initialSelectedFloor = FLOORS.find(f => f.name === 'Ground Floor')?.id || FLOORS[0].id;
  
  const [selectedFloor, setSelectedFloor] = useState(initialSelectedFloor);
  const [activeCategory, setActiveCategory] = useState('all');
  const [timeRange, setTimeRange] = useState<'hours' | 'day' | 'month' | 'year'>('day');
  const [zoomCommand, setZoomCommand] = useState<{ type: 'in' | 'out' | 'reset'; timestamp: number } | null>(null);
  const [showSensorList, setShowSensorList] = useState(false);

  // Equipment state per floor - start empty by default
  const [floorEquipment, setFloorEquipment] = useState<Record<string, PlacedEquipment[]>>({});

  // Room names state per floor (initially empty)
  const [roomNames, setRoomNames] = useState<Record<string, Record<string, string>>>({});

  // DXF parsed walls state & loading state
  const [dxfWalls, setDxfWalls] = useState<DXFWall[]>([]);
  const [dxfLoading, setDxfLoading] = useState(false);

  // Synchronize DXF walls with active floor plan from buildingData
  useEffect(() => {
    if (floorPlans && floorPlans[selectedFloor]) {
      const activePlan = floorPlans[selectedFloor];
      if (activePlan.walls && activePlan.walls.length > 0) {
        setDxfWalls(activePlan.walls);
      } else {
        setDxfWalls([]);
      }
    } else {
      setDxfWalls([]);
    }
  }, [selectedFloor, buildingData]);

  // Load demo blueprint option for user
  const handleLoadDemoBlueprint = useCallback(() => {
    setDxfLoading(true);
    fetch('/Existing_ED.dxf')
      .then((res) => {
        if (!res.ok) throw new Error('Demo blueprint load failed');
        return res.text();
      })
      .then((text) => {
        const parsed = parseDxfToWalls(text);
        if (parsed.length > 0) {
          setDxfWalls(parsed);
        }
      })
      .catch((err) => {
        console.error('Failed to load demo blueprint:', err);
        alert('Could not load the demo blueprint.');
      })
      .finally(() => {
        setDxfLoading(false);
      });
  }, []);

  const [selectedEquipment, setSelectedEquipment] = useState<PlacedEquipment | null>(null);
  const [popupPosition, setPopupPosition] = useState({ x: 0, y: 0 });

  const currentEquipment = floorEquipment[selectedFloor] || [];
  const currentRoomNames = roomNames[selectedFloor] || {};

  const handleUpdateRoomName = useCallback((roomId: string, name: string) => {
    setRoomNames((prev) => ({
      ...prev,
      [selectedFloor]: {
        ...prev[selectedFloor],
        [roomId]: name,
      },
    }));
  }, [selectedFloor]);

  const handleDropEquipment = useCallback((type: string, name: string, x: number, y: number, assetId?: string) => {
    let icon;
    let colorClass = 'bg-blue-500';
    let unit = 'N/A';

    if (assetId) {
      const asset = systems.find(s => s.displayId === assetId) 
                 || equipment.find(e => e.displayId === assetId) 
                 || sensors.find(s => s.displayId === assetId);
      if (asset) {
        icon = asset.icon;
        colorClass = asset.colorClass;
        if ('unit' in asset) unit = (asset as any).unit as string;
      }
    }

    const colorMap: Record<string, string> = {
      'bg-blue-500': '#3B82F6',
      'bg-slate-600': '#475569',
      'bg-cyan-500': '#06B6D4',
      'bg-green-500': '#22C55E',
      'bg-red-500': '#EF4444',
      'bg-orange-500': '#F97316',
      'bg-purple-500': '#A855F7',
      'bg-pink-500': '#EC4899',
    };
    
    const hexColor = colorMap[colorClass] || '#3B82F6';

    const systemMatch = systems?.find(s => s.id === assetId);
    const eqMatch = equipment?.find(e => e.id === assetId);
    const sensorMatch = sensors?.find(s => s.id === assetId);

    const minT = Number(sensorMatch?.minThreshold ?? (eqMatch as any)?.minThreshold ?? (systemMatch as any)?.minThreshold ?? 0);
    const maxT = Number(sensorMatch?.maxThreshold ?? (eqMatch as any)?.maxThreshold ?? (systemMatch as any)?.maxThreshold ?? 100);
    const finalUnit = sensorMatch?.unit || (eqMatch as any)?.unit || (systemMatch as any)?.unit || 'N/A';

    const defaultName = `${name} #${(floorEquipment[selectedFloor]?.length || 0) + 1}`;

    const newEq: PlacedEquipment = {
      id: `eq-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      assetId,
      type,
      name: defaultName,
      x,
      y,
      minThreshold: minT,
      maxThreshold: maxT,
      sensorData: generateSensorData(type, minT, maxT, finalUnit),
      icon,
      color: hexColor,
    };

    setFloorEquipment((prev) => ({
      ...prev,
      [selectedFloor]: [...(prev[selectedFloor] || []), newEq],
    }));
  }, [selectedFloor, floorEquipment, systems, equipment, sensors]);

  const handleDragStart = (type: string, name: string) => {
    // Logic for dragging from panel - handled internally by EquipmentPanel passing data transfer
  };

  const handleEquipmentMove = useCallback((id: string, x: number, y: number) => {
    setFloorEquipment((prev) => ({
      ...prev,
      [selectedFloor]: (prev[selectedFloor] || []).map((eq) =>
        eq.id === id ? { ...eq, x, y } : eq
      ),
    }));
  }, [selectedFloor]);

  const handleRenameEquipment = useCallback((id: string, newName: string) => {
    setFloorEquipment((prev) => ({
      ...prev,
      [selectedFloor]: (prev[selectedFloor] || []).map((eq) =>
        eq.id === id ? { ...eq, name: newName } : eq
      ),
    }));
    setSelectedEquipment((prev) => prev && prev.id === id ? { ...prev, name: newName } : prev);
  }, [selectedFloor]);

  const handleDeleteEquipment = useCallback((id: string) => {
    setFloorEquipment((prev) => ({
      ...prev,
      [selectedFloor]: (prev[selectedFloor] || []).filter((eq) => eq.id !== id),
    }));
    setSelectedEquipment((prev) => prev && prev.id === id ? null : prev);
  }, [selectedFloor]);

  const handleUploadDxf = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDxfLoading(true);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) {
        setTimeout(() => {
          const parsed = parseDxfToWalls(text);
          if (parsed.length > 0) {
            setDxfWalls(parsed);
          } else {
            alert('No LINE or POLYLINE entities found in the DXF file.');
          }
          setDxfLoading(false);
        }, 50);
      } else {
        setDxfLoading(false);
      }
    };
    reader.readAsText(file);
  }, []);

  const handleSelectEquipment = (eq: PlacedEquipment | null, pos?: { x: number; y: number }) => {
    setSelectedEquipment(eq);
    if (pos) setPopupPosition(pos);
  };

  const buildPopupData = (eq: PlacedEquipment): SensorPopupData => {
    const history = eq.sensorData.history || [];
    const minVal = history.length > 0 ? Math.min(...history) : 0;
    const maxVal = history.length > 0 ? Math.max(...history) : 0;
    const avgVal = history.length > 0 ? Math.round(history.reduce((a, b) => a + b, 0) / history.length) : 0;
    const unitStr = eq.sensorData.unit && eq.sensorData.unit !== 'N/A' ? ` ${eq.sensorData.unit}` : '';

    return {
      id: eq.id,
      name: eq.name,
      type: eq.type.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      status: eq.sensorData.status,
      metrics: [
        { label: 'Min', value: `${minVal.toLocaleString()}${unitStr}`, color: '#10B981' },
        { label: 'Max', value: `${maxVal.toLocaleString()}${unitStr}`, color: '#EF4444' },
        { label: 'Avg', value: `${avgVal.toLocaleString()}${unitStr}`, color: '#F59E0B' },
      ],
      history: eq.sensorData.history,
      unit: eq.sensorData.unit,
      currentValue: `${eq.sensorData.value} ${eq.sensorData.unit}`,
    };
  };

  const handleZoomIn = () => setZoomCommand({ type: 'in', timestamp: Date.now() });
  const handleZoomOut = () => setZoomCommand({ type: 'out', timestamp: Date.now() });
  const handleReset = () => setZoomCommand({ type: 'reset', timestamp: Date.now() });
  const handleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const now = new Date();
  const dateStr = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

  return (
    <div className="h-screen bg-[#EEF1F5] p-4 font-sans flex flex-col antialiased overflow-hidden">
      <div className="flex items-center justify-between mb-3 ml-1">
        <div className="flex items-center gap-3">
          <button 
            onClick={onBack}
            className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-sm"
          >
            ← Back to Asset Library
          </button>
          <h1 className="text-xl font-black text-slate-800 tracking-tight">Asset Inventory</h1>
        </div>
        {onPublish && (
          <button 
            onClick={onPublish}
            className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow-md mr-1"
          >
            Publish to Digital Twin →
          </button>
        )}
      </div>
      
      <div className="flex-1 bg-white rounded-xl shadow-xl border border-slate-200/50 flex flex-col overflow-hidden relative">
        {/* ════════ TOP HEADER BAR ════════ */}
        <header className="shrink-0 z-50 bg-white border-b border-slate-200/80 px-4 py-3 flex items-center justify-between">
          {/* Left */}
        <div className="flex items-center gap-3">
          <div className="h-7 w-7 rounded-lg bg-emerald-500 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
            <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
              <polyline points="9 22 9 12 15 12 15 22" />
            </svg>
          </div>

          <div className="flex items-center gap-2 bg-slate-50 rounded-lg px-2.5 py-1 border border-slate-200">
            <span className="text-[9px] text-slate-500 font-bold">📅 Today {dateStr}</span>
            <span className="w-px h-3 bg-slate-200" />
            <span className="text-[9px] text-slate-500 font-bold flex items-center gap-1">
              <Clock className="h-2.5 w-2.5" /> Time {timeStr}
            </span>
          </div>

          <div className="hidden lg:flex items-center bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 w-44 focus-within:border-blue-400 transition">
            <Search className="h-3 w-3 text-slate-400 shrink-0" />
            <input type="text" placeholder="Search" className="w-full bg-transparent border-none focus:outline-none px-1.5 text-[10px] font-semibold text-slate-700" />
          </div>
        </div>

        {/* Center — Floor tabs */}
        <div className="hidden md:flex items-center gap-0.5 bg-slate-50 rounded-lg p-0.5 border border-slate-200">
          {FLOORS.map((floor, idx) => (
            <button
              key={floor.id}
              onClick={() => setSelectedFloor(floor.id)}
              className={`w-6 h-6 rounded text-[9px] font-bold transition ${
                selectedFloor === floor.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-700 hover:bg-white'
              }`}
              title={floor.name}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        {/* Right */}
        <div className="flex items-center gap-2">
          <div className="hidden lg:flex items-center gap-0.5 bg-slate-50 rounded-lg p-0.5 border border-slate-200">
            {(['hours', 'day', 'month', 'year'] as const).map((r) => (
              <button
                key={r}
                onClick={() => setTimeRange(r)}
                className={`px-2 py-0.5 rounded text-[9px] font-bold capitalize transition ${
                  timeRange === r ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                {r === 'hours' ? 'Hours' : r.charAt(0).toUpperCase() + r.slice(1)}
              </button>
            ))}
          </div>

          <button className="relative p-1 rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-700 transition">
            <Bell className="h-4 w-4" />
            <span className="absolute -top-0.5 -right-0.5 h-3 w-3 rounded-full bg-red-500 text-[6px] text-white font-bold flex items-center justify-center">3</span>
          </button>

          <div className="h-7 w-7 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-[9px] font-bold shadow-md">
            AC
          </div>
        </div>
      </header>

        {/* ════════ MAIN CONTENT AREA ════════ */}
        <div className="flex-1 flex overflow-hidden">
          
          {/* LEFT SIDEBAR */}
          <AssetSidebar 
            systems={systems} 
            setSystems={setSystems}
            equipment={equipment} 
            setEquipment={setEquipment}
            sensors={sensors}
            setSensors={setSensors}
          />

          {/* CENTER MAP AREA */}
          <div className="flex-1 relative bg-[#f4f5f7] flex flex-col overflow-hidden">
            <div className="flex-1 relative overflow-hidden">

          {/* ── View Toggle (Top Left) ── */}
          <div className="absolute top-3 left-3 z-40">
            <div className="flex items-center gap-0.5 bg-white/90 backdrop-blur-md border border-slate-200 rounded-xl p-0.5 shadow-md">
              <button
                onClick={() => setViewMode('3d')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition ${
                  viewMode === '3d' ? 'bg-slate-800 text-white shadow-sm' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                3D
              </button>
              <button
                onClick={() => setViewMode('2d')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-black transition ${
                  viewMode === '2d' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                2D
              </button>
            </div>
          </div>

          {/* ── Filter Pills (Top Center) ── */}
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-40 flex items-center gap-1">
            {getCategoryCounts(currentEquipment, systems, equipment, sensors).map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-bold transition border ${
                  activeCategory === cat.id
                    ? 'bg-white border-slate-300 text-slate-800 shadow-md'
                    : 'bg-white/70 border-slate-200/70 text-slate-500 hover:bg-white'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: cat.color }} />
                {cat.name} ({cat.count})
              </button>
            ))}
          </div>

          {/* ── Heatmap Toggle (Top Right) ── */}
          <div className="absolute top-3 right-3 z-40 flex flex-col items-end gap-1.5">
            <div className="flex items-center gap-2 bg-white/90 backdrop-blur-md border border-slate-200 rounded-xl px-3 py-1.5 shadow-md">
              <svg className="w-3.5 h-3.5 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" /><rect x="14" y="3" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" /><rect x="14" y="14" width="7" height="7" />
              </svg>
              <span className="text-[10px] font-bold text-slate-600">Heatmap</span>
              <button
                onClick={() => setHeatmapEnabled(!heatmapEnabled)}
                className={`relative w-9 h-[18px] rounded-full transition-colors duration-200 ${
                  heatmapEnabled ? 'bg-blue-600' : 'bg-slate-300'
                }`}
              >
                <span className={`absolute top-[2px] w-[14px] h-[14px] bg-white rounded-full shadow-md transition-transform duration-200 ${
                  heatmapEnabled ? 'translate-x-[19px]' : 'translate-x-[2px]'
                }`} />
              </button>
            </div>
            <div className="relative">
              <button 
                onClick={() => setShowSensorList(!showSensorList)}
                className="flex items-center gap-1 bg-white/90 backdrop-blur-md border border-slate-200 rounded-xl px-2.5 py-1.5 shadow-md text-[10px] font-bold text-slate-600 hover:bg-white transition"
              >
                <List className="h-3 w-3" /> Sensor List ›
              </button>

              <AnimatePresence>
                {showSensorList && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-full right-0 mt-2 w-56 bg-white/95 backdrop-blur-md border border-slate-200 rounded-xl shadow-xl overflow-hidden z-50 flex flex-col"
                  >
                    <div className="p-3 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                      <span className="text-[11px] font-black text-slate-700">Sensors on Floor</span>
                      <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[9px] font-bold">
                        {currentEquipment.length} Total
                      </span>
                    </div>
                    <div className="max-h-64 overflow-y-auto p-2 flex flex-col gap-1 custom-scrollbar">
                      {currentEquipment.length === 0 ? (
                        <div className="text-center py-4 text-[10px] text-slate-400 font-medium">
                          No sensors placed on this floor yet.
                        </div>
                      ) : (
                        currentEquipment.map((eq) => (
                          <div 
                            key={eq.id} 
                            className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-100 transition cursor-pointer" 
                            onClick={() => {
                              handleSelectEquipment(eq);
                              setShowSensorList(false);
                            }}
                          >
                            <div className="flex items-center gap-2">
                              <div className={`w-2 h-2 rounded-full ${eq.sensorData?.status === 'critical' ? 'bg-red-500' : eq.sensorData?.status === 'warning' ? 'bg-amber-500' : 'bg-emerald-500'}`} />
                              <span className="text-[10px] font-bold text-slate-700 truncate max-w-[100px]">{eq.name}</span>
                            </div>
                            {eq.sensorData && (
                              <span className="text-[10px] font-bold text-slate-500 shrink-0">
                                {eq.sensorData.value} {eq.sensorData.unit !== 'N/A' ? eq.sensorData.unit : ''}
                              </span>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </div>

          {/* ── Zoom Controls (Right) ── */}
          <div className="absolute right-3 top-1/2 -translate-y-1/2 z-40 flex flex-col gap-1">
            {[
              { icon: ZoomIn, action: handleZoomIn, label: 'Zoom In' },
              { icon: ZoomOut, action: handleZoomOut, label: 'Zoom Out' },
              { icon: RotateCcw, action: handleReset, label: 'Reset' },
              { icon: Maximize2, action: handleFullscreen, label: 'Fullscreen' },
            ].map(({ icon: Icon, action, label }) => (
              <button
                key={label}
                onClick={action}
                className="h-7 w-7 rounded-lg bg-white/90 backdrop-blur-md border border-slate-200 shadow-sm flex items-center justify-center text-slate-500 hover:bg-white hover:text-slate-800 transition"
                aria-label={label}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>

          {/* ── Floor Plan View ── */}
          <AnimatePresence mode="wait">
            {viewMode === '2d' ? (
              <motion.div
                key="2d-fp"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0"
              >
                <FloorPlan2D
                  equipment={currentEquipment}
                  onDropEquipment={handleDropEquipment}
                  onEquipmentMove={handleEquipmentMove}
                  heatmapEnabled={heatmapEnabled}
                  onSelectEquipment={handleSelectEquipment}
                  selectedEquipmentId={selectedEquipment?.id || null}
                  zoomCommand={zoomCommand}
                  roomNames={currentRoomNames}
                  onUpdateRoomName={handleUpdateRoomName}
                  dxfWalls={dxfWalls}
                  rooms={floorPlans[selectedFloor]?.rooms || []}
                  onDeleteEquipment={handleDeleteEquipment}
                />
              </motion.div>
            ) : (
              <motion.div
                key="3d-fp"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0"
              >
                <FloorPlan3D
                  equipment={currentEquipment}
                  heatmapEnabled={heatmapEnabled}
                  onDropEquipment={handleDropEquipment}
                  onSelectEquipment={handleSelectEquipment}
                  selectedEquipmentId={selectedEquipment?.id || null}
                  zoomCommand={zoomCommand}
                  roomNames={currentRoomNames}
                  onUpdateRoomName={handleUpdateRoomName}
                  dxfWalls={dxfWalls}
                  rooms={floorPlans[selectedFloor]?.rooms || []}
                  onDeleteEquipment={handleDeleteEquipment}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Sensor Popup ── */}
          <AnimatePresence>
            {selectedEquipment && (
              <SensorPopup
                data={buildPopupData(selectedEquipment)}
                position={popupPosition}
                onClose={() => setSelectedEquipment(null)}
                onRename={handleRenameEquipment}
                onDelete={handleDeleteEquipment}
              />
            )}
          </AnimatePresence>

          {/* ── DXF Loading Overlay ── */}
          {dxfLoading && (
            <div className="absolute inset-0 z-50 bg-slate-900/30 backdrop-blur-sm flex items-center justify-center">
              <div className="bg-white/95 border border-slate-200 rounded-2xl p-5 shadow-2xl flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs font-black text-slate-700">Parsing DXF Blueprint...</span>
              </div>
            </div>
          )}
          
          </div> {/* End Map Canvas Area */}

          {/* ── Bottom Controls (Floor Selector & Summary Cards) ── */}
          <div className="shrink-0 flex flex-col relative z-30 pointer-events-none bg-gradient-to-t from-white to-white/0">
            <FloorCarousel 
              floors={FLOORS}
              selectedFloor={selectedFloor}
              onSelectFloor={setSelectedFloor}
            />
            <AssetSummaryCards 
              systems={systems}
              equipment={equipment}
              sensors={sensors}
            />
          </div>

          </div>
        </div>
      </div>
    </div>
  );
}
