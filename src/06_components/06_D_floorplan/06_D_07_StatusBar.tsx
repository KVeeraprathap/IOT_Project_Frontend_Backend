import { Thermometer, Droplets, Gauge, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

export interface StatusData {
  temperature: { value: string; status: string };
  waterLevel: { value: string; status: string };
  steamPressure: { value: string; status: string };
  energy: { value: string; status: string };
}

interface StatusBarProps {
  data: StatusData;
}

export function StatusBar({ data }: StatusBarProps) {
  const items = [
    {
      icon: Thermometer,
      label: 'Temperature',
      value: data.temperature.value,
      status: data.temperature.status,
      color: '#EF4444',
      iconBg: 'bg-red-100',
    },
    {
      icon: Droplets,
      label: 'Water Level',
      value: data.waterLevel.value,
      status: data.waterLevel.status,
      color: '#3B82F6',
      iconBg: 'bg-blue-100',
    },
    {
      icon: Gauge,
      label: 'Steam Pressure',
      value: data.steamPressure.value,
      status: data.steamPressure.status,
      color: '#EC4899',
      iconBg: 'bg-pink-100',
    },
    {
      icon: Zap,
      label: 'Energy Consumption',
      value: data.energy.value,
      status: data.energy.status,
      color: '#22C55E',
      iconBg: 'bg-emerald-100',
    },
  ];

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.3, duration: 0.4 }}
      className="flex items-center justify-center gap-3"
    >
      <div className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 via-emerald-400 to-teal-400 rounded-2xl px-5 py-2.5 shadow-lg shadow-emerald-500/20">
        {items.map((item, idx) => {
          const Icon = item.icon;
          return (
            <div key={idx} className="flex items-center gap-2 px-3">
              <div className={`h-7 w-7 rounded-full flex items-center justify-center ${item.iconBg}`}>
                <Icon className="h-3.5 w-3.5" style={{ color: item.color }} />
              </div>
              <div className="flex flex-col">
                <span className="text-[9px] text-white/80 font-bold uppercase tracking-wider">{item.label}</span>
                <span className="text-[11px] text-white font-extrabold">
                  {item.status}: {item.value}
                </span>
              </div>
              {idx < items.length - 1 && (
                <span className="w-px h-6 bg-white/20 ml-2" />
              )}
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}
