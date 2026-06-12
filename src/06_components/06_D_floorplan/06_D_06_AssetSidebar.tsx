import React, { useState, DragEvent } from 'react';
import { Search, ChevronDown, ChevronRight, Plus, Server, Activity, Wifi, CheckCircle2 } from 'lucide-react';
import { SystemItem, EquipmentItem, SensorItem } from '../../types/asset';
import { AddSystemModal, AddEquipmentModal, AddSensorModal } from './06_D_09_AddAssetModals';

interface AssetSidebarProps {
  systems?: SystemItem[];
  setSystems?: React.Dispatch<React.SetStateAction<SystemItem[]>>;
  equipment?: EquipmentItem[];
  setEquipment?: React.Dispatch<React.SetStateAction<EquipmentItem[]>>;
  sensors?: SensorItem[];
  setSensors?: React.Dispatch<React.SetStateAction<SensorItem[]>>;
}

export function AssetSidebar({ systems = [], setSystems, equipment = [], setEquipment, sensors = [], setSensors }: AssetSidebarProps) {
  const [openSection, setOpenSection] = useState<string>('systems');
  const [modalOpen, setModalOpen] = useState<'system' | 'equipment' | 'sensor' | null>(null);

  const handleDragStart = (item: any, category: string, e: DragEvent<HTMLDivElement>) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ 
      type: item.type || category, 
      id: item.displayId, 
      name: item.name 
    }));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const toggleSection = (section: string) => {
    setOpenSection(prev => prev === section ? '' : section);
  };

  const getSensorCountsForSystem = (sysId: string) => {
    const eqIds = equipment.filter(eq => eq.systemId === sysId).map(eq => eq.id);
    const sysSensors = sensors.filter(s => eqIds.includes(s.equipmentId));
    
    const counts: Record<string, number> = {
      Temperature: 0,
      Water: 0,
      Steam: 0,
      Energy: 0
    };

    sysSensors.forEach(s => {
      // Normalize type string for matching
      const typeLower = s.type?.toLowerCase() || '';
      if (typeLower.includes('temp')) counts.Temperature++;
      else if (typeLower.includes('water')) counts.Water++;
      else if (typeLower.includes('steam')) counts.Steam++;
      else if (typeLower.includes('energy') || typeLower.includes('gas')) counts.Energy++;
      else {
        counts[s.type] = (counts[s.type] || 0) + 1;
      }
    });

    return { total: sysSensors.length, counts };
  };

  return (
    <div className="w-[320px] bg-white border-r border-slate-200 flex flex-col h-full shrink-0 relative z-20">
      <div className="p-5 flex flex-col gap-5 border-b border-slate-100">
        <div>
          <h2 className="text-sm font-bold text-slate-800">Add Assets</h2>
          <p className="text-[11px] text-slate-400 mt-0.5">Manage Systems, Equipments and Sensors</p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search Assets..."
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-[11px] text-slate-700 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-slate-400 font-medium"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2 custom-scrollbar">
        {/* Systems Section */}
        <div className="border border-slate-100 rounded-xl overflow-hidden bg-white shadow-sm">
          <button 
            onClick={() => toggleSection('systems')}
            className="w-full flex items-center justify-between p-3 bg-slate-50/50 hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-blue-500" />
              <span className="text-xs font-bold text-slate-700">Systems</span>
            </div>
            {openSection === 'systems' ? (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            ) : (
              <Plus className="h-4 w-4 text-slate-400" />
            )}
          </button>
          
          {openSection === 'systems' && (
            <div className="p-3 bg-white space-y-2">
              {systems.length > 0 ? systems.map((sys) => (
                <div 
                  key={sys.id}
                  draggable
                  onDragStart={(e) => handleDragStart(sys, 'system', e)}
                  className="border border-blue-200 bg-blue-50/30 rounded-lg p-3 cursor-grab active:cursor-grabbing hover:border-blue-300 transition-colors"
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-md ${sys.colorClass} bg-opacity-20`}>
                        <sys.icon className={`h-3.5 w-3.5 ${sys.colorClass.replace('bg-', 'text-')}`} />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">{sys.name}</h4>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          <span className="text-[9px] font-semibold text-emerald-600">Active</span>
                        </div>
                      </div>
                    </div>
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  </div>
                  <div className="flex flex-col gap-1.5 mt-3 pt-2 border-t border-blue-100/50">
                    <div className="flex items-center gap-1.5 mb-1">
                      <Wifi className="h-3 w-3 text-slate-400" />
                      <span className="text-[10px] text-slate-500 font-medium">
                        Total Sensors: <span className="font-bold text-slate-700">{getSensorCountsForSystem(sys.id).total}</span>
                      </span>
                    </div>
                    {getSensorCountsForSystem(sys.id).total > 0 && (
                      <div className="grid grid-cols-2 gap-1 text-[9px] text-slate-500 bg-white/50 p-1.5 rounded-md">
                        {Object.entries(getSensorCountsForSystem(sys.id).counts)
                          .filter(([_, count]) => count > 0)
                          .map(([type, count]) => (
                          <div key={type} className="flex justify-between px-1">
                            <span>{type}:</span>
                            <span className="font-bold text-slate-700">{count}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )) : (
                <p className="text-[10px] text-slate-400 text-center py-2">No systems added</p>
              )}
            </div>
          )}
        </div>

        {/* Equipments Section */}
        <div className="border border-slate-100 rounded-xl overflow-hidden bg-white shadow-sm">
          <button 
            onClick={() => toggleSection('equipments')}
            className="w-full flex items-center justify-between p-3 bg-slate-50/50 hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-purple-500" />
              <span className="text-xs font-bold text-slate-700">Equipments</span>
            </div>
            {openSection === 'equipments' ? (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            ) : (
              <Plus className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {openSection === 'equipments' && (
            <div className="p-3 bg-white space-y-2">
              {equipment.length > 0 ? equipment.map((eq) => (
                <div 
                  key={eq.id}
                  draggable
                  onDragStart={(e) => handleDragStart(eq, 'equipment', e)}
                  className="border border-slate-200 rounded-lg p-2.5 flex items-center gap-3 cursor-grab active:cursor-grabbing hover:bg-slate-50 hover:border-slate-300 transition-colors"
                >
                  <div className={`p-2 rounded-md ${eq.colorClass} bg-opacity-10`}>
                    <eq.icon className={`h-4 w-4 ${eq.colorClass.replace('bg-', 'text-')}`} />
                  </div>
                  <div>
                    <h4 className="text-[11px] font-bold text-slate-700">{eq.name}</h4>
                    <span className="text-[9px] text-slate-400 font-medium">{eq.displayId}</span>
                  </div>
                </div>
              )) : (
                <p className="text-[10px] text-slate-400 text-center py-2">No equipment added</p>
              )}
            </div>
          )}
        </div>

        {/* Sensors Section */}
        <div className="border border-slate-100 rounded-xl overflow-hidden bg-white shadow-sm">
          <button 
            onClick={() => toggleSection('sensors')}
            className="w-full flex items-center justify-between p-3 bg-slate-50/50 hover:bg-slate-50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Wifi className="h-4 w-4 text-emerald-500" />
              <span className="text-xs font-bold text-slate-700">Sensors</span>
            </div>
            {openSection === 'sensors' ? (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            ) : (
              <Plus className="h-4 w-4 text-slate-400" />
            )}
          </button>

          {openSection === 'sensors' && (
            <div className="p-3 bg-white grid grid-cols-2 gap-2">
              {sensors.length > 0 ? sensors.map((sensor) => (
                <div 
                  key={sensor.id}
                  draggable
                  onDragStart={(e) => handleDragStart(sensor, 'sensor', e)}
                  className="border border-slate-200 rounded-lg p-2 flex flex-col items-center justify-center gap-1 cursor-grab active:cursor-grabbing hover:bg-slate-50 hover:border-slate-300 transition-colors text-center"
                >
                  <div className={`p-1.5 rounded-md ${sensor.colorClass} bg-opacity-10 mb-1`}>
                    <sensor.icon className={`h-3.5 w-3.5 ${sensor.colorClass.replace('bg-', 'text-')}`} />
                  </div>
                  <h4 className="text-[10px] font-bold text-slate-700 leading-tight">{sensor.name}</h4>
                </div>
              )) : (
                <p className="text-[10px] text-slate-400 text-center py-2 col-span-2">No sensors</p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="p-4 border-t border-slate-100 flex flex-col gap-2 bg-slate-50/50">
        <button 
          onClick={() => setModalOpen('system')}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-2.5 rounded-lg flex items-center justify-center gap-2 transition-colors shadow-sm shadow-blue-500/20"
        >
          <Plus className="h-4 w-4" /> Add New System
        </button>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setModalOpen('equipment')}
            className="flex-1 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-600 font-bold text-[11px] py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors shadow-sm"
          >
            <Plus className="h-3 w-3 text-slate-400" /> Equipment
          </button>
          <button 
            onClick={() => setModalOpen('sensor')}
            className="flex-1 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 text-slate-600 font-bold text-[11px] py-2 rounded-lg flex items-center justify-center gap-1.5 transition-colors shadow-sm"
          >
            <Plus className="h-3 w-3 text-slate-400" /> Sensor
          </button>
        </div>
      </div>

      {modalOpen === 'system' && (
        <AddSystemModal 
          onClose={() => setModalOpen(null)} 
          onAdd={(sys) => setSystems && setSystems(prev => [...prev, sys])} 
        />
      )}
      {modalOpen === 'equipment' && (
        <AddEquipmentModal 
          systems={systems}
          onClose={() => setModalOpen(null)} 
          onAdd={(eq) => setEquipment && setEquipment(prev => [...prev, eq])} 
        />
      )}
      {modalOpen === 'sensor' && (
        <AddSensorModal 
          equipment={equipment}
          onClose={() => setModalOpen(null)} 
          onAdd={(sens) => setSensors && setSensors(prev => [...prev, sens])} 
        />
      )}
    </div>
  );
}
