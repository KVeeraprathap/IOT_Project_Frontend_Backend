import { useState, useRef, useCallback, useEffect, DragEvent, MouseEvent as ReactMouseEvent } from 'react';
import { HeatmapOverlay, HeatPoint } from './06_D_05_HeatmapOverlay';
import {
  Wind,
  Flame,
  Droplets,
  Thermometer,
  Gauge,
  Zap,
} from 'lucide-react';

import { RoomSpace } from '../../types/floor';

/* ───────── Equipment rendering ───────── */
export interface PlacedEquipment {
  id: string;
  assetId?: string;
  type: string;
  name: string;
  x: number; // 0-1 normalized
  y: number;
  minThreshold?: number;
  maxThreshold?: number;
  sensorData: {
    value: number;
    unit: string;
    status: 'normal' | 'warning' | 'critical';
    history: number[];
  };
  icon?: any;
  color?: string;
}

function getEquipmentLabel(eq: PlacedEquipment): string {
  const { value, unit } = eq.sensorData;
  if (unit === 'kWh') return `${value.toLocaleString()} kWh`;
  if (unit === '°C') return `${value}°`;
  if (unit === 'm³') return `${value} m³`;
  if (unit === 'm³/h') return `${value} m³/h`;
  return `${value} ${unit}`;
}

const STATUS_DOT: Record<string, string> = {
  normal: '#22C55E',
  warning: '#F59E0B',
  critical: '#EF4444',
};

/* ───────── Main Component ───────── */
interface FloorPlan2DProps {
  equipment: PlacedEquipment[];
  onDropEquipment: (type: string, name: string, x: number, y: number, assetId?: string) => void;
  onEquipmentMove: (id: string, x: number, y: number) => void;
  heatmapEnabled: boolean;
  onSelectEquipment: (eq: PlacedEquipment | null, position?: { x: number; y: number }) => void;
  selectedEquipmentId: string | null;
  roomNames: Record<string, string>;
  onUpdateRoomName: (roomId: string, name: string) => void;
  dxfWalls?: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  zoomCommand?: { type: 'in' | 'out' | 'reset'; timestamp: number } | null;
  rooms?: RoomSpace[];
  onDeleteEquipment?: (id: string) => void;
}

