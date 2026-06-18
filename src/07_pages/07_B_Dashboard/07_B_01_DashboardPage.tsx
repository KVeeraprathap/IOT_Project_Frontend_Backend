import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Bell,
  LogOut,
  Plus,
  ChevronDown,
  Layers,
  X,
  List,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Maximize2,
  Clock,
  ChevronLeft,
  Sparkles,
  ArrowUpRight
} from 'lucide-react';
import { Site3DView } from '../../06_components/06_C_dashboard/06_C_11_SiteDigitalTwin3D';
import { Site2DView } from '../../06_components/06_C_dashboard/06_C_01_Site2DView';
import { RecommendedCards } from '../../06_components/06_C_dashboard/06_C_02_RecommendedCards';
import { EnergyMix } from '../../06_components/06_C_dashboard/06_C_03_EnergyMix';
import { SiteDetailsDashboard } from '../../06_components/06_C_dashboard/06_C_07_SiteDetailsDashboard';
import { BuildingInfo } from '../../types/floor';
import { SystemItem, EquipmentItem, SensorItem } from '../../types/asset';

export interface SiteItem {
  id: string;
  name: string;
  category: string;
  status: 'critical' | 'optimal' | 'warning' | 'moderate' | 'active';
  load: string;
  lat?: number;
  lng?: number;
  color?: string;
  buildingData?: BuildingInfo[];
}

interface DashboardPageProps {
  onLogout: () => void;
  onAddSite: () => void;
  onBack?: () => void;
  onViewFloorPlan?: () => void;
  onEnterDashboard?: () => void;
  initialView?: 'overall' | 'site-details';
  sitesList?: SiteItem[];
  selectedSiteId?: string;
  onSelectSite?: (siteId: string) => void;
  systems?: SystemItem[];
  equipment?: EquipmentItem[];
  sensors?: SensorItem[];
}

