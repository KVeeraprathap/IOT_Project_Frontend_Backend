import { useState } from 'react';
import { LoginPage } from './07_pages/07_A_Login';
import { DashboardPage, SiteItem } from './07_pages/07_B_Dashboard/07_B_01_DashboardPage';
import { SiteSetupPage } from './07_pages/07_C_SiteSetup/07_C_01_SiteSetupPage';
import { FloorPlanPage } from './07_pages/07_D_FloorPlan/07_D_01_FloorPlanPage';
import { AssetLibraryPage } from './07_pages/07_E_AssetLibrary';
import { SystemItem, EquipmentItem, SensorItem } from './types/asset';
import { Wind, Waves, Zap, Droplet, Snowflake, Cloud, Settings, Thermometer, Droplets, Gauge } from 'lucide-react';

const initialSystems: SystemItem[] = [
  { id: 'sys1', displayId: 'sys1', name: 'System-01', icon: Wind, colorClass: 'bg-blue-500' },
  { id: 'sys2', displayId: 'sys2', name: 'System-02', icon: Waves, colorClass: 'bg-blue-500' },
  { id: 'sys3', displayId: 'sys3', name: 'System-03', icon: Zap, colorClass: 'bg-blue-500' },
  { id: 'sys4', displayId: 'sys4', name: 'System-04', icon: Droplet, colorClass: 'bg-blue-500' },
];

const initialEquipment: EquipmentItem[] = [
  { id: 'eq1', displayId: 'eq1', systemId: 'sys1', name: 'Equipment-01', icon: Wind, colorClass: 'bg-slate-600' },
  { id: 'eq2', displayId: 'eq2', systemId: 'sys1', name: 'Equipment-02', icon: Snowflake, colorClass: 'bg-slate-600' },
  { id: 'eq3', displayId: 'eq3', systemId: 'sys1', name: 'Equipment-03', icon: Cloud, colorClass: 'bg-slate-600' },
  { id: 'eq4', displayId: 'eq4', systemId: 'sys1', name: 'Equipment-04', icon: Settings, colorClass: 'bg-slate-600' },
];

const initialSensors: SensorItem[] = [
  { id: 'sens1', displayId: 'sens1', equipmentId: 'eq1', name: 'Sensor-01', unit: '°C', type: 'Temperature Sensor', widgets: ['trend', 'gauge', 'table'], icon: Thermometer, colorClass: 'bg-cyan-500' },
  { id: 'sens2', displayId: 'sens2', equipmentId: 'eq1', name: 'Sensor-02', unit: '%', type: 'Humidity Sensor', widgets: ['trend'], icon: Droplets, colorClass: 'bg-cyan-500' },
  { id: 'sens3', displayId: 'sens3', equipmentId: 'eq1', name: 'Sensor-03', unit: 'Pa', type: 'Pressure Gauge', widgets: ['gauge'], icon: Gauge, colorClass: 'bg-cyan-500' },
  { id: 'sens4', displayId: 'sens4', equipmentId: 'eq1', name: 'Sensor-04', unit: 'm³/h', type: 'Air Flow Meter', widgets: ['kpi', 'table'], icon: Wind, colorClass: 'bg-cyan-500' },
];

const initialSites: SiteItem[] = [
  {
    id: 'site1',
    name: 'Logos',
    category: 'Corporate Campus',
    status: 'critical',
    load: '1,502 kWh',
    lat: 4.5,
    lng: -65.0,
    color: '#EF4444',
    buildingData: [
      { name: 'Factory Alpha', floors: 3, file: null, alertFloors: [1, 3], lat: '4.5000', lng: '-65.0000' },
      { name: 'Silo Yard', floors: 1, file: null, lat: '4.4998', lng: '-65.0003' },
      { name: 'Research Wing', floors: 2, file: null, alertFloors: [2], lat: '4.5002', lng: '-64.9997' }
    ]
  },
  {
    id: 'site2',
    name: 'Brazilia',
    category: 'Industrial Park',
    status: 'optimal',
    load: '1,092 kWh',
    lat: -15.8,
    lng: -47.9,
    color: '#10B981',
    buildingData: [
      { name: 'HQ Tower', floors: 12, file: null, lat: '-15.8000', lng: '-47.9000' },
      { name: 'Annex Bldg', floors: 6, file: null, lat: '-15.8003', lng: '-47.8997' }
    ]
  },
  {
    id: 'site3',
    name: 'Lima',
    category: 'Research Facility',
    status: 'optimal',
    load: '393 kWh',
    lat: -12.0,
    lng: -77.0,
    color: '#10B981',
    buildingData: [
      { name: 'Reactor Ring', floors: 2, file: null, lat: '-12.0000', lng: '-77.0000' },
      { name: 'Sub-Lab', floors: 1, file: null, lat: '-11.9997', lng: '-77.0003' }
    ]
  },
  {
    id: 'site4',
    name: 'San Francisco',
    category: 'Corporate Campus',
    status: 'warning',
    load: '850 kWh',
    lat: 37.4275,
    lng: -122.0776,
    color: '#F59E0B',
    buildingData: [
      { name: 'Main Dome', floors: 20, file: null, alertFloors: [4, 9], lat: '37.4275', lng: '-122.0776' },
      { name: 'West Wing', floors: 2, file: null, lat: '37.4272', lng: '-122.0782' },
      { name: 'East Wing', floors: 3, file: null, lat: '37.4273', lng: '-122.0770' }
    ]
  },
];