export function FloorPlan2D({
  equipment,
  onDropEquipment,
  onEquipmentMove,
  heatmapEnabled,
  onSelectEquipment,
  selectedEquipmentId,
  roomNames,
  onUpdateRoomName,
  dxfWalls = [],
  zoomCommand,
  rooms = [],
  onDeleteEquipment,
}: FloorPlan2DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [containerSize, setContainerSize] = useState({ width: 800, height: 340 });

  // Zoom and Pan State
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStart = useRef({ x: 0, y: 0 });

  const measuredRef = useCallback((node: HTMLDivElement | null) => {
    if (node) {
      const ro = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) {
          setContainerSize({
            width: entry.contentRect.width,
            height: entry.contentRect.height,
          });
        }
      });
      ro.observe(node);
      (containerRef as any).current = node;
    }
  }, []);

  // Handle zoomCommand updates from parent component
  useEffect(() => {
    if (!zoomCommand) return;
    if (zoomCommand.type === 'in') {
      setScale((prev) => Math.min(3, prev + 0.15));
    } else if (zoomCommand.type === 'out') {
      setScale((prev) => Math.max(0.6, prev - 0.15));
    } else if (zoomCommand.type === 'reset') {
      setScale(1);
      setPan({ x: 0, y: 0 });
    }
  }, [zoomCommand]);

  // Drag-to-pan handlers
  const handleMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return; // Only left click
    const target = e.target as HTMLElement;
    // Don't pan if clicking an equipment node or editable room name
    if (target.closest('.group\\/room') || target.closest('[draggable="true"]') || target.closest('.cursor-pointer')) {
      return;
    }
    setIsPanning(true);
    panStart.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isPanning) return;
    setPan({
      x: e.clientX - panStart.current.x,
      y: e.clientY - panStart.current.y,
    });
  }, [isPanning]);

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
  }, []);

  useEffect(() => {
    if (isPanning) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isPanning, handleMouseMove, handleMouseUp]);

  const pixelToNorm = (px: number, py: number) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0.5, y: 0.5 };
    
    const clickX = px - rect.left;
    const clickY = py - rect.top;
    
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    
    // Reverse scale and translation centered on cx, cy
    const wx = cx + (clickX - cx - pan.x) / scale;
    const wy = cy + (clickY - cy - pan.y) / scale;
    
    return {
      x: Math.max(0, Math.min(1, wx / rect.width)),
      y: Math.max(0, Math.min(1, wy / rect.height)),
    };
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const raw = e.dataTransfer.getData('application/json');
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      const norm = pixelToNorm(e.clientX, e.clientY);
      // Pass the data.id which is the assetId
      onDropEquipment(data.type, data.name, norm.x, norm.y, data.id);
    } catch { /* ignore */ }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const heatPoints: HeatPoint[] = equipment.map((eq) => ({
    x: eq.x,
    y: eq.y,
    value: eq.sensorData.value > 100 ? (eq.sensorData.value / 200) * 100 : eq.sensorData.value,
    radius: 0.14,
    status: eq.sensorData.status,
  }));

  const vbW = containerSize.width;
  const vbH = containerSize.height;

  return (
    <div
      ref={measuredRef}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      className="relative w-full h-full overflow-hidden"
      style={{
        background: heatmapEnabled
          ? 'linear-gradient(135deg, #e0e7ff 0%, #dbeafe 100%)'
          : 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)',
      }}
    >
      {/* Zoom / Pan Wrapper */}
      <div
        onMouseDown={handleMouseDown}
        className="absolute inset-0 select-none origin-center"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`,
          transition: isPanning ? 'none' : 'transform 0.15s ease-out',
          cursor: isPanning ? 'grabbing' : 'grab',
        }}
      >
        {/* SVG Floor Plan */}
        <svg
          viewBox={`0 0 ${vbW} ${vbH}`}
          className="w-full h-full pointer-events-none"
          preserveAspectRatio="xMidYMid meet"
          style={{ position: 'absolute', inset: 0 }}
        >
          <defs>
            <filter id="fp-shadow" x="-2%" y="-2%" width="104%" height="104%">
              <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#94A3B8" floodOpacity="0.15" />
            </filter>
          </defs>

          {/* Floor Content (Rooms or DXF) */}
          {(() => {
            const hasRooms = rooms && rooms.length > 0 && (!dxfWalls || dxfWalls.length === 0);
            const hasDXF = dxfWalls && dxfWalls.length > 0;
            
            if (!hasRooms && !hasDXF) return null;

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
            } else if (hasRooms) {
              rooms.forEach((r) => {
                minX = Math.min(minX, r.x);
                maxX = Math.max(maxX, r.x + r.w);
                minY = Math.min(minY, r.y);
                maxY = Math.max(maxY, r.y + r.h);
              });
            }

            if (!isFinite(minX) || !isFinite(maxX) || !isFinite(minY) || !isFinite(maxY)) return null;

            const wWidth = Math.max(1, maxX - minX);
            const wHeight = Math.max(1, maxY - minY);

            const padding = 40;
            const targetW = Math.max(1, vbW - padding * 2);
            const targetH = Math.max(1, vbH - padding * 2);

            const renderScaleX = hasDXF ? Math.min(targetW / wWidth, targetH / wHeight) : targetW / wWidth;
            const renderScaleY = hasDXF ? Math.min(targetW / wWidth, targetH / wHeight) : targetH / wHeight;
            if (!isFinite(renderScaleX) || !isFinite(renderScaleY)) return null;

            const offsetX = (vbW - (wWidth * renderScaleX)) / 2;
            const offsetY = (vbH - (wHeight * renderScaleY)) / 2;

            return (
              <>
                {/* Background Box for Manual Rooms */}
                {hasRooms && (
                  <rect 
                    x={offsetX - padding / 2} 
                    y={offsetY - padding / 2} 
                    width={wWidth * renderScaleX + padding} 
                    height={wHeight * renderScaleY + padding} 
                    fill={heatmapEnabled ? '#E0F2FE' : '#F8FAFC'} 
                    stroke='#e5e7eb' 
                    strokeWidth={1} 
                    rx={4} ry={4} 
                    className="pointer-events-none shadow-sm" 
                  />
                )}

                {/* Render DXF Walls */}
                {hasDXF && (() => {
                  const renderWalls = dxfWalls.map(w => ({
                    x1: (w.x1 - minX) * renderScaleX + offsetX || 0,
                    y1: (w.y1 - minY) * renderScaleY + offsetY || 0,
                    x2: (w.x2 - minX) * renderScaleX + offsetX || 0,
                    y2: (w.y2 - minY) * renderScaleY + offsetY || 0,
                  }));
                  return (
                    <>
                      <g stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" opacity="0.15" style={{ filter: 'blur(2px)' }}>
                        {renderWalls.map((wall, i) => (
                          <line key={`glow-${i}`} x1={wall.x1} y1={wall.y1} x2={wall.x2} y2={wall.y2} />
                        ))}
                      </g>
                      <g stroke="#64748b" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="1.0">
                        {renderWalls.map((wall, i) => (
                          <line key={`core-${i}`} x1={wall.x1} y1={wall.y1} x2={wall.x2} y2={wall.y2} />
                        ))}
                      </g>
                    </>
                  );
                })()}

                {/* Render Manual Rooms */}
                {hasRooms && rooms.map((room) => {
                  const displayName = roomNames[room.id] || room.name;
                  const rx = (room.x - minX) * renderScaleX + offsetX;
                  const ry = (room.y - minY) * renderScaleY + offsetY;
                  const rw = room.w * renderScaleX;
                  const rh = room.h * renderScaleY;
                  return (
                    <g
                      key={room.id}
                      className="group/room cursor-pointer pointer-events-auto"
                      onClick={() => {
                        const newName = window.prompt(`Enter room name:`, displayName);
                        if (newName !== null) {
                          onUpdateRoomName(room.id, newName.trim());
                        }
                      }}
                    >
                      <rect
                        x={rx}
                        y={ry}
                        width={rw}
                        height={rh}
                        rx="3"
                        fill={heatmapEnabled ? `${room.fillColor}88` : room.fillColor}
                        stroke={heatmapEnabled ? '#93C5FD' : room.strokeColor}
                        strokeWidth="1"
                        className="transition-colors duration-200 group-hover/room:stroke-blue-400 group-hover/room:stroke-[1.5px]"
                      />
                      <text
                        x={rx + rw / 2}
                        y={ry + rh / 2 + 1}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={(room as any).textColor || (heatmapEnabled ? '#1E40AF' : '#64748B')}
                        fontSize="7.5"
                        fontWeight="600"
                        fontFamily="Inter, sans-serif"
                        className="pointer-events-none select-none transition-all duration-200"
                        style={{ opacity: displayName ? 1 : 0.25 }}
                      >
                        {displayName || '+ Add Name'}
                      </text>
                    </g>
                  );
                })}
              </>
            );
          })()}

        </svg>

        {/* Heatmap overlay */}
        {heatmapEnabled && equipment.length > 0 && (
          <HeatmapOverlay
            points={heatPoints}
            width={containerSize.width}
            height={containerSize.height}
            opacity={0.6}
          />
        )}

        {/* Placed Equipment */}
        {equipment.map((eq) => {
          const Icon = eq.icon || Thermometer;
          const color = eq.color || '#3B82F6';
          const isSelected = selectedEquipmentId === eq.id;
          const dotColor = STATUS_DOT[eq.sensorData.status] || '#22C55E';

          return (
            <div
              key={eq.id}
              className={`absolute flex flex-col items-center gap-0.5 group transition-transform duration-75 pointer-events-auto ${
                draggingId === eq.id ? 'opacity-60 scale-90' : ''
              }`}
              style={{
                left: `${eq.x * 100}%`,
                top: `${eq.y * 100}%`,
                transform: 'translate(-50%, -50%)',
                zIndex: isSelected ? 30 : 10,
                cursor: 'grab',
              }}
              draggable
              onDragStart={() => setDraggingId(eq.id)}
              onDrag={(e: any) => {
                if (draggingId === eq.id && e.clientX > 0) {
                  const norm = pixelToNorm(e.clientX, e.clientY);
                  onEquipmentMove(eq.id, norm.x, norm.y);
                }
              }}
              onDragEnd={() => setDraggingId(null)}
              onClick={(e) => {
                onSelectEquipment(isSelected ? null : eq, { x: e.clientX, y: e.clientY });
              }}
            >
              {/* Value label */}
              <div
                className="px-1.5 py-0.5 rounded text-[7px] font-bold text-white shadow-sm whitespace-nowrap"
                style={{ backgroundColor: color + 'CC' }}
              >
                {getEquipmentLabel(eq)}
              </div>

              {/* Hardware module base */}
              <div
                className="w-8 h-8 rounded-lg shadow-md border-2 border-white flex items-center justify-center relative transition-transform"
                style={{
                  backgroundColor: color,
                  boxShadow: isSelected ? `0 0 0 3px ${color}40, 0 4px 6px -1px rgb(0 0 0 / 0.1)` : undefined,
                  transform: isSelected ? 'scale(1.15)' : 'scale(1)',
                }}
              >
                {/* Active Indicator LED */}
                <div
                  className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full border-2 border-white"
                  style={{ backgroundColor: dotColor }}
                />
                <Icon className="text-white w-4 h-4" strokeWidth={2.5} />
              </div>

              {/* Name label */}
              <div className="bg-white/90 backdrop-blur-sm px-1.5 py-0.5 rounded shadow-sm border border-slate-200 mt-0.5">
                <span className="text-[7px] font-bold text-slate-700 block whitespace-nowrap text-center">
                  {eq.name}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Empty state */}
      {equipment.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center z-20 pointer-events-none">
          <div className="text-center bg-white/50 backdrop-blur-md rounded-2xl px-8 py-5 shadow-lg border border-white/40">
            <div className="w-12 h-12 mx-auto mb-2 rounded-xl bg-blue-50/80 flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M12 5v14M5 12h14" strokeLinecap="round" />
              </svg>
            </div>
            <p className="text-xs font-bold text-slate-400">Drag system onto the floor plan</p>
            <p className="text-[9px] text-slate-300 mt-0.5">
              Drag systems from the panel below onto the floor plan
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
