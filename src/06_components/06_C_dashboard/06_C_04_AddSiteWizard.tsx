import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Minus, Upload, Globe, FileText, CheckCircle2,
  ChevronRight, LayoutGrid, Check, Pencil, MapPin,
  Building2, Info, Flame, Thermometer, Droplets, Trash2,
  Sparkles, Lock, Navigation, FileText as FormIcon
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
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

interface AddSiteWizardProps {
  onCancel: () => void;
  onComplete: (siteData: { name: string, lat: string, lng: string, category: string }) => void;
}

type Section = 'info' | 'location' | 'building';

interface SensorInfo {
  id: number;
  type: 'temp' | 'humidity' | 'fire';
  x: number;
  y: number;
}

interface WallInfo {
  id: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

interface FloorPlan {
  completed: boolean;
  sensors: SensorInfo[];
  walls: WallInfo[];
}

interface BuildingInfo {
  name: string;
  floors: number;
  file: string | null;
  showFloorList?: boolean;
  floorPlans?: { [floorName: string]: FloorPlan };
}

const getFloorNames = (count: number) => {
  const list = ['Basement 1'];
  if (count >= 1) list.push('1st Floor');
  if (count >= 2) list.push('Second Floor');
  if (count >= 3) list.push('Third Floor');
  for (let i = 4; i <= count; i++) {
    list.push(`${i}th Floor`);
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
    setBuildingData((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        file: file.name,
        showFloorList: true
      };
      return updated;
    });
  };

