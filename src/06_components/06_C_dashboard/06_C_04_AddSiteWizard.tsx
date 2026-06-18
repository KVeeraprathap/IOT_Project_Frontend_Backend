import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Minus, Upload, Globe, FileText, CheckCircle2,
  ChevronRight, LayoutGrid, Check, Pencil, MapPin,
  Building2, Info, Flame, Thermometer, Droplets, Trash2,
  Sparkles, Lock, Navigation, FileText as FormIcon,
  Users, Monitor, Database, Zap, Undo2, Redo2, RotateCcw, Maximize2,
  DoorOpen, AlertTriangle, FileSpreadsheet, Search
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

// Google Maps key (for Places search of business/site names). Falls back to OSM.
const RAW_GOOGLE_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY as string | undefined;
const GOOGLE_KEY =
  RAW_GOOGLE_KEY && RAW_GOOGLE_KEY !== 'your_google_maps_api_key_here'
    ? RAW_GOOGLE_KEY
    : undefined;

// Known SITE / business names → branch locations. Always searchable, no API needed.
// Matched by substring on `keywords`, so typing "innowell" lists every Innowell branch.
const LOCAL_SITES: Array<{ keywords: string[]; name: string; address: string; lat: number; lng: number }> = [
  { keywords: ['innowell'], name: 'Innowell Engineering International — Maduravoyal', address: 'Innowell Engineering International, Maduravoyal, Chennai, Tamil Nadu, 600095, India', lat: 13.0601732, lng: 80.1665988 },
  { keywords: ['innowell'], name: 'Innowell — Sivakasi', address: 'Innowell, Sivakasi, Virudhunagar, Tamil Nadu, 626123, India', lat: 9.4533, lng: 77.798 },
  { keywords: ['innowell'], name: 'Innowell — Hyderabad', address: 'Innowell, HITEC City, Hyderabad, Telangana, 500081, India', lat: 17.4435, lng: 78.3772 },
  { keywords: ['innowell'], name: 'Innowell — Bengaluru', address: 'Innowell, Whitefield, Bengaluru, Karnataka, 560066, India', lat: 12.9698, lng: 77.7499 },
  { keywords: ['vel tech', 'veltech'], name: 'Vel Tech R&D Institute — Avadi', address: 'Vel Tech Rangarajan Dr. Sagunthala R&D Institute, Avadi, Chennai, Tamil Nadu, 600062, India', lat: 13.1894, lng: 80.1064 },
];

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
      // Zoom in to street level so the picked location is clearly visible
      // (keeping the current zoom made country-level moves look like nothing happened).
      const targetZoom = Math.max(map.getZoom(), 16);
      map.flyTo([lat, lng], targetZoom, { animate: true, duration: 0.8 });
      prevRef.current = { lat, lng };
    }
  }, [lat, lng, map]);
  return null;
}

// Show ALL search matches on the map and frame them so the client can see/pick.
function FitToResults({
  results,
  onPick,
}: {
  results: Array<{ id: string; name: string; lat: number; lng: number }>;
  onPick: (r: any) => void;
}) {
  const map = useMapEvents({});
  const prevKey = useRef('');
  useEffect(() => {
    if (results.length === 0) return;
    const key = results.map((r) => `${r.lat},${r.lng}`).join('|');
    if (key === prevKey.current) return;
    prevKey.current = key;
    if (results.length === 1) {
      map.flyTo([results[0].lat, results[0].lng], 15, { animate: true, duration: 0.6 });
    } else {
      const bounds = L.latLngBounds(results.map((r) => [r.lat, r.lng] as [number, number]));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 13 });
    }
  }, [results, map]);

  return (
    <>
      {results.map((r) => (
        <Marker
          key={r.id}
          position={[r.lat, r.lng]}
          eventHandlers={{ click: () => onPick(r) }}
        />
      ))}
    </>
  );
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

const getFloorNames = (groundCount: number, basementCount: number) => {
  const list: string[] = [];
  for (let i = basementCount; i >= 1; i--) {
    list.push(`Basement ${i}`);
  }
  if (groundCount >= 1) list.push('Ground Floor');
  if (groundCount >= 2) list.push('First Floor');
  if (groundCount >= 3) list.push('Second Floor');
  if (groundCount >= 4) list.push('Third Floor');
  for (let i = 5; i <= groundCount; i++) {
    list.push(`${i - 1}th Floor`);
  }
  return list;
};

