import { motion } from 'framer-motion';

interface EnergySource {
  name: string;
  percentage: number;
  color: string;
}

export function EnergyMix() {
  const sources: EnergySource[] = [
    { name: 'Renewable', percentage: 42, color: '#10B981' },
    { name: 'Grid', percentage: 33, color: '#0EA5E9' },
    { name: 'Battery', percentage: 15, color: '#F59E0B' },
    { name: 'Backup', percentage: 10, color: '#EC4899' },
  ];

  // Circle radius 15.915 makes circumference exactly 100.
  const radius = 15.915;
  const strokeWidth = 5;

  return (
    <div className="rounded-[20px] border border-slate-100 bg-white p-6 shadow-sm flex flex-col h-full">
      <h3 className="text-lg font-semibold text-slate-700 mb-6">
        Energy Mix
      </h3>

      <div className="flex-1 flex items-center justify-between gap-4">
        {/* SVG Donut Chart */}
        <div className="relative h-32 w-32 shrink-0 flex items-center justify-center filter drop-shadow-md">
          <svg viewBox="0 0 42 42" className="h-full w-full transform -rotate-90">
            {/* Background Circle (optional, but image doesn't seem to have one visible underneath gaps, maybe it does? let's omit or keep very faint) */}
            
            {/* Segment 1: Renewable (42%) */}
            <circle
              cx="21"
              cy="21"
              r={radius}
              fill="transparent"
              stroke="#10B981"
              strokeWidth={strokeWidth}
              strokeDasharray="40 100"
              strokeDashoffset="0"
              strokeLinecap="round"
            />

            {/* Segment 2: Grid (33%) */}
            <circle
              cx="21"
              cy="21"
              r={radius}
              fill="transparent"
              stroke="#0EA5E9"
              strokeWidth={strokeWidth}
              strokeDasharray="31 100"
              strokeDashoffset="-42"
              strokeLinecap="round"
            />

            {/* Segment 3: Battery (15%) */}
            <circle
              cx="21"
              cy="21"
              r={radius}
              fill="transparent"
              stroke="#F59E0B"
              strokeWidth={strokeWidth}
              strokeDasharray="13 100"
              strokeDashoffset="-75"
              strokeLinecap="round"
            />

            {/* Segment 4: Backup (10%) */}
            <circle
              cx="21"
              cy="21"
              r={radius}
              fill="transparent"
              stroke="#EC4899"
              strokeWidth={strokeWidth}
              strokeDasharray="8 100"
              strokeDashoffset="-90"
              strokeLinecap="round"
            />
          </svg>

          {/* Central numeric value */}
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center mt-1">
            <span className="text-[10px] font-semibold text-slate-500 leading-tight">Score</span>
            <span className="text-[22px] font-bold text-slate-800 leading-tight">18.6</span>
          </div>
        </div>

        {/* Legend listing */}
        <div className="flex flex-col gap-3 w-full pl-2">
          {sources.map((src, idx) => (
            <motion.div
              key={src.name}
              initial={{ opacity: 0, x: 5 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.05 }}
              className="flex items-center justify-between text-[13px] font-medium"
            >
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: src.color }} />
                <span className="text-slate-500">{src.name}</span>
              </div>
              <span className="text-slate-600">{src.percentage}%</span>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
