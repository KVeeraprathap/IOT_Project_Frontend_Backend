import { motion } from 'framer-motion';
import { Sparkles, Building2 } from 'lucide-react';

interface RecommendedCardData {
  id: string;
  type: string;
  name: string;
  status: 'Critical' | 'Warning';
  energy: string;
  trend: string;
  trendColor: string;
  chartPoints: string;
  chartColor: string;
  insight: string;
  btnLeft: string;
  btnRight: string;
}

export function RecommendedCards() {
  const cards: RecommendedCardData[] = [
    {
      id: 'r1',
      type: 'Site 4',
      name: 'Innovation Center',
      status: 'Critical',
      energy: '1,502',
      trend: '+35% vs last month',
      trendColor: '#EAB308', // Yellow
      chartPoints: 'M0,45 Q30,40 60,40 T120,35 T180,35',
      chartColor: '#EAB308',
      insight: 'Consumption optimized after HVAC scheduleupdate. Running 20% below baseline.',
      btnLeft: 'More Info',
      btnRight: 'Run Diagnostics'
    },
    {
      id: 'r2',
      type: 'Site 2',
      name: 'Tech Park',
      status: 'Critical',
      energy: '1,092',
      trend: '+19% vs last month',
      trendColor: '#EF4444', // Red
      chartPoints: 'M0,40 Q30,35 60,30 T120,20 T180,10',
      chartColor: '#EF4444',
      insight: 'Consumption optimized after HVAC scheduleupdate. Running 20% below baseline.',
      btnLeft: 'View Details',
      btnRight: 'AI Analyze'
    },
    {
      id: 'r3',
      type: 'Site 3',
      name: 'Downtown Campus',
      status: 'Warning',
      energy: '393',
      trend: '+20% vs last month',
      trendColor: '#EAB308', // Yellow
      chartPoints: 'M0,45 Q30,40 60,40 T120,35 T180,35',
      chartColor: '#EAB308',
      insight: 'Consumption optimized after HVAC scheduleupdate. Running 20% below baseline.',
      btnLeft: 'View Details',
      btnRight: 'AI Analyze'
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {cards.map((card, idx) => {
          const isCritical = card.status === 'Critical';
          const badgeBg = isCritical ? 'bg-red-500' : 'bg-yellow-400';
          const badgeText = isCritical ? 'text-white' : 'text-slate-800';
          const iconBg = isCritical ? 'bg-red-500' : 'bg-yellow-400';
          
          return (
            <motion.div
              key={card.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: idx * 0.08 }}
              className="group rounded-[20px] border border-slate-100 bg-white p-5 shadow-sm hover:shadow-md transition duration-200 flex flex-col"
            >
              {/* Header tags */}
              <div className="flex items-center justify-between mb-4">
                <div className={`px-3 py-1 rounded-full text-[10px] font-bold ${badgeBg} ${badgeText}`}>
                  {card.status}
                </div>
                <div className={`h-8 w-8 rounded-full flex items-center justify-center ${iconBg}`}>
                  <Building2 className="h-4 w-4 text-white" fill="white" />
                </div>
              </div>

              {/* Title & Energy */}
              <div className="flex flex-col mb-1">
                <span className="text-[13px] text-slate-400 font-medium">
                  {card.type}
                </span>
                <span className="text-[16px] font-bold text-slate-700 leading-tight">
                  {card.name}
                </span>
              </div>

              <div className="flex flex-col mt-3">
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-black text-slate-800 leading-none">
                    {card.energy}
                  </span>
                  <span className="text-xs text-slate-500 font-semibold">kWh</span>
                </div>
                <span 
                  className="text-[12px] font-bold mt-1"
                  style={{ color: card.trendColor }}
                >
                  {card.trend}
                </span>
              </div>

              {/* Micro SVG Sparkline Chart */}
              <div className="mt-3 h-10 w-full relative">
                <svg viewBox="0 0 180 50" className="h-full w-full overflow-visible preserveAspectRatio='none'">
                  <path
                    d={card.chartPoints}
                    fill="none"
                    stroke={card.chartColor}
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              {/* AI INSIGHT */}
              <div className="mt-4 bg-slate-50 rounded-xl p-3 border border-slate-100">
                <div className="text-[10px] font-bold text-slate-400 mb-1">AI INSIGHT</div>
                <p className="text-[11px] text-slate-500 leading-snug font-medium">
                  {card.insight}
                </p>
              </div>

              {/* Foot actions */}
              <div className="mt-4 flex items-center gap-2">
                <button className="flex-1 min-h-[34px] rounded-lg border border-slate-200 text-slate-600 bg-white hover:bg-slate-50 transition text-[11px] font-bold">
                  {card.btnLeft}
                </button>
                <button className="flex-1 min-h-[34px] rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition text-[11px] font-bold">
                  {card.btnRight}
                </button>
              </div>
            </motion.div>
          );
        })}
    </div>
  );
}