const initFloorPlans = (groundCount: number, basementCount: number = 1): { [floorName: string]: FloorPlan } => {
  const plans: { [floorName: string]: FloorPlan } = {};
  const names = getFloorNames(groundCount, basementCount);
  names.forEach(name => {
    if (name === 'Basement 1') {
      plans[name] = {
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
      };
    } else {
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
  const [category, setCategory] = useState('Corporate Campus');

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
  // Multiple geocode matches for what the client typed — they pick the right one.
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const locationBoxRef = useRef<HTMLDivElement>(null);
  const locationInputRef = useRef<HTMLInputElement>(null);

  // Scroll to + focus the location search field (used by the "Select Your Location" map overlay).
  const focusLocationSearch = () => {
    locationBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => locationInputRef.current?.focus(), 300);
  };

  // When the results open, scroll the field up so the dropdown has room below it
  // (otherwise it falls off the bottom and the page scrolls instead).
  useEffect(() => {
    if (showSearchResults && searchResults.length > 0) {
      locationBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [showSearchResults, searchResults.length]);
  const [lastEdited, setLastEdited] = useState<'search' | 'manual'>('search');
  // Flag to prevent useEffect re-trigger when locationSearch is updated programmatically
  const programmaticSearchUpdate = useRef(false);

  // Initial state is intentionally empty ("Select Your Location") — the location
  // only fills once the client searches a place or clicks the map.

  // Synchronize building coordinates with site coordinates when site location changes
  useEffect(() => {
    if (latNum !== null && lngNum !== null) {
      setBuildingData((prev) => {
        return prev.map((b, idx) => {
          const isDefaultLat = !b.lat || b.lat === '12.9026° N' || b.lat === '12.9026';
          const isDefaultLng = !b.lng || b.lng === '80.2183° E' || b.lng === '80.2183';
          if (isDefaultLat && isDefaultLng) {
            // Apply slight physical grid spread: 0.0001° is approx 11 meters
            const offsets = [
              [0, 0],
              [0.00008, -0.00006],
              [-0.00008, 0.00006],
              [0.00008, 0.00006],
              [-0.00008, -0.00006],
              [0, -0.00009],
              [0, 0.00009],
            ];
            const off = offsets[idx % offsets.length];
            const newLat = latNum + off[0];
            const newLng = lngNum + off[1];
            return {
              ...b,
              lat: `${Math.abs(newLat).toFixed(6)}° ${newLat >= 0 ? 'N' : 'S'}`,
              lng: `${Math.abs(newLng).toFixed(6)}° ${newLng >= 0 ? 'E' : 'W'}`,
            };
          }
          return b;
        });
      });
    }
  }, [latNum, lngNum]);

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
          programmaticSearchUpdate.current = true;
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
    
    let url: string;
    if (lastEdited === 'search') {
      if (!locationSearch) return;
      const lowerQuery = locationSearch.toLowerCase();
      if (lowerQuery.includes('innowell')) {
        const newLat = 13.0601732;
        const newLng = 80.1665988;
        setLatNum(newLat);
        setLngNum(newLng);
        setLat(`${Math.abs(newLat).toFixed(4)}° ${newLat >= 0 ? 'N' : 'S'}`);
        setLng(`${Math.abs(newLng).toFixed(4)}° ${newLng >= 0 ? 'E' : 'W'}`);
        
        setAddress("Innowell Engineering International, Maduravoyal, Chennai, Tamil Nadu, 600095, India");
        programmaticSearchUpdate.current = true;
        setLocationSearch("Innowell Engineering International, Maduravoyal, Chennai, Tamil Nadu, 600095, India");
        setCityName("Chennai");
        setStateName("Tamil Nadu");
        setPostalCode("600095");
        setCountry("India");
        setGeoCodeFlash(true);
        setTimeout(() => setGeoCodeFlash(false), 1800);
        return;
      } else if (lowerQuery.includes('vel tech') || lowerQuery.includes('veltech')) {
        const newLat = 13.1894;
        const newLng = 80.1064;
        setLatNum(newLat);
        setLngNum(newLng);
        setLat(`${Math.abs(newLat).toFixed(4)}° ${newLat >= 0 ? 'N' : 'S'}`);
        setLng(`${Math.abs(newLng).toFixed(4)}° ${newLng >= 0 ? 'E' : 'W'}`);
        
        setAddress("Vel Tech Rangarajan Dr. Sagunthala R&D Institute of Science and Technology, Avadi, Chennai, Tamil Nadu, 600062, India");
        programmaticSearchUpdate.current = true;
        setLocationSearch("Vel Tech Rangarajan Dr. Sagunthala R&D Institute of Science and Technology, Avadi, Chennai, Tamil Nadu, 600062, India");
        setCityName("Chennai");
        setStateName("Tamil Nadu");
        setPostalCode("600062");
        setCountry("India");
        setGeoCodeFlash(true);
        setTimeout(() => setGeoCodeFlash(false), 1800);
        return;
      }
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

  // Fetch ALL matches for the typed query so the client can choose the right one.
  // Normalized result shape: { id, name, address, lat, lng }
  const searchLocations = useCallback(async (query: string) => {
    const q = query.trim();
    if (q.length < 3) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }
    setIsGeocoding(true);
    try {
      let results: Array<{ id: string; name: string; address: string; lat: number; lng: number }> = [];

      // 0) Known site/business names — always available, shown first, no API needed.
      const ql = q.toLowerCase();
      const localMatches = LOCAL_SITES
        .filter((s) => s.keywords.some((k) => ql.includes(k) || k.includes(ql)))
        .map((s, i) => ({ id: `l${i}`, name: s.name, address: s.address, lat: s.lat, lng: s.lng }));
      results.push(...localMatches);

      // 1) Google Places Text Search (New) — handles business / site names like "Innowell".
      if (GOOGLE_KEY) {
        try {
          const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': GOOGLE_KEY,
              'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.location',
            },
            body: JSON.stringify({ textQuery: q, maxResultCount: 8 }),
          });
          if (res.ok) {
            const data = await res.json();
            results = (data.places || [])
              .map((p: any, i: number) => ({
                id: `g${i}`,
                name: p.displayName?.text || p.formattedAddress || 'Location',
                address: p.formattedAddress || p.displayName?.text || '',
                lat: p.location?.latitude,
                lng: p.location?.longitude,
              }))
              .filter((r: any) => typeof r.lat === 'number' && typeof r.lng === 'number');
          } else {
            console.warn('[Places] search failed:', res.status, await res.text());
          }
        } catch (err) {
          console.warn('[Places] request error, falling back to OSM:', err);
        }
      }

      // 2) Fallback: OpenStreetMap (good for cities / plain place names).
      if (results.length === 0) {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&addressdetails=1&limit=8`;
        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          results = (Array.isArray(data) ? data : []).map((r: any, i: number) => ({
            id: `${r.place_id || `n${i}`}`,
            name: r.display_name?.split(',')[0] || 'Location',
            address: r.display_name || '',
            lat: parseFloat(r.lat),
            lng: parseFloat(r.lon),
          }));
        }
      }

      setSearchResults(results);
      setShowSearchResults(true);
    } catch (_) {
      setSearchResults([]);
      setShowSearchResults(true);
    } finally {
      setIsGeocoding(false);
    }
  }, []);

  // Apply the location the client picked from the results dropdown.
  const applySearchResult = (result: { name: string; address: string; lat: number; lng: number }) => {
    const newLat = result.lat;
    const newLng = result.lng;
    setLatNum(newLat);
    setLngNum(newLng);
    setLat(`${Math.abs(newLat).toFixed(4)}° ${newLat >= 0 ? 'N' : 'S'}`);
    setLng(`${Math.abs(newLng).toFixed(4)}° ${newLng >= 0 ? 'E' : 'W'}`);
    setAddress(result.address || result.name || '');

    // Mark programmatic so the debounce effect doesn't re-search this value.
    programmaticSearchUpdate.current = true;
    setLocationSearch(result.address || result.name || '');
    setShowSearchResults(false);
    setSearchResults([]);
    setGeoCodeFlash(true);
    setTimeout(() => setGeoCodeFlash(false), 1800);
  };

  useEffect(() => {
    // Skip if locationSearch was updated programmatically (from a picked result or map click reverse geocode)
    if (programmaticSearchUpdate.current) {
      programmaticSearchUpdate.current = false;
      return;
    }
    const timer = setTimeout(() => {
      // Typed site/location name → show a choosable list of matches.
      // Structured (manual) edits → keep the existing auto-geocode behaviour.
      if (lastEdited === 'search') {
        searchLocations(locationSearch);
      } else {
        forwardGeocode();
      }
    }, 500); // snappy: dropdown appears ~half a second after typing
    return () => clearTimeout(timer);
  }, [locationSearch, cityName, stateName, postalCode, country, locationMode, lastEdited, forwardGeocode, searchLocations]);

  // Forward geocode based on Site Name
  const geocodeSiteName = useCallback(async (query: string) => {
    if (!query || query.trim().length < 3) return;
    
    const lowerQuery = query.toLowerCase();
    if (lowerQuery.includes('innowell')) {
      const newLat = 13.0601732;
      const newLng = 80.1665988;
      
      setLatNum(newLat);
      setLngNum(newLng);
      setLat(`${Math.abs(newLat).toFixed(4)}° ${newLat >= 0 ? 'N' : 'S'}`);
      setLng(`${Math.abs(newLng).toFixed(4)}° ${newLng >= 0 ? 'E' : 'W'}`);
      
      setAddress("Innowell Engineering International, Maduravoyal, Chennai, Tamil Nadu, 600095, India");
      programmaticSearchUpdate.current = true;
      setLocationSearch("Innowell Engineering International, Maduravoyal, Chennai, Tamil Nadu, 600095, India");
      setCityName("Chennai");
      setStateName("Tamil Nadu");
      setPostalCode("600095");
      setCountry("India");
      
      setGeoCodeFlash(true);
      setGeocodeSuccess(true);
      setTimeout(() => {
        setGeoCodeFlash(false);
        setGeocodeSuccess(false);
      }, 1800);
      return;
    } else if (lowerQuery.includes('vel tech') || lowerQuery.includes('veltech')) {
      const newLat = 13.1894;
      const newLng = 80.1064;
      
      setLatNum(newLat);
      setLngNum(newLng);
      setLat(`${Math.abs(newLat).toFixed(4)}° ${newLat >= 0 ? 'N' : 'S'}`);
      setLng(`${Math.abs(newLng).toFixed(4)}° ${newLng >= 0 ? 'E' : 'W'}`);
      
      setAddress("Vel Tech Rangarajan Dr. Sagunthala R&D Institute of Science and Technology, Avadi, Chennai, Tamil Nadu, 600062, India");
      programmaticSearchUpdate.current = true;
      setLocationSearch("Vel Tech Rangarajan Dr. Sagunthala R&D Institute of Science and Technology, Avadi, Chennai, Tamil Nadu, 600062, India");
      setCityName("Chennai");
      setStateName("Tamil Nadu");
      setPostalCode("600062");
      setCountry("India");
      
      setGeoCodeFlash(true);
      setGeocodeSuccess(true);
      setTimeout(() => {
        setGeoCodeFlash(false);
        setGeocodeSuccess(false);
      }, 1800);
      return;
    }
    
    setIsGeocoding(true);
    setGeocodeSuccess(false);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&addressdetails=1`;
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
          
          const addr = firstResult.address || {};
          
          if (firstResult.display_name) {
            setAddress(firstResult.display_name);
            programmaticSearchUpdate.current = true;
            setLocationSearch(firstResult.display_name);
          }
          
          const newCity = addr.city || addr.town || addr.village || addr.suburb || '';
          if (newCity) setCityName(newCity);
          if (addr.state) setStateName(addr.state);
          if (addr.postcode) setPostalCode(addr.postcode);
          if (addr.country) setCountry(addr.country);
          
          setGeoCodeFlash(true);
          setGeocodeSuccess(true);
          setTimeout(() => {
            setGeoCodeFlash(false);
            setGeocodeSuccess(false);
          }, 1800);
        }
      }
    } catch (_) {
      // silently fail
    } finally {
      setIsGeocoding(false);
    }
  }, []);

  // Debounced effect for Site Name geocoding
  useEffect(() => {
    if (!siteName || siteName.trim().length < 3) return;
    if (siteName === 'TNP1-Chennai Site') return;

    const timer = setTimeout(() => {
      geocodeSiteName(siteName);
    }, 1500);

    return () => clearTimeout(timer);
  }, [siteName, geocodeSiteName]);

  // Flash class applied to auto-filled inputs
  const flashCls = geocodeFlash
    ? 'ring-2 ring-emerald-400 ring-offset-1 border-emerald-400 bg-emerald-50/40 transition-all duration-300'
    : '';

  // Start with 0 buildings — the client adds them with "+" (count grows 01, 02, …).
  const [buildingCount, setBuildingCount] = useState(0);
  const [activeBuildingTab, setActiveBuildingTab] = useState(0);
  const [buildingData, setBuildingData] = useState<Array<BuildingInfo>>([]);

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

  // NOTE: keep each state setter PURE (no nested setState) — nesting setBuildingData
  // inside the setBuildingCount updater double-fires under React StrictMode and adds
  // two buildings per click.
  const handleIncrementBuildings = () => {
    setBuildingData((prevData) => [
      ...prevData,
      {
        name: `Building ${prevData.length + 1}`,
        floors: 1,
        groundFloors: 1,
        basementFloors: 0,
        lat: '12.9026° N',
        lng: '80.2183° E',
        address: '',
        file: null,
        showFloorList: false,
        floorPlans: initFloorPlans(1, 0),
      },
    ]);
    setBuildingCount((prev) => prev + 1);
  };

  const handleDecrementBuildings = () => {
    if (buildingCount <= 0) return;
    setBuildingData((prevData) => prevData.slice(0, -1));
    setBuildingCount((prev) => Math.max(0, prev - 1));
    setActiveBuildingTab((t) => Math.max(0, Math.min(t, buildingCount - 2)));
  };

  const handleUpdateFloors = useCallback((buildingIdx: number, groundDelta: number, basementDelta: number) => {
    setBuildingData((prev) => {
      const u = [...prev];
      const b = u[buildingIdx];
      const currentG = b.groundFloors !== undefined ? b.groundFloors : Math.max(1, b.floors - 1);
      const currentB = b.basementFloors !== undefined ? b.basementFloors : 1;
      
      const nextG = Math.max(1, currentG + groundDelta);
      const nextB = Math.max(0, currentB + basementDelta);
      const nextTotal = nextG + nextB;
      
      const existingPlans = b.floorPlans || {};
      const floorNames = getFloorNames(nextG, nextB);
      const updatedPlans: { [floorName: string]: FloorPlan } = {};
      floorNames.forEach(name => {
        updatedPlans[name] = existingPlans[name] || { completed: false, sensors: [], walls: [] };
      });
      
      if (updatedPlans['Basement 1']) {
        if (!updatedPlans['Basement 1'].completed) {
          updatedPlans['Basement 1'].completed = true;
          updatedPlans['Basement 1'].sensors = [
            { id: 1, type: 'temp', x: 120, y: 80 },
            { id: 2, type: 'fire', x: 260, y: 110 }
          ];
          updatedPlans['Basement 1'].walls = [
            { id: 101, x1: 20, y1: 20, x2: 380, y2: 20 },
            { id: 102, x1: 20, y1: 200, x2: 380, y2: 200 },
            { id: 103, x1: 20, y1: 20, x2: 20, y2: 200 },
            { id: 104, x1: 380, y1: 20, x2: 380, y2: 200 }
          ];
        }
      }
      
      u[buildingIdx] = {
        ...b,
        floors: nextTotal,
        groundFloors: nextG,
        basementFloors: nextB,
        floorPlans: updatedPlans
      };
      return u;
    });
  }, []);

  // Parse a DXF text blob into canvas-normalized walls (shared by per-floor uploads).
  const parseDxfWalls = (result: string): WallInfo[] => {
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
            addWall(verts[i].x, verts[i].y, verts[i + 1].x, verts[i + 1].y);
          }
          if (ent.shape === true || ent.closed === true) {
            addWall(verts[verts.length - 1].x, verts[verts.length - 1].y, verts[0].x, verts[0].y);
          }
        }
      });
    }

    if (newWalls.length === 0) return [];

    // Normalize into the ~360x140 drawing-area coordinate space.
    const canvasWidth = 360;
    const canvasHeight = 140;
    const padding = 20;

    const width = (maxX - minX) || 1;
    const height = (maxY - minY) || 1;
    const scale = Math.min(
      (canvasWidth - padding * 2) / width,
      (canvasHeight - padding * 2) / height
    );

    const offsetX = (canvasWidth - width * scale) / 2 + padding;
    const offsetY = (canvasHeight - height * scale) / 2 + padding;

    return newWalls.map((w) => ({
      id: w.id,
      x1: (w.x1 - minX) * scale + offsetX,
      // DXF uses Y-up, SVG uses Y-down, so invert Y
      y1: canvasHeight - (w.y1 - minY) * scale + offsetY - padding,
      x2: (w.x2 - minX) * scale + offsetX,
      y2: canvasHeight - (w.y2 - minY) * scale + offsetY - padding,
    }));
  };

  // Upload a DXF for ONE specific floor — each floor can have its own blueprint.
  const handleUploadFloorFile = (
    buildingIdx: number,
    floorName: string,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Allow re-selecting the same file name later.
    e.target.value = '';

    const reader = new FileReader();
    reader.onload = (evt) => {
      const result = evt.target?.result as string;
      if (!result) return;

      let walls: WallInfo[] = [];
      try {
        walls = parseDxfWalls(result);
      } catch (err) {
        console.error('DXF Parse Error:', err);
      }

      setBuildingData((prev) => {
        const updated = [...prev];
        const building = updated[buildingIdx];
        const plans = { ...(building.floorPlans || {}) };
        const existing = plans[floorName] || { completed: false, sensors: [], walls: [] };

        plans[floorName] = {
          ...existing,
          walls: walls.length > 0 ? walls : existing.walls,
          file: file.name,
          completed: true,
        };

        updated[buildingIdx] = { ...building, floorPlans: plans };
        return updated;
      });
    };
    reader.readAsText(file);
  };

  // Remove a single floor's uploaded blueprint.
  const handleRemoveFloorFile = (buildingIdx: number, floorName: string) => {
    setBuildingData((prev) => {
      const updated = [...prev];
      const building = updated[buildingIdx];
      const plans = { ...(building.floorPlans || {}) };
      const existing = plans[floorName];
      if (!existing) return prev;
      plans[floorName] = { ...existing, file: null, completed: false };
      updated[buildingIdx] = { ...building, floorPlans: plans };
      return updated;
    });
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

  // ── Auto-save validation: a section is "Saved" the moment its required fields are valid ──
  const infoValid =
    siteName.trim() !== '' && category.trim() !== '';
  const locationValid =
    (lat.trim() !== '' && lng.trim() !== '') || (latNum !== null && lngNum !== null);
  // A building is complete only when it has a name, floors, AND every floor is
  // configured — a DXF uploaded or a floor plan created.
  const buildingValid =
    buildingData.length > 0 &&
    buildingData.every((b) => {
      if (b.name.trim() === '' || b.floors <= 0) return false;
      const floorNames = getFloorNames(
        b.groundFloors ?? (b.floors - 1),
        b.basementFloors ?? 1
      );
      const plans = b.floorPlans || {};
      return floorNames.every((fn) => {
        const p = plans[fn];
        return !!p && (!!p.file || !!p.completed);
      });
    });

  // Keep completedSections in sync with field validity — no manual save needed.
  useEffect(() => {
    setCompletedSections((prev) => {
      const next = new Set(prev);
      const sync = (section: Section, ok: boolean) =>
        ok ? next.add(section) : next.delete(section);
      sync('info', infoValid);
      sync('location', locationValid);
      sync('building', buildingValid);
      // Skip the state update if nothing actually changed.
      if (next.size === prev.size && [...next].every((s) => prev.has(s))) return prev;
      return next;
    });
  }, [infoValid, locationValid, buildingValid]);

  const steps = [
    { id: 'info' as Section, num: 1, label: 'Site Info', icon: Info },
    { id: 'location' as Section, num: 2, label: 'Location', icon: MapPin },
    { id: 'building' as Section, num: 3, label: 'BuildingConfig', icon: Building2 },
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
                  {/* Site Name + Site Type */}
                  <div className="grid grid-cols-2 gap-3">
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
                      <label className={labelCls}>Site Type *</label>
                      <input
                        type="text"
                        list="site-types"
                        value={category}
                        onChange={(e) => setCategory(e.target.value)}
                        className={inputCls}
                        placeholder="Select or type site type"
                      />
                      <datalist id="site-types">
                        <option value="Corporate Campus" />
                        <option value="Industrial Park" />
                        <option value="Research Facility" />
                        <option value="Government Complex" />
                        <option value="Commercial Mall" />
                        <option value="Healthcare Wing" />
                        <option value="Education Campus" />
                      </datalist>
                      <span className="text-[9px] text-slate-400 mt-0.5 block">e.g. Factory, Offices, Campus</span>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Collapsed summary */}
          {activeSection !== 'info' && completedSections.has('info') && (
            <div className="px-4 py-2.5 flex items-center gap-6 text-[10px]">
              <div><span className="text-slate-400">Site:</span> <span className="font-bold text-slate-700">{siteName}</span></div>
              <div><span className="text-slate-400">Site Type:</span> <span className="font-bold text-slate-700">{category}</span></div>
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

                  {/* Map mode label */}
                  <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg w-fit">
                    <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-white text-blue-600 shadow-sm border border-slate-200">
                      <Navigation className="h-3 w-3" />
                      Select on Map
                    </span>
                  </div>

                  {/* Interactive Map — always visible */}
                  <div className="rounded-xl overflow-hidden border border-slate-200 shadow-inner" style={{ height: '380px', position: 'relative', zIndex: 0 }}>
                    <MapContainer
                      center={latNum !== null && lngNum !== null ? [latNum, lngNum] : [12.9234, 80.2303]}
                      zoom={13}
                      style={{ height: '100%', width: '100%' }}
                      scrollWheelZoom={true}
                    >
                      <TileLayer
                        attribution="&copy; Google Maps"
                        url="https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}"
                      />
                      {/* Click-to-pin only active in map mode */}
                      {locationMode === 'map' && (
                        <MapClickHandler onLocationSelect={handleMapLocationSelect} />
                      )}
                      {/* Show all search matches as pins (and frame them) so the client can pick */}
                      {showSearchResults && searchResults.length > 0 ? (
                        <FitToResults results={searchResults} onPick={applySearchResult} />
                      ) : (
                        <>
                          {/* Fly to updated coords in either mode */}
                          <MapFlyTo lat={latNum} lng={lngNum} />
                          {latNum !== null && lngNum !== null && (
                            <Marker position={[latNum, lngNum]} />
                          )}
                        </>
                      )}
                    </MapContainer>

                    {/* Geocoding spinner */}
                    {isGeocoding && (
                      <div className="absolute top-2 left-2 z-[1000] bg-white/90 backdrop-blur-sm border border-slate-200 rounded-lg px-2.5 py-1 flex items-center gap-1.5 text-[10px] font-bold text-slate-600 shadow">
                        <div className="h-2.5 w-2.5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                        Detecting address…
                      </div>
                    )}

                    {/* "Select Your Location" overlay — shown until a location is picked */}
                    {(latNum === null || lngNum === null) && (
                      <button
                        type="button"
                        onClick={focusLocationSearch}
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[1000] flex items-center gap-2.5 bg-white/95 backdrop-blur border border-slate-200 rounded-2xl px-6 py-3.5 shadow-xl hover:bg-white hover:shadow-2xl transition"
                      >
                        <Search className="h-4 w-4 text-slate-500" />
                        <span className="text-sm font-bold text-slate-700">Select Your Location</span>
                      </button>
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
                  <div className="flex flex-col gap-2 pt-2" ref={locationBoxRef}>
                    <label className={labelCls}>Location *</label>
                    <div className="relative">
                      <div
                        className="flex items-center justify-between border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 hover:bg-slate-100 transition focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500"
                      >
                        <input
                          ref={locationInputRef}
                          type="text"
                          value={locationSearch}
                          onChange={(e) => {
                            setLocationSearch(e.target.value);
                            setLastEdited('search');
                          }}
                          onFocus={() => { if (searchResults.length > 0) setShowSearchResults(true); }}
                          placeholder="Search site location"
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

                      {/* ── Matches dropdown — client chooses which location ── */}
                      {showSearchResults && (
                        <div className="absolute left-0 right-0 top-full mt-1 z-[1100] bg-white border border-slate-200 rounded-lg shadow-xl max-h-60 overflow-y-auto overscroll-contain">
                          <div className="sticky top-0 flex items-center justify-between px-3 py-1.5 border-b border-slate-100 bg-slate-50">
                            <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider">
                              {isGeocoding ? 'Searching…' : `${searchResults.length} location${searchResults.length === 1 ? '' : 's'} found`}
                            </span>
                            <button
                              onClick={() => setShowSearchResults(false)}
                              className="text-slate-400 hover:text-slate-600 text-[10px] font-bold"
                            >
                              ✕
                            </button>
                          </div>
                          {searchResults.length === 0 && !isGeocoding ? (
                            <div className="px-3 py-3 text-[10px] text-slate-400 font-semibold text-center">
                              No matches. Try a more specific name, or pin it on the map.
                            </div>
                          ) : (
                            searchResults.map((r, idx) => (
                              <button
                                key={`${r.id || idx}`}
                                onClick={() => applySearchResult(r)}
                                className="w-full text-left px-3 py-2 flex items-start gap-2 hover:bg-blue-50/60 transition border-b border-slate-50 last:border-0"
                              >
                                <MapPin className="h-3.5 w-3.5 text-blue-500 shrink-0 mt-0.5" />
                                <div className="min-w-0">
                                  <span className="text-[11px] font-bold text-slate-700 block truncate">
                                    {r.name}
                                  </span>
                                  <span className="text-[9px] text-slate-400 font-semibold block truncate">
                                    {r.address}
                                  </span>
                                </div>
                              </button>
                            ))
                          )}
                        </div>
                      )}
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
                  <div className="flex items-center justify-between pb-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-slate-700">Number of Building</span>
                      <div className="flex items-center border border-slate-200 bg-white rounded-lg p-0.5 h-8">
                        <button
                          onClick={handleDecrementBuildings}
                          disabled={buildingCount <= 0}
                          className="px-2 text-slate-400 hover:text-slate-600 disabled:opacity-30 transition font-bold"
                        >
                          —
                        </button>
                        <span className="w-6 text-center text-xs font-bold text-slate-800 font-mono">
                          {String(buildingCount).padStart(2, '0')}
                        </span>
                        <button
                          onClick={handleIncrementBuildings}
                          className="px-2 text-slate-400 hover:text-slate-600 transition font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    
                    <button className="border border-blue-200 text-blue-600 bg-blue-50/50 hover:bg-blue-100/50 rounded-lg px-3 py-1.5 text-[10px] font-bold transition">
                      AI Auto-Detect
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-400 font-semibold mb-4 -mt-1.5">
                    {buildingCount === 0
                      ? 'No buildings yet — click + to add your first building'
                      : `${buildingCount} building${buildingCount === 1 ? '' : 's'} configured · AI Auto-Detect active`}
                  </p>

                  {/* Empty state */}
                  {buildingData.length === 0 && (
                    <button
                      onClick={handleIncrementBuildings}
                      className="w-full border border-dashed border-blue-300 bg-blue-50/30 hover:bg-blue-50/60 rounded-xl py-6 flex flex-col items-center justify-center gap-1.5 text-blue-600 transition"
                    >
                      <Plus className="h-5 w-5" />
                      <span className="text-xs font-bold">Add Building</span>
                    </button>
                  )}

                  {/* Building tabs */}
                  {buildingData.length > 0 && (
                  <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2 mb-3">
                    {buildingData.map((b, idx) => {
                      const isActive = activeBuildingTab === idx;
                      return (
                        <button
                          key={idx}
                          onClick={() => {
                            setActiveBuildingTab(idx);
                            setActiveDesignerFloor(null);
                          }}
                          className={`px-4 py-2 text-xs font-semibold rounded-lg transition whitespace-nowrap ${
                            isActive
                              ? 'bg-slate-100 border border-slate-200 text-slate-700'
                              : 'text-slate-400 hover:text-slate-600 bg-transparent border-none'
                          }`}
                        >
                          {`Building ${idx + 1}`}
                        </button>
                      );
                    })}
                  </div>
                  )}

                  {/* Active building panel */}
                  {buildingData[activeBuildingTab] && (
                    <div className="space-y-4">
                      {/* Name and Floors count */}
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={labelCls}>Building Name</label>
                          <input
                            type="text"
                            placeholder="Type here"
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
                          <label className={labelCls}>No of Floors</label>
                          <div className="flex items-center border border-slate-200 rounded-lg bg-white overflow-hidden h-9">
                            {/* G+ Floors */}
                            <div className="flex-1 flex items-center justify-between px-3">
                              <span className="text-[11px] font-bold text-slate-400">G+</span>
                              <span className="font-mono text-xs font-bold text-slate-800">
                                {buildingData[activeBuildingTab].groundFloors ?? (buildingData[activeBuildingTab].floors - 1)}
                              </span>
                              <div className="flex flex-col border-l border-slate-100 pl-2 ml-2">
                                <button
                                  onClick={() => handleUpdateFloors(activeBuildingTab, 1, 0)}
                                  className="text-[8px] text-slate-400 hover:text-slate-600 focus:outline-none p-0.5 leading-none"
                                >
                                  ▲
                                </button>
                                <button
                                  onClick={() => handleUpdateFloors(activeBuildingTab, -1, 0)}
                                  className="text-[8px] text-slate-400 hover:text-slate-600 focus:outline-none p-0.5 leading-none"
                                >
                                  ▼
                                </button>
                              </div>
                            </div>
                            
                            {/* Separator */}
                            <div className="h-full w-[1px] bg-slate-200" />
                            
                            {/* B+ Floors */}
                            <div className="flex-1 flex items-center justify-between px-3">
                              <span className="text-[11px] font-bold text-slate-400">B+</span>
                              <span className="font-mono text-xs font-bold text-slate-800">
                                {buildingData[activeBuildingTab].basementFloors ?? 1}
                              </span>
                              <div className="flex flex-col border-l border-slate-100 pl-2 ml-2">
                                <button
                                  onClick={() => handleUpdateFloors(activeBuildingTab, 0, 1)}
                                  className="text-[8px] text-slate-400 hover:text-slate-600 focus:outline-none p-0.5 leading-none"
                                >
                                  ▲
                                </button>
                                <button
                                  onClick={() => handleUpdateFloors(activeBuildingTab, 0, -1)}
                                  className="text-[8px] text-slate-400 hover:text-slate-600 focus:outline-none p-0.5 leading-none"
                                >
                                  ▼
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Building Location Section */}
                      <div className="space-y-3 pt-1 border-t border-slate-100/80">
                        <div className="flex items-center gap-1.5 text-slate-800">
                          <MapPin className="h-3.5 w-3.5 text-slate-500" />
                          <span className="text-xs font-extrabold">Building Location</span>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Add Address *</label>
                          <div className="flex items-center border border-slate-200 rounded-lg px-3 py-2 bg-white focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition shadow-sm h-9">
                            <span className="text-slate-400 mr-2 text-xs">🔍</span>
                            <input
                              type="text"
                              placeholder="Search"
                              value={buildingData[activeBuildingTab].address || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setBuildingData(prev => {
                                  const u = [...prev];
                                  u[activeBuildingTab] = { ...u[activeBuildingTab], address: val };
                                  return u;
                                });
                              }}
                              className="bg-transparent text-xs font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none flex-1"
                            />
                            <span className="text-slate-400 ml-2 text-xs cursor-pointer hover:text-slate-600">📍</span>
                          </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Latitude</label>
                            <input
                              type="text"
                              value={buildingData[activeBuildingTab].lat || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setBuildingData(prev => {
                                  const u = [...prev];
                                  u[activeBuildingTab] = { ...u[activeBuildingTab], lat: val };
                                  return u;
                                });
                              }}
                              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition shadow-sm h-9"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Longitude</label>
                            <input
                              type="text"
                              value={buildingData[activeBuildingTab].lng || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setBuildingData(prev => {
                                  const u = [...prev];
                                  u[activeBuildingTab] = { ...u[activeBuildingTab], lng: val };
                                  return u;
                                });
                              }}
                              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition shadow-sm h-9"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Floor Config Editor or Main Panel buttons */}
                      {!buildingData[activeBuildingTab].showFloorList ? (
                        <div className="space-y-2 pt-1 border-t border-slate-100/80">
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
                            <div className="grid grid-cols-2 gap-3">
                              {/* 1. Upload DXF file OR Create Floor Plan — single entry, choose per floor */}
                              <button
                                onClick={() => {
                                  setBuildingData((prev) => {
                                    const u = [...prev];
                                    u[activeBuildingTab] = {
                                      ...u[activeBuildingTab],
                                      showFloorList: true,
                                    };
                                    return u;
                                  });
                                }}
                                className="min-h-[56px] border border-dashed border-blue-300 bg-blue-50/20 hover:bg-blue-50/40 rounded-xl flex flex-col items-center justify-center gap-1.5 p-3 text-[10px] font-black uppercase tracking-wider text-blue-600 transition cursor-pointer text-center shadow-sm"
                              >
                                <div className="flex items-center gap-1.5">
                                  <Upload className="h-4 w-4 text-blue-500" />
                                  <LayoutGrid className="h-4 w-4 text-emerald-500" />
                                </div>
                                <span>Upload DXF or Create Floor Plan</span>
                              </button>

                              {/* 2. Upload Excel Sheet */}
                              <div className="relative min-h-[56px] border border-dashed border-slate-300 bg-slate-50/20 hover:bg-slate-50/40 rounded-xl flex flex-col items-center justify-center gap-1.5 p-3 text-[10px] font-black uppercase tracking-wider text-slate-600 transition cursor-pointer overflow-hidden text-center shadow-sm">
                                <input 
                                  type="file" 
                                  accept=".xlsx, .xls, .csv" 
                                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
                                  onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                      setBuildingData(prev => {
                                        const u = [...prev];
                                        u[activeBuildingTab] = { ...u[activeBuildingTab], file: file.name };
                                        return u;
                                      });
                                    }
                                  }} 
                                />
                                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                                <span>Upload Excel Sheet</span>
                              </div>
                            </div>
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

                              <p className="text-[9px] text-slate-400 font-semibold -mt-1">
                                Upload a DXF blueprint for each floor individually.
                              </p>

                              <div className="space-y-2">
                                {getFloorNames(
                                  buildingData[activeBuildingTab].groundFloors ?? (buildingData[activeBuildingTab].floors - 1),
                                  buildingData[activeBuildingTab].basementFloors ?? 1
                                ).map((name) => {
                                  const plans = buildingData[activeBuildingTab].floorPlans || {};
                                  const plan = plans[name] || { completed: false, sensors: [], walls: [] };
                                  const floorFile = plan.file;
                                  const hasDXF = !!floorFile;
                                  // A floor uses ONE method: DXF upload OR a manually created plan.
                                  const hasManualPlan = !floorFile && !!plan.completed;
                                  const configured = hasDXF || hasManualPlan;

                                  return (
                                    <div
                                      key={name}
                                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 transition shadow-sm bg-white ${
                                        configured ? 'border-emerald-300 bg-emerald-50/30' : 'border-slate-200'
                                      }`}
                                    >
                                      {/* Floor name + uploaded file */}
                                      <div className="flex items-center gap-2 min-w-0">
                                        <Building2 className={`h-3.5 w-3.5 shrink-0 ${configured ? 'text-emerald-500' : 'text-slate-400'}`} />
                                        <div className="min-w-0">
                                          <span className="text-[10px] font-bold text-slate-700 block leading-tight">{name}</span>
                                          {hasDXF ? (
                                            <span className="text-[9px] font-semibold text-emerald-600 truncate block max-w-[140px]">{floorFile}</span>
                                          ) : hasManualPlan ? (
                                            <span className="text-[9px] font-semibold text-emerald-600 block">Floor plan created</span>
                                          ) : (
                                            <span className="text-[9px] text-slate-400 block">Upload DXF or create a plan</span>
                                          )}
                                        </div>
                                      </div>

                                      {/* Per-floor actions — only ONE method is shown */}
                                      <div className="shrink-0 flex items-center gap-1.5">
                                        {hasDXF ? (
                                          /* ── DXF uploaded: Replace + Remove only (no Create Floor Plan) ── */
                                          <>
                                            <label
                                              className="relative flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-blue-600 bg-blue-50 hover:bg-blue-100 px-2 py-1.5 rounded-md cursor-pointer transition"
                                              title={`Replace DXF for ${name}`}
                                            >
                                              <input
                                                type="file"
                                                accept=".dxf"
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                onChange={(e) => handleUploadFloorFile(activeBuildingTab, name, e)}
                                              />
                                              <Upload className="h-3 w-3" />
                                              <span>Replace</span>
                                            </label>
                                            <button
                                              onClick={() => handleRemoveFloorFile(activeBuildingTab, name)}
                                              className="text-slate-400 hover:text-red-500 hover:bg-red-50 p-1 rounded-md transition"
                                              title="Remove this floor's DXF"
                                            >
                                              <Trash2 className="h-3.5 w-3.5" />
                                            </button>
                                          </>
                                        ) : hasManualPlan ? (
                                          /* ── Manual plan created: Edit only (no DXF upload) ── */
                                          <button
                                            onClick={() => handleEditFloor(activeBuildingTab, name)}
                                            className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 hover:bg-emerald-100 px-2 py-1.5 rounded-md transition"
                                            title={`Edit ${name} floor plan`}
                                          >
                                            <Pencil className="h-3 w-3" />
                                            <span>Edit Plan</span>
                                          </button>
                                        ) : (
                                          /* ── Not configured yet: let the client choose ONE ── */
                                          <>
                                            <label
                                              className="relative flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-blue-600 bg-blue-50 hover:bg-blue-100 px-2 py-1.5 rounded-md cursor-pointer transition"
                                              title={`Upload DXF for ${name}`}
                                            >
                                              <input
                                                type="file"
                                                accept=".dxf"
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                                onChange={(e) => handleUploadFloorFile(activeBuildingTab, name, e)}
                                              />
                                              <Upload className="h-3 w-3" />
                                              <span>Upload DXF</span>
                                            </label>
                                            <button
                                              onClick={() => handleEditFloor(activeBuildingTab, name)}
                                              className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-emerald-600 bg-emerald-50 hover:bg-emerald-100 px-2 py-1.5 rounded-md transition"
                                              title={`Create floor plan for ${name}`}
                                            >
                                              <LayoutGrid className="h-3 w-3" />
                                              <span>Create Plan</span>
                                            </button>
                                          </>
                                        )}
                                      </div>
                                    </div>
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
                                        floorPlans: initFloorPlans(
                                          u[activeBuildingTab].groundFloors ?? (u[activeBuildingTab].floors - 1),
                                          u[activeBuildingTab].basementFloors ?? 1
                                        )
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

        {/* Continue is always visible: dim & disabled until every required field is
            filled (auto-saved), then bright & clickable. */}
        <Button
          onClick={() => isFullyComplete && onComplete({ name: siteName, lat, lng, category, buildingData })}
          disabled={!isFullyComplete}
          className={`text-xs px-5 transition ${
            isFullyComplete
              ? 'bg-emerald-600 hover:bg-emerald-700 shadow-md shadow-emerald-600/10'
              : 'bg-slate-300 text-slate-500 opacity-60 cursor-not-allowed hover:bg-slate-300'
          }`}
        >
          Continue
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
