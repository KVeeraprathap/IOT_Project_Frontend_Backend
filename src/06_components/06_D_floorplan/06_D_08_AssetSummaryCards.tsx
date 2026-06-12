import React from 'react';
import { ArrowUpRight, Box, Scissors } from 'lucide-react';
import { SystemItem, EquipmentItem, SensorItem } from '../../types/asset';

interface AssetSummaryCardsProps {
  systems?: SystemItem[];
  equipment?: EquipmentItem[];
  sensors?: SensorItem[];
}

export function AssetSummaryCards({ systems = [], equipment = [], sensors = [] }: AssetSummaryCardsProps) {
  const getEquipmentCounts = (sysId: string) => {
    return equipment.filter(eq => eq.systemId === sysId).length;
  };

  return (
    <div className="flex gap-4 p-4 w-full relative z-20 pointer-events-auto">
      {/* Systems and Equipments Panel */}
      <div className="flex-1 bg-white/70 backdrop-blur-md border border-white/50 rounded-2xl p-4 shadow-sm relative overflow-hidden group hover:bg-white/90 transition-colors">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/50 to-transparent opacity-50" />
        <div className="relative flex items-center justify-between mb-4">
          <h3 className="text-xs font-bold text-slate-700">Systems and Equipments</h3>
          <button className="flex items-center gap-1 bg-orange-50 text-orange-600 px-2.5 py-1 rounded-md text-[9px] font-bold hover:bg-orange-100 transition-colors">
            Dashboard <ArrowUpRight className="h-3 w-3" />
          </button>
        </div>
        
        <div className="relative flex items-center gap-3 overflow-x-auto hide-scrollbar pb-2">
          {systems.length > 0 ? systems.map(sys => {
            const equipmentCount = getEquipmentCounts(sys.id);
            return (
              <div key={sys.id} className="bg-white border border-slate-100 shadow-sm rounded-xl p-3 min-w-[140px] shrink-0 hover:shadow-md transition-all cursor-pointer group/card">
                <div className="flex items-center gap-2 mb-2">
                  <div className={`p-1 rounded ${sys.colorClass} bg-opacity-20`}>
                    <sys.icon className={`h-3 w-3 ${sys.colorClass.replace('bg-', 'text-')}`} />
                  </div>
                  <span className="text-[11px] font-bold text-slate-700">{sys.name}</span>
                </div>
                <p className="text-[10px] font-semibold text-slate-500 flex items-center gap-1 group-hover/card:text-blue-600 transition-colors">
                  {equipmentCount} Equipments <ArrowUpRight className="h-3 w-3 opacity-50" />
                </p>
              </div>
            );
          }) : (
            <p className="text-[10px] text-slate-400 italic py-2">No systems added</p>
          )}
        </div>
      </div>

      {/* Factory Panel */}
      <div className="flex-1 bg-white/70 backdrop-blur-md border border-white/50 rounded-2xl p-4 shadow-sm relative overflow-hidden group hover:bg-white/90 transition-colors">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-50/50 to-transparent opacity-50" />
        <div className="relative flex items-center justify-between mb-4">
          <h3 className="text-xs font-bold text-slate-700">Factory</h3>
          <button className="flex items-center gap-1 bg-pink-50 text-pink-600 px-2.5 py-1 rounded-md text-[9px] font-bold hover:bg-pink-100 transition-colors">
            Dashboard <ArrowUpRight className="h-3 w-3" />
          </button>
        </div>
        
        <div className="relative flex items-center gap-3 overflow-x-auto hide-scrollbar pb-2">
          {/* Card 1 */}
          <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-3 min-w-[140px] shrink-0 hover:shadow-md transition-all cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <Box className="h-4 w-4 text-emerald-500" />
              <span className="text-[11px] font-bold text-slate-700">Sewing Section</span>
            </div>
            <p className="text-[10px] font-semibold text-slate-500 flex items-center gap-1">
              5 Equipments <ArrowUpRight className="h-3 w-3 text-blue-400" />
            </p>
          </div>

          {/* Card 2 */}
          <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-3 min-w-[140px] shrink-0 hover:shadow-md transition-all cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <Scissors className="h-4 w-4 text-purple-500" />
              <span className="text-[11px] font-bold text-slate-700">Cutting Section</span>
            </div>
            <p className="text-[10px] font-semibold text-slate-500 flex items-center gap-1">
              5 Equipments <ArrowUpRight className="h-3 w-3 text-blue-400" />
            </p>
          </div>

          {/* Card 3 */}
          <div className="bg-white border border-slate-100 shadow-sm rounded-xl p-3 min-w-[140px] shrink-0 hover:shadow-md transition-all cursor-pointer">
            <div className="flex items-center gap-2 mb-2">
              <Box className="h-4 w-4 text-emerald-500" />
              <span className="text-[11px] font-bold text-slate-700">Sewing Section</span>
            </div>
            <p className="text-[10px] font-semibold text-slate-500 flex items-center gap-1">
              5 Equipments <ArrowUpRight className="h-3 w-3 text-blue-400" />
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
