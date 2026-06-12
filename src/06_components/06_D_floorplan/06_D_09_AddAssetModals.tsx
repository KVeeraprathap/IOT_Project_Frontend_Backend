import React, { useState } from 'react';
import { X, Server, Activity, Wifi, Wind, Snowflake, Cloud, Settings, Thermometer, Droplets, Gauge, Waves, Zap, Droplet } from 'lucide-react';
import { SystemItem, EquipmentItem, SensorItem } from '../../types/asset';

// A selection of icons available for the client to pick from
const ICON_OPTIONS = [
  { name: 'Wind', icon: Wind },
  { name: 'Snowflake', icon: Snowflake },
  { name: 'Cloud', icon: Cloud },
  { name: 'Settings', icon: Settings },
  { name: 'Thermometer', icon: Thermometer },
  { name: 'Droplets', icon: Droplets },
  { name: 'Gauge', icon: Gauge },
  { name: 'Server', icon: Server },
  { name: 'Activity', icon: Activity },
  { name: 'Wifi', icon: Wifi },
  { name: 'Waves', icon: Waves },
  { name: 'Zap', icon: Zap },
  { name: 'Droplet', icon: Droplet }
];

const COLOR_OPTIONS = [
  'bg-blue-500', 'bg-emerald-500', 'bg-purple-500', 'bg-cyan-500', 'bg-orange-500', 'bg-pink-500', 'bg-slate-600'
];

interface AddSystemModalProps {
  onClose: () => void;
  onAdd: (system: SystemItem) => void;
}

