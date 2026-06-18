import { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Play } from 'lucide-react';

// The sites prop will provide dynamic points from the dashboard

function createCustomIcon(point: any, isHovered: boolean) {
  return L.divIcon({
    className: 'custom-map-icon',
    html: `
      <div class="relative flex items-center justify-center -translate-x-1/2 -translate-y-1/2 cursor-pointer group" style="width: 20px; height: 20px;">
        <div class="absolute inset-0 rounded-full opacity-40 animate-ping" style="background-color: ${point.color}"></div>
        <div class="w-5 h-5 rounded-full border-2 border-white/80 shadow-lg flex items-center justify-center z-10" style="background-color: ${point.color}40">
          <div class="w-2.5 h-2.5 rounded-full shadow-inner" style="background-color: ${point.color}"></div>
        </div>
        <div class="absolute left-6 transition-all duration-300 opacity-90 group-hover:opacity-100 group-hover:translate-x-1" style="z-index: 50;">
          <span class="text-white font-semibold text-[11px] tracking-wide drop-shadow-md bg-black/40 px-1.5 py-0.5 rounded backdrop-blur-sm whitespace-nowrap">
            ${point.name}
          </span>
        </div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
}

function MapController({ 
  zoomCommand, 
  selectedSite 
}: { 
  zoomCommand?: { type: string; timestamp: number } | null;
  selectedSite?: any;
}) {
  const map = useMap();
  useEffect(() => {
    if (!zoomCommand) return;
    if (zoomCommand.type === 'in') map.zoomIn();
    if (zoomCommand.type === 'out') map.zoomOut();
    if (zoomCommand.type === 'reset') map.setView([-10, -60], 4);
  }, [zoomCommand, map]);

  useEffect(() => {
    if (selectedSite && selectedSite.lat !== undefined && selectedSite.lng !== undefined) {
      map.setView([selectedSite.lat, selectedSite.lng], 20, { animate: true });
    }
  }, [selectedSite, map]);

  return null;
}

export function Site2DView({ 
  zoomCommand, 
  sites = [],
  selectedId,
  onSelect
}: { 
  zoomCommand?: { type: 'in' | 'out' | 'reset', timestamp: number } | null, 
  sites?: any[],
  selectedId?: string | null,
  onSelect?: (id: string) => void
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  
  const selectedSite = useMemo(() => {
    return sites.find(s => s.id === selectedId);
  }, [sites, selectedId]);

  // Dynamic values for callout tooltip based on status
  const riskScore = selectedSite ? (selectedSite.status === 'critical' ? '85%' : selectedSite.status === 'warning' ? '68%' : '24%') : '';
  const alertsCount = selectedSite ? (selectedSite.status === 'critical' ? '7' : selectedSite.status === 'warning' ? '1' : '0') : '';
  const prediction = selectedSite ? (selectedSite.status === 'critical' ? '14h 30m' : selectedSite.status === 'warning' ? '48h' : 'Optimal') : '';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0A1A2A] rounded-2xl">
      <MapContainer 
        center={[-10, -60]} 
        zoom={4} 
        zoomControl={false}
        className="w-full h-full"
        style={{ background: '#0A1A2A' }}
      >
        <MapController zoomCommand={zoomCommand} selectedSite={selectedSite} />
        
        {/* Google Maps Hybrid Satellite Tiles (satellite imagery + labels/roads) */}
        <TileLayer
          url="https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"
          attribution="&copy; Google Maps"
        />

        {sites.filter(s => s.lat !== undefined && s.lng !== undefined).map((point) => (
          <Marker
            key={point.id}
            position={[point.lat, point.lng]}
            icon={createCustomIcon(point, hoveredId === point.id || selectedId === point.id)}
            eventHandlers={{
              mouseover: () => setHoveredId(point.id),
              mouseout: () => setHoveredId(null),
              click: () => onSelect && onSelect(point.id),
            }}
          />
        ))}
      </MapContainer>

      {/* Floating Callout Tooltip Bubble - displayed directly above the centered selected site marker */}
      {selectedSite && (
        <div className="absolute z-[1000] top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-[110%] pointer-events-auto bg-white/95 border border-slate-100 rounded-[20px] shadow-2xl p-4 w-[250px] transition-all duration-300 flex flex-col gap-2.5 select-none">
          {/* Header Pill */}
          <div className="bg-[#B91C1C] text-white px-3 py-1.5 rounded-[10px] font-black text-xs flex items-center justify-between gap-2 shadow-sm">
            <span className="truncate">{selectedSite.name}</span>
            <div className="flex items-center gap-0.5 opacity-90 shrink-0">
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-ping" />
              <Play className="w-3.5 h-3.5 fill-white text-white ml-1 animate-pulse" />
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
      )}

      {/* Vignette */}
      <div
        className="absolute inset-0 pointer-events-none z-[1000]"
        style={{
          background: 'radial-gradient(circle at center, transparent 30%, rgba(10,26,42,0.6) 100%)',
        }}
      />
    </div>
  );
}