  const handleEditFloor = (buildingIdx: number, name: string) => {
    const plans = buildingData[buildingIdx].floorPlans || {};
    const plan = plans[name] || { completed: false, sensors: [], walls: [] };
    setCanvasSensors(plan.sensors || []);
    setCanvasWalls(plan.walls || []);
    setActivePlacementTool(null);
    setWallStart(null);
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

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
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

  const handleSaveFloorPlan = () => {
    if (!activeDesignerFloor) return;
    const { buildingIdx, floorName } = activeDesignerFloor;

    setBuildingData((prev) => {
      const u = [...prev];
      const plans = { ...(u[buildingIdx].floorPlans || {}) };
      plans[floorName] = {
        completed: true,
        sensors: canvasSensors,
        walls: canvasWalls
      };
      u[buildingIdx] = {
        ...u[buildingIdx],
        floorPlans: plans
      };
      return u;
    });

    setActiveDesignerFloor(null);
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
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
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
                        <div className="grid grid-cols-2 gap-2 pt-1">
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
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {/* Floor Plan Designer Workspace */}
                          {activeDesignerFloor && activeDesignerFloor.buildingIdx === activeBuildingTab ? (
                            <div className="border border-slate-200 rounded-xl p-3 bg-white space-y-3 shadow-sm">
                              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                                <div>
                                  <h4 className="text-[10px] font-black text-slate-800 uppercase tracking-wider">
                                    Floor Plan Creator
                                  </h4>
                                  <p className="text-[9px] text-slate-400 font-semibold mt-0.5">
                                    {buildingData[activeDesignerFloor.buildingIdx].name} · {activeDesignerFloor.floorName}
                                  </p>
                                </div>
                                <button
                                  onClick={() => setActiveDesignerFloor(null)}
                                  className="text-[9px] font-bold text-slate-400 hover:text-slate-600 transition"
                                >
                                  Back to List
                                </button>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                                {/* Left Side Tools */}
                                <div className="space-y-2.5">
                                  <div>
                                    <label className={labelCls}>Placements</label>
                                    <div className="grid grid-cols-1 gap-1">
                                      <button
                                        onClick={() => { setActivePlacementTool('temp'); setWallStart(null); }}
                                        className={`h-7 rounded-md flex items-center gap-1.5 px-2 text-[9px] font-black uppercase tracking-wider border transition ${
                                          activePlacementTool === 'temp'
                                            ? 'bg-rose-50 border-rose-300 text-rose-700'
                                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                                        }`}
                                      >
                                        <Thermometer className="h-3 w-3 text-rose-500" />
                                        Temp Sensor
                                      </button>
                                      <button
                                        onClick={() => { setActivePlacementTool('humidity'); setWallStart(null); }}
                                        className={`h-7 rounded-md flex items-center gap-1.5 px-2 text-[9px] font-black uppercase tracking-wider border transition ${
                                          activePlacementTool === 'humidity'
                                            ? 'bg-sky-50 border-sky-300 text-sky-700'
                                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                                        }`}
                                      >
                                        <Droplets className="h-3 w-3 text-sky-500" />
                                        Humidity Sensor
                                      </button>
                                      <button
                                        onClick={() => { setActivePlacementTool('fire'); setWallStart(null); }}
                                        className={`h-7 rounded-md flex items-center gap-1.5 px-2 text-[9px] font-black uppercase tracking-wider border transition ${
                                          activePlacementTool === 'fire'
                                            ? 'bg-amber-50 border-amber-300 text-amber-700'
                                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                                        }`}
                                      >
                                        <Flame className="h-3 w-3 text-amber-500" />
                                        Fire Sensor
                                      </button>
                                      <button
                                        onClick={() => { setActivePlacementTool('wall'); setWallStart(null); }}
                                        className={`h-7 rounded-md flex items-center gap-1.5 px-2 text-[9px] font-black uppercase tracking-wider border transition ${
                                          activePlacementTool === 'wall'
                                            ? 'bg-slate-100 border-slate-350 text-slate-700'
                                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                                        }`}
                                      >
                                        <LayoutGrid className="h-3 w-3 text-slate-500" />
                                        Draw Wall
                                      </button>
                                    </div>
                                  </div>

                                  <div className="pt-2 border-t border-slate-100 space-y-1">
                                    <button
                                      onClick={handleAutoGenerateLayout}
                                      className="w-full h-7 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-md flex items-center justify-center gap-1 text-[9px] font-black uppercase tracking-wider transition"
                                    >
                                      <Sparkles className="h-3 w-3" />
                                      Auto-Generate
                                    </button>
                                    <button
                                      onClick={handleClearCanvas}
                                      className="w-full h-7 bg-white hover:bg-slate-55 text-slate-400 border border-slate-200 rounded-md flex items-center justify-center gap-1 text-[9px] font-bold transition"
                                    >
                                      <Trash2 className="h-3 w-3" />
                                      Clear Layout
                                    </button>
                                  </div>
                                </div>

                                {/* Interactive Drawing Screen */}
                                <div className="md:col-span-3">
                                  <label className={labelCls}>Interactive Floor Layout</label>
                                  <div
                                    onClick={handleCanvasClick}
                                    className="h-[160px] bg-slate-900 border border-slate-800 rounded-xl relative overflow-hidden cursor-crosshair flex items-center justify-center"
                                  >
                                    <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:16px_16px]" />
                                    
                                    {canvasSensors.length === 0 && canvasWalls.length === 0 ? (
                                      <div className="relative z-10 text-center pointer-events-none p-3 max-w-[200px]">
                                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                                          {activePlacementTool 
                                            ? `Click grid to place ${activePlacementTool}`
                                            : 'Select tool or click Auto-Generate'
                                          }
                                        </p>
                                      </div>
                                    ) : (
                                      <svg className="absolute inset-0 w-full h-full pointer-events-none">
                                        {/* Walls */}
                                        {canvasWalls.map((wall) => (
                                          <line
                                            key={wall.id}
                                            x1={wall.x1}
                                            y1={wall.y1}
                                            x2={wall.x2}
                                            y2={wall.y2}
                                            stroke="#475569"
                                            strokeWidth="2.5"
                                          />
                                        ))}

                                        {/* Wall start preview */}
                                        {wallStart && (
                                          <circle
                                            cx={wallStart.x}
                                            cy={wallStart.y}
                                            r="4"
                                            fill="#38bdf8"
                                            className="animate-pulse"
                                          />
                                        )}

                                        {/* Sensors */}
                                        {canvasSensors.map((sensor) => {
                                          const isTemp = sensor.type === 'temp';
                                          const isHumid = sensor.type === 'humidity';
                                          const color = isTemp ? '#f43f5e' : isHumid ? '#0ea5e9' : '#f59e0b';
                                          return (
                                            <g key={sensor.id}>
                                              <circle
                                                cx={sensor.x}
                                                cy={sensor.y}
                                                r="10"
                                                fill={color}
                                                fillOpacity="0.2"
                                                stroke={color}
                                                strokeWidth="1.2"
                                              />
                                              <circle cx={sensor.x} cy={sensor.y} r="2.5" fill={color} />
                                              <text
                                                x={sensor.x}
                                                y={sensor.y + 2.5}
                                                textAnchor="middle"
                                                fill={color}
                                                fontSize="7"
                                                fontWeight="bold"
                                              >
                                                {sensor.type[0].toUpperCase()}
                                              </text>
                                            </g>
                                          );
                                        })}
                                      </svg>
                                    )}

                                    {activePlacementTool && (
                                      <div className="absolute top-2 left-2 bg-slate-800/80 border border-slate-700 text-slate-300 px-1.5 py-0.5 rounded text-[8px] font-mono pointer-events-none uppercase tracking-wider">
                                        Tool: {activePlacementTool}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex justify-end gap-1.5 border-t border-slate-100 pt-2.5">
                                <button
                                  onClick={() => setActiveDesignerFloor(null)}
                                  className="h-7 px-3 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-500 hover:bg-slate-50 transition"
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={handleSaveFloorPlan}
                                  className="h-7 px-3 rounded-md bg-blue-600 hover:bg-blue-700 text-[10px] font-bold text-white shadow-md shadow-blue-600/10 transition"
                                >
                                  Save Floor Plan
                                </button>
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
                                  
                                  // Lock the last floor dynamically if first floor is not completed to show Lock mockup state
                                  const is1stFloorCompleted = plans['1st Floor']?.completed;
                                  const isLocked = name === 'Third Floor' && !is1stFloorCompleted;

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
          onClick={() => isFullyComplete && onComplete({ name: siteName, lat, lng, category })}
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