export function AddSystemModal({ onClose, onAdd }: AddSystemModalProps) {
  const [name, setName] = useState('');
  const [selectedIconIdx, setSelectedIconIdx] = useState(0);
  const [selectedColorIdx, setSelectedColorIdx] = useState(0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const id = `sys${Date.now()}`;
    onAdd({
      id,
      displayId: id,
      name: name.trim(),
      icon: ICON_OPTIONS[selectedIconIdx].icon,
      colorClass: COLOR_OPTIONS[selectedColorIdx]
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Server className="h-4 w-4 text-blue-500" />
            Add New System
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-500">
            <X className="h-4 w-4" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">System Name</label>
            <input 
              type="text" 
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. HVAC System" 
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Icon</label>
            <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
              {ICON_OPTIONS.map((opt, idx) => (
                <button
                  key={opt.name}
                  type="button"
                  onClick={() => setSelectedIconIdx(idx)}
                  className={`p-2 rounded-lg border flex-shrink-0 transition-colors ${
                    selectedIconIdx === idx ? 'bg-blue-50 border-blue-200 text-blue-600' : 'border-slate-100 hover:bg-slate-50 text-slate-500'
                  }`}
                >
                  <opt.icon className="h-5 w-5" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Color Theme</label>
            <div className="flex gap-2">
              {COLOR_OPTIONS.map((color, idx) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColorIdx(idx)}
                  className={`w-6 h-6 rounded-full border-2 ${color} transition-all ${
                    selectedColorIdx === idx ? 'border-slate-800 scale-110 shadow-md' : 'border-transparent hover:scale-105'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-sm shadow-blue-500/20">
              Save System
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AddEquipmentModalProps {
  systems: SystemItem[];
  onClose: () => void;
  onAdd: (equipment: EquipmentItem) => void;
}

export function AddEquipmentModal({ systems, onClose, onAdd }: AddEquipmentModalProps) {
  const [name, setName] = useState('');
  const [systemId, setSystemId] = useState(systems[0]?.id || '');
  const [selectedIconIdx, setSelectedIconIdx] = useState(3); // Settings

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !systemId) return;

    const id = `eq${Date.now()}`;
    onAdd({
      id,
      displayId: id,
      systemId,
      name: name.trim(),
      icon: ICON_OPTIONS[selectedIconIdx].icon,
      colorClass: 'bg-slate-600'
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Activity className="h-4 w-4 text-purple-500" />
            Add New Equipment
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-500">
            <X className="h-4 w-4" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Equipment Name</label>
            <input 
              type="text" 
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Chiller-01" 
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Parent System</label>
            <select
              required
              value={systemId}
              onChange={e => setSystemId(e.target.value)}
              className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 bg-white"
            >
              {systems.length === 0 && <option value="">No systems available</option>}
              {systems.map(sys => (
                <option key={sys.id} value={sys.id}>{sys.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Icon</label>
            <div className="flex gap-2 overflow-x-auto pb-2 hide-scrollbar">
              {ICON_OPTIONS.map((opt, idx) => (
                <button
                  key={opt.name}
                  type="button"
                  onClick={() => setSelectedIconIdx(idx)}
                  className={`p-2 rounded-lg border flex-shrink-0 transition-colors ${
                    selectedIconIdx === idx ? 'bg-purple-50 border-purple-200 text-purple-600' : 'border-slate-100 hover:bg-slate-50 text-slate-500'
                  }`}
                >
                  <opt.icon className="h-5 w-5" />
                </button>
              ))}
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={!systemId} className="px-4 py-2 text-xs font-bold text-white bg-purple-600 hover:bg-purple-700 rounded-lg transition-colors shadow-sm shadow-purple-500/20 disabled:opacity-50 disabled:cursor-not-allowed">
              Save Equipment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AddSensorModalProps {
  equipment: EquipmentItem[];
  onClose: () => void;
  onAdd: (sensor: SensorItem) => void;
}

export function AddSensorModal({ equipment, onClose, onAdd }: AddSensorModalProps) {
  const [displayId, setDisplayId] = useState('');
  const [name, setName] = useState('');
  const [equipmentId, setEquipmentId] = useState(equipment[0]?.id || '');
  const [type, setType] = useState('Steam flow meter');
  const [unit, setUnit] = useState('m³/h');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !equipmentId || !displayId.trim()) return;

    // Pick icon based on type heuristic
    let icon = Thermometer;
    let colorClass = 'bg-cyan-500';
    if (type.toLowerCase().includes('water')) { icon = Droplets; colorClass = 'bg-blue-500'; }
    if (type.toLowerCase().includes('gas') || type.toLowerCase().includes('energy')) { icon = Zap; colorClass = 'bg-orange-500'; }
    if (type.toLowerCase().includes('steam')) { icon = Cloud; colorClass = 'bg-slate-500'; }

    const id = `sens${Date.now()}`;
    onAdd({
      id,
      displayId: displayId.trim(),
      equipmentId,
      name: name.trim(),
      type,
      unit,
      widgets: ['trend', 'gauge'],
      icon,
      colorClass
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between p-4 border-b border-slate-100 bg-slate-50/50">
          <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
            <Wifi className="h-4 w-4 text-emerald-500" />
            Add New Sensor
          </h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-200 rounded-lg transition-colors text-slate-500">
            <X className="h-4 w-4" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Parent Equipment</label>
              <select
                required
                value={equipmentId}
                onChange={e => setEquipmentId(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 bg-white"
              >
                {equipment.length === 0 && <option value="">No equipment available</option>}
                {equipment.map(eq => (
                  <option key={eq.id} value={eq.id}>{eq.name} ({eq.displayId})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Sensor ID</label>
              <input 
                type="text" 
                required
                value={displayId}
                onChange={e => setDisplayId(e.target.value)}
                placeholder="e.g. SENS-101" 
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
              />
            </div>
            
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Sensor Name</label>
              <input 
                type="text" 
                required
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Main Steam Valve" 
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Sensor Type</label>
              <input 
                type="text" 
                required
                list="sensor-types"
                value={type}
                onChange={e => setType(e.target.value)}
                placeholder="e.g. Steam flow meter" 
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
              />
              <datalist id="sensor-types">
                <option value="Steam flow meter" />
                <option value="Gas flow meter" />
                <option value="Water flow meter" />
                <option value="Temperature Sensor" />
                <option value="Energy Meter" />
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Unit</label>
              <input 
                type="text" 
                required
                list="sensor-units"
                value={unit}
                onChange={e => setUnit(e.target.value)}
                placeholder="e.g. m³/h" 
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
              />
              <datalist id="sensor-units">
                <option value="m³/h" />
                <option value="°C" />
                <option value="kWh" />
                <option value="kg/h" />
                <option value="Pa" />
              </datalist>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">
              Cancel
            </button>
            <button type="submit" disabled={!equipmentId} className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shadow-sm shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed">
              Save Sensor
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