export function DashboardPage({
  onLogout,
  onAddSite,
  onBack,
  onViewFloorPlan,
  onEnterDashboard,
  initialView,
  sitesList: propSitesList,
  selectedSiteId: propSelectedSiteId,
  onSelectSite: propOnSelectSite,
  systems,
  equipment,
  sensors
}: DashboardPageProps) {
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('2d');
  const [localSelectedSiteId, setLocalSelectedSiteId] = useState('site1');
  const [dashboardView, setDashboardView] = useState<'overall' | 'site-details'>(initialView ?? 'overall');

  // "Enter Dashboard" continues to Asset Library during onboarding (when provided),
  // otherwise opens the inline site-details widgets.
  const handleEnterDashboard = () => {
    if (onEnterDashboard) onEnterDashboard();
    else setDashboardView('site-details');
  };
  
  const selectedSiteId = propSelectedSiteId !== undefined ? propSelectedSiteId : localSelectedSiteId;
  const setSelectedSiteId = propOnSelectSite !== undefined ? propOnSelectSite : setLocalSelectedSiteId;

  const handleSelectSite = (id: string) => {
    setSelectedSiteId(id);
    setViewMode('3d');
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'sites' | 'alerts' | 'reports'>('sites');
  const [showSitesList, setShowSitesList] = useState(true);
  const [zoomCommand, setZoomCommand] = useState<{ type: 'in' | 'out' | 'reset', timestamp: number } | null>(null);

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

  const [sitesList, setSitesList] = useState<SiteItem[]>(propSitesList || [
    { id: 'site1', name: 'Sites 01', category: 'Corporate Campus', status: 'warning', load: '1,502 kWh' },
    { id: 'site2', name: 'Sites 02', category: 'Research Facility', status: 'active', load: '1,092 kWh' },
    { id: 'site3', name: 'Sites 03', category: 'Government Complex', status: 'warning', load: '393 kWh' },
    { id: 'site4', name: 'Sites 04', category: 'Corporate Campus', status: 'active', load: '912 kWh' },
    { id: 'site5', name: 'Sites 05', category: 'Commercial Mall', status: 'active', load: '2,145 kWh' },
    { id: 'site6', name: 'Sites 06', category: 'Healthcare Wing', status: 'critical', load: '3,840 kWh' },
    { id: 'site7', name: 'Sites 07', category: 'Education Campus', status: 'active', load: '870 kWh' },
    { id: 'site8', name: 'Sites 08', category: 'Industrial Park', status: 'active', load: '4,102 kWh' },
    { id: 'site9', name: 'Sites 09', category: 'Infrastructure Node', status: 'critical', load: '9,450 kWh' },
    { id: 'site10', name: 'Sites 10', category: 'Research Facility', status: 'active', load: '650 kWh' },
  ]);

  useEffect(() => {
    if (propSitesList) setSitesList(propSitesList);
  }, [propSitesList]);

  const filteredSites = sitesList.filter(
    (s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-emerald-500';
      case 'warning': return 'bg-amber-500';
      case 'critical': return 'bg-red-500';
      default: return 'bg-slate-400';
    }
  };

  return (
    <div className="h-screen bg-[#EDEEF1] text-ink font-sans flex flex-col antialiased overflow-hidden">
      {/* ════════════ TOP NAVBAR ════════════ */}
      <header className="shrink-0 z-30 bg-white/90 border-b border-slate-200 shadow-sm backdrop-blur-md px-5 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-md shadow-blue-500/20">
              <Layers className="h-4.5 w-4.5" />
            </div>
            <div className="leading-tight">
              <span className="text-sm font-black text-slate-800 tracking-tight">SmartFactory OS</span>
              <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Digital Twin Platform</p>
            </div>
          </div>

          <span className="h-5 w-px bg-slate-200 hidden md:block" />

          <nav className="hidden md:flex items-center gap-0.5">
            {(['sites', 'alerts', 'reports'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition ${
                  activeTab === tab
                    ? tab === 'alerts' ? 'text-red-600' : 'bg-blue-50 text-blue-600'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab === 'alerts' ? <span className="text-red-500 font-black">Alerts</span> : tab}
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden lg:flex items-center gap-3">
          <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 w-80 focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition">
            <Search className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="Search systems, equipment, alerts..."
              className="w-full bg-transparent border-none focus:outline-none px-2 text-xs font-semibold text-slate-700"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-1.5 text-[10px] text-slate-500 font-bold">
            <Clock className="h-3.5 w-3.5" />
            <span>{new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            <span className="flex items-center gap-1 ml-1.5 bg-red-50 text-red-600 border border-red-200 rounded px-1.5 py-0.5 text-[9px] font-black uppercase">
              ● Live
            </span>
          </div>
          <button className="relative p-1.5 rounded-lg text-slate-400 hover:bg-slate-50 hover:text-slate-700 transition" aria-label="Notifications">
            <Bell className="h-5 w-5" />
            <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-red-500" />
          </button>
          <span className="h-5 w-px bg-slate-200" />
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-500 border border-slate-300 font-extrabold text-xs uppercase">
              AC
            </div>
            <div className="leading-tight hidden sm:block">
              <p className="text-[11px] font-black text-slate-800">Alex Carter</p>
              <p className="text-[9px] font-bold text-slate-400">Plant Manager</p>
            </div>
            <button
              onClick={onLogout}
              className="p-1 rounded-lg text-slate-400 hover:text-red-600 transition"
              title="Sign Out"
              aria-label="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>
      <div className="flex-1 flex overflow-hidden">
        {dashboardView === 'site-details' ? (
          <div className="flex-1 overflow-hidden">
            <SiteDetailsDashboard
              site={sitesList.find(s => s.id === selectedSiteId) || sitesList[0]}
              systems={systems || []}
              equipment={equipment || []}
              sensors={sensors || []}
              onBackToMap={() => setDashboardView('overall')}
            />
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25 }}
            className="flex-1 overflow-y-auto"
          >
            <div className="p-4 space-y-4">
            <div className="relative w-full rounded-2xl overflow-hidden border border-slate-200 shadow-lg" style={{ height: 'clamp(400px, 56vh, 560px)' }}>

              <AnimatePresence mode="wait">
                {viewMode === '3d' ? (
                  <motion.div
                    key="3d"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="absolute inset-0"
                  >
                    <Site3DView 
                      zoomCommand={zoomCommand} 
                      sites={sitesList} 
                      selectedId={selectedSiteId}
                      onSelect={handleSelectSite}
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="2d"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="absolute inset-0"
                  >
                    <Site2DView 
                      zoomCommand={zoomCommand} 
                      sites={sitesList} 
                      selectedId={selectedSiteId}
                      onSelect={handleSelectSite}
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000] whitespace-nowrap">
                <div className="flex items-center gap-3 bg-white/95 backdrop-blur-md border border-slate-200 rounded-2xl px-4 py-2 shadow-lg">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${selectedSiteId ? 'bg-blue-500' : 'bg-emerald-500'} animate-pulse`} />
                    <span className="text-xs font-black text-slate-800">
                      {selectedSiteId 
                        ? `Site: ${sitesList.find(s => s.id === selectedSiteId)?.name || 'Selected'}` 
                        : 'Overall Sites'}
                    </span>
                  </div>
                  {selectedSiteId && (
                    <>
                      <span className="h-4.5 w-px bg-slate-200" />
                      <button
                        onClick={handleEnterDashboard}
                        className="h-7 px-3 bg-blue-600 hover:bg-blue-700 text-white font-black text-[10px] rounded-lg transition active:scale-95 flex items-center gap-1 shadow-md shadow-blue-500/20 uppercase"
                      >
                        <span>Enter Dashboard</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="absolute top-3 left-3 z-[1000]">
                <button 
                  onClick={() => {
                    if (viewMode === '3d') {
                      setViewMode('2d');
                      setSelectedSiteId('');
                    } else {
                      if (onBack) onBack();
                      else onLogout();
                    }
                  }} 
                  className="h-8 px-3 rounded-lg bg-white/90 backdrop-blur-md border border-slate-200 shadow-sm flex items-center gap-1.5 text-slate-500 hover:bg-white hover:text-slate-800 transition" 
                  aria-label="Back"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span className="text-xs font-bold">Back</span>
                </button>
              </div>

              <div className="absolute top-3 right-3 z-[1000] flex flex-col gap-1">
                <button onClick={handleZoomIn} className="h-8 w-8 rounded-lg bg-white/90 backdrop-blur-md border border-slate-200 shadow-sm flex items-center justify-center text-slate-500 hover:bg-white hover:text-slate-800 transition" aria-label="Zoom In">
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button onClick={handleZoomOut} className="h-8 w-8 rounded-lg bg-white/90 backdrop-blur-md border border-slate-200 shadow-sm flex items-center justify-center text-slate-500 hover:bg-white hover:text-slate-800 transition" aria-label="Zoom Out">
                  <ZoomOut className="h-4 w-4" />
                </button>
                <button onClick={handleReset} className="h-8 w-8 rounded-lg bg-white/90 backdrop-blur-md border border-slate-200 shadow-sm flex items-center justify-center text-slate-500 hover:bg-white hover:text-slate-800 transition" aria-label="Reset View">
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button onClick={handleFullscreen} className="h-8 w-8 rounded-lg bg-white/90 backdrop-blur-md border border-slate-200 shadow-sm flex items-center justify-center text-slate-500 hover:bg-white hover:text-slate-800 transition" aria-label="Fullscreen">
                  <Maximize2 className="h-4 w-4" />
                </button>
              </div>

              <AnimatePresence>
                {showSitesList && (
                  <motion.div
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: -20, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="absolute left-3 top-14 bottom-3 z-[1000] w-[200px] bg-white/95 backdrop-blur-md rounded-xl border border-slate-200 shadow-xl flex flex-col overflow-hidden"
                  >
                    <div className="px-3 pt-3 pb-2 border-b border-slate-100 shrink-0">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <ChevronDown className="h-3 w-3 text-slate-400" />
                          <span className="text-[11px] font-extrabold text-slate-800">All Sites</span>
                        </div>
                        <button
                          onClick={onAddSite}
                          className="h-5 px-1.5 rounded bg-blue-600 text-white text-[8px] font-black uppercase flex items-center gap-0.5 hover:bg-blue-700 transition"
                        >
                          <Plus className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto py-1 px-1">
                      {filteredSites.map((site) => {
                        const active = selectedSiteId === site.id;
                        return (
                          <div
                            key={site.id}
                            className={`w-full rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-1.5 transition text-[10px] ${
                              active ? 'bg-blue-50/80 border border-blue-100' : 'hover:bg-slate-50'
                            }`}
                          >
                            <button
                              onClick={() => handleSelectSite(site.id)}
                              className={`flex-1 text-left flex items-center gap-2 transition font-semibold truncate ${
                                active ? 'text-blue-700 font-extrabold' : 'text-slate-600'
                              }`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${getStatusColor(site.status)}`} />
                              <span className="truncate">{site.name}</span>
                            </button>
                            {active && (
                              <button
                                onClick={handleEnterDashboard}
                                className="h-5 px-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-[8px] font-black uppercase transition shrink-0"
                              >
                                Dashboard
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="px-3 py-2 border-t border-slate-100 shrink-0 flex justify-center">
                      <button
                        onClick={() => setShowSitesList(false)}
                        className="h-6 w-6 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center transition"
                        aria-label="Close sites list"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {!showSitesList && (
                <button
                  onClick={() => setShowSitesList(true)}
                  className="absolute left-3 top-14 z-[1000] h-9 w-9 rounded-xl bg-white/90 backdrop-blur-md border border-slate-200 shadow-md flex items-center justify-center text-slate-500 hover:bg-white hover:text-slate-800 transition"
                  aria-label="Show sites list"
                >
                  <List className="h-4.5 w-4.5" />
                </button>
              )}

              <div className="absolute bottom-3 right-3 z-[1000] flex bg-white/90 backdrop-blur-md border border-slate-200 rounded-xl p-0.5 shadow-md">
                <button
                  onClick={() => setViewMode('2d')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition ${
                    viewMode === '2d' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  2D
                </button>
                <button
                  onClick={() => setViewMode('3d')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition ${
                    viewMode === '3d' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  3D
                </button>
              </div>

              {/* ── FLOATING OVERLAY: Alert Summary ── */}
              <div className="absolute bottom-3 left-3 z-20 flex items-center gap-2">
                {viewMode === '3d' && (
                  <div className="flex items-center gap-2 bg-red-500/90 backdrop-blur-md text-white rounded-xl px-3 py-2 shadow-md text-[10px] font-bold">
                    <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                    Alert Active
                  </div>
                )}
              </div>
            </div>

            {/* ──── Recommended Cards + Energy Mix row ──── */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[17px] font-semibold text-slate-700 flex items-center gap-2">
                  Recommended for you
                  <Sparkles className="h-5 w-5 text-indigo-500" fill="#6366f1" />
                </h3>
                <button className="text-xs font-semibold text-slate-600 bg-white border border-slate-300 rounded-md px-4 py-1.5 hover:bg-slate-50 transition shadow-sm">
                  View All
                </button>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-stretch">
                <RecommendedCards />
                <EnergyMix />
              </div>
            </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
