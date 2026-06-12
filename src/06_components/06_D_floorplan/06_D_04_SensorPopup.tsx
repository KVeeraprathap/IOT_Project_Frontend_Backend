import { X, ExternalLink, Edit2, Trash2 } from 'lucide-react';
import { motion } from 'framer-motion';

export interface SensorPopupData {
  id: string;
  name: string;
  type: string;
  status: 'normal' | 'warning' | 'critical';
  metrics: {
    label: string;
    value: string;
    color: string;
  }[];
  history: number[];
  unit: string;
  currentValue: string;
}

interface SensorPopupProps {
  data: SensorPopupData;
  position: { x: number; y: number };
  onClose: () => void;
  onRename?: (id: string, newName: string) => void;
  onDelete?: (id: string) => void;
}

export function SensorPopup({ data, position, onClose, onRename, onDelete }: SensorPopupProps) {
  const statusColors: Record<string, { bg: string; text: string; label: string }> = {
    normal: { bg: 'bg-emerald-500', text: 'text-emerald-600', label: 'Normal' },
    warning: { bg: 'bg-amber-500', text: 'text-amber-600', label: 'Warning' },
    critical: { bg: 'bg-red-500', text: 'text-red-600', label: 'Critical' },
  };
  const st = statusColors[data.status] || statusColors.normal;

  // Normalize history for bar chart
  const maxVal = Math.max(...data.history, 1);
  const barCount = data.history.length;

  // Generate sparkline path
  const sparkW = 200;
  const sparkH = 40;
  const sparkPoints = data.history
    .map((v, i) => {
      const x = (i / (barCount - 1)) * sparkW;
      const y = sparkH - (v / maxVal) * sparkH;
      return `${x},${y}`;
    })
    .join(' ');
  const sparkPath = `M ${sparkPoints}`;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: 8 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="fixed z-[9999] pointer-events-auto"
      style={{
        left: Math.min(position.x, window.innerWidth - 340),
        top: Math.min(position.y, window.innerHeight - 450),
      }}
    >
      <div className="w-[300px] bg-white/98 backdrop-blur-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-4 pt-4 pb-3 flex items-start justify-between">
          <div className="flex-1 min-w-0 pr-2">
            <div
              className="flex items-center gap-1 group/title cursor-pointer"
              onClick={() => {
                if (onRename) {
                  const newName = window.prompt(`Rename equipment:`, data.name);
                  if (newName !== null) {
                    onRename(data.id, newName.trim() || data.name);
                  }
                }
              }}
            >
              <h4 className="text-sm font-extrabold text-slate-800 truncate group-hover/title:text-blue-600 transition-colors">
                {data.name}
              </h4>
              {onRename && (
                <Edit2 className="h-2.5 w-2.5 text-slate-400 group-hover/title:text-blue-500 transition-colors opacity-0 group-hover/title:opacity-100 shrink-0" />
              )}
            </div>
            <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{data.type}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase text-white ${st.bg}`}>
              {st.label}
            </span>
            <button
              className="text-blue-500 hover:text-blue-700 transition"
              title="Open Dashboard"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-600 transition"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="px-4 pb-3 flex items-center gap-6 justify-start">
          {data.metrics.map((m, i) => (
            <div key={i} className="flex flex-col items-start leading-tight">
              <span className="text-[9.5px] font-black uppercase tracking-wider" style={{ color: m.color || '#94A3B8' }}>
                {m.label}
              </span>
              <span className="text-sm font-extrabold text-slate-800 mt-0.5">
                {m.value}
              </span>
            </div>
          ))}
        </div>

        {/* Bar Chart */}
        <div className="px-4 pb-2">
          <div className="flex items-center gap-1 mb-1">
            <span className="text-[9px] text-slate-500 font-bold">● {data.type} ({data.unit !== 'N/A' ? data.unit : 'Value'})</span>
          </div>
          <div className="flex items-end gap-[2px] h-12">
            {data.history.map((v, i) => {
              const h = (v / maxVal) * 100;
              const isHigh = v / maxVal > 0.7;
              return (
                <div
                  key={i}
                  className="flex-1 rounded-t-sm transition-all duration-300"
                  style={{
                    height: `${h}%`,
                    backgroundColor: isHigh ? '#EF4444' : '#3B82F6',
                    minWidth: 3,
                    opacity: 0.85,
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* Sparkline Trend */}
        <div className="px-4 pb-4 pt-1">
          <div className="flex items-center gap-1 mb-1">
            <span className="text-[9px] text-slate-500 font-bold">● {data.name}</span>
          </div>
          <svg viewBox={`0 0 ${sparkW} ${sparkH}`} className="w-full h-8 overflow-visible">
            <defs>
              <linearGradient id={`trend-grad-${data.id}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d={`${sparkPath} L ${sparkW},${sparkH} L 0,${sparkH} Z`}
              fill={`url(#trend-grad-${data.id})`}
            />
            <path
              d={sparkPath}
              fill="none"
              stroke="#3B82F6"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Footer with Delete Button */}
        {onDelete && (
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex justify-end">
            <button
              onClick={() => {
                if (confirm(`Remove this placement from the floor plan?`)) {
                  onDelete(data.id);
                  onClose();
                }
              }}
              className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-[10px] font-bold transition flex items-center gap-1.5 w-full justify-center"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Asset Placement
            </button>
          </div>
        )}

      </div>
    </motion.div>
  );
}
