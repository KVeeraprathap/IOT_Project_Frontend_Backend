import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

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
      map.setView([selectedSite.lat, selectedSite.lng], 6, { animate: true });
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
  
  const selectedSite = sites.find(s => s.id === selectedId);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0A1A2A]">
      <MapContainer 
        center={[-10, -60]} 
        zoom={4} 
        zoomControl={false}
        className="w-full h-full"
        style={{ background: '#0A1A2A' }}
      >
        <MapController zoomCommand={zoomCommand} selectedSite={selectedSite} />
        
        {/* Google Maps Roadmap Tiles */}
        <TileLayer
          url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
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