import { BuildingInfo } from './types/floor';

function App() {
  const [currentView, setCurrentView] = useState<'login' | 'siteSetup' | 'dashboard' | 'floorPlan' | 'assetLibrary'>('login');
  const [history, setHistory] = useState<('login' | 'siteSetup' | 'dashboard' | 'floorPlan' | 'assetLibrary')[]>(['login']);

  const navigateTo = (view: 'login' | 'siteSetup' | 'dashboard' | 'floorPlan' | 'assetLibrary') => {
    setHistory(prev => [...prev, view]);
    setCurrentView(view);
  };

  const navigateBack = () => {
    if (history.length > 1) {
      const newHistory = [...history];
      newHistory.pop(); // remove current view
      const prevView = newHistory[newHistory.length - 1];
      setHistory(newHistory);
      setCurrentView(prevView);
    }
  };

  const handleLogout = () => {
    setHistory(['login']);
    setCurrentView('login');
  };

  const [sites, setSites] = useState<SiteItem[]>(initialSites);
  const [selectedSiteId, setSelectedSiteId] = useState<string>('site1');
  // Which view the dashboard opens in: 2D/3D map ('overall') or widgets ('site-details').
  const [dashboardInitialView, setDashboardInitialView] = useState<'overall' | 'site-details'>('overall');

  const [systems, setSystems] = useState<SystemItem[]>(initialSystems);
  const [equipment, setEquipment] = useState<EquipmentItem[]>(initialEquipment);
  const [sensors, setSensors] = useState<SensorItem[]>(initialSensors);

  const handleAddSite = (siteData: { name: string, lat: string, lng: string, category: string, buildingData: BuildingInfo[] }) => {
    // Parse coordinate strings (e.g., "12.9234° N") to floats
    const parseCoord = (coord: string) => {
      const match = coord.match(/-?[\d.]+/);
      let val = match ? parseFloat(match[0]) : 0;
      if (coord.includes('S') || coord.includes('W')) {
        val = -val;
      }
      return val;
    };
    
    const newSite: SiteItem = {
      id: `site${Date.now()}`,
      name: siteData.name,
      category: siteData.category,
      status: 'active',
      load: '0 kWh',
      lat: parseCoord(siteData.lat),
      lng: parseCoord(siteData.lng),
      color: '#3B82F6',
      buildingData: siteData.buildingData,
    };
    
    setSites(prev => [...prev, newSite]);
    setSelectedSiteId(newSite.id);
    // After site setup, show the 2D/3D site view with the new site selected.
    setDashboardInitialView('overall');
    navigateTo('dashboard');
  };

  if (currentView === 'login') {
    return <LoginPage onLoginSuccess={() => navigateTo('siteSetup')} />;
  }

  if (currentView === 'siteSetup') {
    return (
      <SiteSetupPage
        onComplete={handleAddSite}
        onBack={navigateBack}
      />
    );
  }

  if (currentView === 'floorPlan') {
    return (
      <FloorPlanPage
        onBack={navigateBack}
        onLogout={handleLogout}
        onPublish={() => { setDashboardInitialView('site-details'); navigateTo('dashboard'); }}
        systems={systems}
        setSystems={setSystems}
        equipment={equipment}
        setEquipment={setEquipment}
        sensors={sensors}
        setSensors={setSensors}
        buildingData={sites.find(s => s.id === selectedSiteId)?.buildingData || sites[sites.length - 1]?.buildingData}
      />
    );
  }

  if (currentView === 'assetLibrary') {
    return (
      <AssetLibraryPage
        onBack={navigateBack}
        onPublish={() => navigateTo('floorPlan')}
        systems={systems}
        setSystems={setSystems}
        equipment={equipment}
        setEquipment={setEquipment}
        sensors={sensors}
        setSensors={setSensors}
      />
    );
  }

  return (
    <DashboardPage
      onLogout={handleLogout}
      onAddSite={() => navigateTo('siteSetup')}
      onBack={navigateBack}
      onViewFloorPlan={() => navigateTo('floorPlan')}
      onEnterDashboard={() => navigateTo('assetLibrary')}
      initialView={dashboardInitialView}
      sitesList={sites}
      selectedSiteId={selectedSiteId}
      onSelectSite={setSelectedSiteId}
      systems={systems}
      equipment={equipment}
      sensors={sensors}
    />
  );
}

export default App;
