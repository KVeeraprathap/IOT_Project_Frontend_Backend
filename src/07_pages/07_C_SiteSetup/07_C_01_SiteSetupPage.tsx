import { motion } from 'framer-motion';
import {
  ChevronLeft,
  Layers,
  Search,
  Bell,
  Clock,
  LogOut,
} from 'lucide-react';
import { AddSiteWizard } from '../../06_components/06_C_dashboard/06_C_04_AddSiteWizard';
import { AISetupAssistant } from '../../06_components/06_C_dashboard/06_C_05_AISetupAssistant';

import { BuildingInfo } from '../../types/floor';

interface SiteSetupPageProps {
  onComplete: (siteData: { name: string, lat: string, lng: string, category: string, buildingData: BuildingInfo[] }) => void;
  onBack: () => void;
}

export function SiteSetupPage({ onComplete, onBack }: SiteSetupPageProps) {
  return (
    <div className="h-screen bg-[#EDEEF1] text-ink font-sans flex flex-col antialiased overflow-hidden">
      {/* ════════════ TOP NAVBAR ════════════ */}
      <header className="shrink-0 z-30 bg-white/90 border-b border-slate-200 shadow-sm backdrop-blur-md px-5 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-5">
          {/* Brand */}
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

          {/* Nav tabs */}
          <nav className="hidden md:flex items-center gap-0.5">
            {(['sites', 'alerts', 'reports'] as const).map((tab) => (
              <button
                key={tab}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition ${
                  tab === 'sites'
                    ? 'bg-blue-50 text-blue-600'
                    : tab === 'alerts' ? 'text-red-500 font-black' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab === 'alerts' ? <span className="text-red-500 font-black">Alerts</span> : tab}
              </button>
            ))}
          </nav>
        </div>

        {/* Center: search bar */}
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

        {/* Right: time + notifications + user */}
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
              onClick={onBack}
              className="p-1 rounded-lg text-slate-400 hover:text-red-600 transition"
              title="Sign Out"
              aria-label="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* ════════════ BODY ════════════ */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex-1 overflow-y-auto"
      >
        <div className="p-5 space-y-4">
          {/* Back link */}
          <button
            onClick={onBack}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 transition"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Back to Sites</span>
          </button>

          {/* Wizard + AI side-by-side */}
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-5 items-stretch">
            <AddSiteWizard
              onCancel={onBack}
              onComplete={onComplete}
            />
            <AISetupAssistant />
          </div>
        </div>
      </motion.div>
    </div>
  );
}
