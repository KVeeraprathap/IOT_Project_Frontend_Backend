import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Minus, Upload, Globe, FileText, CheckCircle2,
  ChevronRight, LayoutGrid, Check, Pencil, MapPin,
  Building2, Info, Flame, Thermometer, Droplets, Trash2,
  Sparkles, Lock, Navigation, FileText as FormIcon,
  Users, Monitor, Database, Zap, Undo2, Redo2, RotateCcw, Maximize2,
  DoorOpen, AlertTriangle
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import DxfParser from 'dxf-parser';
import { Button } from '../06_B_common';

// Fix leaflet default icon issue with bundlers
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

type LocationMode = 'map' | 'manual';

interface MapClickHandlerProps {
  onLocationSelect: (lat: number, lng: number) => void;
}

function MapClickHandler({ onLocationSelect }: MapClickHandlerProps) {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

interface MapFlyToProps {
  lat: number | null;
  lng: number | null;
}

function MapFlyTo({ lat, lng }: MapFlyToProps) {
  const map = useMapEvents({});
  const prevRef = useRef<{ lat: number | null; lng: number | null }>({ lat: null, lng: null });
  useEffect(() => {
    if (
      lat !== null &&
      lng !== null &&
      (lat !== prevRef.current.lat || lng !== prevRef.current.lng)
    ) {
      map.flyTo([lat, lng], map.getZoom(), { animate: true, duration: 0.6 });
      prevRef.current = { lat, lng };
    }
  }, [lat, lng, map]);
  return null;
}

import { SensorInfo, WallInfo, RoomSpace, FloorPlan, BuildingInfo } from '../../types/floor';

interface AddSiteWizardProps {
  onCancel: () => void;
  onComplete: (siteData: { name: string, lat: string, lng: string, category: string, buildingData: BuildingInfo[] }) => void;
}

type Section = 'info' | 'location' | 'building';

const getSpaceColors = (type: string) => {
  switch (type) {
    case 'Electrical Room':
      return { fillColor: '#FEF3C7', strokeColor: '#F59E0B' };
    case 'Meeting Room':
      return { fillColor: '#E0F2FE', strokeColor: '#0EA5E9' };
    case 'Workstation':
      return { fillColor: '#D1FAE5', strokeColor: '#10B981' };
    case 'Server Room':
      return { fillColor: '#FFE4E6', strokeColor: '#F43F5E' };
    case 'Corridor':
      return { fillColor: '#F8FAFC', strokeColor: '#CBD5E1' };
    default:
      return { fillColor: '#E0E7FF', strokeColor: '#6366F1' };
  }
};

const getFloorNames = (count: number) => {
  const list = ['Basement 1'];
  if (count >= 1) list.push('Ground Floor');
  if (count >= 2) list.push('First Floor');
  if (count >= 3) list.push('Second Floor');
  if (count >= 4) list.push('Third Floor');
  for (let i = 5; i <= count; i++) {
    list.push(`${i - 1}th Floor`);
  }
  return list;
};

const initFloorPlans = (count: number): { [floorName: string]: FloorPlan } => {
  const plans: { [floorName: string]: FloorPlan } = {
    'Basement 1': {
      completed: true,
      sensors: [
        { id: 1, type: 'temp', x: 120, y: 80 },
        { id: 2, type: 'fire', x: 260, y: 110 }
      ],
      walls: [
        { id: 101, x1: 20, y1: 20, x2: 380, y2: 20 },
        { id: 102, x1: 20, y1: 200, x2: 380, y2: 200 },
        { id: 103, x1: 20, y1: 20, x2: 20, y2: 200 },
        { id: 104, x1: 380, y1: 20, x2: 380, y2: 200 }
      ]
    }
  };
  const names = getFloorNames(count);
  names.forEach(name => {
    if (name !== 'Basement 1') {
      plans[name] = { completed: false, sensors: [], walls: [] };
    }
  });
  return plans;
};

const generateRoomsForSpaces = (count: number): RoomSpace[] => {
  const rooms: RoomSpace[] = [];
  
  // Pre-defined positions and sizes for up to 6 standard rooms + 1 corridor room
  const layout = [
    { id: 'space_1', x: 155, y: 220, w: 250, h: 130 },
    { id: 'space_2', x: 50, y: 50, w: 140, h: 120 },
    { id: 'space_3', x: 200, y: 50, w: 160, h: 120 },
    { id: 'space_4', x: 465, y: 220, w: 100, h: 130 },
    { id: 'space_5', x: 50, y: 220, w: 95, h: 130 },
    { id: 'space_6', x: 370, y: 50, w: 195, h: 120 }
  ];

  for (let i = 0; i < count; i++) {
    if (i < layout.length) {
      rooms.push({
        id: layout[i].id,
        name: '',
        type: '',
        subclass: '',
        x: layout[i].x,
        y: layout[i].y,
        w: layout[i].w,
        h: layout[i].h,
        fillColor: '#F1F5F9', // Neutral gray
        strokeColor: '#94A3B8', // Neutral outline
        area: 0,
        capacity: 0,
        height: 0,
        department: '',
        energyCategory: '' as any,
        criticalZone: false,
        doorPosition: 'bottom' as const
      });
    }
  }

  // If selection count is 6, add the horizontal corridor space as an unconfigured space
  if (count >= 6) {
    rooms.push({
      id: 'space_corridor',
      name: '',
      type: '',
      subclass: '',
      x: 50,
      y: 180,
      w: 515,
      h: 30,
      fillColor: '#F1F5F9',
      strokeColor: '#94A3B8',
      area: 0,
      capacity: 0,
      height: 0,
      department: '',
      energyCategory: '' as any,
      criticalZone: false,
      doorPosition: 'left' as const,
      isCorridor: true
    });
  }

  return rooms;
};

export function AddSiteWizard({ onCancel, onComplete }: AddSiteWizardProps) {
  const [activeSection, setActiveSection] = useState<Section>('info');
  const [completedSections, setCompletedSections] = useState<Set<Section>>(new Set());

  // Site Info
  const [siteName, setSiteName] = useState('TNP1-Chennai Site');
  const [orgName, setOrgName] = useState('CSIPL - Chennai');
  const [category, setCategory] = useState('Corporate Campus');
  const [industry, setIndustry] = useState('Technology');
  const [financialStatus, setFinancialStatus] = useState('Active');
  const [emissionFactor, setEmissionFactor] = useState('0.85');
  const [logoName, setLogoName] = useState<string | null>(null);

  // Location
  const [locationMode, setLocationMode] = useState<LocationMode>('map');
  const [stateName, setStateName] = useState('');
  const [cityName, setCityName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [address, setAddress] = useState('');
  const [latNum, setLatNum] = useState<number | null>(null);
  const [lngNum, setLngNum] = useState<number | null>(null);
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [country, setCountry] = useState('');
  const [timeZone, setTimeZone] = useState('IST (UTC+5:30)');
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [geocodeFlash, setGeoCodeFlash] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [geocodeSuccess, setGeocodeSuccess] = useState(false);
  const [showLocationDetails, setShowLocationDetails] = useState(false);
  const [locationSearch, setLocationSearch] = useState('');
  const [lastEdited, setLastEdited] = useState<'search' | 'manual'>('search');
  // Flag to prevent useEffect re-trigger when locationSearch is updated programmatically
  const programmaticSearchUpdate = useRef(false);

  // Get user's current location on mount
  useEffect(() => {
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const newLat = position.coords.latitude;
          const newLng = position.coords.longitude;
          setLatNum((prev) => {
            if (prev === null) {
              setLngNum(newLng);
              setLat(`${Math.abs(newLat).toFixed(4)}° ${newLat >= 0 ? 'N' : 'S'}`);
              setLng(`${Math.abs(newLng).toFixed(4)}° ${newLng >= 0 ? 'E' : 'W'}`);
              return newLat;
            }
            return prev;
          });
        },
        (error) => {
          console.warn("Geolocation not available or denied:", error);
        }
      );
    }
  }, []);

  // Shared reverse geocode function
  const reverseGeocode = useCallback(async (newLat: number, newLng: number) => {
    setIsGeocoding(true);
    setGeocodeSuccess(false);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${newLat}&lon=${newLng}&addressdetails=1`,
        { headers: { 'Accept-Language': 'en' } }
      );
      if (res.ok) {
        const data = await res.json();
        const addr = data.address || {};
        if (data.display_name) {
          setAddress(data.display_name);
          setLocationSearch(data.display_name);
        }
        if (addr.city || addr.town || addr.village || addr.suburb)
          setCityName(addr.city || addr.town || addr.village || addr.suburb);
        if (addr.state) setStateName(addr.state);
        if (addr.postcode) setPostalCode(addr.postcode);
        if (addr.country) setCountry(addr.country);
        // Flash all fields to show they were auto-filled
        setGeoCodeFlash(true);
        setGeocodeSuccess(true);
        setTimeout(() => {
          setGeoCodeFlash(false);
          setGeocodeSuccess(false);
        }, 1800);
      }
    } catch (_) {
      // silently fail — user can fill manually
    } finally {
      setIsGeocoding(false);
    }
  }, []);

  const handleMapLocationSelect = useCallback(async (newLat: number, newLng: number) => {
    setLatNum(newLat);
    setLngNum(newLng);
    setLat(`${Math.abs(newLat).toFixed(4)}° ${newLat >= 0 ? 'N' : 'S'}`);
    setLng(`${Math.abs(newLng).toFixed(4)}° ${newLng >= 0 ? 'E' : 'W'}`);
    await reverseGeocode(newLat, newLng);
  }, [reverseGeocode]);

  // Debounced reverse geocode for manual lat/lng entry
  const handleManualLatChange = useCallback((val: string) => {
    setLat(val);
    const parsed = parseFloat(val);
    if (!isNaN(parsed) && parsed >= -90 && parsed <= 90) {
      setLatNum(parsed);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        setLngNum((prevLng) => {
          if (prevLng !== null) reverseGeocode(parsed, prevLng);
          return prevLng;
        });
      }, 800);
    }
  }, [reverseGeocode]);

  const handleManualLngChange = useCallback((val: string) => {
    setLng(val);
    const parsed = parseFloat(val);
    if (!isNaN(parsed) && parsed >= -180 && parsed <= 180) {
      setLngNum(parsed);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        setLatNum((prevLat) => {
          if (prevLat !== null) reverseGeocode(prevLat, parsed);
          return prevLat;
        });
      }, 800);
    }
  }, [reverseGeocode]);

  // Forward geocode for manual mode
  const forwardGeocode = useCallback(async () => {
    if (locationMode !== 'manual') return;
    
    let url: string;
    if (lastEdited === 'search') {
      if (!locationSearch) return;
      url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(locationSearch)}&addressdetails=1`;
    } else {
      // Use free-text search instead of structured search for better partial matches/fallback
      if (!cityName || !stateName || !country || !postalCode) return;
      const queryStr = [cityName, stateName, country, postalCode].filter(Boolean).join(', ');
      url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(queryStr)}&addressdetails=1`;
    }

    setIsGeocoding(true);
    try {
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        if (data && data.length > 0) {
          const firstResult = data[0];
          const newLat = parseFloat(firstResult.lat);
          const newLng = parseFloat(firstResult.lon);
          setLatNum(newLat);
          setLngNum(newLng);
          setLat(`${Math.abs(newLat).toFixed(4)}° ${newLat >= 0 ? 'N' : 'S'}`);
          setLng(`${Math.abs(newLng).toFixed(4)}° ${newLng >= 0 ? 'E' : 'W'}`);
          
          // Backfill missing fields from addressdetails
          const addr = firstResult.address || {};
          
          if (lastEdited === 'search') {
            if (firstResult.display_name) {
              setAddress(firstResult.display_name);
              // Mark as programmatic so useEffect doesn't re-fire
              programmaticSearchUpdate.current = true;
              setLocationSearch(firstResult.display_name);
            }
            if (addr.city || addr.town || addr.village || addr.suburb) {
              setCityName(addr.city || addr.town || addr.village || addr.suburb);
            }
            if (addr.state) setStateName(addr.state);
            if (addr.postcode) setPostalCode(addr.postcode);
            if (addr.country) setCountry(addr.country);
          } else {
            // Manual mode: Backfill only empty fields — never overwrite what the user typed
            const newCity = cityName || addr.city || addr.town || addr.village || addr.suburb || '';
            const newState = stateName || addr.state || '';
            const newCountry = country || addr.country || '';
            const newPostalCode = postalCode || addr.postcode || '';
            
            if (!cityName && (addr.city || addr.town || addr.village || addr.suburb)) {
              setCityName(addr.city || addr.town || addr.village || addr.suburb);
            }
            if (!stateName && addr.state) setStateName(addr.state);
            if (!country && addr.country) setCountry(addr.country);
            if (!postalCode && addr.postcode) setPostalCode(addr.postcode);
            
            // Update the top search box — always include postal code
            // Mark as programmatic so useEffect doesn't re-fire
            programmaticSearchUpdate.current = true;
            setLocationSearch([newCity, newState, newCountry, newPostalCode].filter(Boolean).join(', '));
            
            // Only overwrite address if they left it completely empty
            if (!address && firstResult.display_name) {
              setAddress(firstResult.display_name);
            }
          }

          setGeoCodeFlash(true);
          setTimeout(() => setGeoCodeFlash(false), 1800);
        } else {
          // If no results found, still update the locationSearch box to reflect manual entry
          if (lastEdited === 'manual') {
            const newCity = cityName || '';
            const newState = stateName || '';
            const newCountry = country || '';
            const newPostalCode = postalCode || '';
            
            programmaticSearchUpdate.current = true;
            setLocationSearch([newCity, newState, newCountry, newPostalCode].filter(Boolean).join(', '));
          }
        }
      } else {
        // Handle non-ok response
        if (lastEdited === 'manual') {
          const newCity = cityName || '';
          const newState = stateName || '';
          const newCountry = country || '';
          const newPostalCode = postalCode || '';
          
          programmaticSearchUpdate.current = true;
          setLocationSearch([newCity, newState, newCountry, newPostalCode].filter(Boolean).join(', '));
        }
      }
    } catch (_) {
      // silently fail, but still update search box
      if (lastEdited === 'manual') {
        const newCity = cityName || '';
        const newState = stateName || '';
        const newCountry = country || '';
        const newPostalCode = postalCode || '';
        
        programmaticSearchUpdate.current = true;
        setLocationSearch([newCity, newState, newCountry, newPostalCode].filter(Boolean).join(', '));
      }
    } finally {
      setIsGeocoding(false);
    }
  }, [locationSearch, address, cityName, stateName, postalCode, country, locationMode, lastEdited]);

  useEffect(() => {
    if (locationMode === 'manual') {
      // Skip if locationSearch was updated programmatically (from forwardGeocode backfill)
      if (programmaticSearchUpdate.current) {
        programmaticSearchUpdate.current = false;
        return;
      }
      const timer = setTimeout(() => {
        forwardGeocode();
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [locationSearch, cityName, stateName, postalCode, country, locationMode, lastEdited, forwardGeocode]);

  // Flash class applied to auto-filled inputs
  const flashCls = geocodeFlash
    ? 'ring-2 ring-emerald-400 ring-offset-1 border-emerald-400 bg-emerald-50/40 transition-all duration-300'
    : '';

  // Buildings
  const [buildingCount, setBuildingCount] = useState(3);
  const [activeBuildingTab, setActiveBuildingTab] = useState(0);
  const [buildingData, setBuildingData] = useState<Array<BuildingInfo>>([
    { name: 'Building A', floors: 12, file: null, showFloorList: false, floorPlans: initFloorPlans(12) },
    { name: 'Building B', floors: 8, file: null, showFloorList: false, floorPlans: initFloorPlans(8) },
    { name: 'Building C', floors: 5, file: null, showFloorList: false, floorPlans: initFloorPlans(5) },
  ]);

  // Floor Plan Designer state
  const [activeDesignerFloor, setActiveDesignerFloor] = useState<{ buildingIdx: number; floorName: string } | null>(null);
  const [canvasSensors, setCanvasSensors] = useState<SensorInfo[]>([]);
  const [canvasWalls, setCanvasWalls] = useState<WallInfo[]>([]);
  const [activePlacementTool, setActivePlacementTool] = useState<'temp' | 'humidity' | 'fire' | 'wall' | null>(null);
  const [wallStart, setWallStart] = useState<{ x: number; y: number } | null>(null);
  
  // Custom Space Designer Grid and Room state variables
  const [gridRows, setGridRows] = useState(5);
  const [gridCols, setGridCols] = useState(10);
  const [selectedBoxes, setSelectedBoxes] = useState<Set<number>>(new Set());
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [designerScale, setDesignerScale] = useState(1);
  const [canvasRooms, setCanvasRooms] = useState<RoomSpace[]>([]);
  const [isFloorPlanStarted, setIsFloorPlanStarted] = useState(false);
  const [activeToolbarTool, setActiveToolbarTool] = useState<string>('select');
  const [draggingRoomId, setDraggingRoomId] = useState<string | null>(null);
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const [spaceTypes, setSpaceTypes] = useState<string[]>([
    'Electrical Room',
    'Meeting Room',
    'Workstation',
    'Server Room',
    'Corridor',
    'Office'
  ]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeToolbarTool === 'draw_room') {
      const rect = e.currentTarget.getBoundingClientRect();
      const clickX = (e.clientX - rect.left) / designerScale;
      const clickY = (e.clientY - rect.top) / designerScale;
      
      const canvasW = rect.width / designerScale;
      const canvasH = rect.height / designerScale;
      const w = 125;
      const h = 100;
      const x = Math.min(Math.max(0, clickX - w / 2), canvasW - w);
      const y = Math.min(Math.max(0, clickY - h / 2), canvasH - h);
      
      const newRoomId = `space_${Date.now()}`;
      const newRoom: RoomSpace = {
        id: newRoomId,
        name: '',
        type: '',
        subclass: '',
        x,
        y,
        w,
        h,
        fillColor: '#F1F5F9',
        strokeColor: '#94A3B8',
        area: 0,
        capacity: 0,
        height: 0,
        department: '',
        energyCategory: '' as any,
        criticalZone: false,
        doorPosition: 'bottom'
      };
      
      setCanvasRooms(prev => [...prev, newRoom]);
      setSelectedRoomId(newRoomId);
      setActiveToolbarTool('select');
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (draggingRoomId) {
      const rect = e.currentTarget.getBoundingClientRect();
      const rawX = (e.clientX - rect.left - dragOffsetRef.current.x) / designerScale;
      const rawY = (e.clientY - rect.top - dragOffsetRef.current.y) / designerScale;
      
      const targetRoom = canvasRooms.find(r => r.id === draggingRoomId);
      if (targetRoom) {
        const x = Math.min(Math.max(0, rawX), 620 - targetRoom.w);
        const y = Math.min(Math.max(0, rawY), 400 - targetRoom.h);
        setCanvasRooms(prev => prev.map(r => r.id === draggingRoomId ? { ...r, x, y } : r));
      }
    }
  };

  const handleCanvasMouseUp = () => {
    setDraggingRoomId(null);
  };

  const handleCanvasMouseLeave = () => {
    setDraggingRoomId(null);
  };

  const handleIncrementBuildings = () => {
    setBuildingCount((prev) => {
      setBuildingData((prevData) => [
        ...prevData,
        {
          name: `Building ${String.fromCharCode(65 + prevData.length)}`,
          floors: 5,
          file: null,
          showFloorList: false,
          floorPlans: initFloorPlans(5)
        },
      ]);
      return prev + 1;
    });
  };

  const handleDecrementBuildings = () => {
    if (buildingCount <= 1) return;
    setBuildingCount((prev) => {
      setBuildingData((prevData) => prevData.slice(0, -1));
      setActiveBuildingTab((t) => Math.min(t, prev - 2));
      return prev - 1;
    });
  };

  const handleUploadFile = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const result = evt.target?.result as string;
      if (!result) return;
      try {
        const parser = new DxfParser();
        const dxf = parser.parseSync(result);

        const newWalls: WallInfo[] = [];
        let idCounter = Date.now();
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;

        const addWall = (x1: number, y1: number, x2: number, y2: number) => {
          minX = Math.min(minX, x1, x2);
          minY = Math.min(minY, y1, y2);
          maxX = Math.max(maxX, x1, x2);
          maxY = Math.max(maxY, y1, y2);
          newWalls.push({ id: idCounter++, x1, y1, x2, y2 });
        };

        if (dxf && dxf.entities) {
          dxf.entities.forEach((ent: any) => {
            if (ent.type === 'LINE') {
              addWall(ent.vertices[0].x, ent.vertices[0].y, ent.vertices[1].x, ent.vertices[1].y);
            } else if (ent.type === 'LWPOLYLINE' || ent.type === 'POLYLINE') {
              const verts = ent.vertices;
              for (let i = 0; i < verts.length - 1; i++) {
                addWall(verts[i].x, verts[i].y, verts[i+1].x, verts[i+1].y);
              }
              if (ent.shape === true || ent.closed === true) {
                addWall(verts[verts.length - 1].x, verts[verts.length - 1].y, verts[0].x, verts[0].y);
              }
            }
          });
        }

        let normalizedWalls: WallInfo[] = [];
        if (newWalls.length > 0) {
          // Assuming the canvas coordinate space roughly maxes around 380x160 for drawing area
          const canvasWidth = 360;
          const canvasHeight = 140;
          const padding = 20;

          const width = (maxX - minX) || 1;
          const height = (maxY - minY) || 1;
          const scaleX = (canvasWidth - padding * 2) / width;
          const scaleY = (canvasHeight - padding * 2) / height;
          const scale = Math.min(scaleX, scaleY);

          const offsetX = (canvasWidth - (width * scale)) / 2 + padding;
          const offsetY = (canvasHeight - (height * scale)) / 2 + padding;

          normalizedWalls = newWalls.map((w) => ({
            id: w.id,
            x1: (w.x1 - minX) * scale + offsetX,
            // DXF uses Y-up, SVG uses Y-down, so invert Y
            y1: canvasHeight - ((w.y1 - minY) * scale) + offsetY - padding,
            x2: (w.x2 - minX) * scale + offsetX,
            y2: canvasHeight - ((w.y2 - minY) * scale) + offsetY - padding,
          }));
        }

        setBuildingData((prev) => {
          const updated = [...prev];
          const building = updated[index];
          const newPlans = { ...building.floorPlans };

          // Apply parsed walls to all floors of the building
          Object.keys(newPlans).forEach((floorName) => {
            newPlans[floorName] = {
              ...newPlans[floorName],
              walls: normalizedWalls.length > 0 ? normalizedWalls : newPlans[floorName].walls,
            };
          });

          updated[index] = {
            ...building,
            file: file.name,
            showFloorList: false,
            floorPlans: newPlans,
          };
          return updated;
        });
      } catch (err) {
        console.error("DXF Parse Error:", err);
        setBuildingData((prev) => {
          const updated = [...prev];
          updated[index] = {
            ...updated[index],
            file: file.name,
            showFloorList: false,
          };
          return updated;
        });
      }
    };
    reader.readAsText(file);
  };

  const handleEditFloor = (buildingIdx: number, name: string) => {
    const plans = buildingData[buildingIdx].floorPlans || {};
    const plan = plans[name] || { completed: false, sensors: [], walls: [] };
    setCanvasSensors(plan.sensors || []);
    setCanvasWalls(plan.walls || []);
    setCanvasRooms(plan.rooms || []);
    setSelectedRoomId(null);
    setDesignerScale(1);
    setActivePlacementTool(null);
    setWallStart(null);
    setSelectedBoxes(new Set());
    setIsFloorPlanStarted(plan.rooms && plan.rooms.length > 0 || plan.completed);
    setActiveDesignerFloor({ buildingIdx, floorName: name });
  };

  const handleAutoGenerateLayout = () => {
    const walls: WallInfo[] = [
      { id: 1, x1: 20, y1: 20, x2: 380, y2: 20 },
      { id: 2, x1: 20, y1: 200, x2: 380, y2: 200 },
      { id: 3, x1: 20, y1: 20, x2: 20, y2: 200 },
      { id: 4, x1: 380, y1: 20, x2: 380, y2: 200 },
      { id: 5, x1: 140, y1: 20, x2: 140, y2: 200 },
      { id: 6, x1: 260, y1: 20, x2: 260, y2: 200 },
    ];
    const sensors: SensorInfo[] = [
      { id: 1, type: 'temp', x: 80, y: 70 },
      { id: 2, type: 'humidity', x: 200, y: 110 },
      { id: 3, type: 'fire', x: 320, y: 80 },
      { id: 4, type: 'temp', x: 320, y: 150 },
    ];
    setCanvasWalls(walls);
    setCanvasSensors(sensors);
    setWallStart(null);
  };

  const handleClearCanvas = () => {
    setCanvasSensors([]);
    setCanvasWalls([]);
    setWallStart(null);
  };

  const handleSensorCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!activePlacementTool) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(e.clientX - rect.left);
    const y = Math.round(e.clientY - rect.top);

    if (activePlacementTool === 'wall') {
      if (!wallStart) {
        setWallStart({ x, y });
      } else {
        const newWall: WallInfo = {
          id: Date.now(),
          x1: wallStart.x,
          y1: wallStart.y,
          x2: x,
          y2: y
        };
        setCanvasWalls((prev) => [...prev, newWall]);
        setWallStart(null);
      }
    } else {
      const newSensor: SensorInfo = {
        id: Date.now(),
        type: activePlacementTool,
        x,
        y
      };
      setCanvasSensors((prev) => [...prev, newSensor]);
    }
  };

  const handleSaveFloorPlan = (publish: boolean = true) => {
    if (!activeDesignerFloor) return;
    const { buildingIdx, floorName } = activeDesignerFloor;

    setBuildingData((prev) => {
      const u = [...prev];
      const plans = { ...(u[buildingIdx].floorPlans || {}) };
      plans[floorName] = {
        completed: publish,
        sensors: canvasSensors,
        walls: canvasWalls,
        rooms: canvasRooms,
      };
      u[buildingIdx] = {
        ...u[buildingIdx],
        floorPlans: plans
      };
      return u;
    });

    // Reset canvas state for next floor
    setCanvasRooms([]);
    setCanvasSensors([]);
    setCanvasWalls([]);
    setSelectedRoomId(null);
    setSelectedBoxes(new Set());
    setIsFloorPlanStarted(false);
    setActiveDesignerFloor(null);
  };

  // Canvas reference for dynamic sizing
  const canvasRef = useRef<HTMLDivElement>(null);

  const computeRoomLayoutWithCorridor = (count: number, canvasW: number, canvasH: number) => {
    // Dynamically compute columns and room sizes to fill full canvas
    // Insert a corridor row between EVERY row of spaces
    const gap = 6;
    let cols: number;
    if (count <= 1) cols = 1;
    else if (count <= 4) cols = 2;
    else if (count <= 9) cols = 3;
    else cols = Math.min(Math.ceil(Math.sqrt(count)), 5);
    const rows = Math.ceil(count / cols);
    const needsCorridor = rows > 1;
    const corridorH = needsCorridor ? 40 : 0;
    const numCorridors = needsCorridor ? rows - 1 : 0;
    const totalGaps = rows + 1 + numCorridors;
    const roomW = Math.floor((canvasW - gap * (cols + 1)) / cols);
    const roomH = Math.floor((canvasH - gap * totalGaps - numCorridors * corridorH) / rows);
    return { cols, rows, roomW, roomH, gap, needsCorridor, corridorH };
  };

  const handleCreateRoomsLayout = () => {
    const count = selectedBoxes.size;
    if (count === 0) return;

    // Get actual canvas dimensions or use defaults
    const canvasW = canvasRef.current?.clientWidth || 800;
    const canvasH = canvasRef.current?.clientHeight || 500;
    const { cols, rows, roomW, roomH, gap, needsCorridor, corridorH } = computeRoomLayoutWithCorridor(count, canvasW, canvasH);

    const newRooms: RoomSpace[] = [];

    // Place rooms row by row, with corridor between every row
    for (let i = 0; i < count; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      
      const corridorOffset = needsCorridor ? row * (corridorH + gap) : 0;
      const doorPos: RoomSpace['doorPosition'] = needsCorridor
        ? (row === 0 ? 'bottom' : 'top')
        : 'bottom';

      newRooms.push({
        id: `space_${Date.now()}_${i}`,
        name: '',
        type: '',
        subclass: '',
        x: gap + col * (roomW + gap),
        y: gap + row * (roomH + gap) + corridorOffset,
        w: roomW,
        h: roomH,
        fillColor: '#F1F5F9',
        strokeColor: '#94A3B8',
        area: 0,
        capacity: 0,
        height: 0,
        department: '',
        energyCategory: '' as any,
        criticalZone: false,
        doorPosition: doorPos
      });
    }

    // Insert corridor spaces between rows if needed
    if (needsCorridor) {
      for (let r = 0; r < rows - 1; r++) {
        const corridorY = gap + r * (roomH + gap) + r * (corridorH + gap) + roomH + gap;
        newRooms.push({
          id: `corridor_${Date.now()}_${r}`,
          name: 'Corridor',
          type: 'Corridor',
          subclass: '',
          x: gap,
          y: corridorY,
          w: canvasW - gap * 2,
          h: corridorH,
          fillColor: '#F8FAFC',
          strokeColor: '#CBD5E1',
          area: 0,
          capacity: 0,
          height: 0,
          department: '',
          energyCategory: '' as any,
          criticalZone: false,
          doorPosition: 'left',
          isCorridor: true
        });
      }
    }

    setCanvasRooms(newRooms);
    setSelectedRoomId(null);
    setIsFloorPlanStarted(true);
  };

  const handleAutoArrangeRooms = () => {
    // Filter out corridors for re-layout, they will be re-generated
    const nonCorridorRooms = canvasRooms.filter(r => !r.isCorridor);
    const count = nonCorridorRooms.length;
    if (count === 0) return;
    const canvasW = canvasRef.current?.clientWidth || 800;
    const canvasH = canvasRef.current?.clientHeight || 500;
    const { cols, rows, roomW, roomH, gap, needsCorridor, corridorH } = computeRoomLayoutWithCorridor(count, canvasW, canvasH);

    const updated = nonCorridorRooms.map((room, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const corridorOffset = needsCorridor ? row * (corridorH + gap) : 0;
      const doorPos: RoomSpace['doorPosition'] = needsCorridor
        ? (row === 0 ? 'bottom' : 'top')
        : room.doorPosition || 'bottom';
      return {
        ...room,
        x: gap + col * (roomW + gap),
        y: gap + row * (roomH + gap) + corridorOffset,
        w: roomW,
        h: roomH,
        doorPosition: doorPos
      };
    });

    // Re-add corridors
    if (needsCorridor) {
      for (let r = 0; r < rows - 1; r++) {
        const corridorY = gap + r * (roomH + gap) + r * (corridorH + gap) + roomH + gap;
        updated.push({
          id: `corridor_${Date.now()}_${r}`,
          name: 'Corridor',
          type: 'Corridor',
          subclass: '',
          x: gap,
          y: corridorY,
          w: canvasW - gap * 2,
          h: corridorH,
          fillColor: '#F8FAFC',
          strokeColor: '#CBD5E1',
          area: 0,
          capacity: 0,
          height: 0,
          department: '',
          energyCategory: '' as any,
          criticalZone: false,
          doorPosition: 'left' as const,
          isCorridor: true
        });
      }
    }

    setCanvasRooms(updated);
  };

  const markComplete = (section: Section) => {
    setCompletedSections((prev) => new Set([...prev, section]));
  };

  const steps = [
    { id: 'info' as Section, num: 1, label: 'Site Info', icon: Info },
    { id: 'location' as Section, num: 2, label: 'Location', icon: MapPin },
    { id: 'building' as Section, num: 3, label: 'BuildingConfig', icon: Building2 },
    { num: 4, label: 'Blueprint Upload', icon: LayoutGrid },
    { num: 5, label: 'Infrastructure Review', icon: CheckCircle2 },
  ];

  const isFullyComplete =
    completedSections.has('info') &&
    completedSections.has('location') &&
    completedSections.has('building');

  const inputCls =
    'min-h-9 w-full border border-slate-200 rounded-lg px-3 text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 bg-white transition';
  const labelCls = 'text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1 block';

  return (
    <div className="bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col h-full overflow-hidden">
      {/* ── Header with stepper ── */}
      <div className="border-b border-slate-100 px-6 pt-5 pb-4 shrink-0">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-extrabold text-slate-800 font-sans">Add New Site</h2>
          <button
            onClick={onCancel}
            className="text-[10px] font-bold text-slate-400 hover:text-slate-600 transition"
          >
            Cancel
          </button>
        </div>

        {/* Stepper tabs */}
        <div className="flex items-center gap-0">
          {steps.map((s, idx) => {
            const isSection = 'id' in s;
            const isDone = isSection && completedSections.has(s.id as Section);
            const isActive = isSection && activeSection === s.id;
            return (
              <div key={s.num} className="flex items-center flex-1 min-w-0">
                <button
                  onClick={() => isSection && setActiveSection(s.id as Section)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : isDone
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  {isDone ? (
                    <Check className="h-3 w-3 shrink-0" />
                  ) : (
                    <span className={`h-4 w-4 rounded-full flex items-center justify-center text-[9px] font-black shrink-0 ${
                      isActive ? 'bg-white/20' : 'bg-slate-100 text-slate-500'
                    }`}>
                      {s.num}
                    </span>
                  )}
                  <span className="hidden sm:inline">{s.label}</span>
                </button>
                {idx < steps.length - 1 && (
                  <div className="flex-1 h-px bg-slate-100 mx-1 min-w-[8px]" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Scrollable form body ── */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">

        {/* ═══ SITE INFORMATION CARD ═══ */}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Info className="h-3.5 w-3.5 text-blue-500" />
              <span className="text-xs font-extrabold text-slate-700">Site Information</span>
              {completedSections.has('info') && (
                <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-200">
                  <Check className="h-2.5 w-2.5" /> Saved
                </span>
              )}
            </div>
            <button
              onClick={() => setActiveSection('info')}
              className="flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-700 transition"
            >
              <Pencil className="h-3 w-3" />
              <span>Edit</span>
            </button>
          </div>

          <AnimatePresence initial={false}>
            {activeSection === 'info' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden"
              >
                <div className="p-4 space-y-4">
                  {/* Row 1: Site Name, Org, Logo Upload */}
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className={labelCls}>Site Name *</label>
                      <input
                        id="site-name"
                        type="text"
                        value={siteName}
                        onChange={(e) => setSiteName(e.target.value)}
                        className={inputCls}
                        placeholder="Enter site name"
                      />
                      <span className="text-[9px] text-slate-400 mt-0.5 block">Unique name and layout</span>
                    </div>
                    <div>
                      <label className={labelCls}>Organization *</label>
                      <input
                        id="org-name"
                        type="text"
                        value={orgName}
                        onChange={(e) => setOrgName(e.target.value)}
                        className={inputCls}
                        placeholder="Organization"
                      />
                      <span className="text-[9px] text-slate-400 mt-0.5 block">Select business unit</span>
                    </div>
                    <div>
                      <label className={labelCls}>Upload Logo *</label>
                      <div className="flex items-center gap-2">
                        <label className="flex-1 min-h-[36px] border border-dashed border-slate-300 hover:border-blue-500 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer bg-slate-50/40 text-[10px] font-bold text-slate-500 hover:bg-slate-50 transition px-2">
                          <Upload className="h-3.5 w-3.5" />
                          <span className="truncate">{logoName ? logoName : 'Upload Logo (2MB)'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={(e) => {
                              if (e.target.files?.[0]) {
                                setLogoName(e.target.files[0].name);
                              }
                            }}
                            className="hidden"
                          />
                        </label>
                      </div>
                      <span className="text-[9px] text-slate-400 mt-0.5 block">Square layout</span>
                    </div>
                  </div>

                  {/* Row 2: Site Type, Industry Type, Emission Factor */}
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className={labelCls}>Site Type *</label>
                      <select
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className={inputCls}
                      >
                        <option>Corporate Campus</option>
                        <option>Industrial Park</option>
                        <option>Research Facility</option>
                        <option>Government Complex</option>
                      </select>
                      <span className="text-[9px] text-slate-400 mt-0.5 block">e.g. Factory, Offices, Campus</span>
                    </div>
                    <div>
                      <label className={labelCls}>Industry Type *</label>
                      <select
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        className={inputCls}
                      >
                        <option>Technology</option>
                        <option>Healthcare</option>
                        <option>Aerospace</option>
                        <option>Automotive</option>
                      </select>
                      <span className="text-[9px] text-slate-400 mt-0.5 block">Sector or domain reference</span>
                    </div>
                    <div>
                      <label className={labelCls}>Emission Factor *</label>
                      <input
                        type="text"
                        value={emissionFactor}
                        onChange={(e) => setEmissionFactor(e.target.value)}
                        className={inputCls}
                        placeholder="0.85"
                      />
                      <span className="text-[9px] text-slate-400 mt-0.5 block">Factors CO2 equivalents/electricity</span>
                    </div>
                  </div>

                  <div className="flex justify-end pt-1">
                    <Button
                      onClick={() => { markComplete('info'); setActiveSection('location'); }}
                      className="text-xs h-8 px-4"
                    >
                      Save &amp; Continue
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Collapsed summary */}
          {activeSection !== 'info' && completedSections.has('info') && (
            <div className="px-4 py-2.5 grid grid-cols-4 gap-2 text-[10px]">
              <div><span className="text-slate-400">Site:</span> <span className="font-bold text-slate-700">{siteName}</span></div>
              <div><span className="text-slate-400">Org:</span> <span className="font-bold text-slate-700">{orgName}</span></div>
              <div><span className="text-slate-400">Type:</span> <span className="font-bold text-slate-700">{industry}</span></div>
              <div><span className="text-slate-400">Emission Factor:</span> <span className="font-bold text-slate-700">{emissionFactor}</span></div>
            </div>
          )}
        </div>

        {/* ═══ LOCATION DETAILS CARD ═══ */}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 text-blue-500" />
              <span className="text-xs font-extrabold text-slate-700">Location Details</span>
              {completedSections.has('location') && (
                <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-200">
                  <Check className="h-2.5 w-2.5" /> Saved
                </span>
              )}
            </div>
            <button
              onClick={() => setActiveSection('location')}
              className="flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-700 transition"
            >
              <Pencil className="h-3 w-3" />
              <span>Edit</span>
            </button>
          </div>

          <AnimatePresence initial={false}>
            {activeSection === 'location' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden"
              >
                <div className="p-4 space-y-3">

                  {/* Mode toggle */}
                  <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg w-fit">
                    <button
                      onClick={() => setLocationMode('map')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[10px] font-black uppercase tracking-wider transition ${
                        locationMode === 'map'
                          ? 'bg-white text-blue-600 shadow-sm border border-slate-200'
                          : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      <Navigation className="h-3 w-3" />
                      Select on Map
                    </button>
                    <button
                      onClick={() => setLocationMode('manual')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[10px] font-black uppercase tracking-wider transition ${
                        locationMode === 'manual'
                          ? 'bg-white text-blue-600 shadow-sm border border-slate-200'
                          : 'text-slate-400 hover:text-slate-600'
                      }`}
                    >
                      <FormIcon className="h-3 w-3" />
                      Fill Manually
                    </button>
                  </div>

                  {/* Interactive Map — always visible */}
                  <div className="rounded-xl overflow-hidden border border-slate-200 shadow-inner" style={{ height: '220px', position: 'relative', zIndex: 0 }}>
                    <MapContainer
                      center={latNum !== null && lngNum !== null ? [latNum, lngNum] : [12.9234, 80.2303]}
                      zoom={13}
                      style={{ height: '100%', width: '100%' }}
                      scrollWheelZoom={true}
                    >
                      <TileLayer
                        attribution="&copy; Google Maps"
                        url="https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}"
                      />
                      {/* Click-to-pin only active in map mode */}
                      {locationMode === 'map' && (
                        <MapClickHandler onLocationSelect={handleMapLocationSelect} />
                      )}
                      {/* Fly to updated coords in either mode */}
                      <MapFlyTo lat={latNum} lng={lngNum} />
                      {latNum !== null && lngNum !== null && (
                        <Marker position={[latNum, lngNum]} />
                      )}
                    </MapContainer>

                    {/* Geocoding spinner */}
                    {isGeocoding && (
                      <div className="absolute top-2 left-2 z-[1000] bg-white/90 backdrop-blur-sm border border-slate-200 rounded-lg px-2.5 py-1 flex items-center gap-1.5 text-[10px] font-bold text-slate-600 shadow">
                        <div className="h-2.5 w-2.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                        Detecting address…
                      </div>
                    )}

                    {/* Hint bar */}
                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-[1000] bg-slate-900/80 backdrop-blur-sm text-white text-[9px] font-bold px-2.5 py-1 rounded-full tracking-wider pointer-events-none">
                      {locationMode === 'map'
                        ? 'Click anywhere on map to pin location'
                        : 'Enter coordinates below — map updates automatically'}
                    </div>

                    {/* Coords badge */}
                    {latNum !== null && lngNum !== null && (
                      <div className="absolute top-2 right-2 z-[1000] bg-white/90 backdrop-blur-sm border border-slate-200 rounded-lg px-2 py-1 text-[9px] font-mono text-slate-700 shadow">
                        {lat} &nbsp; {lng}
                      </div>
                    )}
                  </div>

                  {/* Geocode success toast */}
                  <AnimatePresence>
                    {geocodeSuccess && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2 }}
                        className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 text-emerald-700 px-3 py-2 rounded-lg text-[10px] font-bold shadow-sm"
                      >
                        <div className="h-4 w-4 rounded-full bg-emerald-500 flex items-center justify-center">
                          <Check className="h-2.5 w-2.5 text-white stroke-[3]" />
                        </div>
                        Location detected — all fields updated automatically
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Location Summary Accordion */}
                  <div className="flex flex-col gap-2 pt-2">
                    <label className={labelCls}>Location *</label>
                    <div 
                      className="flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 hover:bg-slate-100 transition focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500" 
                    >
                      <input 
                        type="text"
                        value={locationSearch}
                        onChange={(e) => {
                          setLocationSearch(e.target.value);
                          setLastEdited('search');
                        }}
                        placeholder="e.g. City, State, Country, Postal Code"
                        className="bg-transparent text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none flex-1"
                      />
                      <div 
                        className="flex items-center gap-1 text-[10px] text-blue-600 font-bold cursor-pointer ml-2"
                        onClick={() => setShowLocationDetails(!showLocationDetails)}
                      >
                        {showLocationDetails ? (
                          <>
                            <span className="text-[12px]">▲</span> Hide Location Details
                          </>
                        ) : (
                          <>
                            <span className="text-[12px]">▼</span> View Location Details
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <AnimatePresence initial={false}>
                    {showLocationDetails && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden space-y-3"
                      >
                        {/* Row 1: City, State / Province, Country */}
                        <div className="grid grid-cols-3 gap-3 pt-2">
                          <div>
                            <label className={labelCls}>City *</label>
                            <input type="text" value={cityName} onChange={(e) => { setCityName(e.target.value); setLastEdited('manual'); }} className={`${inputCls} ${flashCls}`} />
                          </div>
                          <div>
                            <label className={labelCls}>State / Province *</label>
                            <input type="text" value={stateName} onChange={(e) => { setStateName(e.target.value); setLastEdited('manual'); }} className={`${inputCls} ${flashCls}`} />
                          </div>
                          <div>
                            <label className={labelCls}>Country *</label>
                            <select value={country} onChange={(e) => { setCountry(e.target.value); setLastEdited('manual'); }} className={inputCls}>
                              <option value="" disabled hidden>Select Country</option>
                              <option>India</option>
                              <option>United States</option>
                              <option>United Kingdom</option>
                              <option>Germany</option>
                              <option>Singapore</option>
                              <option>Australia</option>
                              <option>Canada</option>
                              <option>Japan</option>
                              <option>UAE</option>
                              <option>France</option>
                            </select>
                          </div>
                        </div>

                        {/* Row 2: Full Address, Postal Code */}
                        <div className="grid grid-cols-3 gap-3">
                          <div className="col-span-2">
                            <label className={labelCls}>Full Address *</label>
                            <input type="text" value={address} onChange={(e) => { setAddress(e.target.value); setLastEdited('manual'); }} className={`${inputCls} ${flashCls}`} placeholder="Plot 12, SIPCOT IT Park, Sholinganallur"/>
                          </div>
                          <div>
                            <label className={labelCls}>Postal Code *</label>
                            <input type="text" value={postalCode} onChange={(e) => { setPostalCode(e.target.value); setLastEdited('manual'); }} className={`${inputCls} ${flashCls}`} />
                          </div>
                        </div>

                        {/* Row 3: Latitude, Longitude, Time Zone */}
                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <label className={labelCls}>
                              Latitude *
                              {locationMode === 'map' && (
                                <span className="ml-1 text-[8px] text-blue-400 normal-case font-semibold">(click map)</span>
                              )}
                            </label>
                            <input
                              type="text"
                              value={lat}
                              onChange={(e) => {
                                const val = e.target.value;
                                setLat(val);
                                const parsed = parseFloat(val);
                                if (!isNaN(parsed) && parsed >= -90 && parsed <= 90) {
                                  setLatNum(parsed);
                                }
                              }}
                              className={`${inputCls} font-mono ${
                                locationMode === 'map' ? 'bg-slate-50 text-slate-400 cursor-default' : flashCls
                              }`}
                              readOnly={locationMode === 'map'}
                              placeholder="e.g. 12.9234"
                              title={locationMode === 'map' ? 'Click the map to set coordinates' : 'Enter decimal latitude'}
                            />
                          </div>
                          <div>
                            <label className={labelCls}>
                              Longitude *
                              {locationMode === 'map' && (
                                <span className="ml-1 text-[8px] text-blue-400 normal-case font-semibold">(click map)</span>
                              )}
                            </label>
                            <input
                              type="text"
                              value={lng}
                              onChange={(e) => {
                                const val = e.target.value;
                                setLng(val);
                                const parsed = parseFloat(val);
                                if (!isNaN(parsed) && parsed >= -180 && parsed <= 180) {
                                  setLngNum(parsed);
                                }
                              }}
                              className={`${inputCls} font-mono ${
                                locationMode === 'map' ? 'bg-slate-50 text-slate-400 cursor-default' : flashCls
                              }`}
                              readOnly={locationMode === 'map'}
                              placeholder="e.g. 80.2303"
                              title={locationMode === 'map' ? 'Click the map to set coordinates' : 'Enter decimal longitude'}
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Time Zone *</label>
                            <select value={timeZone} onChange={(e) => setTimeZone(e.target.value)} className={inputCls}>
                              <option>IST (UTC+5:30)</option>
                              <option>EST (UTC-5:00)</option>
                              <option>PST (UTC-8:00)</option>
                              <option>GMT (UTC+0:00)</option>
                              <option>SGT (UTC+8:00)</option>
                              <option>CST (UTC+8:00)</option>
                              <option>JST (UTC+9:00)</option>
                              <option>GST (UTC+4:00)</option>
                            </select>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  <div className="flex justify-end pt-1">
                    <Button
                      onClick={() => { markComplete('location'); setActiveSection('building'); }}
                      className="text-xs h-8 px-4"
                    >
                      Save &amp; Continue
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {activeSection !== 'location' && completedSections.has('location') && (
            <div className="px-4 py-2.5 grid grid-cols-4 gap-2 text-[10px]">
              <div><span className="text-slate-400">City:</span> <span className="font-bold text-slate-700">{cityName}</span></div>
              <div><span className="text-slate-400">Country:</span> <span className="font-bold text-slate-700">{country}</span></div>
              <div><span className="text-slate-400">PIN:</span> <span className="font-bold text-slate-700">{postalCode}</span></div>
              <div><span className="text-slate-400">TZ:</span> <span className="font-bold text-slate-700">{timeZone}</span></div>
            </div>
          )}
        </div>

        {/* ═══ BUILDING CONFIGURATION CARD ═══ */}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Building2 className="h-3.5 w-3.5 text-blue-500" />
              <span className="text-xs font-extrabold text-slate-700">Building Configuration</span>
              {completedSections.has('building') && (
                <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full border border-emerald-200">
                  <Check className="h-2.5 w-2.5" /> Saved
                </span>
              )}
            </div>
            <button
              onClick={() => setActiveSection('building')}
              className="flex items-center gap-1 text-[10px] font-bold text-blue-600 hover:text-blue-700 transition"
            >
              <Pencil className="h-3 w-3" />
              <span>Edit</span>
            </button>
          </div>

          <AnimatePresence initial={false}>
            {activeSection === 'building' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden"
              >
                <div className="p-4 space-y-4">
                  {/* Counter row */}
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-extrabold text-slate-700">Number of Buildings</p>
                      <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                        {buildingCount} buildings configured · AI Auto-Detect active
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <button className="flex items-center gap-1 bg-blue-50 border border-blue-100 text-blue-700 rounded-lg px-2.5 py-1 text-[10px] font-black uppercase tracking-wider hover:bg-blue-100 transition">
                        <Sparkles className="h-3 w-3" />
                        AI Auto Detect
                      </button>
                      <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-lg p-0.5">
                        <button
                          onClick={handleDecrementBuildings}
                          disabled={buildingCount <= 1}
                          className="h-7 w-7 rounded flex items-center justify-center text-slate-500 hover:bg-slate-100 disabled:opacity-40 transition"
                          aria-label="Decrease"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-black text-slate-800 font-mono">
                          {String(buildingCount).padStart(2, '0')}
                        </span>
                        <button
                          onClick={handleIncrementBuildings}
                          className="h-7 w-7 rounded flex items-center justify-center text-slate-500 hover:bg-slate-100 transition"
                          aria-label="Increase"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Building tabs */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {buildingData.map((b, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          setActiveBuildingTab(idx);
                          setActiveDesignerFloor(null);
                        }}
                        className={`px-3 py-1 text-[10px] font-black uppercase tracking-wider rounded-md border transition whitespace-nowrap ${
                          activeBuildingTab === idx
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        {b.name}
                      </button>
                    ))}
                  </div>

                  {/* Active building panel */}
                  {buildingData[activeBuildingTab] && (
                    <div className="border border-slate-100 rounded-lg p-3 bg-slate-50/40 space-y-3">
                      {/* Name and Floors count */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Building Name</label>
                          <input
                            type="text"
                            value={buildingData[activeBuildingTab].name}
                            onChange={(e) =>
                              setBuildingData((prev) => {
                                const u = [...prev];
                                u[activeBuildingTab] = { ...u[activeBuildingTab], name: e.target.value };
                                return u;
                              })
                            }
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>No. of Floors</label>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() =>
                                setBuildingData((prev) => {
                                  const u = [...prev];
                                  const currentFloors = u[activeBuildingTab].floors;
                                  if (currentFloors <= 1) return prev;
                                  const nextFloors = currentFloors - 1;
                                  const existingPlans = u[activeBuildingTab].floorPlans || {};
                                  const floorNames = getFloorNames(nextFloors);
                                  const updatedPlans: { [floorName: string]: FloorPlan } = {};
                                  floorNames.forEach(name => {
                                    updatedPlans[name] = existingPlans[name] || { completed: false, sensors: [], walls: [] };
                                  });
                                  u[activeBuildingTab] = {
                                    ...u[activeBuildingTab],
                                    floors: nextFloors,
                                    floorPlans: updatedPlans
                                  };
                                  return u;
                                })
                              }
                              className="h-9 w-9 shrink-0 border border-slate-200 bg-white rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-50 transition disabled:opacity-40"
                              disabled={buildingData[activeBuildingTab].floors <= 1}
                              aria-label="Decrease floors"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="flex-1 text-center text-xs font-black font-mono text-slate-800 bg-white border border-slate-200 rounded-lg py-2">
                              {buildingData[activeBuildingTab].floors}
                            </span>
                            <button
                              onClick={() =>
                                setBuildingData((prev) => {
                                  const u = [...prev];
                                  const currentFloors = u[activeBuildingTab].floors;
                                  const nextFloors = currentFloors + 1;
                                  const existingPlans = u[activeBuildingTab].floorPlans || {};
                                  const floorNames = getFloorNames(nextFloors);
                                  const updatedPlans = { ...existingPlans };
                                  floorNames.forEach(name => {
                                    if (!updatedPlans[name]) {
                                      updatedPlans[name] = { completed: false, sensors: [], walls: [] };
                                    }
                                  });
                                  u[activeBuildingTab] = {
                                    ...u[activeBuildingTab],
                                    floors: nextFloors,
                                    floorPlans: updatedPlans
                                  };
                                  return u;
                                })
                              }
                              className="h-9 w-9 shrink-0 border border-slate-200 bg-white rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-50 transition"
                              aria-label="Increase floors"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Floor Config Editor or Main Panel buttons */}
                      {!buildingData[activeBuildingTab].showFloorList ? (
                        <div className={`grid ${buildingData[activeBuildingTab].file ? 'grid-cols-1' : 'grid-cols-2'} gap-2 pt-1`}>
                          
                          {buildingData[activeBuildingTab].file ? (
                            <div className="relative min-h-[44px] border border-emerald-300 bg-emerald-50 rounded-lg flex items-center justify-between px-3 text-xs font-bold text-emerald-700">
                               <div className="flex items-center gap-2">
                                 <Check className="h-4 w-4 text-emerald-500" />
                                 {buildingData[activeBuildingTab].file}
                               </div>
                               <button 
                                 onClick={() => {
                                   setBuildingData(prev => {
                                     const u = [...prev];
                                     u[activeBuildingTab] = { ...u[activeBuildingTab], file: null };
                                     return u;
                                   })
                                 }} 
                                 className="text-emerald-500 hover:text-emerald-700 bg-emerald-100 hover:bg-emerald-200 p-1.5 rounded-md transition"
                                 title="Remove file"
                               >
                                 <Trash2 className="h-3.5 w-3.5" />
                               </button>
                            </div>
                          ) : (
                            <div className="relative min-h-[44px] border border-dashed border-blue-300 bg-blue-50/20 hover:bg-blue-50/40 rounded-lg flex items-center justify-center gap-2 text-xs font-bold text-blue-600 transition cursor-pointer overflow-hidden">
                              <input 
                                type="file" 
                                accept=".dxf" 
                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                                onChange={(e) => handleUploadFile(activeBuildingTab, e)} 
                              />
                              <Upload className="h-4 w-4 text-blue-500" />
                              Upload DXF File
                            </div>
                          )}

                          {!buildingData[activeBuildingTab].file && (
                            <button
                              onClick={() => {
                                setBuildingData((prev) => {
                                  const u = [...prev];
                                  u[activeBuildingTab] = {
                                    ...u[activeBuildingTab],
                                    showFloorList: true
                                  };
                                  return u;
                                });
                              }}
                              className="min-h-[44px] border border-emerald-300 bg-emerald-50/15 hover:bg-emerald-50/30 rounded-lg flex items-center justify-center gap-2 text-xs font-bold text-emerald-600 transition"
                            >
                              <LayoutGrid className="h-4 w-4 text-emerald-500" />
                              Create Floor Plan
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {/* Floor Plan Designer Workspace */}
                          {activeDesignerFloor && activeDesignerFloor.buildingIdx === activeBuildingTab ? (
                            <div className="fixed inset-0 z-50 bg-[#EDEEF1] flex flex-col font-sans select-none overflow-hidden">
                              
                              {/* ── TOP BREADCRUMBS NAVBAR ── */}
                              <div className="shrink-0 bg-white border-b border-slate-200 px-5 py-3 flex items-center justify-between shadow-sm">
                                <div className="flex items-center gap-1.5 text-xs text-slate-500 font-bold">
                                  <span className="text-slate-400 font-extrabold uppercase tracking-wider text-[10px]">Floor Plan</span>
                                  <span className="text-slate-300">›</span>
                                  <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md text-[10px] font-black text-slate-700">
                                    <MapPin className="w-3 h-3 text-slate-400" />
                                    <span>SITE: {siteName || 'Chennai Factory'}</span>
                                  </div>
                                  <span className="text-slate-300">›</span>
                                  <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md text-[10px] font-black text-slate-700">
                                    <Building2 className="w-3 h-3 text-slate-400" />
                                    <span>BUILDING: {buildingData[activeDesignerFloor.buildingIdx].name}</span>
                                  </div>
                                  <span className="text-slate-300">›</span>
                                  <div className="flex items-center gap-1 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md text-[10px] font-black text-blue-700">
                                    <LayoutGrid className="w-3 h-3 text-blue-500" />
                                    <span>FLOOR: {activeDesignerFloor.floorName}</span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-3">
                                  {/* Undo / Redo / Reset */}
                                  <div className="flex items-center gap-1 border-r border-slate-200 pr-3 mr-1">
                                    <button className="p-1 rounded text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition" title="Undo">
                                      <Undo2 className="w-4 h-4" />
                                    </button>
                                    <button className="p-1 rounded text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition" title="Redo">
                                      <Redo2 className="w-4 h-4" />
                                    </button>
                                    <button 
                                      onClick={() => { setCanvasRooms([]); setSelectedRoomId(null); setIsFloorPlanStarted(false); setActiveToolbarTool('select'); }}
                                      className="p-1 rounded text-slate-400 hover:bg-red-50 hover:text-red-600 transition" 
                                      title="Reset Layout"
                                    >
                                      <RotateCcw className="w-4 h-4" />
                                    </button>
                                  </div>

                                  <button
                                    onClick={() => handleSaveFloorPlan(false)}
                                    className="px-3 py-1.5 border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-bold text-slate-500 transition"
                                  >
                                    Save Draft
                                  </button>
                                  <button
                                    onClick={() => handleSaveFloorPlan(true)}
                                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider rounded-lg shadow-md shadow-blue-600/15 transition-all"
                                  >
                                    Publish Floor
                                  </button>
                                </div>
                              </div>

                              {/* ── MAIN BODY WORKSPACE (DOCK + CANVAS + SIDEBAR) ── */}
                              <div className="flex-1 flex overflow-hidden">
                                
                                {/* 1. Left Dock Toolbar */}
                                <div className="shrink-0 bg-white border-r border-slate-200 px-2.5 py-4 flex flex-col gap-2.5 items-center z-10 shadow-sm">
                                  {[
                                    { id: 'select', icon: Navigation, label: 'Select' },
                                    { id: 'draw_room', icon: LayoutGrid, label: 'Draw Room' },
                                    { id: 'draw_wall', icon: Minus, label: 'Draw Wall' },
                                    { id: 'text', icon: FormIcon, label: 'Insert Text' },
                                    { id: 'delete', icon: Trash2, label: 'Delete Layout' },
                                  ].map((tool) => {
                                    const Icon = tool.icon;
                                    const isDelete = tool.id === 'delete';
                                    const isActive = activeToolbarTool === tool.id;
                                    return (
                                      <button
                                        key={tool.id}
                                        onClick={() => {
                                          if (isDelete) {
                                            if (confirm('Clear entire floor layout?')) {
                                              setCanvasRooms([]);
                                              setSelectedRoomId(null);
                                              setIsFloorPlanStarted(false);
                                              setActiveToolbarTool('select');
                                            }
                                          } else {
                                            setActiveToolbarTool(tool.id);
                                          }
                                        }}
                                        className={`h-9 w-9 rounded-xl flex flex-col items-center justify-center border transition relative group ${
                                          isActive
                                            ? 'bg-blue-50 border-blue-200 text-blue-600'
                                            : isDelete
                                            ? 'bg-red-50 hover:bg-red-100 border-red-100 text-red-500 hover:text-red-700'
                                            : 'bg-white border-slate-200 text-slate-400 hover:bg-slate-50 hover:text-slate-700'
                                        }`}
                                        title={tool.label}
                                      >
                                        <Icon className="w-4.5 h-4.5" />
                                        <span className="absolute left-12 scale-0 group-hover:scale-100 bg-slate-900/90 backdrop-blur-sm text-white text-[9px] px-2 py-0.5 rounded shadow whitespace-nowrap z-55 transition-all origin-left font-bold uppercase tracking-wider">
                                          {tool.label}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>

                                {/* 2. Center Canvas */}
                                <div className="flex-1 relative bg-[#EEF1F5] flex flex-col items-center justify-center p-6 overflow-hidden">
                                  
                                  {!isFloorPlanStarted ? (
                                    /* --- Space Selection Grid Mode --- */
                                    <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-xl max-w-lg w-full text-center flex flex-col items-center gap-5 relative z-10">
                                      
                                      <div className="space-y-1">
                                        <h3 className="text-sm font-black text-slate-800 tracking-wide">
                                          Select no of spaces in {activeDesignerFloor.floorName}
                                        </h3>
                                        <p className="text-[10px] text-slate-400 font-bold tracking-wider">
                                          Click boxes to select spaces. Each box = 1 space.
                                        </p>
                                      </div>

                                      {/* Row / Column Controls */}
                                      <div className="flex items-center gap-4">
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Rows</span>
                                          <button
                                            onClick={() => setGridRows(prev => Math.max(1, prev - 1))}
                                            className="h-6 w-6 border border-slate-200 rounded-md flex items-center justify-center text-slate-500 hover:bg-slate-50 transition text-xs font-bold"
                                          >-</button>
                                          <span className="text-xs font-black text-slate-700 w-5 text-center">{gridRows}</span>
                                          <button
                                            onClick={() => setGridRows(prev => Math.min(10, prev + 1))}
                                            className="h-6 w-6 border border-slate-200 rounded-md flex items-center justify-center text-slate-500 hover:bg-slate-50 transition text-xs font-bold"
                                          >+</button>
                                        </div>
                                        <div className="h-4 w-px bg-slate-200" />
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Columns</span>
                                          <button
                                            onClick={() => setGridCols(prev => Math.max(1, prev - 1))}
                                            className="h-6 w-6 border border-slate-200 rounded-md flex items-center justify-center text-slate-500 hover:bg-slate-50 transition text-xs font-bold"
                                          >-</button>
                                          <span className="text-xs font-black text-slate-700 w-5 text-center">{gridCols}</span>
                                          <button
                                            onClick={() => setGridCols(prev => Math.min(15, prev + 1))}
                                            className="h-6 w-6 border border-slate-200 rounded-md flex items-center justify-center text-slate-500 hover:bg-slate-50 transition text-xs font-bold"
                                          >+</button>
                                        </div>
                                        <div className="h-4 w-px bg-slate-200" />
                                        <div className="flex items-center gap-1.5">
                                          <span className="text-[9px] font-bold text-blue-500 uppercase tracking-wider">Selected</span>
                                          <span className="text-xs font-black text-blue-600">{selectedBoxes.size}</span>
                                        </div>
                                      </div>

                                      {/* Clickable Grid */}
                                      <div 
                                        className="inline-grid gap-[3px] p-2 bg-slate-50/70 rounded-2xl border border-slate-100"
                                        style={{ gridTemplateColumns: `repeat(${gridCols}, 1fr)` }}
                                      >
                                        {Array.from({ length: gridRows * gridCols }).map((_, idx) => {
                                          const isSelected = selectedBoxes.has(idx);
                                          return (
                                            <button
                                              key={idx}
                                              onClick={() => {
                                                setSelectedBoxes(prev => {
                                                  const next = new Set(prev);
                                                  if (next.has(idx)) {
                                                    next.delete(idx);
                                                  } else {
                                                    next.add(idx);
                                                  }
                                                  return next;
                                                });
                                              }}
                                              className={`w-[28px] h-[28px] rounded-md border transition-all duration-150 ${
                                                isSelected
                                                  ? 'bg-blue-500 border-blue-600 shadow-sm shadow-blue-500/30 scale-105'
                                                  : 'bg-white border-slate-200/80 hover:border-blue-300 hover:bg-blue-50'
                                              }`}
                                              title={`Space ${idx + 1}`}
                                            />
                                          );
                                        })}
                                      </div>

                                      <button
                                        onClick={handleCreateRoomsLayout}
                                        disabled={selectedBoxes.size === 0}
                                        className={`text-[10px] font-black uppercase tracking-wider px-8 py-3 rounded-xl shadow-md transition active:scale-95 flex items-center gap-2 ${
                                          selectedBoxes.size > 0
                                            ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/15'
                                            : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'
                                        }`}
                                      >
                                        <Sparkles className="w-3.5 h-3.5" />
                                        Create Floor Plan
                                      </button>
                                    </div>
                                  ) : (
                                    /* --- Layout Editor Canvas Mode --- */
                                    <div className="relative w-full h-full flex flex-col items-center justify-center">
                                      
                                      {/* Canvas stats and controls panel */}
                                      <div className="absolute top-0 left-0 right-0 flex items-center justify-between z-10 pointer-events-none">
                                        {/* Stats Tags */}
                                        <div className="flex items-center gap-2 pointer-events-auto">
                                          <span className="bg-white/90 backdrop-blur-md border border-slate-200 rounded-full px-3 py-1 text-[9px] font-black text-slate-600 shadow-sm uppercase tracking-wide">
                                            🏢 {activeDesignerFloor.floorName}
                                          </span>
                                          <span className="bg-white/90 backdrop-blur-md border border-slate-200 rounded-full px-3 py-1 text-[9px] font-black text-slate-600 shadow-sm uppercase tracking-wide">
                                            🎛️ {canvasRooms.length} spaces
                                          </span>
                                          <span className="bg-white/90 backdrop-blur-md border border-slate-200 rounded-full px-3 py-1 text-[9px] font-black text-slate-600 shadow-sm uppercase tracking-wide">
                                            📐 {canvasRooms.reduce((sum, r) => sum + r.area, 0).toLocaleString()} m² total
                                          </span>
                                        </div>

                                        {/* Canvas Actions */}
                                        <div className="flex items-center gap-1.5 pointer-events-auto">
                                          <button
                                            onClick={handleAutoArrangeRooms}
                                            className="bg-white hover:bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-[10px] font-bold text-slate-600 shadow-sm transition flex items-center gap-1"
                                          >
                                            <Sparkles className="w-3 h-3 text-blue-500" />
                                            <span>Auto Arrange</span>
                                          </button>
                                        </div>
                                      </div>

                                      {/* Scaleable Interactive Canvas Container — fills full available space */}
                                      <div 
                                        ref={canvasRef}
                                        onClick={handleCanvasClick}
                                        onMouseMove={handleCanvasMouseMove}
                                        onMouseUp={handleCanvasMouseUp}
                                        onMouseLeave={handleCanvasMouseLeave}
                                        className="relative bg-white border border-slate-200 rounded-2xl shadow-lg shadow-slate-200/50 overflow-hidden w-full h-full"
                                        style={{ 
                                          transform: `scale(${designerScale})`,
                                          transformOrigin: 'center center',
                                          transition: 'transform 0.15s ease-out',
                                          cursor: activeToolbarTool === 'draw_room' ? 'crosshair' : 'grab'
                                        }}
                                      >
                                        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.015)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.015)_1px,transparent_1px)] bg-[size:16px_16px]" />
                                        
                                        {/* Empty Canvas Instructions */}
                                        {canvasRooms.length === 0 && (
                                          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6 pointer-events-none select-none">
                                            <div className="h-12 w-12 rounded-2xl bg-blue-50 text-blue-500 flex items-center justify-center shadow-inner mb-3">
                                              <LayoutGrid className="w-6 h-6 animate-pulse" />
                                            </div>
                                            <p className="text-xs font-black text-slate-700 uppercase tracking-wide">Empty Floor Plan</p>
                                            <p className="text-[9px] text-slate-400 font-bold max-w-xs mt-1 leading-normal uppercase tracking-wider">
                                              Select the <span className="text-blue-500">Draw Room</span> tool on the left, then click anywhere on the canvas to place a space box.
                                            </p>
                                          </div>
                                        )}
                                        
                                        {/* Rooms List */}
                                        {canvasRooms.map((room) => {
                                          const isSelected = selectedRoomId === room.id;
                                          
                                          // Pick Lucide Icon based on type
                                          let RoomIcon = LayoutGrid;
                                          if (room.type === 'Electrical Room') RoomIcon = Zap;
                                          else if (room.type === 'Meeting Room') RoomIcon = Users;
                                          else if (room.type === 'Workstation') RoomIcon = Monitor;
                                          else if (room.type === 'Server Room') RoomIcon = Database;
                                          else if (room.type === 'Corridor') RoomIcon = Navigation;

                                          return (
                                            <div
                                              key={room.id}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setSelectedRoomId(room.id);
                                              }}
                                              onMouseDown={(e) => {
                                                if (activeToolbarTool === 'select') {
                                                  e.stopPropagation();
                                                  setSelectedRoomId(room.id);
                                                  setDraggingRoomId(room.id);
                                                  const rect = e.currentTarget.getBoundingClientRect();
                                                  dragOffsetRef.current = {
                                                    x: e.clientX - rect.left,
                                                    y: e.clientY - rect.top
                                                  };
                                                }
                                              }}
                                              className={`absolute rounded-xl border p-2 flex flex-col justify-between transition-all select-none group/room ${
                                                isSelected 
                                                  ? 'ring-2 ring-blue-500 border-transparent scale-[1.02] z-30 shadow-md' 
                                                  : 'hover:border-slate-350 hover:shadow-sm z-20'
                                              } ${
                                                room.criticalZone ? 'ring-1 ring-red-400/60' : ''
                                              }`}
                                              style={{
                                                left: `${room.x}px`,
                                                top: `${room.y}px`,
                                                width: `${room.w}px`,
                                                height: `${room.h}px`,
                                                backgroundColor: room.criticalZone ? '#FEF2F2' : room.fillColor,
                                                borderColor: isSelected ? 'transparent' : (room.criticalZone ? '#F87171' : room.strokeColor),
                                                cursor: activeToolbarTool === 'select' ? 'move' : 'pointer'
                                              }}
                                            >
                                              {/* Critical Zone badge */}
                                              {room.criticalZone && (
                                                <div className="absolute -top-1.5 -right-1.5 bg-red-500 rounded-full p-0.5 z-40 shadow-sm shadow-red-500/30">
                                                  <AlertTriangle className="w-2.5 h-2.5 text-white" />
                                                </div>
                                              )}

                                              {/* Door indicator */}
                                              {!room.isCorridor && (
                                                <div
                                                  className="absolute bg-amber-400 z-30 rounded-sm"
                                                  style={{
                                                    ...(room.doorPosition === 'bottom' ? { bottom: -3, left: '50%', transform: 'translateX(-50%)', width: 20, height: 5 } : {}),
                                                    ...(room.doorPosition === 'top' ? { top: -3, left: '50%', transform: 'translateX(-50%)', width: 20, height: 5 } : {}),
                                                    ...(room.doorPosition === 'left' ? { left: -3, top: '50%', transform: 'translateY(-50%)', width: 5, height: 20 } : {}),
                                                    ...(room.doorPosition === 'right' ? { right: -3, top: '50%', transform: 'translateY(-50%)', width: 5, height: 20 } : {}),
                                                  }}
                                                  title={`Door (${room.doorPosition})`}
                                                />
                                              )}

                                              {/* Room header details */}
                                              <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-1 text-[8px] font-bold text-slate-500 uppercase tracking-wider">
                                                  {room.isCorridor ? (
                                                    <Navigation className="w-2.5 h-2.5 shrink-0 text-slate-400" />
                                                  ) : (
                                                    <RoomIcon className="w-2.5 h-2.5 shrink-0" style={{ color: room.strokeColor }} />
                                                  )}
                                                  <span className="truncate max-w-[120px]">
                                                    {room.type || room.name || '—'}
                                                  </span>
                                                </div>
                                                {!room.isCorridor && (
                                                  <DoorOpen className="w-3 h-3 text-amber-500 opacity-60" />
                                                )}
                                              </div>
                                              
                                              {/* Room Center content label */}
                                              {!room.isCorridor ? (
                                                <div className="flex-1 flex items-center justify-center">
                                                  <span 
                                                    className="text-[10px] font-extrabold uppercase tracking-wide truncate block"
                                                    style={{ color: room.criticalZone ? '#DC2626' : room.strokeColor }}
                                                  >
                                                    {room.type || room.name || 'Unconfigured'}
                                                  </span>
                                                </div>
                                              ) : (
                                                <div className="flex-1 flex items-center justify-center">
                                                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Corridor</span>
                                                </div>
                                              )}

                                              {/* Footer area metrics */}
                                              {!room.isCorridor && (
                                                <div className="flex items-center justify-between text-[7px] font-bold text-slate-400 uppercase tracking-wider">
                                                  <span>{room.area > 0 ? `${room.area} m²` : '— m²'}</span>
                                                  {room.capacity > 0 ? <span>Cap: {room.capacity}</span> : <span>— Cap</span>}
                                                </div>
                                              )}
                                            </div>
                                          );
                                        })}
                                      </div>

                                      {/* Bottom Zoom Controls */}
                                      <div className="absolute bottom-0 right-0 bg-white/90 backdrop-blur-md border border-slate-200 rounded-xl px-2.5 py-1.5 flex items-center gap-2 shadow-sm">
                                        <span className="text-[9px] font-black font-mono text-slate-500">
                                          {Math.round(designerScale * 100)}%
                                        </span>
                                        <div className="h-3.5 w-px bg-slate-200" />
                                        <button 
                                          onClick={() => setDesignerScale(prev => Math.max(0.6, prev - 0.1))}
                                          className="w-5 h-5 rounded flex items-center justify-center text-slate-500 hover:bg-slate-100 font-extrabold transition text-xs"
                                        >
                                          -
                                        </button>
                                        <button 
                                          onClick={() => setDesignerScale(prev => Math.min(2.0, prev + 0.1))}
                                          className="w-5 h-5 rounded flex items-center justify-center text-slate-500 hover:bg-slate-100 font-extrabold transition text-xs"
                                        >
                                          +
                                        </button>
                                        <button 
                                          onClick={() => setDesignerScale(1)}
                                          className="w-5 h-5 rounded flex items-center justify-center text-slate-500 hover:bg-slate-100 transition"
                                          title="Reset View"
                                        >
                                          <Maximize2 className="w-3 h-3" />
                                        </button>
                                      </div>

                                    </div>
                                  )}

                                </div>

                                {/* 3. Right Sidebar Properties — only visible when floor plan is started */}
                                {isFloorPlanStarted && (
                                <div className="shrink-0 w-76 bg-white border-l border-slate-200 flex flex-col shadow-sm">
                                  {/* Sidebar Header */}
                                  <div className="px-4 py-3 border-b border-slate-150 bg-slate-50/50 flex items-center justify-between">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-slate-700">Properties</span>
                                  </div>

                                  {/* Sidebar Content */}
                                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                    {(() => {
                                      const selectedRoom = canvasRooms.find(r => r.id === selectedRoomId);
                                      if (!selectedRoom) {
                                        return (
                                          <div className="h-full flex flex-col items-center justify-center text-center p-3 text-slate-400">
                                            <Info className="w-8 h-8 text-slate-300 mb-2" />
                                            <p className="text-[10px] font-bold uppercase tracking-wide">
                                              No Space Selected
                                            </p>
                                            <p className="text-[9px] text-slate-400 mt-1">
                                              Click any room box on the canvas to view and edit its properties.
                                            </p>
                                          </div>
                                        );
                                      }

                                      return (
                                        <div className="space-y-4">
                                          {/* Room Title */}
                                          <div className="bg-slate-50 border border-slate-150 rounded-2xl p-3 flex items-center gap-3">
                                            <div 
                                              className="h-9 w-9 rounded-xl flex items-center justify-center text-white shadow"
                                              style={{ backgroundColor: selectedRoom.strokeColor }}
                                            >
                                              <LayoutGrid className="w-4.5 h-4.5" />
                                            </div>
                                            <div className="leading-tight">
                                              <span className="text-[11px] font-black text-slate-800 tracking-wide block truncate max-w-[170px]">
                                                {selectedRoom.type || 'Unconfigured Space'}
                                              </span>
                                              <span className="text-[9px] text-slate-400 font-bold">
                                                {selectedRoom.subclass || (selectedRoom.name ? selectedRoom.name : 'Select a space type')}
                                              </span>
                                            </div>
                                          </div>

                                          {/* Metrics Badges */}
                                          <div className="grid grid-cols-3 gap-1.5">
                                            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2 text-center">
                                              <span className="text-[10px] font-black text-slate-700 font-mono">
                                                {selectedRoom.area} m²
                                              </span>
                                              <p className="text-[7.5px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Area</p>
                                            </div>
                                            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2 text-center">
                                              <span className="text-[10px] font-black text-slate-700 font-mono">
                                                {selectedRoom.capacity}
                                              </span>
                                              <p className="text-[7.5px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Capacity</p>
                                            </div>
                                            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-2 text-center">
                                              <span className="text-[10px] font-black text-slate-700 font-mono">
                                                {selectedRoom.height} m
                                              </span>
                                              <p className="text-[7.5px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">Height</p>
                                            </div>
                                          </div>

                                          <div className="h-px bg-slate-100" />

                                          {/* Properties Form */}
                                          <div className="space-y-3">
                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">General</span>
                                            
                                            <div>
                                              <label className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Space Name</label>
                                              <input
                                                type="text"
                                                value={selectedRoom.name}
                                                onChange={(e) => {
                                                  const val = e.target.value;
                                                  setCanvasRooms(prev => prev.map(r => {
                                                    if (r.id === selectedRoom.id) {
                                                      let code = '';
                                                      if (r.type === 'Electrical Room') code = 'S-007';
                                                      else if (r.type === 'Meeting Room') code = 'M-001';
                                                      else if (r.type === 'Workstation') code = 'W-012';
                                                      else if (r.type === 'Server Room') code = 'SR-04';
                                                      else if (r.type === 'Corridor') code = 'C-01';
                                                      else code = 'O-02';
                                                      const newSubclass = `${code} - ${val}`;
                                                      return { ...r, name: val, subclass: newSubclass };
                                                    }
                                                    return r;
                                                  }));
                                                }}
                                                className="h-8.5 w-full border border-slate-200 rounded-lg px-2.5 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:border-blue-500"
                                              />
                                            </div>

                                            <div>
                                              <label className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Space Type</label>
                                              <div className="flex gap-1.5 items-center">
                                                <select
                                                  value={selectedRoom.type}
                                                  onChange={(e) => {
                                                    const val = e.target.value;
                                                    setCanvasRooms(prev => prev.map(r => {
                                                      if (r.id === selectedRoom.id) {
                                                        const colors = getSpaceColors(val);
                                                        let code = '';
                                                        if (val === 'Electrical Room') code = 'S-007';
                                                        else if (val === 'Meeting Room') code = 'M-001';
                                                        else if (val === 'Workstation') code = 'W-012';
                                                        else if (val === 'Server Room') code = 'SR-04';
                                                        else if (val === 'Corridor') code = 'C-01';
                                                        else if (val === 'Office') code = 'O-02';
                                                        else code = 'C-99';
                                                        const newSubclass = `${code} - ${r.name || val}`;
                                                        return {
                                                          ...r,
                                                          type: val,
                                                          fillColor: colors.fillColor,
                                                          strokeColor: colors.strokeColor,
                                                          subclass: newSubclass
                                                        };
                                                      }
                                                      return r;
                                                    }));
                                                  }}
                                                  className="h-8.5 flex-1 border border-slate-200 rounded-lg px-2.5 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:border-blue-500"
                                                >
                                                  <option value="">Select Space Type</option>
                                                  {spaceTypes.map(type => (
                                                    <option key={type}>{type}</option>
                                                  ))}
                                                </select>
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    const newType = prompt('Enter custom space type name:');
                                                    if (newType && newType.trim()) {
                                                      const cleanType = newType.trim();
                                                      if (!spaceTypes.includes(cleanType)) {
                                                        setSpaceTypes(prev => [...prev, cleanType]);
                                                      }
                                                      setCanvasRooms(prev => prev.map(r => {
                                                        if (r.id === selectedRoom.id) {
                                                          const colors = getSpaceColors(cleanType);
                                                          const newSubclass = `C-99 - ${r.name || cleanType}`;
                                                          return {
                                                            ...r,
                                                            type: cleanType,
                                                            fillColor: colors.fillColor,
                                                            strokeColor: colors.strokeColor,
                                                            subclass: newSubclass
                                                          };
                                                        }
                                                        return r;
                                                      }));
                                                    }
                                                  }}
                                                  className="h-8.5 px-2 bg-blue-50 border border-blue-200 text-blue-600 rounded-lg text-xs font-bold hover:bg-blue-100 transition flex items-center justify-center gap-1 shrink-0"
                                                  title="Add Custom Type"
                                                >
                                                  <Plus className="w-3.5 h-3.5" />
                                                  <span>Add</span>
                                                </button>
                                              </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-2">
                                              <div>
                                                <label className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Area (m²)</label>
                                                <input
                                                  type="number"
                                                  value={selectedRoom.area || ''}
                                                  onChange={(e) => {
                                                    const val = parseInt(e.target.value) || 0;
                                                    setCanvasRooms(prev => prev.map(r => r.id === selectedRoom.id ? { ...r, area: val } : r));
                                                  }}
                                                  className="h-8.5 w-full border border-slate-200 rounded-lg px-2.5 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:border-blue-500 font-mono"
                                                />
                                              </div>
                                              <div>
                                                <label className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Floor Height (m)</label>
                                                <input
                                                  type="number"
                                                  step="0.1"
                                                  value={selectedRoom.height || ''}
                                                  onChange={(e) => {
                                                    const val = parseFloat(e.target.value) || 0;
                                                    setCanvasRooms(prev => prev.map(r => r.id === selectedRoom.id ? { ...r, height: val } : r));
                                                  }}
                                                  className="h-8.5 w-full border border-slate-200 rounded-lg px-2.5 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:border-blue-500 font-mono"
                                                />
                                              </div>
                                            </div>

                                            <div className="h-px bg-slate-100 pt-1" />

                                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Operations</span>

                                            <div>
                                              <label className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Department</label>
                                              <input
                                                type="text"
                                                value={selectedRoom.department}
                                                onChange={(e) => {
                                                  const val = e.target.value;
                                                  setCanvasRooms(prev => prev.map(r => r.id === selectedRoom.id ? { ...r, department: val } : r));
                                                }}
                                                className="h-8.5 w-full border border-slate-200 rounded-lg px-2.5 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:border-blue-500"
                                              />
                                            </div>

                                            <div>
                                              <label className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Occupancy Capacity</label>
                                              <div className="flex items-center gap-1.5">
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setCanvasRooms(prev => prev.map(r => r.id === selectedRoom.id ? { ...r, capacity: Math.max(0, r.capacity - 1) } : r));
                                                  }}
                                                  className="h-8.5 w-8.5 shrink-0 border border-slate-200 bg-white rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-50 transition"
                                                >
                                                  <Minus className="h-3.5 w-3.5" />
                                                </button>
                                                <span className="flex-1 text-center text-xs font-black font-mono text-slate-800 bg-white border border-slate-200 rounded-lg py-2">
                                                  {selectedRoom.capacity}
                                                </span>
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setCanvasRooms(prev => prev.map(r => r.id === selectedRoom.id ? { ...r, capacity: r.capacity + 1 } : r));
                                                  }}
                                                  className="h-8.5 w-8.5 shrink-0 border border-slate-200 bg-white rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-50 transition"
                                                >
                                                  <Plus className="h-3.5 w-3.5" />
                                                </button>
                                              </div>
                                            </div>

                                            <div>
                                              <label className="text-[8.5px] font-bold text-slate-400 uppercase tracking-wider mb-1 block">Energy Category</label>
                                              <div className="flex gap-1 p-0.5 bg-slate-100 rounded-lg">
                                                {['low', 'medium', 'high'].map((cat) => (
                                                  <button
                                                    key={cat}
                                                    onClick={() => {
                                                      setCanvasRooms(prev => prev.map(r => r.id === selectedRoom.id ? { ...r, energyCategory: cat as any } : r));
                                                    }}
                                                    className={`flex-1 py-1 rounded text-[9px] font-black uppercase tracking-wider transition ${
                                                      selectedRoom.energyCategory === cat
                                                        ? 'bg-white text-blue-600 shadow-sm'
                                                        : 'text-slate-400 hover:text-slate-600'
                                                    }`}
                                                  >
                                                    {cat}
                                                  </button>
                                                ))}
                                              </div>
                                            </div>

                                            <div className="flex items-center justify-between pt-2">
                                              <div className="leading-tight">
                                                <span className="text-[9px] font-extrabold text-slate-700 uppercase tracking-wide block">Critical Zone</span>
                                                <span className="text-[8px] text-slate-400 font-semibold mt-0.5">Triggers priority alerts</span>
                                              </div>
                                              <div className="flex gap-1 p-0.5 bg-slate-100 rounded-lg">
                                                <button
                                                  onClick={() => setCanvasRooms(prev => prev.map(r => r.id === selectedRoom.id ? { ...r, criticalZone: true } : r))}
                                                  className={`px-3 py-1 rounded text-[9px] font-black uppercase tracking-wider transition ${
                                                    selectedRoom.criticalZone
                                                      ? 'bg-red-500 text-white shadow-sm'
                                                      : 'text-slate-400 hover:text-slate-600'
                                                  }`}
                                                >
                                                  ON
                                                </button>
                                                <button
                                                  onClick={() => setCanvasRooms(prev => prev.map(r => r.id === selectedRoom.id ? { ...r, criticalZone: false } : r))}
                                                  className={`px-3 py-1 rounded text-[9px] font-black uppercase tracking-wider transition ${
                                                    !selectedRoom.criticalZone
                                                      ? 'bg-white text-slate-700 shadow-sm'
                                                      : 'text-slate-400 hover:text-slate-600'
                                                  }`}
                                                >
                                                  OFF
                                                </button>
                                              </div>
                                            </div>

                                          </div>
                                        </div>
                                      );
                                    })()}
                                  </div>
                                </div>
                                )}

                              </div>

                            </div>
                          ) : (
                            <div className="space-y-2">
                              {/* Floor List */}
                              <label className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                                Upload DXF file
                              </label>

                              <div className="grid grid-cols-4 gap-2">
                                {getFloorNames(buildingData[activeBuildingTab].floors).map((name, fIdx) => {
                                  const plans = buildingData[activeBuildingTab].floorPlans || {};
                                  const plan = plans[name] || { completed: false, sensors: [], walls: [] };
                                  const isCompleted = plan.completed;
                                  
                                  const isLocked = false;

                                  return (
                                    <button
                                      key={name}
                                      onClick={() => {
                                        if (!isLocked) {
                                          handleEditFloor(activeBuildingTab, name);
                                        }
                                      }}
                                      disabled={isLocked}
                                      className={`p-2.5 rounded-xl border flex items-center justify-between transition text-left group shadow-sm bg-white ${
                                        isLocked
                                          ? 'border-slate-100 opacity-60 cursor-not-allowed bg-slate-50/20'
                                          : 'border-slate-200 hover:border-blue-500 hover:bg-blue-50/10 cursor-pointer'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <Building2 className={`h-3.5 w-3.5 shrink-0 ${isLocked ? 'text-slate-300' : 'text-slate-400 group-hover:text-blue-500'}`} />
                                        <span className={`text-[10px] font-bold truncate ${isLocked ? 'text-slate-400' : 'text-slate-700'}`}>
                                          {name}
                                        </span>
                                      </div>
                                      <div className="shrink-0 flex items-center">
                                        {isCompleted ? (
                                          <div className="h-3.5 w-3.5 rounded-full bg-emerald-500 flex items-center justify-center text-white border border-emerald-600/10">
                                            <Check className="h-2.5 w-2.5 stroke-[3]" />
                                          </div>
                                        ) : isLocked ? (
                                          <Lock className="h-3 w-3 text-slate-350" />
                                        ) : (
                                          <FileText className="h-3 w-3 text-slate-400 group-hover:text-blue-500" />
                                        )}
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Footer links under floors list */}
                              <div className="flex items-center justify-between text-[9px] text-slate-400 font-semibold pt-1 border-t border-slate-100 mt-2">
                                <span>
                                  {buildingData[activeBuildingTab].file 
                                    ? `Linked blueprint: ${buildingData[activeBuildingTab].file}` 
                                    : 'No blueprint file uploaded. Create floor plans manually.'
                                  }
                                </span>
                                <button
                                  onClick={() => {
                                    setBuildingData((prev) => {
                                      const u = [...prev];
                                      u[activeBuildingTab] = {
                                        ...u[activeBuildingTab],
                                        file: null,
                                        showFloorList: false,
                                        floorPlans: initFloorPlans(u[activeBuildingTab].floors)
                                      };
                                      return u;
                                    });
                                  }}
                                  className="text-blue-600 hover:underline font-bold"
                                >
                                  Reset Config
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="flex justify-end pt-1">
                    <Button
                      onClick={() => markComplete('building')}
                      className="text-xs h-8 px-4"
                    >
                      Save Configuration
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {activeSection !== 'building' && completedSections.has('building') && (
            <div className="px-4 py-2.5 grid grid-cols-3 gap-2 text-[10px]">
              <div><span className="text-slate-400">Buildings:</span> <span className="font-bold text-slate-700">{buildingCount}</span></div>
              <div><span className="text-slate-400">Floors:</span> <span className="font-bold text-slate-700">{buildingData.map(b => b.floors).join(', ')}</span></div>
              <div><span className="text-slate-400">Status:</span> <span className="font-bold text-slate-700">Blueprint &amp; Floors Configured</span></div>
            </div>
          )}
        </div>
      </div>

      {/* ── Footer action ── */}
      <div className="shrink-0 border-t border-slate-100 px-6 py-4 flex items-center justify-between gap-3">
        <button
          onClick={onCancel}
          className="text-xs font-bold text-slate-400 hover:text-slate-600 px-3 py-2 transition"
        >
          Cancel Setup
        </button>

        <Button
          onClick={() => isFullyComplete && onComplete({ name: siteName, lat, lng, category, buildingData })}
          disabled={!isFullyComplete}
          className={`text-xs px-5 ${
            isFullyComplete
              ? 'bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/10'
              : 'opacity-50 cursor-not-allowed'
          }`}
        >
          Submit Site
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
