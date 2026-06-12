import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, Bell, Layers, Settings, HelpCircle,
  Wind, Waves, Zap, Droplet, Plus, Snowflake,
  Cloud, Thermometer, Droplets, Gauge,
  Activity, TrendingUp, Maximize, FileText, LayoutGrid, Filter, BookOpen
} from 'lucide-react';

import { SystemItem, EquipmentItem, SensorItem } from '../../types/asset';

interface AssetLibraryPageProps {
  onPublish: () => void;
  onBack: () => void;
  systems: SystemItem[];
  setSystems: React.Dispatch<React.SetStateAction<SystemItem[]>>;
  equipment: EquipmentItem[];
  setEquipment: React.Dispatch<React.SetStateAction<EquipmentItem[]>>;
  sensors: SensorItem[];
  setSensors: React.Dispatch<React.SetStateAction<SensorItem[]>>;
}

export function AssetLibraryPage({ 
  onPublish, 
  onBack,
  systems,
  setSystems,
  equipment,
  setEquipment,
  sensors,
  setSensors
}: AssetLibraryPageProps) {
  const [expandedNav, setExpandedNav] = useState<string[]>(['Systems']);


  const [selectedSysId, setSelectedSysId] = useState<string>('sys1');
  const [selectedEqId, setSelectedEqId] = useState<string>('eq1');
  const [activeEditType, setActiveEditType] = useState<'system'|'equipment'|'sensor'|null>('sensor');
  const [activeEditId, setActiveEditId] = useState<string>('sens1');
  const [activeTab, setActiveTab] = useState<'General' | 'Value & Unit' | 'Thresholds'>('General');

  const [customSensorTypes, setCustomSensorTypes] = useState<string[]>([]);
  const [customUnits, setCustomUnits] = useState<string[]>([]);

  const defaultSensorTypes = ['Energy Meter', 'Temperature Sensor', 'Pressure Gauge', 'Steam flow meter', 'Gas flow meter', 'Water flow meter', 'Air Flow Meter', 'Humidity Sensor'];
  const allSensorTypes = Array.from(new Set([...defaultSensorTypes, ...sensors.map(s => s.type).filter(Boolean), ...customSensorTypes]));

  const defaultUnits = ['kwh', '°C', 'Pa', '%', 'm³/h'];
  const allUnits = Array.from(new Set([
    ...defaultUnits, 
    ...sensors.map(s => s.unit).filter(Boolean), 
    ...systems.map(s => s.unit).filter(Boolean), 
    ...equipment.map(e => e.unit).filter(Boolean), 
    ...customUnits
  ]));

  const filteredEq = equipment.filter(e => e.systemId === selectedSysId);
  const filteredSensors = sensors.filter(s => s.equipmentId === selectedEqId);

  const handleAddSystem = () => {
    const newId = `sys_${Date.now()}`;
    setSystems([...systems, { id: newId, displayId: newId, name: 'New System', icon: Layers, colorClass: 'bg-blue-500' }]);
    setSelectedSysId(newId);
    setActiveEditType('system');
    setActiveEditId(newId);
  };

  const handleAddEquipment = () => {
    if (!selectedSysId) return;
    const newId = `eq_${Date.now()}`;
    setEquipment([...equipment, { id: newId, displayId: newId, systemId: selectedSysId, name: 'New Equipment', icon: Settings, colorClass: 'bg-slate-600' }]);
    setSelectedEqId(newId);
    setActiveEditType('equipment');
    setActiveEditId(newId);
  };

  const handleAddSensor = () => {
    if (!selectedEqId) return;
    const newId = `sens_${Date.now()}`;
    setSensors([...sensors, { id: newId, displayId: newId, equipmentId: selectedEqId, name: 'New Sensor', unit: '-', type: 'Digital', widgets: [], icon: Activity, colorClass: 'bg-cyan-500' }]);
    setActiveEditType('sensor');
    setActiveEditId(newId);
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const toggleNav = (navName: string) => {
    setExpandedNav(prev => prev.includes(navName) ? prev.filter(n => n !== navName) : [...prev, navName]);
  };

  const selectedSysName = systems.find(s => s.id === selectedSysId)?.name || '';
  const selectedEqName = equipment.find(e => e.id === selectedEqId)?.name || '';

  const activeSensor = sensors.find(s => s.id === activeEditId);
  const activeSystem = systems.find(s => s.id === activeEditId);
  const activeEquipment = equipment.find(e => e.id === activeEditId);

  return (
    <div className="h-screen w-full bg-[#FAFAFA] font-sans flex flex-col antialiased text-slate-800 overflow-hidden">
      {/* ── TOP NAV ── */}
      <header className="shrink-0 h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between z-20">
        <div className="flex items-center gap-10">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="px-2.5 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-[10px] font-bold transition flex items-center gap-1 shadow-sm mr-2"
            >
              ← Back
            </button>
            <div className="leading-tight">
              <h1 className="text-lg font-bold text-slate-800 tracking-tight">Asset Library Studio</h1>
              <p className="text-[10px] text-slate-500 font-medium">Create, configure and manage reusable assets</p>
            </div>
          </div>
          
          <div className="hidden lg:flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 w-[400px] focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition">
            <Search className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="text"
              placeholder="Search systems, equipment, sensors..."
              className="w-full bg-transparent border-none focus:outline-none px-2 text-xs font-semibold text-slate-700"
            />
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button className="text-xs font-bold text-slate-600 hover:text-slate-900 transition flex items-center gap-1.5">
            <FileText className="w-4 h-4" />
            Save Draft
          </button>
          <button 
            onClick={onPublish}
            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-full shadow-sm shadow-blue-500/20 transition flex items-center gap-1.5"
          >
            <Layers className="w-4 h-4" />
            Publish
          </button>
          
          <div className="w-px h-6 bg-slate-200 mx-1"></div>
          
          <button className="text-slate-400 hover:text-slate-600 transition">
            <Bell className="w-5 h-5" />
          </button>
          
          <div className="h-8 w-8 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold text-xs">
            JD
          </div>
        </div>
      </header>

      {/* ── MAIN BODY ── */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* LEFT SIDEBAR */}
        <aside className="w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col justify-between py-6">
          <div>
            <div className="px-6 mb-3">
              <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Library</h3>
            </div>
            <nav className="flex flex-col gap-1 px-3">
              {[
                { name: 'Systems', id: 'section-systems', items: systems },
                { name: 'Equipment', id: 'section-equipment', items: equipment },
                { name: 'Sensors', id: 'section-sensors', items: sensors },
              ].map((group) => {
                const isExpanded = expandedNav.includes(group.name);
                return (
                  <div key={group.name} className="flex flex-col gap-1">
                    <button
                      onClick={() => {
                        toggleNav(group.name);
                        if (group.id) scrollToSection(group.id);
                      }}
                      className={`px-4 py-2.5 rounded-xl text-left text-xs font-bold transition flex justify-between items-center ${
                        isExpanded
                          ? 'bg-slate-50 text-slate-900 border border-slate-200 shadow-sm'
                          : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800 border border-transparent'
                      }`}
                    >
                      {group.name}
                      <span className="text-[10px] bg-slate-200 text-slate-500 px-1.5 rounded-md">{group.items.length}</span>
                    </button>
                    {isExpanded && (
                      <div className="flex flex-col pl-4 pr-2 pb-2 gap-1 border-l-2 border-slate-100 ml-4 mt-1">
                        {group.items.map((item: any) => (
                           <button 
                             key={item.id} 
                             onClick={() => {
                               if (group.name === 'Systems') {
                                 setSelectedSysId(item.id);
                                 setActiveEditType('system');
                                 setActiveEditId(item.id);
                               } else if (group.name === 'Equipment') {
                                 const eq = equipment.find(e => e.id === item.id);
                                 if (eq) {
                                   setSelectedSysId(eq.systemId);
                                   setSelectedEqId(eq.id);
                                   setActiveEditType('equipment');
                                   setActiveEditId(item.id);
                                 }
                               } else if (group.name === 'Sensors') {
                                 const sens = sensors.find(s => s.id === item.id);
                                 if (sens) {
                                   const eq = equipment.find(e => e.id === sens.equipmentId);
                                   if (eq) {
                                     setSelectedSysId(eq.systemId);
                                     setSelectedEqId(eq.id);
                                     setActiveEditType('sensor');
                                     setActiveEditId(item.id);
                                   }
                                 }
                               }
                             }}
                             className={`text-left text-[10px] font-medium truncate py-1.5 transition ${activeEditId === item.id ? 'text-blue-600 font-bold' : 'text-slate-500 hover:text-blue-600'}`}
                           >
                             {item.name}
                           </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
              
              <button className="px-4 py-2.5 mt-2 rounded-xl text-left text-xs font-bold transition text-slate-500 hover:bg-slate-50 hover:text-slate-800 border border-transparent">Widget Preferences</button>
              <button className="px-4 py-2.5 rounded-xl text-left text-xs font-bold transition text-slate-500 hover:bg-slate-50 hover:text-slate-800 border border-transparent">Templates</button>
            </nav>
          </div>

          <div className="px-6">
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 flex flex-col gap-2">
              <HelpCircle className="w-5 h-5 text-blue-500" />
              <div className="leading-tight mt-1">
                <p className="text-xs font-bold text-slate-800">Need Help?</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Check our documentation</p>
              </div>
              <button className="mt-2 w-full py-1.5 border border-blue-200 text-blue-600 rounded-lg text-[10px] font-bold hover:bg-blue-50 transition flex items-center justify-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" />
                Documentation
              </button>
            </div>
          </div>
        </aside>

        {/* CONTENT AREA */}
        <main className="flex-1 overflow-y-auto relative bg-[#F8F9FA] p-8 pb-32">
          
          <div className="max-w-6xl mx-auto space-y-12">
            
            {/* Header row */}
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-800">Relationship Builder</h2>
                <p className="text-xs text-slate-500 mt-1">Build relationships between systems, equipment and sensors.</p>
              </div>
              <div className="flex items-center gap-2">
                <button className="p-2 border border-slate-200 bg-white rounded-lg text-slate-400 hover:text-slate-600 transition">
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button className="p-2 border border-slate-200 bg-white rounded-lg text-slate-400 hover:text-slate-600 transition">
                  <Filter className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 1. Systems Row */}
            <div id="section-systems" className="scroll-mt-8">
              <h3 className="text-xs font-bold text-slate-700 mb-4">1. Select System</h3>
              <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar">
                {systems.map(sys => {
                  const isSelected = sys.id === selectedSysId;
                  const Icon = sys.icon;
                  const eqCount = equipment.filter(e => e.systemId === sys.id).length;
                  return (
                    <div 
                      key={sys.id}
                      onClick={() => { 
                        setSelectedSysId(sys.id); 
                        setSelectedEqId(''); 
                        setActiveEditType('system'); 
                        setActiveEditId(sys.id); 
                      }}
                      className={`relative shrink-0 w-[180px] h-[160px] bg-white rounded-2xl p-5 cursor-pointer transition-all border ${
                        isSelected 
                          ? 'border-blue-500 shadow-md ring-4 ring-blue-500/10' 
                          : 'border-slate-100 shadow-sm hover:border-slate-300 hover:shadow-md'
                      } flex flex-col justify-between group`}
                    >
                      <div>
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white mb-4 ${sys.colorClass}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <h4 className="text-sm font-bold text-slate-800 tracking-tight">{sys.name}</h4>
                        <p className="text-[10px] text-slate-400 font-medium mt-1">{eqCount} Equipment</p>
                      </div>

                      {/* Small dummy icons block at bottom */}
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded bg-blue-50 flex items-center justify-center text-blue-500"><Activity className="w-3 h-3"/></div>
                        <div className="w-5 h-5 rounded bg-slate-50 flex items-center justify-center text-slate-400"><TrendingUp className="w-3 h-3"/></div>
                        <div className="w-5 h-5 rounded bg-slate-50 flex items-center justify-center text-slate-400"><Maximize className="w-3 h-3"/></div>
                        <div className="flex-1 flex justify-end gap-1">
                          <div className="w-1 h-1 rounded-full bg-slate-200"></div>
                          <div className="w-1 h-1 rounded-full bg-slate-200"></div>
                          <div className="w-1 h-1 rounded-full bg-slate-200"></div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                
                <button 
                  onClick={handleAddSystem}
                  className="shrink-0 w-[180px] h-[160px] bg-slate-50/50 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center gap-3 text-slate-500 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/30 transition group"
                >
                  <div className="w-10 h-10 bg-white border border-slate-200 rounded-full flex items-center justify-center shadow-sm group-hover:border-blue-300 transition">
                    <Plus className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold">Add System</span>
                </button>
              </div>
            </div>

            {/* Connecting line 1 */}
            {selectedSysId && (
              <div className="flex flex-col items-center justify-center -my-6 relative z-10">
                <div className="w-px h-8 bg-blue-300"></div>
                <div className="px-4 py-1.5 bg-white border border-blue-200 rounded-full text-[10px] font-bold text-blue-500 shadow-sm">
                  {selectedSysName}
                </div>
                <div className="w-px h-8 bg-blue-300"></div>
              </div>
            )}

            {/* 2. Equipment Row */}
            {selectedSysId && (
              <motion.div id="section-equipment" className="scroll-mt-8" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <h3 className="text-xs font-bold text-slate-700 mb-4">2. Equipment <span className="text-slate-400 font-medium">(in selected system)</span></h3>
                <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar">
                  {filteredEq.map(eq => {
                    const isSelected = eq.id === selectedEqId;
                    const Icon = eq.icon;
                    const sCount = sensors.filter(s => s.equipmentId === eq.id).length;
                    return (
                      <div 
                        key={eq.id}
                        onClick={() => {
                          setSelectedEqId(eq.id);
                          setActiveEditType('equipment');
                          setActiveEditId(eq.id);
                        }}
                        className={`relative shrink-0 w-[180px] h-[160px] bg-white rounded-2xl p-5 cursor-pointer transition-all border ${
                          isSelected 
                            ? 'border-blue-500 shadow-md ring-4 ring-blue-500/10' 
                            : 'border-slate-100 shadow-sm hover:border-slate-300 hover:shadow-md'
                        } flex flex-col justify-between`}
                      >
                        <div>
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white mb-4 ${eq.colorClass}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <h4 className="text-sm font-bold text-slate-800 tracking-tight">{eq.name}</h4>
                          <p className="text-[10px] text-slate-400 font-medium mt-1">{sCount} Sensors</p>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded bg-blue-50 flex items-center justify-center text-blue-500"><Activity className="w-3 h-3"/></div>
                          <div className="w-5 h-5 rounded bg-slate-50 flex items-center justify-center text-slate-400"><TrendingUp className="w-3 h-3"/></div>
                          <div className="w-5 h-5 rounded bg-slate-50 flex items-center justify-center text-slate-400"><Maximize className="w-3 h-3"/></div>
                          <div className="flex-1 flex justify-end gap-1">
                            <div className="w-1 h-1 rounded-full bg-slate-200"></div>
                            <div className="w-1 h-1 rounded-full bg-slate-200"></div>
                            <div className="w-1 h-1 rounded-full bg-slate-200"></div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  
                  <button 
                    onClick={handleAddEquipment}
                    className="shrink-0 w-[180px] h-[160px] bg-slate-50/50 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center gap-3 text-slate-500 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/30 transition group"
                  >
                    <div className="w-10 h-10 bg-white border border-slate-200 rounded-full flex items-center justify-center shadow-sm group-hover:border-blue-300 transition">
                      <Plus className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold">Add Equipment</span>
                  </button>
                </div>
              </motion.div>
            )}

            {/* Connecting line 2 */}
            {selectedSysId && selectedEqId && (
              <div className="flex flex-col items-center justify-center -my-6 relative z-10">
                <div className="w-px h-8 bg-blue-300"></div>
                <div className="px-4 py-1.5 bg-white border border-blue-200 rounded-full text-[10px] font-bold text-blue-500 shadow-sm">
                  {selectedEqName}
                </div>
                <div className="w-px h-8 bg-blue-300"></div>
              </div>
            )}

            {/* 3. Sensors Row */}
            {selectedEqId && (
              <motion.div id="section-sensors" className="scroll-mt-8" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                <h3 className="text-xs font-bold text-slate-700 mb-4">3. Sensors <span className="text-slate-400 font-medium">(in selected equipment)</span></h3>
                <div className="flex gap-4 overflow-x-auto pb-4 hide-scrollbar">
                  {filteredSensors.map(sens => {
                    const Icon = sens.icon;
                    return (
                      <div 
                        key={sens.id}
                        onClick={() => {
                          setActiveEditType('sensor');
                          setActiveEditId(sens.id);
                        }}
                        className={`relative shrink-0 w-[180px] h-[160px] bg-white rounded-2xl p-5 cursor-pointer transition-all border ${
                          sens.id === activeEditId && activeEditType === 'sensor'
                            ? 'border-cyan-500 shadow-md ring-4 ring-cyan-500/10'
                            : 'border-slate-100 shadow-sm hover:border-slate-300 hover:shadow-md'
                        } flex flex-col justify-between`}
                      >
                        <div>
                          <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white mb-4 ${sens.colorClass}`}>
                            <Icon className="w-5 h-5" />
                          </div>
                          <h4 className="text-sm font-bold text-slate-800 tracking-tight">{sens.name}</h4>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">{sens.unit}</span>
                            <span className="text-[10px] text-slate-400 font-medium">{sens.type}</span>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <div className="w-5 h-5 rounded bg-cyan-50 flex items-center justify-center text-cyan-500"><Activity className="w-3 h-3"/></div>
                          <div className="w-5 h-5 rounded bg-slate-50 flex items-center justify-center text-slate-400"><TrendingUp className="w-3 h-3"/></div>
                          <div className="w-5 h-5 rounded bg-slate-50 flex items-center justify-center text-slate-400"><Maximize className="w-3 h-3"/></div>
                          <div className="flex-1 flex justify-end gap-1">
                            <div className="w-1 h-1 rounded-full bg-slate-200"></div>
                            <div className="w-1 h-1 rounded-full bg-slate-200"></div>
                            <div className="w-1 h-1 rounded-full bg-slate-200"></div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  
                  <button 
                    onClick={handleAddSensor}
                    className="shrink-0 w-[180px] h-[160px] bg-slate-50/50 border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center gap-3 text-slate-500 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/30 transition group"
                  >
                    <div className="w-10 h-10 bg-white border border-slate-200 rounded-full flex items-center justify-center shadow-sm group-hover:border-blue-300 transition">
                      <Plus className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold">Add Sensor</span>
                  </button>
                </div>
              </motion.div>
            )}

            {/* Summary Footer */}
            <div className="mt-8 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex items-center justify-around">
              <div className="text-center">
                <p className="text-xs font-bold text-slate-800 mb-4 text-left border-b border-slate-100 pb-2 absolute left-10 mt-[-10px] w-full max-w-[calc(100%-80px)]">Asset Summary</p>
              </div>
              <div className="flex w-full mt-4 justify-around">
                <div className="text-center">
                  <p className="text-3xl font-black text-blue-600">{systems.length}</p>
                  <p className="text-xs font-medium text-slate-500 mt-1">Systems</p>
                </div>
                <div className="w-px h-12 bg-slate-100"></div>
                <div className="text-center">
                  <p className="text-3xl font-black text-blue-600">{equipment.length}</p>
                  <p className="text-xs font-medium text-slate-500 mt-1">Equipment</p>
                </div>
                <div className="w-px h-12 bg-slate-100"></div>
                <div className="text-center">
                  <p className="text-3xl font-black text-cyan-500">{sensors.length}</p>
                  <p className="text-xs font-medium text-slate-500 mt-1">Sensors</p>
                </div>
                <div className="w-px h-12 bg-slate-100"></div>
                <div className="text-center">
                  <p className="text-3xl font-black text-slate-800">{systems.length + equipment.length + sensors.length}</p>
                  <p className="text-xs font-medium text-slate-500 mt-1">Total Assets</p>
                </div>
              </div>
            </div>
            
          </div>
        </main>

        {/* RIGHT SIDEBAR (ASSET CONFIGURATION) */}
        <AnimatePresence>
          {activeEditType && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 340, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="shrink-0 bg-white border-l border-slate-200 flex flex-col relative z-30 shadow-xl overflow-y-auto"
            >
              <div className="p-6 border-b border-slate-100">
                <h2 className="text-sm font-bold text-slate-800">Asset Configuration</h2>
                <p className="text-[10px] text-slate-400 mt-0.5">Configure selected asset</p>
              </div>

              <div className="p-6 flex-1 space-y-6">
                
                {/* Header Icon & Title */}
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-slate-50 border border-slate-100 flex items-center justify-center text-slate-500">
                    {activeEditType === 'sensor' && activeSensor && <activeSensor.icon className="w-6 h-6 text-slate-600" />}
                    {activeEditType === 'system' && activeSystem && <activeSystem.icon className="w-6 h-6 text-blue-600" />}
                    {activeEditType === 'equipment' && activeEquipment && <activeEquipment.icon className="w-6 h-6 text-slate-600" />}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800 tracking-tight">
                      {activeEditType === 'sensor' ? activeSensor?.name : activeEditType === 'system' ? activeSystem?.name : activeEquipment?.name}
                    </h3>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[10px] text-slate-500 capitalize">{activeEditType}</span>
                      <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                      <span className="text-[10px] font-bold text-green-500">Active</span>
                    </div>
                  </div>
                </div>

                {/* Tabs */}
                <div className="flex items-center gap-6 border-b border-slate-100 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  <button 
                    onClick={() => setActiveTab('General')}
                    className={`pb-2 border-b-2 transition-colors ${activeTab === 'General' ? 'border-blue-500 text-blue-600' : 'border-transparent hover:text-slate-600'}`}
                  >General</button>
                  <button 
                    onClick={() => setActiveTab('Value & Unit')}
                    className={`pb-2 border-b-2 transition-colors ${activeTab === 'Value & Unit' ? 'border-blue-500 text-blue-600' : 'border-transparent hover:text-slate-600'}`}
                  >Value & Unit</button>
                  <button 
                    onClick={() => setActiveTab('Thresholds')}
                    className={`pb-2 border-b-2 transition-colors ${activeTab === 'Thresholds' ? 'border-blue-500 text-blue-600' : 'border-transparent hover:text-slate-600'}`}
                  >Thresholds</button>
                </div>

                {/* Form Fields */}
                <div className="space-y-4">
                  {activeTab === 'General' && (
                    <>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1.5">{activeEditType === 'sensor' ? 'Sensor ID' : activeEditType === 'system' ? 'System ID' : 'Equipment ID'}</label>
                        <input 
                          type="text" 
                          value={activeEditType === 'sensor' ? activeSensor?.displayId : activeEditType === 'system' ? activeSystem?.displayId : activeEquipment?.displayId} 
                          onChange={(e) => {
                            if (activeEditType === 'sensor') {
                              setSensors(sensors.map(s => s.id === activeEditId ? { ...s, displayId: e.target.value } : s));
                            } else if (activeEditType === 'system') {
                              setSystems(systems.map(s => s.id === activeEditId ? { ...s, displayId: e.target.value } : s));
                            } else {
                              setEquipment(equipment.map(eq => eq.id === activeEditId ? { ...eq, displayId: e.target.value } : eq));
                            }
                          }}
                          className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1.5">Name</label>
                        <input 
                          type="text" 
                          value={activeEditType === 'sensor' ? activeSensor?.name : activeEditType === 'system' ? activeSystem?.name : activeEquipment?.name}
                          onChange={(e) => {
                            if (activeEditType === 'sensor') {
                              setSensors(sensors.map(s => s.id === activeEditId ? { ...s, name: e.target.value } : s));
                            } else if (activeEditType === 'system') {
                              setSystems(systems.map(s => s.id === activeEditId ? { ...s, name: e.target.value } : s));
                            } else {
                              setEquipment(equipment.map(eq => eq.id === activeEditId ? { ...eq, name: e.target.value } : eq));
                            }
                          }}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
                        />
                      </div>

                      {activeEditType === 'sensor' && (
                        <>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1.5">Sensor Type</label>
                            <div className="flex gap-2">
                              <select 
                                value={activeSensor?.type || ''}
                                onChange={(e) => setSensors(sensors.map(s => s.id === activeEditId ? { ...s, type: e.target.value } : s))}
                                className="flex-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500 transition"
                              >
                                {allSensorTypes.map(t => <option key={t} value={t}>{t}</option>)}
                              </select>
                              <button 
                                onClick={() => {
                                  const newType = window.prompt("Enter new sensor type:");
                                  if (newType && !allSensorTypes.includes(newType)) {
                                    setCustomSensorTypes([...customSensorTypes, newType]);
                                    setSensors(sensors.map(s => s.id === activeEditId ? { ...s, type: newType } : s));
                                  }
                                }}
                                className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-blue-600 transition text-slate-400"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-slate-500 mb-1.5">Sensor Unit</label>
                            <div className="flex gap-2">
                              <select 
                                value={activeSensor?.unit || ''}
                                onChange={(e) => setSensors(sensors.map(s => s.id === activeEditId ? { ...s, unit: e.target.value } : s))}
                                className="flex-1 w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500 transition"
                              >
                                {allUnits.map(u => <option key={u} value={u}>{u}</option>)}
                              </select>
                              <button 
                                onClick={() => {
                                  const newUnit = window.prompt("Enter new unit:");
                                  if (newUnit && !allUnits.includes(newUnit)) {
                                    setCustomUnits([...customUnits, newUnit]);
                                    setSensors(sensors.map(s => s.id === activeEditId ? { ...s, unit: newUnit } : s));
                                  }
                                }}
                                className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-blue-600 transition text-slate-400"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </>
                      )}

                      {/* Widget Preferences */}
                      <div className="pt-2">
                        <label className="block text-[10px] font-bold text-slate-500 mb-3">Widget Preferences</label>
                        <div className="grid grid-cols-3 gap-3">
                          {[
                            { id: 'kpi', label: 'KPI', icon: Activity },
                            { id: 'trend', label: 'Trend', icon: TrendingUp },
                            { id: 'gauge', label: 'Gauge', icon: Gauge },
                            { id: 'table', label: 'Table', icon: LayoutGrid },
                            { id: 'status', label: 'Status', icon: Maximize },
                            { id: 'heatmap', label: 'Heatmap', icon: LayoutGrid }
                          ].map(widget => {
                            const activeItem = activeEditType === 'sensor' ? activeSensor : activeEditType === 'system' ? activeSystem : activeEquipment;
                            const isActive = activeItem?.widgets?.includes(widget.id);
                            return (
                              <div key={widget.id} className="flex flex-col items-center gap-1.5">
                                <button 
                                  onClick={() => {
                                    const currWidgets = activeItem?.widgets || [];
                                    const newWidgets = isActive ? currWidgets.filter(w => w !== widget.id) : [...currWidgets, widget.id];
                                    if (activeEditType === 'sensor') {
                                      setSensors(sensors.map(s => s.id === activeEditId ? { ...s, widgets: newWidgets } : s));
                                    } else if (activeEditType === 'system') {
                                      setSystems(systems.map(s => s.id === activeEditId ? { ...s, widgets: newWidgets } : s));
                                    } else {
                                      setEquipment(equipment.map(eq => eq.id === activeEditId ? { ...eq, widgets: newWidgets } : eq));
                                    }
                                  }}
                                  className={`w-12 h-10 rounded-xl border flex items-center justify-center relative transition ${
                                    isActive 
                                      ? 'bg-blue-50 border-blue-200 text-blue-500' 
                                      : 'bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                                  }`}
                                >
                                  <widget.icon className="w-4 h-4" />
                                  {isActive && <span className="absolute -top-1 -right-1 text-blue-500 text-[10px]">✓</span>}
                                </button>
                                <span className={`text-[9px] font-bold ${isActive ? 'text-blue-500' : 'text-slate-400'}`}>{widget.label}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}

                  {activeTab === 'Value & Unit' && (
                    <div className="space-y-6">
                      <div className="space-y-3 pt-2">
                        <label className="flex items-center gap-3 cursor-pointer group">
                          <div className="relative flex items-center">
                            <input 
                              type="checkbox" 
                              className="peer w-4 h-4 opacity-0 absolute" 
                              checked={
                                activeEditType === 'sensor' 
                                  ? !!activeSensor?.instantValue 
                                  : activeEditType === 'system' 
                                  ? !!activeSystem?.instantValue 
                                  : !!activeEquipment?.instantValue
                              }
                              onChange={(e) => {
                                if (activeEditType === 'sensor') {
                                  setSensors(sensors.map(s => s.id === activeEditId ? { ...s, instantValue: e.target.checked } : s));
                                } else if (activeEditType === 'system') {
                                  setSystems(systems.map(s => s.id === activeEditId ? { ...s, instantValue: e.target.checked } : s));
                                } else if (activeEditType === 'equipment') {
                                  setEquipment(equipment.map(eq => eq.id === activeEditId ? { ...eq, instantValue: e.target.checked } : eq));
                                }
                              }}
                            />
                            <div className="w-4 h-4 border border-slate-300 rounded bg-slate-100 peer-checked:bg-blue-600 peer-checked:border-blue-600 transition flex items-center justify-center">
                              {(activeEditType === 'sensor' 
                                ? !!activeSensor?.instantValue 
                                : activeEditType === 'system' 
                                ? !!activeSystem?.instantValue 
                                : !!activeEquipment?.instantValue) && (
                                <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                              )}
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-slate-700 group-hover:text-slate-900">Instant Value</span>
                        </label>

                        <label className="flex items-center gap-3 cursor-pointer group">
                          <div className="relative flex items-center">
                            <input 
                              type="checkbox" 
                              className="peer w-4 h-4 opacity-0 absolute" 
                              checked={
                                activeEditType === 'sensor' 
                                  ? !!activeSensor?.cumulativeValue 
                                  : activeEditType === 'system' 
                                  ? !!activeSystem?.cumulativeValue 
                                  : !!activeEquipment?.cumulativeValue
                              }
                              onChange={(e) => {
                                if (activeEditType === 'sensor') {
                                  setSensors(sensors.map(s => s.id === activeEditId ? { ...s, cumulativeValue: e.target.checked } : s));
                                } else if (activeEditType === 'system') {
                                  setSystems(systems.map(s => s.id === activeEditId ? { ...s, cumulativeValue: e.target.checked } : s));
                                } else if (activeEditType === 'equipment') {
                                  setEquipment(equipment.map(eq => eq.id === activeEditId ? { ...eq, cumulativeValue: e.target.checked } : eq));
                                }
                              }}
                            />
                            <div className="w-4 h-4 border border-slate-300 rounded bg-slate-100 peer-checked:bg-blue-600 peer-checked:border-blue-600 transition flex items-center justify-center">
                              {(activeEditType === 'sensor' 
                                ? !!activeSensor?.cumulativeValue 
                                : activeEditType === 'system' 
                                ? !!activeSystem?.cumulativeValue 
                                : !!activeEquipment?.cumulativeValue) && (
                                <svg className="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                              )}
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-slate-700 group-hover:text-slate-900">Cumulative Value</span>
                        </label>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1.5">Unit</label>
                        <div className="flex gap-2">
                          <select 
                            value={
                              activeEditType === 'sensor' 
                                ? activeSensor?.unit || '' 
                                : activeEditType === 'system' 
                                ? activeSystem?.unit || '' 
                                : activeEquipment?.unit || ''
                            }
                            onChange={(e) => {
                              if (activeEditType === 'sensor') {
                                setSensors(sensors.map(s => s.id === activeEditId ? { ...s, unit: e.target.value } : s));
                              } else if (activeEditType === 'system') {
                                setSystems(systems.map(s => s.id === activeEditId ? { ...s, unit: e.target.value } : s));
                              } else if (activeEditType === 'equipment') {
                                setEquipment(equipment.map(eq => eq.id === activeEditId ? { ...eq, unit: e.target.value } : eq));
                              }
                            }}
                            className="flex-1 w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500 transition"
                          >
                            {allUnits.map(u => <option key={u} value={u}>{u}</option>)}
                          </select>
                          <button 
                            onClick={() => {
                              const newUnit = window.prompt("Enter new unit:");
                              if (newUnit && !allUnits.includes(newUnit)) {
                                setCustomUnits([...customUnits, newUnit]);
                                if (activeEditType === 'sensor') {
                                  setSensors(sensors.map(s => s.id === activeEditId ? { ...s, unit: newUnit } : s));
                                } else if (activeEditType === 'system') {
                                  setSystems(systems.map(s => s.id === activeEditId ? { ...s, unit: newUnit } : s));
                                } else if (activeEditType === 'equipment') {
                                  setEquipment(equipment.map(eq => eq.id === activeEditId ? { ...eq, unit: newUnit } : eq));
                                }
                              }
                            }}
                            className="flex-shrink-0 w-8 h-8 flex items-center justify-center bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 hover:text-blue-600 transition text-slate-400"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {activeTab === 'Thresholds' && (
                    <div className="space-y-4 pt-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1.5">Min Value</label>
                        <input 
                          type="number" 
                          value={
                            activeEditType === 'sensor' 
                              ? activeSensor?.minThreshold ?? '' 
                              : activeEditType === 'system' 
                              ? activeSystem?.minThreshold ?? '' 
                              : activeEquipment?.minThreshold ?? ''
                          }
                          onChange={(e) => {
                            if (activeEditType === 'sensor') {
                              setSensors(sensors.map(s => s.id === activeEditId ? { ...s, minThreshold: e.target.value } : s));
                            } else if (activeEditType === 'system') {
                              setSystems(systems.map(s => s.id === activeEditId ? { ...s, minThreshold: e.target.value } : s));
                            } else if (activeEditType === 'equipment') {
                              setEquipment(equipment.map(eq => eq.id === activeEditId ? { ...eq, minThreshold: e.target.value } : eq));
                            }
                          }}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500 transition"
                          placeholder="0"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1.5">Max Value</label>
                        <input 
                          type="number" 
                          value={
                            activeEditType === 'sensor' 
                              ? activeSensor?.maxThreshold ?? '' 
                              : activeEditType === 'system' 
                              ? activeSystem?.maxThreshold ?? '' 
                              : activeEquipment?.maxThreshold ?? ''
                          }
                          onChange={(e) => {
                            if (activeEditType === 'sensor') {
                              setSensors(sensors.map(s => s.id === activeEditId ? { ...s, maxThreshold: e.target.value } : s));
                            } else if (activeEditType === 'system') {
                              setSystems(systems.map(s => s.id === activeEditId ? { ...s, maxThreshold: e.target.value } : s));
                            } else if (activeEditType === 'equipment') {
                              setEquipment(equipment.map(eq => eq.id === activeEditId ? { ...eq, maxThreshold: e.target.value } : eq));
                            }
                          }}
                          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800 focus:outline-none focus:border-blue-500 transition"
                          placeholder="100"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6 border-t border-slate-100 bg-white">
                <button 
                  onClick={() => setActiveEditType(null)}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-500/20 transition"
                >
                  Save Asset
                </button>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

      </div>

    </div>
  );
}
