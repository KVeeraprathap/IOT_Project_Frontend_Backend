import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutGrid,
  Zap,
  Wind,
  Layers,
  Wrench,
  AlertTriangle,
  ArrowLeft,
  Thermometer,
  Droplets,
  Gauge,
  AlertCircle,
  PlayCircle,
  Clock,
  TrendingUp,
  CheckCircle,
  Info,
  RefreshCw,
  BarChart2,
  Settings,
  ShieldAlert,
  Calendar,
  Sparkles,
  ArrowUpRight,
  Cloud,
  Filter,
  Bell
} from 'lucide-react';
import { SiteItem } from '../../07_pages/07_B_Dashboard/07_B_01_DashboardPage';
import { SystemItem, EquipmentItem, SensorItem } from '../../types/asset';

interface SiteDetailsDashboardProps {
  site: SiteItem;
  systems: SystemItem[];
  equipment: EquipmentItem[];
  sensors: SensorItem[];
  onBackToMap: () => void;
}

export function SiteDetailsDashboard({
  site,
  systems,
  equipment,
  sensors,
  onBackToMap
}: SiteDetailsDashboardProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'energy' | 'iaq' | 'systems' | 'equipments' | 'alerts'>('all');
  const [timeGrain, setTimeGrain] = useState<'hour' | 'week' | 'month'>('hour');
  const [alarmTimeGrain, setAlarmTimeGrain] = useState<'1h' | '6h' | '12h' | '24h'>('6h');
  const [dayPeriod, setDayPeriod] = useState<'today' | 'yesterday'>('today');
  const [coolingPeriod, setCoolingPeriod] = useState<'today' | 'yesterday' | 'week' | 'month'>('today');
  const [compAirPeriod, setCompAirPeriod] = useState<'today' | 'yesterday' | 'week' | 'month'>('today');
  const [steamPeriod, setSteamPeriod] = useState<'today' | 'yesterday'>('today');
  const [hvacPeriod, setHvacPeriod] = useState<'today' | 'yesterday' | 'week'>('today');
  const [utilityPeriod, setUtilityPeriod] = useState<'today' | 'yesterday' | 'week'>('today');
  const [selectedAlertIdx, setSelectedAlertIdx] = useState<number>(5);
  
  // Ticking offset to simulate real-time telemetry fluctuations
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => {
      setTick(t => t + 1);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // 1. Identify Client's Configured Sensors
  const clientSensors = useMemo(() => {
    // Categorize sensors based on name, type, or unit
    const tempSensors = sensors.filter(s => s.unit === '°C' || s.type.toLowerCase().includes('temp') || s.name.toLowerCase().includes('temp'));
    const humiditySensors = sensors.filter(s => s.unit === '%' || s.type.toLowerCase().includes('humid') || s.name.toLowerCase().includes('humid'));
    const pressureSensors = sensors.filter(s => s.unit === 'Pa' || s.unit === 'bar' || s.type.toLowerCase().includes('pressure') || s.name.toLowerCase().includes('press'));
    const flowSensors = sensors.filter(s => s.unit === 'm³/h' || s.unit === 'Nm³/h' || s.type.toLowerCase().includes('flow'));
    const energySensors = sensors.filter(s => s.unit === 'kWh' || s.unit === 'kW' || s.type.toLowerCase().includes('energy') || s.type.toLowerCase().includes('power') || s.name.toLowerCase().includes('meter'));
    
    // IAQ specific
    const co2Sensors = sensors.filter(s => s.unit === 'ppm' || s.type.toLowerCase().includes('co2') || s.name.toLowerCase().includes('co2'));
    const tvocSensors = sensors.filter(s => s.unit === 'ppb' || s.type.toLowerCase().includes('tvoc') || s.name.toLowerCase().includes('tvoc'));
    const pm25Sensors = sensors.filter(s => s.name.toLowerCase().includes('pm2.5') || s.name.toLowerCase().includes('pm25'));
    const pm10Sensors = sensors.filter(s => s.name.toLowerCase().includes('pm10'));

    return {
      temp: tempSensors,
      humidity: humiditySensors,
      pressure: pressureSensors,
      flow: flowSensors,
      energy: energySensors,
      co2: co2Sensors,
      tvoc: tvocSensors,
      pm25: pm25Sensors,
      pm10: pm10Sensors,
      hasCustomSetup: sensors.length > 0
    };
  }, [sensors]);

  // 2. Derive Live Telemetry Values
  // We fluctuate values slightly using the `tick` variable
  const telemetry = useMemo(() => {
    const seed = site.id === 'site1' ? 1.0 : site.id === 'site2' ? 0.8 : site.id === 'site3' ? 0.5 : 1.2;
    const sinVal = Math.sin(tick * 0.2);
    const cosVal = Math.cos(tick * 0.15);

    // Temperature (normally ~23.5°C)
    const tempSensor = clientSensors.temp[0];
    const liveTemp = tempSensor 
      ? 22.0 + (parseFloat(tempSensor.id.replace(/\D/g, '') || '5') % 4) + sinVal * 0.4
      : 23.5 + sinVal * 0.3;

    // Humidity (normally ~55%)
    const humidSensor = clientSensors.humidity[0];
    const liveHumidity = humidSensor
      ? 45.0 + (parseFloat(humidSensor.id.replace(/\D/g, '') || '8') % 20) + cosVal * 1.5
      : 52.0 + cosVal * 1.2;

    // CO2 (normally ~700 ppm)
    const co2Sensor = clientSensors.co2[0];
    const liveCO2 = co2Sensor
      ? 550 + (parseFloat(co2Sensor.id.replace(/\D/g, '') || '120') % 300) + Math.round(sinVal * 15)
      : 742 + Math.round(sinVal * 12);

    // TVOC (normally ~100 ppb)
    const tvocSensor = clientSensors.tvoc[0];
    const liveTVOC = tvocSensor
      ? 80 + (parseFloat(tvocSensor.id.replace(/\D/g, '') || '30') % 60) + Math.round(cosVal * 4)
      : 102 + Math.round(cosVal * 3);

    // PM2.5 (normally ~18)
    const pm25Sensor = clientSensors.pm25[0];
    const livePM25 = pm25Sensor
      ? 10 + (parseFloat(pm25Sensor.id.replace(/\D/g, '') || '12') % 15) + Math.round(sinVal * 2)
      : 18 + Math.round(sinVal * 1.5);

    // PM10 (normally ~32)
    const pm10Sensor = clientSensors.pm10[0];
    const livePM10 = pm10Sensor
      ? 20 + (parseFloat(pm10Sensor.id.replace(/\D/g, '') || '25') % 20) + Math.round(cosVal * 3)
      : 32 + Math.round(cosVal * 2.5);

    // Energy consumption values
    // Parse site load or fallback to 12450 kWh
    const siteLoadNum = parseFloat(site.load.replace(/[^\d.]/g, '')) || 12450;
    const liveEnergyLoad = siteLoadNum + sinVal * 8.5;
    const monthlyEnergyTotal = siteLoadNum * 27.5 + cosVal * 150;
    
    // IAQ overall index score (out of 100 or raw air value)
    const iaqScore = Math.max(0, Math.min(100, Math.round(85 - (livePM25 * 0.3) - (liveCO2 - 500) * 0.04 + cosVal * 2)));

    // Water, compressed air, steam, cooling load percentages
    const waterVal = Math.round(88 + sinVal * 2);
    const compAirVal = Math.round(84 + cosVal * 3);
    const steamVal = Math.round(62 + sinVal * 1.5);
    const coolingVal = Math.round(42 + cosVal * 2);

    return {
      temp: { value: liveTemp.toFixed(1), name: tempSensor?.name || 'Internal Temp Sensor', isCustom: !!tempSensor },
      humidity: { value: liveHumidity.toFixed(0), name: humidSensor?.name || 'Zone Humidity Sensor', isCustom: !!humidSensor },
      co2: { value: liveCO2, name: co2Sensor?.name || 'CO2 Meter', isCustom: !!co2Sensor },
      tvoc: { value: liveTVOC, name: tvocSensor?.name || 'TVOC Gas Sensor', isCustom: !!tvocSensor },
      pm25: { value: livePM25, name: pm25Sensor?.name || 'PM2.5 Sensor', isCustom: !!pm25Sensor },
      pm10: { value: livePM10, name: pm10Sensor?.name || 'PM10 Sensor', isCustom: !!pm10Sensor },
      energyLoad: { value: liveEnergyLoad.toFixed(0), isCustom: clientSensors.energy.length > 0 },
      monthlyEnergyTotal: { value: Math.round(monthlyEnergyTotal).toLocaleString(), isCustom: clientSensors.energy.length > 0 },
      iaqScore,
      waterVal,
      compAirVal,
      steamVal,
      coolingVal
    };
  }, [site, clientSensors, tick]);

  // Derive dynamic energy values and labels based on active grain and period
  const energyData = useMemo(() => {
    const isToday = dayPeriod === 'today';
    const sinVal = Math.sin(tick * 0.2);
    
    if (timeGrain === 'hour') {
      const baseVal = isToday ? 12450 : 11920;
      const liveValueNum = baseVal + Math.round(sinVal * 12);
      const labels = ['12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23'];
      const values = isToday 
        ? [600, 800, 1000, 900, 1100, 800, 650, 1500, 1200, 1050, 1300, 1150]
        : [550, 750, 950, 850, 1050, 750, 600, 1100, 1150, 980, 1200, 1100];
      
      const curve5 = isToday
        ? "M 12,45 C 30,42 60,40 85,30 C 110,20 140,45 160,18 C 170,25 180,38 190,35"
        : "M 12,48 C 30,44 60,42 85,32 C 110,24 140,48 160,22 C 170,28 180,41 190,38";
      
      const curve8 = isToday
        ? "M 12,46 C 35,42 65,46 95,32 C 120,22 150,48 165,18 C 175,25 185,38 190,32"
        : "M 12,49 C 35,45 65,49 95,35 C 120,26 150,51 165,22 C 175,29 185,41 190,35";

      return {
        total: liveValueNum.toLocaleString(),
        subLabel: isToday ? "Today Vs Yesterday" : "Yesterday Vs Prev Day",
        labels,
        values,
        hasAnomaly: isToday, // Anomaly only for today's hourly view
        curve5,
        curve8,
        stroke5: "url(#topRightStrokeGrad)",
        stroke8: "url(#bottomPurpleStrokeGrad)",
        fill5: "url(#topRightGrad)",
        fill8: "url(#bottomPurpleGrad)",
        scaleMax: 1600,
        thisMonthLabel: "345,200 Kwh",
        markerX: 160,
        markerY: isToday ? 18 : 22,
        markerX8: 165,
        markerY8: isToday ? 18 : 22,
      };
    } else if (timeGrain === 'week') {
      const baseVal = isToday ? 84500 : 82100;
      const liveValueNum = baseVal + Math.round(sinVal * 95);
      const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const values = isToday
        ? [12100, 11900, 12450, 13100, 12800, 9500, 8200]
        : [11800, 11500, 12100, 12600, 12200, 9100, 7800];

      const curve5 = isToday
        ? "M 12,42 C 40,38 70,30 100,32 C 130,22 160,48 190,15"
        : "M 12,45 C 40,41 70,33 100,35 C 130,25 160,51 190,18";

      const curve8 = isToday
        ? "M 12,43 C 40,36 70,28 100,30 C 130,20 160,46 190,12"
        : "M 12,46 C 40,39 70,31 100,33 C 130,23 160,49 190,15";

      return {
        total: liveValueNum.toLocaleString(),
        subLabel: isToday ? "This Week" : "Last Week",
        labels,
        values,
        hasAnomaly: false,
        curve5,
        curve8,
        stroke5: "#60a5fa",
        stroke8: "#818cf8",
        fill5: "url(#topRightGrad)",
        fill8: "url(#bottomPurpleGrad)",
        scaleMax: 14000,
        thisMonthLabel: "345,200 Kwh",
        markerX: 190,
        markerY: isToday ? 15 : 18,
        markerX8: 190,
        markerY8: isToday ? 12 : 15,
      };
    } else {
      // Month
      const baseVal = isToday ? 345200 : 338400;
      const liveValueNum = baseVal + Math.round(sinVal * 350);
      const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const values = isToday
        ? [28100, 29400, 31000, 30500, 32400, 34500, 27500, 26800, 28900, 30100, 31500, 33000]
        : [27500, 28800, 30100, 29800, 31500, 33800, 26900, 26100, 28200, 29500, 30800, 32100];

      const curve5 = isToday
        ? "M 12,38 C 40,34 70,30 100,28 C 130,18 160,45 190,10"
        : "M 12,41 C 40,37 70,33 100,31 C 130,21 160,48 190,13";

      const curve8 = isToday
        ? "M 12,39 C 40,32 70,28 100,26 C 130,16 160,43 190,8"
        : "M 12,42 C 40,35 70,31 100,29 C 130,19 160,46 190,11";

      return {
        total: liveValueNum.toLocaleString(),
        subLabel: isToday ? "This Year" : "Last Year",
        labels,
        values,
        hasAnomaly: false,
        curve5,
        curve8,
        stroke5: "#34d399",
        stroke8: "#a855f7",
        fill5: "url(#topRightGrad)",
        fill8: "url(#bottomPurpleGrad)",
        scaleMax: 40000,
        thisMonthLabel: "4,142,400 Kwh",
        markerX: 190,
        markerY: isToday ? 10 : 13,
        markerX8: 190,
        markerY8: isToday ? 8 : 11,
      };
    }
  }, [timeGrain, dayPeriod, tick]);

  // Derived sub-components of energy consumption (HVAC, Lighting, Machinery)
  const subComponents = useMemo(() => {
    const totalNum = parseFloat(energyData.total.replace(/,/g, '')) || 0;
    return {
      hvac: Math.round(totalNum * 0.45).toLocaleString(),
      lighting: Math.round(totalNum * 0.25).toLocaleString(),
      machinery: Math.round(totalNum * 0.30).toLocaleString(),
    };
  }, [energyData.total]);

  // Derived radar coordinates based on dayPeriod and timeGrain
  const radarPoints = useMemo(() => {
    const isToday = dayPeriod === 'today';
    const isHour = timeGrain === 'hour';
    const isWeek = timeGrain === 'week';
    
    let gridDist = 28;
    let solarDist = 12;
    let dgDist = 20;
    let otherDist = 15;
    
    if (isToday) {
      gridDist = isHour ? 30 : isWeek ? 25 : 27;
      solarDist = isHour ? 15 : isWeek ? 10 : 14;
      dgDist = isHour ? 18 : isWeek ? 22 : 19;
      otherDist = isHour ? 12 : isWeek ? 16 : 14;
    } else {
      gridDist = isHour ? 26 : isWeek ? 24 : 25;
      solarDist = isHour ? 11 : isWeek ? 9 : 12;
      dgDist = isHour ? 22 : isWeek ? 21 : 20;
      otherDist = isHour ? 14 : isWeek ? 15 : 13;
    }
    
    const p1 = `${50},${50 - gridDist}`; // Grid (Up)
    const p2 = `${50 + solarDist},${50}`; // Solar (Right)
    const p3 = `${50},${50 + otherDist}`; // (Down)
    const p4 = `${50 - dgDist},${50 + 12}`; // DG (Left-Down)
    
    return `${p2} ${p1} ${p4} ${p3}`;
  }, [dayPeriod, timeGrain]);

  // Derived percentages for the energy sources radar legend
  const energyPercentages = useMemo(() => {
    const isToday = dayPeriod === 'today';
    const isHour = timeGrain === 'hour';
    const isWeek = timeGrain === 'week';
    
    if (isToday) {
      if (isHour) return { grid: '65.2%', solar: '24.5%', dg: '10.3%' };
      if (isWeek) return { grid: '58.1%', solar: '35.4%', dg: '6.5%' };
      return { grid: '60.4%', solar: '32.1%', dg: '7.5%' };
    } else {
      if (isHour) return { grid: '68.0%', solar: '22.0%', dg: '10.0%' };
      if (isWeek) return { grid: '59.5%', solar: '33.8%', dg: '6.7%' };
      return { grid: '62.1%', solar: '30.4%', dg: '7.5%' };
    }
  }, [dayPeriod, timeGrain]);

  // Derived budget values for the donut progress widget
  const budgetData = useMemo(() => {
    const isToday = dayPeriod === 'today';
    const isHour = timeGrain === 'hour';
    const isWeek = timeGrain === 'week';
    
    if (isHour) {
      return {
        period: isToday ? "today" : "yesterday",
        value: `${energyData.total} kWh`,
        cost: isToday ? "₹98.5K" : "₹92.1K",
        diff: isToday ? "12% less than" : "15% less than",
        percent: 78,
        status: "Budget Safe",
        statusColor: "text-emerald-500",
      };
    } else if (isWeek) {
      return {
        period: isToday ? "this week" : "last week",
        value: `${energyData.total} kWh`,
        cost: isToday ? "₹6.76L" : "₹6.52L",
        diff: isToday ? "8% less than" : "10% less than",
        percent: 82,
        status: "Budget Safe",
        statusColor: "text-emerald-500",
      };
    } else {
      return {
        period: isToday ? "this month" : "last month",
        value: `${energyData.total} kWh`,
        cost: isToday ? "₹27.62L" : "₹26.90L",
        diff: isToday ? "2% over" : "3% less than",
        percent: isToday ? 102 : 97,
        status: isToday ? "Over Budget" : "Budget Safe",
        statusColor: isToday ? "text-red-500" : "text-emerald-500",
      };
    }
  }, [dayPeriod, timeGrain, energyData.total]);

  // Derived timeline values and metrics for the dynamic IAQ widgets
  const iaqChartData = useMemo(() => {
    const isToday = dayPeriod === 'today';
    const sinVal = Math.sin(tick * 0.25);
    
    if (timeGrain === 'hour') {
      const labels = ['12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23'];
      const values = isToday 
        ? [650, 720, 810, 780, 890, 710, 630, 1150, 920, 850, 980, 890]
        : [610, 680, 750, 720, 820, 680, 600, 850, 890, 800, 910, 840];
      const maxVal = 2000;
      
      return {
        score: isToday ? 42 : 38,
        status: "Good",
        subLabel: isToday ? "Today vs Yesterday" : "Yesterday vs Prev Day",
        labels,
        values,
        hasAnomaly: isToday,
        scaleMax: maxVal,
        percent: 80,
        average: "42 AVG",
        diff: "34% better than last month",
        curve: isToday 
          ? "M 12,45 C 30,42 60,40 85,30 C 110,20 140,45 160,18 C 170,25 180,38 190,35"
          : "M 12,48 C 30,44 60,42 85,32 C 110,24 140,48 160,22 C 170,28 180,41 190,38",
        markerX: 160,
        markerY: isToday ? 18 : 22,
      };
    } else if (timeGrain === 'week') {
      const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      const values = isToday 
        ? [720, 690, 810, 780, 850, 610, 580]
        : [680, 650, 760, 730, 790, 580, 540];
      const maxVal = 1200;
      
      return {
        score: isToday ? 45 : 42,
        status: "Good",
        subLabel: isToday ? "This Week" : "Last Week",
        labels,
        values,
        hasAnomaly: false,
        scaleMax: maxVal,
        percent: 84,
        average: "45 AVG",
        diff: "28% better than last month",
        curve: isToday
          ? "M 12,42 C 40,38 70,30 100,32 C 130,22 160,48 190,15"
          : "M 12,45 C 40,41 70,33 100,35 C 130,25 160,51 190,18",
        markerX: 190,
        markerY: isToday ? 15 : 18,
      };
    } else {
      // Month
      const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const values = isToday
        ? [680, 720, 790, 750, 810, 850, 620, 590, 670, 710, 750, 780]
        : [650, 680, 740, 710, 760, 800, 590, 560, 630, 670, 710, 730];
      const maxVal = 1000;
      
      return {
        score: isToday ? 48 : 46,
        status: "Good",
        subLabel: isToday ? "This Year" : "Last Year",
        labels,
        values,
        hasAnomaly: false,
        scaleMax: maxVal,
        percent: 88,
        average: "48 AVG",
        diff: "22% better than last year",
        curve: isToday
          ? "M 12,38 C 40,34 70,30 100,28 C 130,18 160,45 190,10"
          : "M 12,41 C 40,37 70,33 100,31 C 130,21 160,48 190,13",
        markerX: 190,
        markerY: isToday ? 10 : 13,
      };
    }
  }, [timeGrain, dayPeriod, tick]);

  // Mock static values for details
  const sparklineData = useMemo(() => {
    return {
      energyHour: [1200, 1400, 1100, 1300, 1500, 1250, 1340, 1520, 1480, 1620, 1850, 1502],
      tempTrend: Array.from({ length: 12 }, (_, i) => 22.8 + Math.sin(i * 0.5) * 0.8 + Math.random() * 0.2),
      humidityTrend: Array.from({ length: 12 }, (_, i) => 50 + Math.cos(i * 0.5) * 4 + Math.random() * 1.5),
      tvocTrend: Array.from({ length: 12 }, (_, i) => 95 + Math.sin(i * 0.4) * 8 + Math.random() * 3),
      co2Trend: Array.from({ length: 12 }, (_, i) => 720 + Math.cos(i * 0.4) * 25 + Math.random() * 10),
      alarmTrends: {
        critical: [5, 4, 6, 8, 9, 7, 5, 8, 6, 10, 8, 6],
        warning: [10, 12, 11, 14, 15, 12, 16, 18, 14, 12, 10, 12],
        normal: [40, 42, 45, 38, 32, 35, 41, 44, 46, 38, 42, 45],
      }
    };
  }, []);

  return (
    <div className="flex flex-col h-full bg-[#EDEEF1] text-slate-800 overflow-hidden font-sans">
      
      {/* ════════════ TABS SUB-HEADER ════════════ */}
      <div className="shrink-0 bg-white/60 backdrop-blur-lg border-b border-slate-200 px-6 py-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
        
        {/* Left: Site Info & Back Button */}
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToMap}
            className="h-8 w-8 rounded-lg bg-white border border-slate-200 shadow-sm flex items-center justify-center text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition active:scale-95"
            aria-label="Back to overall sites"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>
          
          <div>
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-2.5 rounded-full ${site.status === 'critical' ? 'bg-red-500 animate-pulse' : site.status === 'warning' ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500 animate-pulse'}`} />
              <h2 className="text-base font-extrabold text-slate-800 tracking-tight">{site.name} Details</h2>
            </div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
              {site.category} • Current Load: <span className="text-blue-600 font-black">{telemetry.energyLoad.value} kW</span>
            </p>
          </div>
        </div>

        {/* Center: Tabs Selector */}
        <div className="flex items-center bg-slate-100/80 p-0.5 rounded-xl border border-slate-200 overflow-x-auto max-w-full">
          {[
            { id: 'all', label: 'All Widgets', icon: LayoutGrid },
            { id: 'energy', label: 'Energy', icon: Zap },
            { id: 'iaq', label: 'IAQ', icon: Wind },
            { id: 'systems', label: 'Systems', icon: Layers },
            { id: 'equipments', label: 'Equipments', icon: Wrench },
            { id: 'alerts', label: 'Alerts', icon: AlertTriangle }
          ].map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap ${
                  active
                    ? 'bg-white text-blue-600 shadow-sm font-black'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${active ? 'text-blue-500' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Layout Options */}
        <div className="flex items-center gap-2">
          {clientSensors.hasCustomSetup ? (
            <div className="flex items-center gap-1.5 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1 rounded-lg text-[10px] font-black uppercase">
              <CheckCircle className="h-3 w-3" />
              <span>Configured</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1 rounded-lg text-[10px] font-black uppercase" title="Showing high-quality simulated widgets. You can configure sensors in Asset Library to customize.">
              <Info className="h-3 w-3 animate-bounce" />
              <span>Demo Mode</span>
            </div>
          )}
          <button className="h-8 px-3 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-1.5 transition">
            <LayoutGrid className="h-3.5 w-3.5 text-slate-400" />
            <span className="hidden sm:inline">Layout</span>
          </button>
          
          <button className="h-8 px-3 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-1.5 transition">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <span className="hidden sm:inline">Filter</span>
          </button>

          <button className="h-8 px-3 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-1.5 transition">
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Sync</span>
          </button>
        </div>
      </div>

      {/* ════════════ MAIN DASHBOARD CONTENT PANEL ════════════ */}
      <div className="flex-1 p-6 overflow-y-auto min-h-0 bg-[#EDEEF1]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {activeTab === 'all' && renderAllWidgets()}
            {activeTab === 'energy' && renderEnergyWidgets()}
            {activeTab === 'iaq' && renderIAQWidgets()}
            {activeTab === 'systems' && renderSystemsWidgets()}
            {activeTab === 'equipments' && renderEquipmentsWidgets()}
            {activeTab === 'alerts' && renderAlertsWidgets()}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );

  // ════════════ TAB 1: ALL WIDGETS (SUMMARY GRID) ════════════
  function renderAllWidgets() {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* Energy Summary Widget */}
        <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm hover:shadow-md transition duration-300 flex flex-col h-[280px]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600">
                <Zap className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-black text-slate-800">Energy Consumption</h3>
            </div>
            <span className="text-[10px] font-black uppercase text-blue-500 bg-blue-50 px-2.5 py-1 rounded-md">Live</span>
          </div>
          
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <p className="text-[28px] font-black text-slate-900 tracking-tight leading-none">
                {telemetry.energyLoad.value} <span className="text-base font-bold text-slate-400">kW</span>
              </p>
              <p className="text-[10px] text-slate-400 font-bold mt-1 uppercase tracking-wider">
                Total Month Total: <span className="text-slate-600 font-extrabold">{telemetry.monthlyEnergyTotal.value} kWh</span>
              </p>
            </div>
            
            {/* Sparkline Chart */}
            <div className="h-24 w-full flex items-end">
              <svg className="w-full h-full" viewBox="0 0 100 30" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="energyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                <path
                  d="M 0,25 Q 10,18 20,22 T 40,15 T 60,18 T 80,10 T 100,8"
                  fill="none"
                  stroke="#3B82F6"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
                <path
                  d="M 0,25 Q 10,18 20,22 T 40,15 T 60,18 T 80,10 T 100,8 L 100,30 L 0,30 Z"
                  fill="url(#energyGrad)"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* IAQ Summary Widget */}
        <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm hover:shadow-md transition duration-300 flex flex-col h-[280px]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                <Wind className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-black text-slate-800">Indoor Air Quality</h3>
            </div>
            <span className="text-[10px] font-black uppercase text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md">Good</span>
          </div>

          <div className="flex-1 flex items-center gap-4">
            {/* Circular Gauge */}
            <div className="relative h-28 w-28 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-slate-100"
                  stroke="currentColor"
                  strokeWidth="3"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-emerald-500"
                  stroke="currentColor"
                  strokeWidth="3.2"
                  strokeDasharray={`${telemetry.iaqScore}, 100`}
                  strokeLinecap="round"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-black text-slate-800 leading-none">{telemetry.iaqScore}</span>
                <span className="text-[9px] text-slate-400 font-extrabold uppercase mt-0.5">Score</span>
              </div>
            </div>

            {/* Quick stats */}
            <div className="flex-1 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-semibold flex items-center gap-1"><Thermometer className="h-3.5 w-3.5 text-amber-500" /> Temp</span>
                <span className="font-extrabold text-slate-700">{telemetry.temp.value}°C</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-semibold flex items-center gap-1"><Droplets className="h-3.5 w-3.5 text-blue-400" /> Humid</span>
                <span className="font-extrabold text-slate-700">{telemetry.humidity.value}%</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 font-semibold">CO₂ Level</span>
                <span className="font-extrabold text-slate-700">{telemetry.co2.value} ppm</span>
              </div>
            </div>
          </div>
        </div>

        {/* System & Equipment Quick Health Summary */}
        <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm hover:shadow-md transition duration-300 flex flex-col h-[280px]">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                <Layers className="h-4 w-4" />
              </div>
              <h3 className="text-sm font-black text-slate-800">Overall Systems Health</h3>
            </div>
            <span className="text-[10px] font-black uppercase text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-md">85% Optimal</span>
          </div>

          <div className="flex-1 flex flex-col justify-around">
            <div className="space-y-2.5">
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                  <span>Utility Health index</span>
                  <span>90%</span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full transition-all duration-500" style={{ width: '90%' }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-600 mb-1">
                  <span>Active Equipment count</span>
                  <span>{equipment.length || 4} running</span>
                </div>
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full transition-all duration-500" style={{ width: '75%' }} />
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center text-[11px] text-slate-400 border-t border-slate-50 pt-2.5">
              <span>Configured Systems: <strong className="text-slate-600 font-extrabold">{systems.length || 4}</strong></span>
              <span>Sensors: <strong className="text-slate-600 font-extrabold">{sensors.length || 4}</strong></span>
            </div>
          </div>
        </div>

        {/* Alerts KPI card in overview */}
        <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm hover:shadow-md transition duration-300 flex flex-col h-[180px] justify-between">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-800">Critical Alerts</h3>
            <ShieldAlert className="h-5 w-5 text-red-500 animate-bounce" />
          </div>
          <div>
            <p className="text-4xl font-black text-red-500 tracking-tight leading-none">
              {site.status === 'critical' ? '24' : site.status === 'warning' ? '12' : '2'}
            </p>
            <p className="text-[10px] font-bold text-slate-400 mt-2 flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-red-400 animate-pulse" />
              <span>+33% versus yesterday</span>
            </p>
          </div>
        </div>

        {/* Dynamic Client Custom Sensors mapping overview */}
        <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm hover:shadow-md transition duration-300 flex flex-col h-[180px] justify-between col-span-1 md:col-span-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-800 flex items-center gap-1.5">
              <span>Client Sensor Network</span>
              <Sparkles className="h-4 w-4 text-amber-500" />
            </h3>
            <span className="text-[9px] text-slate-400 font-extrabold uppercase bg-slate-50 px-2 py-0.5 rounded">Current Config</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-2">
            <div className="p-2 bg-slate-50 rounded-xl border border-slate-100 text-center">
              <p className="text-xs text-slate-400 font-bold">Temp Sensors</p>
              <p className="text-lg font-black text-slate-700 mt-1">{clientSensors.temp.length}</p>
            </div>
            <div className="p-2 bg-slate-50 rounded-xl border border-slate-100 text-center">
              <p className="text-xs text-slate-400 font-bold">Humid Sensors</p>
              <p className="text-lg font-black text-slate-700 mt-1">{clientSensors.humidity.length}</p>
            </div>
            <div className="p-2 bg-slate-50 rounded-xl border border-slate-100 text-center">
              <p className="text-xs text-slate-400 font-bold">Air Quality</p>
              <p className="text-lg font-black text-slate-700 mt-1">
                {clientSensors.co2.length + clientSensors.tvoc.length + clientSensors.pm25.length}
              </p>
            </div>
            <div className="p-2 bg-slate-50 rounded-xl border border-slate-100 text-center">
              <p className="text-xs text-slate-400 font-bold">Energy Meters</p>
              <p className="text-lg font-black text-slate-700 mt-1">{clientSensors.energy.length}</p>
            </div>
          </div>
        </div>

      </div>
    );
  }

  // ════════════ TAB 2: ENERGY DASHBOARD WIDGETS (8 INTERACTIVE MOCKUP WIDGETS) ════════════
  function renderEnergyWidgets() {
    return (
      <div className="space-y-6">
        
        {/* ROW 1: 4 columns layout matching top half of mockup */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          
          {/* Card 1: Top-Left "Energy Consumption" (Bar Chart + Anomaly) */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between h-[360px] hover:shadow-md transition duration-300">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-black text-slate-800">Energy Consumption</h3>
                </div>
                
                {/* Hour, Week, Month Selector */}
                <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  {['hour', 'week', 'month'].map(grain => (
                    <button
                      key={grain}
                      onClick={() => setTimeGrain(grain as any)}
                      className={`px-2 py-0.5 rounded text-[8px] font-black uppercase transition ${
                        timeGrain === grain ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                      }`}
                    >
                      {grain}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex flex-col sm:flex-row sm:items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900 tracking-tight">{energyData.total} kWh</span>
                
                {/* Today vs Yesterday Selector */}
                <div className="inline-flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 self-start sm:self-auto">
                  <button
                    onClick={() => setDayPeriod('today')}
                    className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase transition ${
                      dayPeriod === 'today' ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                    }`}
                  >
                    Today
                  </button>
                  <button
                    onClick={() => setDayPeriod('yesterday')}
                    className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase transition ${
                      dayPeriod === 'yesterday' ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                    }`}
                  >
                    Yest.
                  </button>
                </div>
              </div>

              {/* SVG Bar Chart */}
              <div className="h-36 w-full relative mt-6">
                <svg className="w-full h-full overflow-visible" viewBox="0 -10 200 70" preserveAspectRatio="none">
                  {/* Grid lines */}
                  <line x1="0" y1="15" x2="200" y2="15" stroke="#f8fafc" strokeWidth="0.8" />
                  <line x1="0" y1="30" x2="200" y2="30" stroke="#f8fafc" strokeWidth="0.8" />
                  <line x1="0" y1="45" x2="200" y2="45" stroke="#f8fafc" strokeWidth="0.8" />
                  <line x1="0" y1="52" x2="200" y2="52" stroke="#e2e8f0" strokeWidth="0.8" />

                  {/* Dynamic Bars based on state */}
                  {energyData.values.map((val, idx) => {
                    const count = energyData.values.length;
                    const w = timeGrain === 'month' ? 7 : timeGrain === 'week' ? 12 : 8;
                    const gap = timeGrain === 'month' ? 7 : timeGrain === 'week' ? 14 : 7;
                    const startOffset = timeGrain === 'month' ? 8 : timeGrain === 'week' ? 20 : 12;
                    const x = idx * (w + gap) + startOffset;
                    const height = (val / energyData.scaleMax) * 44;
                    const y = 52 - height;
                    const isAnomaly = energyData.hasAnomaly && idx === 7; // Hour 19
                    const barColor = isAnomaly ? '#EF4444' : '#93C5FD';
                    
                    return (
                      <g key={idx}>
                        <rect x={x} y={y} width={w} height={height} rx="1" fill={barColor} />
                        {isAnomaly && (
                          <g>
                            <rect x={x - 14} y={y - 10} width={36} height={8} rx="1.5" fill="#EF4444" />
                            <text x={x + 4} y={y - 4} fill="white" fontSize="4.5" fontWeight="black" textAnchor="middle">
                              ▲ Anomaly
                            </text>
                          </g>
                        )}
                        <text x={x + w/2} y="58" fill="#94a3b8" fontSize="4.5" fontWeight="bold" textAnchor="middle">
                          {energyData.labels[idx]}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold border-t border-slate-50 pt-3">
              <span>{energyData.subLabel}</span>
              <span className="text-slate-700 font-black">{energyData.thisMonthLabel}</span>
            </div>
          </div>

          {/* Column 2: Stacked layout (Widget 2 & Widget 3) */}
          <div className="flex flex-col gap-6 h-[360px]">
            
            {/* Widget 2: Energy Consumption Cleaner Energy timing slider */}
            <div className="rounded-[24px] border border-slate-100 bg-white p-4 shadow-sm flex-1 flex flex-col justify-between hover:shadow-md transition">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-slate-800">Energy Consumption</h3>
                  <span className="text-[8px] font-bold text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded border border-slate-100 capitalize">{timeGrain}</span>
                </div>
                <h4 className="text-lg font-black text-slate-800 mt-2">{energyData.total} kWh</h4>
                <p className="text-[9px] text-slate-400 font-bold mt-1">
                  {timeGrain === 'hour' 
                    ? "Electricity is cleaner until 2:00 PM." 
                    : timeGrain === 'week' 
                      ? "Electricity is cleaner during weekends." 
                      : "Electricity is cleaner during winter months."
                  }
                </p>
              </div>

              {/* Progress Slider */}
              <div className="mt-3">
                <div className="h-4 w-full bg-gradient-to-r from-blue-400 via-indigo-300 to-slate-200 rounded-lg overflow-hidden relative">
                  <div 
                    className="absolute top-0 bottom-0 bg-white/30 transition-all duration-500" 
                    style={{ 
                      left: timeGrain === 'hour' ? '20%' : timeGrain === 'week' ? '70%' : '80%', 
                      width: timeGrain === 'hour' ? '30%' : timeGrain === 'week' ? '25%' : '15%' 
                    }} 
                  />
                </div>
                <div className="flex justify-between text-[7px] text-slate-400 font-extrabold uppercase mt-1">
                  {timeGrain === 'hour' ? (
                    <>
                      <span>12PM</span>
                      <span>3PM</span>
                      <span>6PM</span>
                    </>
                  ) : timeGrain === 'week' ? (
                    <>
                      <span>Mon</span>
                      <span>Thu</span>
                      <span>Sun</span>
                    </>
                  ) : (
                    <>
                      <span>Jan</span>
                      <span>Jun</span>
                      <span>Dec</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Widget 3: Two mini sub-cards side-by-side */}
            <div className="grid grid-cols-2 gap-4 flex-1">
              {/* Widget 3a: Left sub-card with mini bar chart */}
              <div className="rounded-[24px] border border-slate-100 bg-white p-3.5 shadow-sm flex flex-col justify-between hover:shadow-md transition">
                <div>
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Energy</h4>
                  <p className="text-xs font-black text-slate-800 mt-0.5">{energyData.total} kWh</p>
                </div>
                
                {/* Mini bar chart */}
                <div className="h-10 w-full relative mt-2">
                  <svg className="w-full h-full" viewBox="0 0 60 20" preserveAspectRatio="none">
                    {energyData.values.map((v, i) => {
                      const maxVal = Math.max(...energyData.values, 1);
                      const barHeight = (v / maxVal) * 16;
                      const barWidth = 60 / energyData.values.length - 2;
                      const x = i * (60 / energyData.values.length) + 1;
                      const isAnomaly = energyData.hasAnomaly && i === 7;
                      return (
                        <rect
                          key={i}
                          x={x}
                          y={20 - barHeight}
                          width={barWidth}
                          height={barHeight}
                          rx="0.5"
                          fill={isAnomaly ? '#EF4444' : '#93C5FD'}
                        />
                      );
                    })}
                  </svg>
                  {energyData.hasAnomaly && (
                    <span className="absolute -top-3.5 left-[24px] bg-red-500 text-white font-black text-[5px] px-1 py-0.25 rounded uppercase scale-75 origin-left">
                      ▲ Anomaly
                    </span>
                  )}
                </div>
              </div>

              {/* Widget 3b: Right sub-card with lightning bolt and metrics list */}
              <div className="rounded-[24px] border border-slate-100 bg-white p-3.5 shadow-sm flex items-center justify-between hover:shadow-md transition">
                <div className="text-blue-500 bg-blue-50 rounded-full h-10 w-10 flex items-center justify-center shrink-0">
                  <Zap className="h-6.5 w-6.5" fill="currentColor" />
                </div>
                <div className="flex-1 text-right text-[8px] font-bold text-slate-500 leading-normal pl-2">
                  <div className="text-[9px] font-black text-slate-800">HVAC: {subComponents.hvac}</div>
                  <div>Light: {subComponents.lighting}</div>
                  <div>Other: {subComponents.machinery}</div>
                </div>
              </div>
            </div>

          </div>

          {/* Card 3: Top-Middle-Right "Energy" (Thick Vertical Bar Chart) */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between h-[360px] hover:shadow-md transition duration-300">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-800">Energy</h3>
                <span className="text-blue-500 text-xs"><Zap className="h-4.5 w-4.5" /></span>
              </div>
              <p className="text-lg font-black text-slate-900 mt-2">{energyData.total} kWh</p>
            </div>

            {/* Vertical Bar Chart */}
            <div className="h-44 w-full relative mt-4">
              <svg className="w-full h-full overflow-visible" viewBox="0 -10 100 60" preserveAspectRatio="none">
                {energyData.values.map((v, i) => {
                  const count = energyData.values.length;
                  const barWidth = 100 / count - 3;
                  const x = i * (100 / count) + 1.5;
                  const maxVal = Math.max(...energyData.values, 1);
                  const h = (v / maxVal) * 36;
                  const y = 40 - h;
                  const isAnomaly = energyData.hasAnomaly && i === 7;
                  
                  return (
                    <g key={i}>
                      <rect x={x} y={y} width={barWidth} height={h} rx="1" fill={isAnomaly ? '#EF4444' : '#93C5FD'} />
                      {isAnomaly && (
                        <g>
                          <rect x={x - 16} y={y - 7} width={40} height={5} rx="1" fill="#EF4444" />
                          <text x={x + barWidth/2} y={y - 3.5} fill="white" fontSize="3.5" fontWeight="black" textAnchor="middle">
                            ▲ Anomaly
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
                <line x1="0" y1="40" x2="100" y2="40" stroke="#cbd5e1" strokeWidth="0.5" />
              </svg>
            </div>
            
            <div className="text-[10px] text-slate-400 font-extrabold flex justify-between pt-2 border-t border-slate-50">
              <span>Overall Feed</span>
              <span className="text-emerald-500">Live</span>
            </div>
          </div>

          {/* Card 4: Top-Right "Energy Consumption" (Area Line Chart) */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between h-[360px] hover:shadow-md transition duration-300">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-800">Energy Consumption</h3>
                
                {/* Unified Selectors (Hour, Week, Month) */}
                <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  {['hour', 'week', 'month'].map(grain => (
                    <button
                      key={grain}
                      onClick={() => setTimeGrain(grain as any)}
                      className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase transition ${
                        timeGrain === grain ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                      }`}
                    >
                      {grain}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex flex-col sm:flex-row sm:items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900 tracking-tight">{energyData.total} kWh</span>
                
                {/* Today / Yesterday selector */}
                <div className="inline-flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 self-start sm:self-auto">
                  <button
                    onClick={() => setDayPeriod('today')}
                    className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase transition ${
                      dayPeriod === 'today' ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                    }`}
                  >
                    Today
                  </button>
                  <button
                    onClick={() => setDayPeriod('yesterday')}
                    className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase transition ${
                      dayPeriod === 'yesterday' ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                    }`}
                  >
                    Yest.
                  </button>
                </div>
              </div>

              {/* Area line chart */}
              <div className="h-36 w-full relative mt-6">
                <svg className="w-full h-full" viewBox="0 0 200 60" preserveAspectRatio="none">
                  <path
                    d={`${energyData.curve5} L 190,52 L 12,52 Z`}
                    fill={energyData.fill5}
                  />
                  <path
                    d={energyData.curve5}
                    fill="none"
                    stroke={energyData.stroke5}
                    strokeWidth="1.8"
                  />
                  
                  {/* Marker Dot & Label */}
                  <line x1={energyData.markerX} y1={energyData.markerY} x2={energyData.markerX} y2="52" stroke="#94a3b8" strokeWidth="0.8" strokeDasharray="2 2" />
                  <circle cx={energyData.markerX} cy={energyData.markerY} r="2.5" fill="#f43f5e" />
                  
                  <g>
                    <rect x={energyData.markerX - 18} y={energyData.markerY - 14} width={36} height={10} rx="3" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="0.5" />
                    <text x={energyData.markerX} y={energyData.markerY - 7} fill="#475569" fontSize="6.5" fontWeight="black" textAnchor="middle">
                      {dayPeriod === 'today' ? 'Today' : 'Yesterday'}
                    </text>
                  </g>

                  {/* X Axis Labels */}
                  {energyData.labels.map((val, idx) => {
                    const gap = 170 / (energyData.labels.length - 1 || 1);
                    const x = idx * gap + 15;
                    return (
                      <text key={idx} x={x} y="58" fill="#94a3b8" fontSize="4.5" fontWeight="bold" textAnchor="middle">
                        {val}
                      </text>
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold border-t border-slate-50 pt-3">
              <span>{energyData.subLabel}</span>
              <span className="text-slate-700 font-black">{energyData.thisMonthLabel}</span>
            </div>
          </div>

        </div>

        {/* ROW 2: 3 columns layout matching bottom half of mockup */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          
          {/* Card 5: Bottom-Left "Energy Consumption" (Radar Spider Chart) */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between h-[360px] hover:shadow-md transition duration-300">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-800">Energy Consumption</h3>
                <span className="text-blue-500 text-xs"><Zap className="h-4.5 w-4.5" /></span>
              </div>
            </div>

            {/* Radar / Spider-Web Chart Graphic */}
            <div className="flex-1 flex items-center justify-center my-4 relative h-48">
              <svg className="h-full w-full" viewBox="0 0 100 100">
                {/* Concentric grids (Hexagons) */}
                {[20, 30, 40].map((r) => {
                  const points: string[] = [];
                  for (let i = 0; i < 6; i++) {
                    const angle = (i * Math.PI) / 3;
                    const x = 50 + r * Math.cos(angle);
                    const y = 50 + r * Math.sin(angle);
                    points.push(`${x},${y}`);
                  }
                  return (
                    <polygon
                      key={r}
                      points={points.join(' ')}
                      fill="none"
                      stroke="#e2e8f0"
                      strokeWidth="0.5"
                      strokeDasharray="1 1"
                    />
                  );
                })}

                {/* Axes lines */}
                {Array.from({ length: 6 }).map((_, i) => {
                  const angle = (i * Math.PI) / 3;
                  const x = 50 + 40 * Math.cos(angle);
                  const y = 50 + 40 * Math.sin(angle);
                  return (
                    <line
                      key={i}
                      x1="50"
                      y1="50"
                      x2={x}
                      y2={y}
                      stroke="#cbd5e1"
                      strokeWidth="0.5"
                    />
                  );
                })}

                {/* Radar Fill Area (Grid, Solar, DG) */}
                <polygon
                  points={radarPoints}
                  fill="url(#radarAreaGrad)"
                  fillOpacity="0.75"
                  stroke="#3B82F6"
                  strokeWidth="1.2"
                  className="transition-all duration-500"
                />

                {/* Labels near vertices */}
                <text x="50" y="8" fill="#94a3b8" fontSize="4.5" fontWeight="bold" textAnchor="middle">
                  Grid
                </text>
                <text x="90" y="52" fill="#94a3b8" fontSize="4.5" fontWeight="bold" textAnchor="start">
                  Solar
                </text>
                <text x="10" y="52" fill="#94a3b8" fontSize="4.5" fontWeight="bold" textAnchor="end">
                  DG
                </text>

                {/* Concentric Text overlay inside radar */}
                <g>
                  <rect x="30" y="44" width="40" height="12" rx="3" fill="white" fillOpacity="0.95" stroke="#e2e8f0" strokeWidth="0.5" />
                  <text x="50" y="51" fill="#1e293b" fontSize="5.5" fontWeight="black" textAnchor="middle">
                    {energyData.total} kWh
                  </text>
                  <text x="50" y="54.5" fill="#94a3b8" fontSize="3" fontWeight="bold" textAnchor="middle">
                    Grid  Solar  DG
                  </text>
                </g>

                <defs>
                  <linearGradient id="radarAreaGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#3B82F6" />
                    <stop offset="50%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="#EF4444" />
                  </linearGradient>
                </defs>
              </svg>
            </div>

            {/* Bottom 3 pills legend */}
            <div className="flex gap-2 justify-between mt-2">
              <div className="flex-1 flex items-center justify-center gap-1.5 px-1 py-1.5 rounded-xl bg-emerald-50 text-emerald-600 font-extrabold text-[10px] border border-emerald-100">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>Solar: {energyPercentages.solar}</span>
              </div>
              <div className="flex-1 flex items-center justify-center gap-1.5 px-1 py-1.5 rounded-xl bg-blue-50 text-blue-600 font-extrabold text-[10px] border border-blue-100">
                <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
                <span>Grid: {energyPercentages.grid}</span>
              </div>
              <div className="flex-1 flex items-center justify-center gap-1.5 px-1 py-1.5 rounded-xl bg-red-50 text-red-600 font-extrabold text-[10px] border border-red-100">
                <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                <span>DG: {energyPercentages.dg}</span>
              </div>
            </div>
          </div>

          {/* Card 6: Bottom-Middle "Energy Consumption" (Circular Budget Donut) */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between h-[360px] hover:shadow-md transition duration-300">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-800">Energy Consumption</h3>
                <span className="text-blue-500 text-xs"><Zap className="h-4.5 w-4.5" /></span>
              </div>
            </div>

            {/* Circular progress donut and cost summary */}
            <div className="flex-1 flex flex-col items-center justify-center my-2">
              <span className="text-[10px] text-slate-400 font-extrabold uppercase bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1 mb-2 capitalize">{budgetData.period}</span>
              <h4 className="text-2xl font-black text-slate-800 leading-tight">{budgetData.value}</h4>
              <p className="text-[10px] text-slate-400 font-bold mt-1">Cost: {budgetData.cost} • <span className={`${budgetData.statusColor} font-black`}>{budgetData.diff} budget</span></p>
              
              <div className="relative h-28 w-28 mt-4">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path className="text-slate-100" stroke="currentColor" strokeWidth="4.5" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                  <path 
                    className={`${budgetData.percent > 100 ? "text-red-500" : "text-blue-500"} transition-all duration-500`} 
                    stroke="currentColor" 
                    strokeWidth="4.8" 
                    strokeDasharray={`${Math.min(budgetData.percent, 100)}, 100`} 
                    strokeLinecap="round" 
                    fill="none" 
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" 
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center font-black text-slate-800 text-xl">{budgetData.percent}%</div>
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold border-t border-slate-50 pt-3">
              <span>Status check</span>
              <span className={`${budgetData.statusColor} font-black`}>{budgetData.status}</span>
            </div>
          </div>

          {/* Card 7: Bottom-Right "Energy Consumption" (Purple Area Line Chart) */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between h-[360px] hover:shadow-md transition duration-300">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-800">Energy Consumption</h3>
                
                {/* Selector Hour, Week, Month */}
                <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  {['hour', 'week', 'month'].map(grain => (
                    <button
                      key={grain}
                      onClick={() => setTimeGrain(grain as any)}
                      className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase transition ${
                        timeGrain === grain ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                      }`}
                    >
                      {grain}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex flex-col sm:flex-row sm:items-baseline gap-2">
                <span className="text-3xl font-black text-slate-900 tracking-tight">{energyData.total} kWh</span>
                
                {/* Today / Yesterday selector */}
                <div className="inline-flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 self-start sm:self-auto">
                  <button
                    onClick={() => setDayPeriod('today')}
                    className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase transition ${
                      dayPeriod === 'today' ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                    }`}
                  >
                    Today
                  </button>
                  <button
                    onClick={() => setDayPeriod('yesterday')}
                    className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase transition ${
                      dayPeriod === 'yesterday' ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                    }`}
                  >
                    Yest.
                  </button>
                </div>
              </div>

              {/* Purple area line chart */}
              <div className="h-36 w-full relative mt-6">
                <svg className="w-full h-full" viewBox="0 0 200 60" preserveAspectRatio="none">
                  <path
                    d={`${energyData.curve8} L 190,52 L 12,52 Z`}
                    fill={energyData.fill8}
                  />
                  <path
                    d={energyData.curve8}
                    fill="none"
                    stroke={energyData.stroke8}
                    strokeWidth="1.8"
                  />
                  
                  {/* Marker Dot & Label */}
                  <line x1={energyData.markerX8} y1={energyData.markerY8} x2={energyData.markerX8} y2="52" stroke="#94a3b8" strokeWidth="0.8" strokeDasharray="2 2" />
                  <circle cx={energyData.markerX8} cy={energyData.markerY8} r="2.5" fill="#a855f7" />
                  
                  <g>
                    <rect x={energyData.markerX8 - 18} y={energyData.markerY8 - 14} width={36} height={10} rx="3" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="0.5" />
                    <text x={energyData.markerX8} y={energyData.markerY8 - 7} fill="#475569" fontSize="6.5" fontWeight="black" textAnchor="middle">
                      {dayPeriod === 'today' ? 'Today' : 'Yesterday'}
                    </text>
                  </g>

                  {/* X Axis Labels */}
                  {energyData.labels.map((val, idx) => {
                    const gap = 170 / (energyData.labels.length - 1 || 1);
                    const x = idx * gap + 15;
                    return (
                      <text key={idx} x={x} y="58" fill="#94a3b8" fontSize="4.5" fontWeight="bold" textAnchor="middle">
                        {val}
                      </text>
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold border-t border-slate-50 pt-3">
              <span>Overall status</span>
              <span className="text-emerald-500 font-black">92% Delivery</span>
            </div>
          </div>

        </div>

      </div>
    );
  }

  // ════════════ TAB 3: IAQ (INDOOR AIR QUALITY) WIDGETS ════════════
  function renderIAQWidgets() {
    return (
      <div className="space-y-6">
        
        {/* ROW 1: 3 columns layout matching top half of mockup */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          
          {/* Column 1: Dial Gauge Card */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition duration-300">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-black text-slate-800">Indoor air Quality</h3>
                  <Wind className="h-4.5 w-4.5 text-slate-400" />
                </div>
                
                {/* Unified Selectors (Hour, Week, Month) */}
                <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  {['hour', 'week', 'month'].map(grain => (
                    <button
                      key={grain}
                      onClick={() => setTimeGrain(grain as any)}
                      className={`px-2 py-0.5 rounded text-[8px] font-black uppercase transition ${
                        timeGrain === grain ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                      }`}
                    >
                      {grain}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Gauge + Metrics side-by-side */}
            <div className="flex-1 flex items-center justify-between gap-4 my-4">
              {/* Left: Gauge Dial */}
              <div className="relative h-36 w-36 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-180" viewBox="0 0 36 36">
                  {/* Background Arch */}
                  <path
                    className="text-slate-100"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeDasharray="50 100"
                    strokeLinecap="round"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831"
                  />
                  {/* Fill Arch */}
                  <path
                    className="text-emerald-500"
                    stroke="currentColor"
                    strokeWidth="3.8"
                    strokeDasharray={`${telemetry.iaqScore / 2} 100`}
                    strokeLinecap="round"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831"
                  />
                  {/* Needle */}
                  <line
                    x1="18"
                    y1="18"
                    x2="30"
                    y2="18"
                    stroke="#1e293b"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    transform={`rotate(${telemetry.iaqScore * 1.8} 18 18)`}
                    className="transition-transform duration-500 ease-out"
                  />
                  {/* Center Cap */}
                  <circle cx="18" cy="18" r="2" fill="#1e293b" />
                </svg>

                {/* Numeric readout inside */}
                <div className="absolute inset-x-0 bottom-4 flex flex-col items-center text-center">
                  <span className="text-3xl font-black text-slate-800 tracking-tight leading-none">
                    {telemetry.iaqScore * 7 + 40}
                  </span>
                  <span className="text-[10px] font-black text-emerald-500 mt-1 uppercase tracking-widest">Good</span>
                </div>
              </div>

              {/* Right: Metrics Table */}
              <div className="flex-1 flex flex-col gap-2 text-xs text-slate-600 font-bold border-l border-slate-100 pl-4 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-400 flex items-center gap-1.5 shrink-0"><Thermometer className="h-4 w-4 text-amber-500" /> Temp</span>
                  <span className="truncate">{telemetry.temp.value}°C</span>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-400 flex items-center gap-1.5 shrink-0"><Droplets className="h-4 w-4 text-blue-400" /> Humid</span>
                  <span className="truncate">{telemetry.humidity.value}%</span>
                </div>
                <div className="flex items-center justify-between gap-1 border-t border-slate-150 pt-1">
                  <span className="text-slate-400 shrink-0">PM2.5</span>
                  <span className="truncate">{telemetry.pm25.value}</span>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-400 shrink-0">PM10</span>
                  <span className="truncate">{telemetry.pm10.value}</span>
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-slate-400 shrink-0">TVOC</span>
                  <span className="truncate">{telemetry.tvoc.value} ppb</span>
                </div>
              </div>
            </div>

            <div className="flex justify-between text-[8px] text-slate-400 font-bold uppercase tracking-wider border-t border-slate-50 pt-3">
              <span>0 (Poor)</span>
              <span>1000 (Excellent)</span>
            </div>
          </div>

          {/* Column 2: PM2.5 + Temp & Humid side-by-side */}
          <div className="flex flex-col gap-6">
            
            {/* PM2.5 Card */}
            <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between flex-1 hover:shadow-md transition duration-300">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-slate-800">PM2.5 <span className="text-[10px] text-slate-400 font-bold ml-1">24hr Average</span></h3>
                  <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">Good</span>
                </div>
                
                <div className="mt-4">
                  <span className="text-3xl font-black text-slate-800 tracking-tight">{telemetry.pm25.value}</span>
                  <span className="text-xs font-bold text-slate-400 ml-1.5">µg/m³ Good</span>
                </div>
              </div>

              {/* PM2.5 range slider */}
              <div className="space-y-1.5 mt-4">
                <div className="relative h-2 w-full bg-gradient-to-r from-emerald-400 via-yellow-300 via-orange-400 to-red-500 rounded-full">
                  <div
                    className="absolute top-1/2 -translate-y-1/2 h-4 w-6 rounded-full bg-emerald-500/30 border border-emerald-400 shadow-sm transform -translate-x-1/2 transition-all duration-500"
                    style={{ left: `${Math.min(100, (telemetry.pm25.value / 150) * 100)}%` }}
                  />
                </div>
                
                {/* Custom Aligning Labels matching mockup */}
                <div className="relative h-3 w-full text-[6px] text-slate-400 font-extrabold uppercase mt-1">
                  <span className="absolute" style={{ left: '5%', transform: 'translateX(-50%)' }}>Good</span>
                  <span className="absolute" style={{ left: '16.5%', transform: 'translateX(-50%)' }}>Moderate</span>
                  <span className="absolute" style={{ left: '36.5%', transform: 'translateX(-50%)' }}>Unhealthy</span>
                  <span className="absolute" style={{ left: '75%', transform: 'translateX(-50%)' }}>Hazardous</span>
                </div>
                <div className="relative h-3 w-full text-[7px] text-slate-400 font-bold">
                  <span className="absolute left-0">0</span>
                  <span className="absolute" style={{ left: '10%', transform: 'translateX(-50%)' }}>15</span>
                  <span className="absolute" style={{ left: '23%', transform: 'translateX(-50%)' }}>35</span>
                  <span className="absolute" style={{ left: '50%', transform: 'translateX(-50%)' }}>75</span>
                  <span className="absolute right-0">150+</span>
                </div>
              </div>
            </div>

            {/* Temp & Humid Row */}
            <div className="grid grid-cols-2 gap-4 flex-1">
              
              {/* Temperature wave card */}
              <div className="rounded-[24px] border border-slate-100 bg-white p-4 shadow-sm hover:shadow-md transition flex flex-col justify-between relative overflow-hidden h-full min-h-[140px]">
                <div className="z-10">
                  <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider flex items-center gap-1">
                    <Thermometer className="h-3.5 w-3.5 text-amber-500" /> Temperature
                  </span>
                  <p className="text-lg font-black text-slate-800 mt-1">{telemetry.temp.value}°C</p>
                  <span className="text-[7px] text-emerald-500 font-black uppercase bg-emerald-50 px-1.5 py-0.5 rounded mt-1.5 inline-block">Good</span>
                </div>
                
                <div className="h-14 w-full absolute bottom-0 left-0 right-0">
                  <svg className="w-full h-full" viewBox="0 0 100 20" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="tempGradLocal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#fb923c" />
                        <stop offset="100%" stopColor="#fb923c" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d="M0,15 Q25,8 50,14 T100,6" fill="none" stroke="#fb923c" strokeWidth="1.2" />
                    <path d="M0,15 Q25,8 50,14 T100,6 L100,20 L0,20 Z" fill="url(#tempGradLocal)" fillOpacity="0.08" />
                  </svg>
                </div>
              </div>

              {/* Humidity wave card */}
              <div className="rounded-[24px] border border-slate-100 bg-white p-4 shadow-sm hover:shadow-md transition flex flex-col justify-between relative overflow-hidden h-full min-h-[140px]">
                <div className="z-10">
                  <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider flex items-center gap-1">
                    <Droplets className="h-3.5 w-3.5 text-blue-400" /> Humidity
                  </span>
                  <p className="text-lg font-black text-slate-800 mt-1">{telemetry.humidity.value}%</p>
                  <span className="text-[7px] text-emerald-500 font-black uppercase bg-emerald-50 px-1.5 py-0.5 rounded mt-1.5 inline-block">Good</span>
                </div>

                <div className="h-14 w-full absolute bottom-0 left-0 right-0">
                  <svg className="w-full h-full" viewBox="0 0 100 20" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="humidGradLocal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#38bdf8" />
                        <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d="M0,12 Q25,18 50,10 T100,14" fill="none" stroke="#38bdf8" strokeWidth="1.2" />
                    <path d="M0,12 Q25,18 50,10 T100,14 L100,20 L0,20 Z" fill="url(#humidGradLocal)" fillOpacity="0.08" />
                  </svg>
                </div>
              </div>

            </div>

          </div>

          {/* Column 3: PM10 + TVOC & CO2 side-by-side */}
          <div className="flex flex-col gap-6">
            
            {/* PM10 Card */}
            <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between flex-1 hover:shadow-md transition duration-300">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-slate-800">PM10 <span className="text-[10px] text-slate-400 font-bold ml-1">24hr Average</span></h3>
                  <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">Good</span>
                </div>
                
                <div className="mt-4">
                  <span className="text-3xl font-black text-slate-800 tracking-tight">{telemetry.pm10.value}</span>
                  <span className="text-xs font-bold text-slate-400 ml-1.5">µg/m³ Good</span>
                </div>
              </div>

              {/* PM10 range slider */}
              <div className="space-y-1.5 mt-4">
                <div className="relative h-2 w-full bg-gradient-to-r from-emerald-400 via-yellow-300 via-orange-400 to-red-500 rounded-full">
                  <div
                    className="absolute top-1/2 -translate-y-1/2 h-4 w-6 rounded-full bg-emerald-500/30 border border-emerald-400 shadow-sm transform -translate-x-1/2 transition-all duration-500"
                    style={{ left: `${Math.min(100, (telemetry.pm10.value / 150) * 100)}%` }}
                  />
                </div>
                
                {/* Custom Aligning Labels matching mockup */}
                <div className="relative h-3 w-full text-[6px] text-slate-400 font-extrabold uppercase mt-1">
                  <span className="absolute" style={{ left: '5%', transform: 'translateX(-50%)' }}>Good</span>
                  <span className="absolute" style={{ left: '16.5%', transform: 'translateX(-50%)' }}>Moderate</span>
                  <span className="absolute" style={{ left: '36.5%', transform: 'translateX(-50%)' }}>Unhealthy</span>
                  <span className="absolute" style={{ left: '75%', transform: 'translateX(-50%)' }}>Hazardous</span>
                </div>
                <div className="relative h-3 w-full text-[7px] text-slate-400 font-bold">
                  <span className="absolute left-0">0</span>
                  <span className="absolute" style={{ left: '10%', transform: 'translateX(-50%)' }}>15</span>
                  <span className="absolute" style={{ left: '23%', transform: 'translateX(-50%)' }}>35</span>
                  <span className="absolute" style={{ left: '50%', transform: 'translateX(-50%)' }}>75</span>
                  <span className="absolute right-0">150+</span>
                </div>
              </div>
            </div>

            {/* TVOC & CO2 Row */}
            <div className="grid grid-cols-2 gap-4 flex-1">
              
              {/* TVOC wave card */}
              <div className="rounded-[24px] border border-slate-100 bg-white p-4 shadow-sm hover:shadow-md transition flex flex-col justify-between relative overflow-hidden h-full min-h-[140px]">
                <div className="z-10">
                  <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider flex items-center gap-1">
                    TVOC
                  </span>
                  <p className="text-lg font-black text-slate-800 mt-1">{telemetry.tvoc.value} ppb</p>
                  <span className="text-[7px] text-emerald-500 font-black uppercase bg-emerald-50 px-1.5 py-0.5 rounded mt-1.5 inline-block">Good</span>
                </div>

                <div className="h-14 w-full absolute bottom-0 left-0 right-0">
                  <svg className="w-full h-full" viewBox="0 0 100 20" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="tvocGradLocal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#94a3b8" />
                        <stop offset="100%" stopColor="#94a3b8" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d="M0,16 Q25,10 50,15 T100,8" fill="none" stroke="#94a3b8" strokeWidth="1.2" />
                    <path d="M0,16 Q25,10 50,15 T100,8 L100,20 L0,20 Z" fill="url(#tvocGradLocal)" fillOpacity="0.08" />
                  </svg>
                </div>
              </div>

              {/* CO2 wave card */}
              <div className="rounded-[24px] border border-slate-100 bg-white p-4 shadow-sm hover:shadow-md transition flex flex-col justify-between relative overflow-hidden h-full min-h-[140px]">
                <div className="z-10">
                  <span className="text-[9px] text-slate-400 font-black uppercase tracking-wider flex items-center gap-1">
                    CO₂
                  </span>
                  <p className="text-lg font-black text-slate-800 mt-1">{telemetry.co2.value} ppm</p>
                  <span className="text-[7px] text-emerald-500 font-black uppercase bg-emerald-50 px-1.5 py-0.5 rounded mt-1.5 inline-block">Good</span>
                </div>

                <div className="h-14 w-full absolute bottom-0 left-0 right-0">
                  <svg className="w-full h-full" viewBox="0 0 100 20" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="co2GradLocal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#854d0e" />
                        <stop offset="100%" stopColor="#854d0e" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d="M0,14 Q25,16 50,8 T100,12" fill="none" stroke="#854d0e" strokeWidth="1.2" />
                    <path d="M0,14 Q25,16 50,8 T100,12 L100,20 L0,20 Z" fill="url(#co2GradLocal)" fillOpacity="0.08" />
                  </svg>
                </div>
              </div>

            </div>

          </div>

        </div>

        {/* ROW 2: Bottom Row matching the 3-column layout in the mockup */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          
          {/* Card 1: Bottom-Left "IAQ" (Bar Chart + Anomaly) */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between h-[360px] hover:shadow-md transition duration-300">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-black text-slate-800">IAQ</h3>
                  <Wind className="h-4 w-4 text-slate-400" />
                </div>
                
                {/* Hour, Week, Month Selector */}
                <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  {['hour', 'week', 'month'].map(grain => (
                    <button
                      key={grain}
                      onClick={() => setTimeGrain(grain as any)}
                      className={`px-2 py-0.5 rounded text-[8px] font-black uppercase transition ${
                        timeGrain === grain ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                      }`}
                    >
                      {grain}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-3xl font-black text-slate-900 tracking-tight">
                  {iaqChartData.score} <span className="text-sm font-extrabold text-emerald-500 uppercase">{iaqChartData.status}</span>
                </span>
                
                {/* Sleek Toggle Button Pill */}
                <button
                  onClick={() => setDayPeriod(dayPeriod === 'today' ? 'yesterday' : 'today')}
                  className="px-3 py-1 bg-white border border-slate-200 shadow-xs hover:bg-slate-50 transition rounded-full text-[10px] font-extrabold text-slate-500"
                >
                  {dayPeriod === 'today' ? 'Today' : 'Yesterday'}
                </button>
              </div>

              {/* SVG Bar Chart with Y Axis Scale */}
              <div className="h-36 w-full relative mt-6">
                <svg className="w-full h-full overflow-visible" viewBox="-20 -10 220 70" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" />
                      <stop offset="100%" stopColor="#34D399" />
                    </linearGradient>
                    <linearGradient id="anomalyBarGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#EF4444" />
                      <stop offset="100%" stopColor="#F87171" />
                    </linearGradient>
                  </defs>

                  {/* Grid lines & Y Axis Scale Labels */}
                  <line x1="-5" y1="8" x2="190" y2="8" stroke="#f8fafc" strokeWidth="0.8" />
                  <text x="-18" y="10" fill="#94a3b8" fontSize="4.5" fontWeight="bold">2000</text>
                  
                  <line x1="-5" y1="19" x2="190" y2="19" stroke="#f8fafc" strokeWidth="0.8" />
                  <text x="-18" y="21" fill="#94a3b8" fontSize="4.5" fontWeight="bold">1500</text>
                  
                  <line x1="-5" y1="30" x2="190" y2="30" stroke="#f8fafc" strokeWidth="0.8" />
                  <text x="-18" y="32" fill="#94a3b8" fontSize="4.5" fontWeight="bold">1000</text>
                  
                  <line x1="-5" y1="41" x2="190" y2="41" stroke="#f8fafc" strokeWidth="0.8" />
                  <text x="-18" y="43" fill="#94a3b8" fontSize="4.5" fontWeight="bold">500</text>
                  
                  <line x1="-5" y1="52" x2="190" y2="52" stroke="#e2e8f0" strokeWidth="0.8" />
                  <text x="-18" y="54" fill="#94a3b8" fontSize="4.5" fontWeight="bold">0</text>

                  {/* Dynamic Bars based on state */}
                  {iaqChartData.values.map((val, idx) => {
                    const w = timeGrain === 'month' ? 7 : timeGrain === 'week' ? 12 : 8;
                    const gap = timeGrain === 'month' ? 7 : timeGrain === 'week' ? 14 : 7;
                    const startOffset = timeGrain === 'month' ? 8 : timeGrain === 'week' ? 20 : 12;
                    const x = idx * (w + gap) + startOffset;
                    const height = (val / iaqChartData.scaleMax) * 44;
                    const y = 52 - height;
                    const isAnomaly = iaqChartData.hasAnomaly && idx === 7; // Hour 19
                    const barFill = isAnomaly ? 'url(#anomalyBarGrad)' : 'url(#barGrad)';
                    
                    return (
                      <g key={idx}>
                        <rect x={x} y={y} width={w} height={height} rx="1" fill={barFill} />
                        {isAnomaly && (
                          <g>
                            <rect x={x - 14} y={y - 10} width={36} height={8} rx="1.5" fill="#EF4444" />
                            <text x={x + 4} y={y - 4} fill="white" fontSize="4.5" fontWeight="black" textAnchor="middle">
                              ▲ Anomaly
                            </text>
                          </g>
                        )}
                        <text x={x + w/2} y="58" fill="#94a3b8" fontSize="4.5" fontWeight="bold" textAnchor="middle">
                          {iaqChartData.labels[idx]}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold border-t border-slate-50 pt-3">
              <span>{iaqChartData.subLabel}</span>
              <span className="text-slate-700 font-black">{timeGrain === 'hour' ? 'Today' : timeGrain === 'week' ? 'This Week' : 'This Year'}</span>
            </div>
          </div>

          {/* Card 2: Bottom-Middle "Air Quality" (Concentric Donut to Speedometer Arch) */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between h-[360px] hover:shadow-md transition duration-300">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-800">Air Quality</h3>
                <span className="text-emerald-500 text-xs"><Wind className="h-4.5 w-4.5" /></span>
              </div>
            </div>

            {/* Circular progress donut and cost summary */}
            <div className="flex-1 flex flex-col items-center justify-center my-2">
              <span className="text-[10px] text-slate-400 font-extrabold uppercase bg-slate-50 border border-slate-100 rounded-lg px-2.5 py-1 mb-2">
                last month
              </span>
              <h4 className="text-2xl font-black text-slate-800 leading-tight">{iaqChartData.average}</h4>
              <p className="text-[10px] text-slate-400 font-bold mt-1"><span className="text-emerald-500 font-black">{iaqChartData.diff}</span></p>
              
              <div className="relative h-28 w-28 mt-4">
                <svg className="w-full h-full" viewBox="0 0 36 36">
                  {/* Background Arch */}
                  <path className="text-slate-100" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" fill="none" d="M 6,28 A 12,12 0 0,1 30,28" />
                  {/* Fill Arch */}
                  <path 
                    className="text-emerald-500 transition-all duration-500" 
                    stroke="currentColor" 
                    strokeWidth="3.8" 
                    strokeDasharray={`${iaqChartData.percent} 100`} 
                    pathLength="100" 
                    strokeLinecap="round" 
                    fill="none" 
                    d="M 6,28 A 12,12 0 0,1 30,28" 
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center font-black text-slate-800 text-xl pt-4">
                  {iaqChartData.percent}%
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold border-t border-slate-50 pt-3">
              <span>Status check</span>
              <span className="text-emerald-500 font-black">Stable</span>
            </div>
          </div>

          {/* Card 3: Bottom-Right "Indoor air Quality" (Area Line Chart) */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between h-[360px] hover:shadow-md transition duration-300">
            <div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-black text-slate-800">Indoor air Quality</h3>
                  <Wind className="h-4.5 w-4.5 text-slate-400" />
                </div>
                
                {/* Selector Hour, Week, Month */}
                <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                  {['hour', 'week', 'month'].map(grain => (
                    <button
                      key={grain}
                      onClick={() => setTimeGrain(grain as any)}
                      className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase transition ${
                        timeGrain === grain ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                      }`}
                    >
                      {grain}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <span className="text-3xl font-black text-slate-900 tracking-tight">
                  {iaqChartData.score} <span className="text-sm font-extrabold text-emerald-500 uppercase">{iaqChartData.status}</span>
                </span>
                
                {/* Sleek Toggle Button Pill */}
                <button
                  onClick={() => setDayPeriod(dayPeriod === 'today' ? 'yesterday' : 'today')}
                  className="px-3 py-1 bg-white border border-slate-200 shadow-xs hover:bg-slate-50 transition rounded-full text-[10px] font-extrabold text-slate-500"
                >
                  {dayPeriod === 'today' ? 'Today' : 'Yesterday'}
                </button>
              </div>

              {/* Area line chart */}
              <div className="h-36 w-full relative mt-6">
                <svg className="w-full h-full overflow-visible" viewBox="0 -10 200 70" preserveAspectRatio="none">
                  <defs>
                    <linearGradient id="iaqAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" stopOpacity="0.25" />
                      <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                  <path
                    d={`${iaqChartData.curve} L 190,52 L 12,52 Z`}
                    fill="url(#iaqAreaGrad)"
                  />
                  <path
                    d={iaqChartData.curve}
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="1.8"
                  />
                  
                  {/* Marker Dot & Label */}
                  <line x1={iaqChartData.markerX} y1={iaqChartData.markerY} x2={iaqChartData.markerX} y2="52" stroke="#94a3b8" strokeWidth="0.8" strokeDasharray="2 2" />
                  <circle cx={iaqChartData.markerX} cy={iaqChartData.markerY} r="2.5" fill="#10B981" />
                  
                  {/* Dynamic Tooltip Position to prevent clipping */}
                  {(() => {
                    const isNearRight = iaqChartData.markerX > 170;
                    const rectX = isNearRight ? iaqChartData.markerX - 34 : iaqChartData.markerX - 18;
                    const textX = rectX + 18;
                    return (
                      <g>
                        <rect x={rectX} y={iaqChartData.markerY - 14} width={36} height={10} rx="3" fill="#f8fafc" stroke="#e2e8f0" strokeWidth="0.5" />
                        <text x={textX} y={iaqChartData.markerY - 7} fill="#475569" fontSize="6.5" fontWeight="black" textAnchor="middle">
                          {dayPeriod === 'today' ? 'Today' : 'Yesterday'}
                        </text>
                      </g>
                    );
                  })()}

                  {/* X Axis Labels */}
                  {iaqChartData.labels.map((val, idx) => {
                    const gap = 170 / (iaqChartData.labels.length - 1 || 1);
                    const x = idx * gap + 15;
                    return (
                      <text key={idx} x={x} y="58" fill="#94a3b8" fontSize="4.5" fontWeight="bold" textAnchor="middle">
                        {val}
                      </text>
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold border-t border-slate-50 pt-3">
              <span>Overall status</span>
              <span className="text-emerald-500 font-black">94% Optimal</span>
            </div>
          </div>

        </div>

      </div>
    );
  }

  // ════════════ TAB 4: SYSTEMS VIEW (DOMAINS AND LOAD METRICS) ════════════
  function renderSystemsWidgets() {
    const sinVal = Math.sin(tick * 0.2);
    const cosVal = Math.cos(tick * 0.15);
    const seed = site.id === 'site1' ? 1.0 : site.id === 'site2' ? 0.85 : site.id === 'site3' ? 0.6 : 1.15;

    // Helper to find system sensors
    const getSystemSensors = (sysIdPattern: string, namePattern: string) => {
      const sys = systems.find(s => s.id === sysIdPattern || s.name.toLowerCase().includes(namePattern));
      if (!sys) return [];
      const eqs = equipment.filter(e => e.systemId === sys.id);
      return sensors.filter(s => eqs.some(e => e.id === s.equipmentId));
    };

    const coolingSensors = getSystemSensors('sys1', 'cool');
    const compAirSensors = getSystemSensors('sys2', 'compress');
    const boilerSensors = getSystemSensors('sys3', 'boiler');
    const steamSensors = getSystemSensors('sys4', 'steam');
    const hvacSensors = getSystemSensors('sys5', 'hvac');

    // 1. Cooling System Values
    const coolingStats = (() => {
      // Load (%)
      const loadPctSens = coolingSensors.find(s => s.unit === '%' || s.name.toLowerCase().includes('load'));
      const loadPct = loadPctSens 
        ? Math.round(parseFloat(loadPctSens.instantValue ? '80' : '78') + sinVal * 2) 
        : Math.round((78 + sinVal * 2.5) * seed);

      // Load (Mw)
      const loadMwSens = coolingSensors.find(s => s.unit?.toLowerCase().includes('mw') || s.name.toLowerCase().includes('power') || s.name.toLowerCase().includes('mw'));
      const loadMw = loadMwSens
        ? (2.5 + sinVal * 0.1).toFixed(1) + 'Mw'
        : (2.8 + sinVal * 0.15 * seed).toFixed(1) + 'Mw';

      // Temp (c)
      const tempSens = coolingSensors.find(s => s.unit === '°C' || s.name.toLowerCase().includes('temp'));
      const tempVal = tempSens
        ? Math.round(parseFloat(tempSens.instantValue ? '6.8' : '7') + cosVal * 0.5)
        : Math.round((7 + cosVal * 0.8) * seed);

      // Month Usage
      const usageSens = coolingSensors.find(s => s.unit === 'kWh' || s.name.toLowerCase().includes('energy') || s.name.toLowerCase().includes('usage'));
      const monthUsage = usageSens
        ? Math.round(340000 + cosVal * 2000).toLocaleString() + ' Kwh'
        : Math.round((345200 + cosVal * 3500) * seed).toLocaleString() + ' Kwh';

      return { loadPct, loadMw, tempVal, monthUsage };
    })();

    const coolingData = (() => {
      const isYest = coolingPeriod === 'yesterday';
      const isWeek = coolingPeriod === 'week';
      const isMonth = coolingPeriod === 'month';
      
      if (isWeek) {
        return {
          labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          values: [1200, 1100, 1300, 1250, 1400, 950, 900].map(v => Math.round(v * seed)),
          scaleMax: 2000,
          hasAnomaly: false
        };
      } else if (isMonth) {
        return {
          labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
          values: [1200, 1350, 1500, 1400, 1650, 1800, 1700, 1550, 1450, 1350, 1250, 1150].map(v => Math.round(v * seed * 15)),
          scaleMax: 40000,
          hasAnomaly: false
        };
      } else {
        // Hour (Today or Yesterday)
        return {
          labels: ['12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23'],
          values: (isYest 
            ? [550, 750, 950, 850, 1050, 750, 600, 1100, 1150, 980, 1200, 1100]
            : [600, 800, 1000, 900, 1100, 800, 650, 1500, 1200, 1050, 1300, 1150]
          ).map(v => Math.round(v * seed)),
          scaleMax: 2000,
          hasAnomaly: !isYest
        };
      }
    })();

    // 2. Compressed Air Values
    const compAirStats = (() => {
      const pressSens = compAirSensors.find(s => s.unit === 'bar' || s.name.toLowerCase().includes('pressure'));
      const pressure = pressSens
        ? (7.0 + sinVal * 0.1).toFixed(1) + ' bar'
        : (7.2 + sinVal * 0.15 * seed).toFixed(1) + ' bar';

      const flowSens = compAirSensors.find(s => s.unit?.includes('m3') || s.unit?.includes('m³') || s.name.toLowerCase().includes('flow'));
      const flowRate = flowSens
        ? Math.round(1200 + cosVal * 20).toLocaleString() + ' Nm³/h'
        : Math.round((1250 + cosVal * 25) * seed).toLocaleString() + ' Nm³/h';

      const eff = Math.round((91 + sinVal * 1.0) * seed);
      const isOnline = eff > 50;

      return { pressure, flowRate, efficiency: eff + '%', isOnline };
    })();

    const compAirChartData = (() => {
      const isYest = compAirPeriod === 'yesterday';
      const isWeek = compAirPeriod === 'week';
      const isMonth = compAirPeriod === 'month';
      
      let values = [7.2, 7.5, 7.0, 7.6, 7.4, 7.1, 7.3];
      let labels = ['0', '04', '08', '12', '16', '20', '24'];
      
      if (isWeek) {
        labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
        values = [7.0, 7.4, 7.2, 7.5, 7.1, 6.8, 6.9];
      } else if (isMonth) {
        labels = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
        values = [7.1, 7.2, 7.4, 7.3, 7.5, 7.6, 7.4, 7.3, 7.2, 7.1, 7.0, 7.2];
      } else if (isYest) {
        values = [6.8, 7.1, 7.3, 6.9, 7.2, 7.0, 7.1];
      }
      return { labels, values: values.map(v => v * seed) };
    })();

    // Helper to generate line, area, and points data for curves
    const makeLineData = (values: number[], scaleMax: number, width: number, height: number) => {
      const len = values.length;
      const points = values.map((val, idx) => {
        const gap = width / (len - 1 || 1);
        const x = idx * gap;
        const y = height - (val / scaleMax) * (height - 8);
        return { x, y, value: val };
      });
      const pathLine = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      const pathArea = points.length > 0 
        ? `${pathLine} L ${points[points.length-1].x.toFixed(1)},${height} L 0,${height} Z`
        : "";
      return { points, pathLine, pathArea };
    };

    const compAirLine = makeLineData(compAirChartData.values, 10, 120, 41);

    // 3. Boiler Health Score
    const boilerStats = (() => {
      const health = Math.max(0, Math.min(100, Math.round((40 + sinVal * 2.5) * seed)));
      const fuelVal = (1.8 + cosVal * 0.08 * seed).toFixed(1) + ' TPH';
      const downtime = (2.1 + sinVal * 0.15).toFixed(1) + '%';
      const cost = Math.round(12 + sinVal * 0.5) + '%';
      return { health, fuelVal, downtime, cost };
    })();

    // 4. Steam System Values
    const steamStats = (() => {
      const flowSens = steamSensors.find(s => s.unit?.includes('TPH') || s.name.toLowerCase().includes('flow') || s.name.toLowerCase().includes('steam'));
      const generated = flowSens
        ? (12.0 + sinVal * 0.2).toFixed(1) + ' TPH'
        : (12.5 + sinVal * 0.4 * seed).toFixed(1) + ' TPH';

      const eff = (2.8 + sinVal * 0.1 * seed).toFixed(1) + 'Mw';
      const pressure = (2.8 + cosVal * 0.1 * seed).toFixed(1) + 'Mw';
      const blowdown = (2.1 + sinVal * 0.1).toFixed(1) + '%';
      const fuelCons = (1.8 + cosVal * 0.05).toFixed(1) + ' TPH';

      return { generated, efficiency: eff, pressure, blowdown, fuelCons };
    })();

    const steamData = (() => {
      const isYest = steamPeriod === 'yesterday';
      return {
        labels: ['12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23'],
        values: (isYest 
          ? [650, 850, 1050, 900, 1150, 800, 650, 1200, 1250, 1050, 1300, 1150]
          : [700, 900, 1100, 950, 1200, 850, 700, 1600, 1300, 1100, 1400, 1200]
        ).map(v => Math.round(v * seed)),
        scaleMax: 2000,
        hasAnomaly: !isYest
      };
    })();

    // 5. HVAC System Values
    const hvacStats = (() => {
      const tempSens = hvacSensors.find(s => s.unit === '°C' || s.name.toLowerCase().includes('temp'));
      const temp = tempSens
        ? (23.0 + sinVal * 0.2).toFixed(1) + 'C'
        : (23.5 + sinVal * 0.4 * seed).toFixed(1) + 'C';

      const rhSens = hvacSensors.find(s => s.unit === '%' || s.name.toLowerCase().includes('humid'));
      const rh = rhSens
        ? Math.round(50 + cosVal * 1.5) + '%'
        : Math.round((52 + cosVal * 2) * seed) + '%';

      // IAQ index connection
      let iaqText = 'Good ●';
      let iaqColor = 'text-emerald-500';
      if (telemetry.iaqScore < 60) {
        iaqText = 'Poor ●';
        iaqColor = 'text-red-500';
      } else if (telemetry.iaqScore < 80) {
        iaqText = 'Moderate ●';
        iaqColor = 'text-amber-500';
      }

      const runningAhus = Math.round(12 + sinVal * 0.8);
      const energyUsed = Math.round((8450 + sinVal * 150) * seed).toLocaleString() + ' kWh';
      const filterPct = Math.round(Math.max(0, Math.min(100, 85 - (tick * 0.01) % 10)));

      return { temp, rh, iaqText, iaqColor, runningAhus, energyUsed, filterPct };
    })();

    const hvacChartData = (() => {
      const isYest = hvacPeriod === 'yesterday';
      const isWeek = hvacPeriod === 'week';
      
      let values = [6.0, 6.5, 6.2, 6.8, 6.4, 6.1, 6.3];
      let labels = ['0', '04', '08', '12', '16', '20', '24'];
      
      if (isWeek) {
        labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
        values = [5.8, 6.2, 6.0, 6.5, 6.1, 5.9, 6.0];
      } else if (isYest) {
        values = [5.5, 6.0, 5.8, 6.3, 5.9, 5.6, 5.8];
      }
      return { labels, values: values.map(v => v * seed) };
    })();

    const hvacLine = makeLineData(hvacChartData.values, 10, 120, 41);

    // 6. Utility Performance
    const utilityData = (() => {
      const isYest = utilityPeriod === 'yesterday';
      const isWeek = utilityPeriod === 'week';
      
      let water = Math.round((90 + sinVal * 2.0) * seed);
      let compAir = Math.round((87 + cosVal * 1.5) * seed);
      let steam = Math.round((60 + sinVal * 1.0) * seed);
      let cooling = Math.round((40 + cosVal * 2.5) * seed);

      if (isYest) {
        water = Math.round((86 + sinVal * 1.5) * seed);
        compAir = Math.round((83 + cosVal * 1.0) * seed);
        steam = Math.round((58 + sinVal * 0.8) * seed);
        cooling = Math.round((38 + cosVal * 2.0) * seed);
      } else if (isWeek) {
        water = Math.round((92 + sinVal * 1.0) * seed);
        compAir = Math.round((89 + cosVal * 0.8) * seed);
        steam = Math.round((64 + sinVal * 1.2) * seed);
        cooling = Math.round((44 + cosVal * 1.8) * seed);
      }

      return {
        water: Math.min(100, Math.max(0, water)),
        compAir: Math.min(100, Math.max(0, compAir)),
        steam: Math.min(100, Math.max(0, steam)),
        cooling: Math.min(100, Math.max(0, cooling))
      };
    })();

    const deliveryIndex = Math.round((utilityData.water + utilityData.compAir + utilityData.steam + utilityData.cooling) / 4);

    // Find any custom systems that are not the 5 main system categories
    const coolingSys = systems.find(s => s.id === 'sys1' || s.name.toLowerCase().includes('cooling'));
    const compAirSys = systems.find(s => s.id === 'sys2' || s.name.toLowerCase().includes('compressed') || s.name.toLowerCase().includes('air'));
    const boilerSys = systems.find(s => s.id === 'sys3' || s.name.toLowerCase().includes('boiler'));
    const steamSys = systems.find(s => s.id === 'sys4' || s.name.toLowerCase().includes('steam'));
    const hvacSys = systems.find(s => s.id === 'sys5' || s.name.toLowerCase().includes('hvac'));

    const customSystems = systems.filter(s => 
      s.id !== coolingSys?.id &&
      s.id !== compAirSys?.id &&
      s.id !== boilerSys?.id &&
      s.id !== steamSys?.id &&
      s.id !== hvacSys?.id
    );

    return (
      <div className="space-y-6">
        
        {/* Systems Header title pill matching mockup */}
        <div className="flex items-center">
          <div className="flex items-center gap-2 px-4 py-1.5 bg-white rounded-full border border-slate-200 shadow-xs text-slate-800 text-xs font-black">
            <Layers className="h-4 w-4 text-slate-500" />
            <span>Systems</span>
          </div>
        </div>

        {/* Unified grid layout for all systems and overall utility performance */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          
          {/* Card 1: Cooling System */}
          {coolingSys && (
            <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition duration-300">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-black text-slate-800">{coolingSys?.name || 'Cooling System'}</h3>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {/* Selector */}
                    <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                      {['today', 'yesterday', 'week', 'month'].map(p => (
                        <button
                          key={p}
                          onClick={() => setCoolingPeriod(p as any)}
                          className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase transition ${
                            coolingPeriod === p ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                          }`}
                        >
                          {p === 'yesterday' ? 'Yest.' : p}
                        </button>
                      ))}
                    </div>

                    <div className="h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                      <Wind className="h-4 w-4" />
                    </div>
                  </div>
                </div>

                {/* Status Boxes */}
                <div className="grid grid-cols-3 gap-2 mt-4">
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-2 text-left">
                    <span className="text-[8px] font-bold text-slate-400 uppercase block">Current Load</span>
                    <span className="text-sm font-black text-slate-700 block mt-0.5">{coolingStats.loadPct}%</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-2 text-left">
                    <span className="text-[8px] font-bold text-slate-400 uppercase block">Current Load</span>
                    <span className="text-sm font-black text-slate-700 block mt-0.5">{coolingStats.loadMw}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-2 text-left">
                    <span className="text-[8px] font-bold text-slate-400 uppercase block">Current Load</span>
                    <span className="text-sm font-black text-slate-700 block mt-0.5">{coolingStats.tempVal}c</span>
                  </div>
                </div>

                <div className="mt-4">
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Chiller Load Trend (%)</p>
                </div>

                {/* Bar Chart with Y-axis */}
                <div className="h-28 w-full mt-4">
                  <svg className="w-full h-full overflow-visible" viewBox="-20 -10 220 65" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="coolingBarGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0ea5e9" />
                        <stop offset="100%" stopColor="#38bdf8" />
                      </linearGradient>
                      <linearGradient id="coolingAnomalyBarGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f43f5e" />
                        <stop offset="100%" stopColor="#fda4af" />
                      </linearGradient>
                    </defs>

                    {/* Y Axis & Grids */}
                    <line x1="-5" y1="8" x2="190" y2="8" stroke="#f8fafc" strokeWidth="0.8" />
                    <text x="-18" y="10" fill="#94a3b8" fontSize="4.5" fontWeight="bold">2000</text>
                    
                    <line x1="-5" y1="19" x2="190" y2="19" stroke="#f8fafc" strokeWidth="0.8" />
                    <text x="-18" y="21" fill="#94a3b8" fontSize="4.5" fontWeight="bold">1500</text>
                    
                    <line x1="-5" y1="30" x2="190" y2="30" stroke="#f8fafc" strokeWidth="0.8" />
                    <text x="-18" y="32" fill="#94a3b8" fontSize="4.5" fontWeight="bold">1000</text>
                    
                    <line x1="-5" y1="41" x2="190" y2="41" stroke="#f8fafc" strokeWidth="0.8" />
                    <text x="-18" y="43" fill="#94a3b8" fontSize="4.5" fontWeight="bold">500</text>
                    
                    <line x1="-5" y1="52" x2="190" y2="52" stroke="#e2e8f0" strokeWidth="0.8" />
                    <text x="-18" y="54" fill="#94a3b8" fontSize="4.5" fontWeight="bold">0</text>

                    {/* Bars */}
                    {(() => {
                      const len = coolingData.labels.length;
                      const w = len === 12 ? 8 : len === 7 ? 14 : 9;
                      const gap = len === 12 ? 6 : len === 7 ? 12 : 6;
                      const startOffset = len === 12 ? 8 : len === 7 ? 16 : 8;

                      return coolingData.values.map((val, idx) => {
                        const x = idx * (w + gap) + startOffset;
                        const height = (val / coolingData.scaleMax) * 44;
                        const y = 52 - height;
                        const isAnomaly = coolingData.hasAnomaly && idx === 7;
                        const barFill = isAnomaly ? 'url(#coolingAnomalyBarGrad)' : 'url(#coolingBarGrad)';

                        return (
                          <g key={idx}>
                            <rect x={x} y={y} width={w} height={height} rx="1" fill={barFill} />
                            <text x={x + w/2} y="58" fill="#94a3b8" fontSize="4.5" fontWeight="bold" textAnchor="middle">
                              {coolingData.labels[idx]}
                            </text>
                          </g>
                        );
                      });
                    })()}
                  </svg>
                </div>
              </div>

              <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold border-t border-slate-50 pt-3 mt-4">
                <span>Month Usage</span>
                <span className="text-slate-700 font-black">{coolingStats.monthUsage}</span>
              </div>
            </div>
          )}

          {/* Card 2: Compressed Air */}
          {compAirSys && (
            <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition duration-300">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-black text-slate-800">{compAirSys?.name || 'Compressed Air'}</h3>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {/* Selector */}
                    <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                      {['today', 'yesterday', 'week', 'month'].map(p => (
                        <button
                          key={p}
                          onClick={() => setCompAirPeriod(p as any)}
                          className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase transition ${
                            compAirPeriod === p ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                          }`}
                        >
                          {p === 'yesterday' ? 'Yest.' : p}
                        </button>
                      ))}
                    </div>

                    <div className="h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                      <Wind className="h-4 w-4" />
                    </div>
                  </div>
                </div>

                {/* Status Boxes */}
                <div className="grid grid-cols-3 gap-2 mt-4">
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-2 text-left">
                    <span className="text-[8px] font-bold text-slate-400 uppercase block">Air Pressure</span>
                    <span className="text-sm font-black text-slate-700 block mt-0.5">{compAirStats.pressure}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-2 text-left">
                    <span className="text-[8px] font-bold text-slate-400 uppercase block">Flow Rate</span>
                    <span className="text-sm font-black text-slate-700 block mt-0.5">{compAirStats.flowRate}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-2 text-left">
                    <span className="text-[8px] font-bold text-slate-400 uppercase block">Efficiency</span>
                    <span className="text-sm font-black text-slate-700 block mt-0.5">{compAirStats.efficiency}</span>
                  </div>
                </div>

                <div className="grid grid-cols-[1fr_110px] gap-2 mt-4">
                  {/* Left curve chart */}
                  <div>
                    <p className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider mb-2">Pressure Variation ({compAirPeriod})</p>
                    
                    <div className="h-20 w-full mt-2">
                      <svg className="w-full h-full overflow-visible" viewBox="-15 -10 135 60" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="compAirAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.2" />
                            <stop offset="100%" stopColor="#22d3ee" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>

                        {/* Grid lines */}
                        <line x1="-5" y1="8" x2="120" y2="8" stroke="#f8fafc" strokeWidth="0.8" />
                        <line x1="-5" y1="19" x2="120" y2="19" stroke="#f8fafc" strokeWidth="0.8" />
                        <line x1="-5" y1="30" x2="120" y2="30" stroke="#f8fafc" strokeWidth="0.8" />
                        <line x1="-5" y1="41" x2="120" y2="41" stroke="#e2e8f0" strokeWidth="0.8" />
                        
                        <text x="-12" y="10" fill="#94a3b8" fontSize="4.5" fontWeight="bold">10</text>
                        <text x="-12" y="21" fill="#94a3b8" fontSize="4.5" fontWeight="bold">7.5</text>
                        <text x="-12" y="32" fill="#94a3b8" fontSize="4.5" fontWeight="bold">5</text>
                        <text x="-12" y="43" fill="#94a3b8" fontSize="4.5" fontWeight="bold">2.5</text>

                        {/* Path */}
                        <path
                          d={compAirLine.pathArea}
                          fill="url(#compAirAreaGrad)"
                        />
                        <path
                          d={compAirLine.pathLine}
                          fill="none"
                          stroke="#06b6d4"
                          strokeWidth="1.5"
                        />

                        {/* Dots */}
                        {compAirLine.points.map((p, idx) => (
                          <circle key={idx} cx={p.x} cy={p.y} r="1.8" fill="#06b6d4" stroke="white" strokeWidth="0.8" />
                        ))}

                        {/* Labels */}
                        {compAirChartData.labels.map((val, idx) => {
                          const gap = 120 / (compAirChartData.labels.length - 1 || 1);
                          const x = idx * gap;
                          return (
                            <text key={idx} x={x} y="48" fill="#94a3b8" fontSize="4.5" fontWeight="bold" textAnchor="middle">
                              {val}
                            </text>
                          );
                        })}
                      </svg>
                    </div>
                  </div>

                  {/* Right stats vertical panel */}
                  <div className="flex flex-col justify-center gap-2 text-[10px] text-slate-500 font-bold border-l border-slate-100 pl-3">
                    <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                      <span className="text-[7.5px] font-black text-slate-400 block uppercase">Compressor</span>
                      <span className={`${compAirStats.isOnline ? 'text-emerald-500' : 'text-slate-400'} font-extrabold flex items-center gap-1 mt-0.5`}>
                        ● {compAirStats.isOnline ? 'Online' : 'Offline'}
                      </span>
                    </div>
                    <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                      <span className="text-[7.5px] font-black text-slate-400 block uppercase">Specific Energy</span>
                      <span className="text-slate-700 font-black block mt-0.5">0.23 kWh/Nm3</span>
                    </div>
                    <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                      <span className="text-[7.5px] font-black text-slate-400 block uppercase">Total Runtime</span>
                      <span className="text-slate-700 font-black block mt-0.5">18.2 h</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Slider Dot bottom center pagination indicator */}
              <div className="flex justify-center items-center gap-1.5 border-t border-slate-50 pt-3 mt-4">
                <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                <span className="h-1.5 w-1.5 rounded-full bg-slate-200" />
              </div>
            </div>
          )}

          {/* Card 3: Boiler Health Score */}
          {boilerSys && (
            <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition duration-300">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-800">{boilerSys?.name || 'Boiler Health Score'}</h3>
                  <div className="h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                    <Wind className="h-4 w-4" />
                  </div>
                </div>

                {/* Sub-header row */}
                <div className="flex items-center justify-between mt-3 text-xs font-bold text-slate-600">
                  <span>Health Score</span>
                  <span className="px-2 py-0.5 border border-slate-200 bg-white rounded-md text-[9px] font-bold text-slate-500 cursor-pointer">
                    last 30 days ▼
                  </span>
                </div>

                {/* Status Boxes */}
                <div className="grid grid-cols-3 gap-2 mt-3">
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-2 text-left">
                    <span className="text-[8px] font-bold text-slate-400 uppercase block">Fuel</span>
                    <span className="text-xs font-black text-slate-700 block mt-0.5">{boilerStats.fuelVal}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-2 text-left">
                    <span className="text-[8px] font-bold text-slate-400 uppercase block">Downtime</span>
                    <span className="text-xs font-black text-slate-700 block mt-0.5">{boilerStats.downtime}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-2 text-left">
                    <span className="text-[8px] font-bold text-slate-400 uppercase block">Cost</span>
                    <span className="text-xs font-black text-slate-700 block mt-0.5">{boilerStats.cost}</span>
                  </div>
                </div>

                {/* Radial Dial speedometer */}
                <div className="flex items-center justify-center mt-4 relative">
                  <div className="relative h-28 w-28">
                    <svg className="w-full h-full transform -rotate-180" viewBox="0 0 36 36">
                      <defs>
                        <linearGradient id="boilerGaugeGrad" x1="0" y1="0" x2="1" y2="0">
                          <stop offset="0%" stopColor="#ef4444" />
                          <stop offset="50%" stopColor="#f59e0b" />
                          <stop offset="100%" stopColor="#10b981" />
                        </linearGradient>
                      </defs>

                      {/* Background Arch */}
                      <path
                        className="text-slate-100"
                        stroke="currentColor"
                        strokeWidth="3.5"
                        strokeDasharray="50 100"
                        strokeLinecap="round"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831"
                      />
                      
                      {/* Color Gradient Arc */}
                      <path
                        stroke="url(#boilerGaugeGrad)"
                        strokeWidth="3.8"
                        strokeDasharray="50 100"
                        strokeLinecap="round"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831"
                      />

                      {/* Dynamic Needle */}
                      <line
                        x1="18"
                        y1="18"
                        x2="30"
                        y2="18"
                        stroke="#1e293b"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                        transform={`rotate(${-180 + (boilerStats.health * 1.8)} 18 18)`}
                        className="transition-transform duration-500 ease-out"
                      />
                      {/* Center Cap */}
                      <circle cx="18" cy="18" r="2" fill="#1e293b" />
                    </svg>

                    {/* Dial text pill */}
                    <div className="absolute inset-x-0 bottom-1 flex flex-col items-center">
                      <span className="px-2.5 py-0.5 bg-white border border-slate-100 rounded-full text-[9px] font-black text-slate-700 shadow-xs uppercase">
                        Good {boilerStats.health}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold border-t border-slate-50 pt-3 mt-4">
                <span>Combustion Safety Check</span>
                <span className="text-emerald-500 font-black">Passed</span>
              </div>
            </div>
          )}

          {/* Card 4: Steam System */}
          {steamSys && (
            <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition duration-300">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-black text-slate-800">{steamSys?.name || 'Steam System'}</h3>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase text-amber-500 bg-amber-50 px-2.5 py-1 rounded-md">Online</span>
                    <div className="h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                      <Wind className="h-4 w-4" />
                    </div>
                  </div>
                </div>

                {/* Status Boxes */}
                <div className="grid grid-cols-3 gap-2 mt-4">
                  <div className="bg-orange-50/50 border border-orange-100 rounded-xl p-2 text-left">
                    <span className="text-[8px] font-bold text-orange-400 uppercase block">Steam Generated</span>
                    <span className="text-sm font-black text-orange-500 block mt-0.5">{steamStats.generated}</span>
                  </div>
                  <div className="bg-orange-50/50 border border-orange-100 rounded-xl p-2 text-left">
                    <span className="text-[8px] font-bold text-orange-400 uppercase block">Boiler Efficiency</span>
                    <span className="text-sm font-black text-orange-500 block mt-0.5">{steamStats.efficiency}</span>
                  </div>
                  <div className="bg-orange-50/50 border border-orange-100 rounded-xl p-2 text-left">
                    <span className="text-[8px] font-bold text-orange-400 uppercase block">Steam Pressure</span>
                    <span className="text-sm font-black text-orange-500 block mt-0.5">{steamStats.pressure}</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Steam Output (Today)</p>
                  <button
                    onClick={() => setSteamPeriod(steamPeriod === 'today' ? 'yesterday' : 'today')}
                    className="px-2.5 py-0.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 transition rounded-md text-[8px] font-extrabold text-slate-500 uppercase"
                  >
                    {steamPeriod === 'today' ? 'Today' : 'Yesterday'}
                  </button>
                </div>

                {/* Orange Bar Chart */}
                <div className="h-28 w-full mt-4">
                  <svg className="w-full h-full overflow-visible" viewBox="-20 -10 220 65" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="steamBarGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f97316" />
                        <stop offset="100%" stopColor="#fbbf24" />
                      </linearGradient>
                      <linearGradient id="steamAnomalyBarGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ef4444" />
                        <stop offset="100%" stopColor="#fca5a5" />
                      </linearGradient>
                    </defs>

                    {/* Y Axis & Grids */}
                    <line x1="-5" y1="8" x2="190" y2="8" stroke="#f8fafc" strokeWidth="0.8" />
                    <text x="-18" y="10" fill="#94a3b8" fontSize="4.5" fontWeight="bold">2000</text>
                    
                    <line x1="-5" y1="19" x2="190" y2="19" stroke="#f8fafc" strokeWidth="0.8" />
                    <text x="-18" y="21" fill="#94a3b8" fontSize="4.5" fontWeight="bold">1500</text>
                    
                    <line x1="-5" y1="30" x2="190" y2="30" stroke="#f8fafc" strokeWidth="0.8" />
                    <text x="-18" y="32" fill="#94a3b8" fontSize="4.5" fontWeight="bold">1000</text>
                    
                    <line x1="-5" y1="41" x2="190" y2="41" stroke="#f8fafc" strokeWidth="0.8" />
                    <text x="-18" y="43" fill="#94a3b8" fontSize="4.5" fontWeight="bold">500</text>
                    
                    <line x1="-5" y1="52" x2="190" y2="52" stroke="#e2e8f0" strokeWidth="0.8" />
                    <text x="-18" y="54" fill="#94a3b8" fontSize="4.5" fontWeight="bold">0</text>

                    {/* Bars */}
                    {steamData.values.map((val, idx) => {
                      const w = 8;
                      const gap = 6;
                      const startOffset = 8;
                      const x = idx * (w + gap) + startOffset;
                      const height = (val / steamData.scaleMax) * 44;
                      const y = 52 - height;
                      const isAnomaly = steamData.hasAnomaly && idx === 7;
                      const barFill = isAnomaly ? 'url(#steamAnomalyBarGrad)' : 'url(#steamBarGrad)';

                      return (
                        <g key={idx}>
                          <rect x={x} y={y} width={w} height={height} rx="1" fill={barFill} />
                          <text x={x + w/2} y="58" fill="#94a3b8" fontSize="4.5" fontWeight="bold" textAnchor="middle">
                            {steamData.labels[idx]}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>

              {/* Footer row details */}
              <div className="flex justify-between items-center text-[10px] text-orange-400 font-bold border-t border-slate-50 pt-3 mt-4">
                <span>Blowdown rate: <strong className="text-orange-500 font-black">{steamStats.blowdown}</strong></span>
                <span>Fuel Consumption: <strong className="text-orange-500 font-black">{steamStats.fuelCons}</strong></span>
              </div>
            </div>
          )}

          {/* Card 5: HVAC Systems */}
          {hvacSys && (
            <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition duration-300">
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-black text-slate-800">{hvacSys?.name || 'HVAC Systems'}</h3>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    {/* Selector */}
                    <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
                      {['today', 'yesterday', 'week'].map(p => (
                        <button
                          key={p}
                          onClick={() => setHvacPeriod(p as any)}
                          className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase transition ${
                            hvacPeriod === p ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                          }`}
                        >
                          {p === 'yesterday' ? 'Yest.' : p}
                        </button>
                      ))}
                    </div>

                    <div className="h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                      <Wind className="h-4 w-4" />
                    </div>
                  </div>
                </div>

                {/* Status Boxes */}
                <div className="grid grid-cols-3 gap-2 mt-4">
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-2 text-left">
                    <span className="text-[8px] font-bold text-slate-400 uppercase block">Avg.Zone Temp</span>
                    <span className="text-sm font-black text-slate-700 block mt-0.5">{hvacStats.temp}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-2 text-left">
                    <span className="text-[8px] font-bold text-slate-400 uppercase block">Avg.RH</span>
                    <span className="text-sm font-black text-slate-700 block mt-0.5">{hvacStats.rh}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-100 rounded-xl p-2 text-left">
                    <span className="text-[8px] font-bold text-slate-400 uppercase block">IAQ</span>
                    <span className={`text-xs font-black ${hvacStats.iaqColor} flex items-center justify-start gap-1 mt-1 block`}>{hvacStats.iaqText}</span>
                  </div>
                </div>

                <div className="grid grid-cols-[1fr_100px] gap-2 mt-4">
                  {/* Left curve chart */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">HVAC Load Trend (%)</span>
                      <span className="text-[8px] font-extrabold text-slate-400 block bg-slate-50 px-1 rounded border border-slate-150">68%</span>
                    </div>
                    
                    <div className="h-20 w-full mt-2">
                      <svg className="w-full h-full overflow-visible" viewBox="-15 -10 135 60" preserveAspectRatio="none">
                        <defs>
                          <linearGradient id="hvacAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.2" />
                            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>

                        {/* Grid lines */}
                        <line x1="-5" y1="8" x2="120" y2="8" stroke="#f8fafc" strokeWidth="0.8" />
                        <line x1="-5" y1="19" x2="120" y2="19" stroke="#f8fafc" strokeWidth="0.8" />
                        <line x1="-5" y1="30" x2="120" y2="30" stroke="#f8fafc" strokeWidth="0.8" />
                        <line x1="-5" y1="41" x2="120" y2="41" stroke="#e2e8f0" strokeWidth="0.8" />
                        
                        <text x="-12" y="10" fill="#94a3b8" fontSize="4.5" fontWeight="bold">10</text>
                        <text x="-12" y="21" fill="#94a3b8" fontSize="4.5" fontWeight="bold">7.5</text>
                        <text x="-12" y="32" fill="#94a3b8" fontSize="4.5" fontWeight="bold">5</text>
                        <text x="-12" y="43" fill="#94a3b8" fontSize="4.5" fontWeight="bold">2.5</text>

                        {/* Path */}
                        <path
                          d={hvacLine.pathArea}
                          fill="url(#hvacAreaGrad)"
                        />
                        <path
                          d={hvacLine.pathLine}
                          fill="none"
                          stroke="#3b82f6"
                          strokeWidth="1.5"
                        />

                        {/* Dots */}
                        {hvacLine.points.map((p, idx) => (
                          <circle key={idx} cx={p.x} cy={p.y} r="1.8" fill="#3b82f6" stroke="white" strokeWidth="0.8" />
                        ))}

                        {/* Labels */}
                        {hvacChartData.labels.map((val, idx) => {
                          const gap = 120 / (hvacChartData.labels.length - 1 || 1);
                          const x = idx * gap;
                          return (
                            <text key={idx} x={x} y="48" fill="#94a3b8" fontSize="4.5" fontWeight="bold" textAnchor="middle">
                              {val}
                            </text>
                          );
                        })}
                      </svg>
                    </div>
                  </div>

                  {/* Right stats vertical panel */}
                  <div className="flex flex-col justify-center gap-2 text-[10px] text-slate-500 font-bold border-l border-slate-100 pl-3">
                    <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                      <span className="text-[7.5px] font-black text-slate-400 block uppercase">AHU Status</span>
                      <span className="text-emerald-500 font-extrabold block mt-0.5">{hvacStats.runningAhus}/14 Running</span>
                    </div>
                    <div className="bg-slate-50 p-1.5 rounded-lg border border-slate-100">
                      <span className="text-[7.5px] font-black text-slate-400 block uppercase">Energy Used</span>
                      <span className="text-blue-500 font-black block mt-0.5">{hvacStats.energyUsed}</span>
                    </div>
                    <div className="bg-slate-50 p-1 rounded-lg border border-slate-100 flex items-center justify-between">
                      <div>
                        <span className="text-[7.5px] font-black text-slate-400 block uppercase">Filter</span>
                        <span className="text-emerald-500 font-black mt-0.5">{hvacStats.filterPct}%</span>
                      </div>
                      {/* Tiny circle indicator */}
                      <svg className="w-4 h-4 shrink-0 transform -rotate-90" viewBox="0 0 20 20">
                        <circle cx="10" cy="10" r="7" stroke="#e2e8f0" strokeWidth="2.5" fill="none" />
                        <circle cx="10" cy="10" r="7" stroke="#10b981" strokeWidth="2.5" fill="none" strokeDasharray={`${(hvacStats.filterPct / 100) * 44} 44`} strokeLinecap="round" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold border-t border-slate-50 pt-3 mt-4">
                <span>Zone Count</span>
                <span className="text-slate-700 font-black">24 Active zones</span>
              </div>
            </div>
          )}

          {/* Custom configured generic systems fallbacks */}
          {customSystems.map(sys => {
            const IconComponent = sys.icon || Layers;
            const sysEqs = equipment.filter(eq => eq.systemId === sys.id);
            const sysSensors = sensors.filter(s => sysEqs.some(eq => eq.id === s.equipmentId));
            
            // Calculate simulated stats
            const activeEqCount = sysEqs.length;
            const totalSensors = sysSensors.length;
            const randLoad = Math.round(55 + Math.sin(sys.name.length + tick * 0.1) * 15);
            const runtime = (48.5 + (sys.name.length % 10) * 12 + tick * 0.005).toFixed(1);

            return (
              <div key={sys.id} className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition duration-300">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <h3 className="text-sm font-black text-slate-800">{sys.name}</h3>
                    </div>
                    <div className="h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                      <IconComponent className="h-4 w-4" />
                    </div>
                  </div>

                  {/* Status details */}
                  <div className="grid grid-cols-2 gap-2 mt-4">
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5">
                      <span className="text-[8px] font-bold text-slate-400 uppercase block">Equipment</span>
                      <span className="text-xs font-black text-slate-700 block mt-0.5">{activeEqCount} Active</span>
                    </div>
                    <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5">
                      <span className="text-[8px] font-bold text-slate-400 uppercase block">Sensors</span>
                      <span className="text-xs font-black text-slate-700 block mt-0.5">{totalSensors} Linked</span>
                    </div>
                  </div>

                  <div className="space-y-2.5 mt-4">
                    <div>
                      <div className="flex justify-between text-[10px] font-bold text-slate-600 mb-0.5">
                        <span>System Load</span>
                        <span>{randLoad}%</span>
                      </div>
                      <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-gradient-to-r from-blue-400 to-indigo-400 rounded-full" style={{ width: `${randLoad}%` }} />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold border-t border-slate-50 pt-3 mt-4">
                  <span>Runtime</span>
                  <span className="text-slate-700 font-black">{runtime} h</span>
                </div>
              </div>
            );
          })}

          {/* Card 6: Utility Performance */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between hover:shadow-md transition duration-300">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-800">{systems.find(s => s.name.toLowerCase().includes('utility'))?.name || 'Utility Performance'}</h3>
                <div className="h-7 w-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500">
                  <Zap className="h-4 w-4" />
                </div>
              </div>

              {/* Selector */}
              <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 self-start mt-3">
                {['today', 'yesterday', 'this week'].map(p => (
                  <button
                    key={p}
                    onClick={() => setUtilityPeriod(p === 'this week' ? 'week' : (p as any))}
                    className={`px-2 py-0.5 rounded text-[8px] font-black uppercase transition ${
                      utilityPeriod === (p === 'this week' ? 'week' : p) ? 'bg-white text-slate-700 shadow-xs' : 'text-slate-400'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              {/* Progress bars stack */}
              <div className="space-y-2.5 mt-4">
                <div>
                  <div className="flex justify-between text-[10px] font-bold text-slate-600 mb-0.5">
                    <span>WATER</span>
                    <span>{utilityData.water}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-400 to-indigo-400 rounded-full" style={{ width: `${utilityData.water}%` }} />
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between text-[10px] font-bold text-slate-600 mb-0.5">
                    <span>COMPRESSED AIR</span>
                    <span>{utilityData.compAir}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-cyan-400 to-teal-400 rounded-full" style={{ width: `${utilityData.compAir}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[10px] font-bold text-slate-600 mb-0.5">
                    <span>STEAM</span>
                    <span>{utilityData.steam}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-amber-400 to-orange-400 rounded-full" style={{ width: `${utilityData.steam}%` }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[10px] font-bold text-slate-600 mb-0.5">
                    <span>COOLING</span>
                    <span>{utilityData.cooling}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-blue-400 to-cyan-400 rounded-full" style={{ width: `${utilityData.cooling}%` }} />
                  </div>
                </div>
              </div>
            </div>

            {/* Droplet and overall Delivery Index value */}
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 mt-4 border-t border-slate-50 pt-3">
              <span className="flex items-center gap-1.5">
                <Droplets className="h-5 w-5 text-blue-500" /> Utility Delivery Index
              </span>
              <span className="text-emerald-500 font-extrabold text-2xl flex items-center gap-1">
                {deliveryIndex}%
              </span>
            </div>
          </div>

        </div>

      </div>
    );
  }

  // ════════════ TAB 5: EQUIPMENTS LIST AND HEALTH TRENDS ════════════
  function renderEquipmentsWidgets() {
    // We render actual configured equipment list or standard fallback
    const equipmentItems = equipment.length > 0 ? equipment : [
      { id: 'eq1', name: 'Chiller CH-03', systemId: 'sys1', icon: Wind, colorClass: 'bg-slate-600' },
      { id: 'eq2', name: 'Boiler BLR-01', systemId: 'sys1', icon: Zap, colorClass: 'bg-slate-600' },
      { id: 'eq3', name: 'Cooling Plant', systemId: 'sys1', icon: Wind, colorClass: 'bg-slate-600' },
      { id: 'eq4', name: 'Cooling Tower', systemId: 'sys1', icon: Cloud, colorClass: 'bg-slate-600' },
    ];

    return (
      <div className="space-y-6">
        
        {/* Overall Equipment Health and Quick Statistics */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
          
          {/* Equipment Health trends */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-6 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-black text-slate-800">Overall Equipment Health</h3>
                <p className="text-xs text-slate-400 mt-0.5">Live index score of physical assets calculated from vibrations and thermography.</p>
              </div>
              <span className="text-[10px] font-black uppercase text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-md">Good Status</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[160px_1fr] gap-6 my-4">
              {/* Left health ratings ring */}
              <div className="flex flex-col justify-center gap-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-600 p-2 bg-slate-50 border border-slate-100 rounded-xl">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                    <span>Normal (90-100%)</span>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                </div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-600 p-2 bg-slate-50 border border-slate-100 rounded-xl">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    <span>Medium Risk (60-70%)</span>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                </div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-600 p-2 bg-slate-50 border border-slate-100 rounded-xl">
                  <div className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-red-500" />
                    <span>High Risk (0-40%)</span>
                  </div>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                </div>
              </div>

              {/* Health trend graph */}
              <div className="h-36 w-full relative">
                <svg className="w-full h-full" viewBox="0 0 200 50" preserveAspectRatio="none">
                  {/* Fill area */}
                  <path
                    d="M0,35 C20,38 40,32 60,28 C80,30 100,12 120,10 C140,8 160,5 180,6 L200,4 L200,50 L0,50 Z"
                    fill="url(#healthAreaGrad)"
                  />
                  {/* Stroke path */}
                  <path
                    d="M0,35 C20,38 40,32 60,28 C80,30 100,12 120,10 C140,8 160,5 180,6 L200,4"
                    stroke="#10b981"
                    strokeWidth="2"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <circle cx="200" cy="4" r="2.5" fill="#10b981" />
                  
                  {/* Gradients */}
                  <defs>
                    <linearGradient id="healthAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#86efac" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#86efac" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-400 font-bold border-t border-slate-50 pt-3 mt-4">
              <span>Overall Average Health</span>
              <span>Today: <strong className="text-slate-700">92% Optimal</strong></span>
            </div>
          </div>

          {/* Quick status list */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-6 shadow-sm flex flex-col justify-between">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-wider mb-4">Equipment Summary</h4>
            
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-emerald-50/50 border border-emerald-100 rounded-xl">
                <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-xs">
                  <PlayCircle className="h-4.5 w-4.5 text-emerald-600" />
                  <span>Running Systems</span>
                </div>
                <span className="text-sm font-black text-emerald-700">121</span>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-red-50/50 border border-red-100 rounded-xl">
                <div className="flex items-center gap-2 text-red-800 font-extrabold text-xs">
                  <AlertCircle className="h-4.5 w-4.5 text-red-600 animate-pulse" />
                  <span>Active Alerts</span>
                </div>
                <span className="text-sm font-black text-red-700">12</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-xl">
                <div className="flex items-center gap-2 text-slate-800 font-extrabold text-xs">
                  <Settings className="h-4.5 w-4.5 text-slate-600" />
                  <span>Maintenance Due</span>
                </div>
                <span className="text-sm font-black text-slate-700">08</span>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Grid of Physical Equipment Items */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {equipmentItems.map((eq, idx) => {
            // Check specific mockups details
            const isBoiler = eq.name.toLowerCase().includes('boiler');
            const isChiller = eq.name.toLowerCase().includes('chiller');
            const isTower = eq.name.toLowerCase().includes('tower');
            const isPlant = eq.name.toLowerCase().includes('plant');
            
            const systemName = systems.find(s => s.id === eq.systemId)?.name || 'Cooling Utility';
            const location = 'Building A Block, GF';
            
            return (
              <div key={eq.id} className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="text-base font-black text-slate-800">{eq.name}</h3>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                      System: <span className="text-blue-600">{systemName}</span> • Code: <span className="text-slate-600 font-bold">{eq.id}</span>
                    </p>
                  </div>
                  
                  <span className={`text-[9px] font-black uppercase px-2.5 py-0.5 rounded ${
                    isChiller || isBoiler ? 'bg-red-50 text-red-500 border border-red-100 animate-pulse' : 'bg-emerald-50 text-emerald-500 border border-emerald-100'
                  }`}>
                    {isChiller || isBoiler ? 'High Critical' : 'Normal'}
                  </span>
                </div>

                {/* Internal equipment detailed specs */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50 rounded-xl p-3 border border-slate-100 my-4 text-xs font-semibold text-slate-600">
                  <div>
                    <span className="text-[8px] text-slate-400 font-bold uppercase block">Location</span>
                    <span className="truncate block mt-0.5">{location}</span>
                  </div>
                  <div>
                    <span className="text-[8px] text-slate-400 font-bold uppercase block">Run Hours</span>
                    <span className="block mt-0.5">12 hrs</span>
                  </div>
                  <div>
                    <span className="text-[8px] text-slate-400 font-bold uppercase block">Equipment status</span>
                    <span className="text-emerald-500 block font-extrabold mt-0.5">Online</span>
                  </div>
                </div>

                {/* Lower Health Indicator Bar & custom telemetry */}
                <div className="flex items-center justify-between gap-6 pt-3 border-t border-slate-50">
                  <div className="flex items-center gap-3">
                    <div className="relative h-10 w-10 shrink-0">
                      <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                        <circle cx="18" cy="18" r="16" fill="none" stroke="#f1f5f9" strokeWidth="3.5" />
                        <circle cx="18" cy="18" r="16" fill="none" stroke="#f97316" strokeWidth="4" strokeDasharray="85 100" strokeLinecap="round" />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center font-black text-slate-700 text-[10px]">85%</div>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Asset Health</p>
                      <p className="text-xs font-black text-slate-600">Good Status</p>
                    </div>
                  </div>

                  <div className="text-right text-[10px] text-slate-400 font-bold">
                    {isBoiler && (
                      <div>
                        <p>Steam: <strong className="text-slate-700 font-black">12.5 TPH</strong></p>
                        <p className="mt-0.5">Pressure: <strong className="text-slate-700 font-black">11 Bar</strong></p>
                      </div>
                    )}
                    {isChiller && (
                      <div>
                        <p>Load: <strong className="text-slate-700 font-black">78%</strong></p>
                        <p className="mt-0.5">Power: <strong className="text-slate-700 font-black">450 kW</strong></p>
                      </div>
                    )}
                    {!isBoiler && !isChiller && (
                      <div>
                        <p>Connected sensors: <strong className="text-blue-500 font-black">2 Active</strong></p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

      </div>
    );
  }

  function renderAlertsWidgets() {
    // Generate custom dynamic notifications based on client systems, equipment, and sensors
    const activeAlertItems = (() => {
      const items: Array<{
        id: string;
        severity: 'critical' | 'warning';
        timestamp: string;
        message: string;
        systemName: string;
        equipmentName: string;
        sensorName: string;
      }> = [];

      sensors.forEach((sensor, idx) => {
        const eq = equipment.find(e => e.id === sensor.equipmentId);
        if (!eq) return;

        const sys = systems.find(s => s.id === eq.systemId);
        const systemName = sys ? sys.name : 'Cooling Utility';

        const isCritical = (idx % 3 === 0);
        const isWarning = (idx % 3 === 1);

        if (isCritical) {
          items.push({
            id: `alt-${sensor.id}`,
            severity: 'critical',
            timestamp: '10:42 AM',
            message: `Value limit exceeded on ${sensor.name}`,
            systemName: systemName,
            equipmentName: eq.name,
            sensorName: sensor.name,
          });
        } else if (isWarning) {
          items.push({
            id: `alt-${sensor.id}`,
            severity: 'warning',
            timestamp: '10:20 AM',
            message: `High operating parameter warning on ${sensor.name}`,
            systemName: systemName,
            equipmentName: eq.name,
            sensorName: sensor.name,
          });
        }
      });

      if (items.length === 0) {
        items.push(
          {
            id: 'alt-fallback-1',
            severity: 'critical',
            timestamp: '10:42 AM',
            message: 'Temperature limit exceeded (>78°C)',
            systemName: 'System-01',
            equipmentName: 'Equipment-01',
            sensorName: 'Sensor-01',
          },
          {
            id: 'alt-fallback-2',
            severity: 'warning',
            timestamp: '10:15 AM',
            message: 'High vibration variance detected',
            systemName: 'System-02',
            equipmentName: 'Equipment-02',
            sensorName: 'Sensor-02',
          }
        );
      }
      return items;
    })();

    // Dynamic data configuration for Alarm Trend based on selected time grain
    const alertDataByGrain = {
      '1h': {
        labels: ['10:00 AM', '10:10 AM', '10:20 AM', '10:30 AM', '10:40 AM', '10:50 AM', 'Now'],
        normal: [32, 28, 35, 30, 42, 38, 40],
        warning: [18, 22, 15, 20, 14, 18, 16],
        critical: [10, 12, 8, 15, 6, 10, 9]
      },
      '6h': {
        labels: ['05:00 AM', '06:00 AM', '07:00 AM', '08:00 AM', '09:00 AM', '10:00 AM', 'Now'],
        normal: [15, 12, 22, 16, 30, 23, 28],
        warning: [23, 20, 26, 20, 28, 25, 25],
        critical: [22, 26, 18, 22, 16, 30, 15]
      },
      '12h': {
        labels: ['11:00 PM', '01:00 AM', '03:00 AM', '05:00 AM', '07:00 AM', '09:00 AM', 'Now'],
        normal: [20, 25, 18, 28, 22, 30, 26],
        warning: [15, 18, 22, 14, 25, 18, 20],
        critical: [25, 20, 15, 30, 18, 22, 18]
      },
      '24h': {
        labels: ['12:00 AM', '04:00 AM', '08:00 AM', '12:00 PM', '04:00 PM', '08:00 PM', 'Now'],
        normal: [28, 22, 30, 25, 32, 28, 30],
        warning: [20, 25, 18, 30, 22, 24, 20],
        critical: [15, 18, 25, 20, 16, 18, 15]
      }
    };

    const currentData = alertDataByGrain[alarmTimeGrain] || alertDataByGrain['6h'];
    const xCoords = [10, 90, 170, 250, 330, 410, 490];

    // Compute Y positions for stacked charts
    const yNormal = xCoords.map((_, idx) => 110 - currentData.normal[idx]);
    const yWarning = xCoords.map((_, idx) => 110 - (currentData.normal[idx] + currentData.warning[idx]));
    const yCritical = xCoords.map((_, idx) => 110 - (currentData.normal[idx] + currentData.warning[idx] + currentData.critical[idx]));

    // Construct SVG path area strings
    const normalArea = `M 0,110 L 0,${yNormal[0]} L ${xCoords.map((x, idx) => `${x},${yNormal[idx]}`).join(' L ')} L 500,${yNormal[6]} L 500,110 Z`;
    const warningArea = `M 0,110 L 0,${yWarning[0]} L ${xCoords.map((x, idx) => `${x},${yWarning[idx]}`).join(' L ')} L 500,${yWarning[6]} L 500,110 Z`;
    const criticalArea = `M 0,110 L 0,${yCritical[0]} L ${xCoords.map((x, idx) => `${x},${yCritical[idx]}`).join(' L ')} L 500,${yCritical[6]} L 500,110 Z`;

    // Construct SVG path boundary stroke lines
    const normalLine = xCoords.map((x, idx) => `${idx === 0 ? 'M' : 'L'} ${x},${yNormal[idx]}`).join(' ');
    const warningLine = xCoords.map((x, idx) => `${idx === 0 ? 'M' : 'L'} ${x},${yWarning[idx]}`).join(' ');
    const criticalLine = xCoords.map((x, idx) => `${idx === 0 ? 'M' : 'L'} ${x},${yCritical[idx]}`).join(' ');

    const safeIndex = selectedAlertIdx < currentData.labels.length ? selectedAlertIdx : 0;
    const activeX = xCoords[safeIndex];
    const activeYNormal = yNormal[safeIndex];
    const activeYWarning = yWarning[safeIndex];
    const activeYCritical = yCritical[safeIndex];

    const isRightSide = safeIndex > 3;
    const tooltipStyle: React.CSSProperties = {
      left: `${(activeX / 500) * 100}%`,
      transform: isRightSide ? 'translateX(-110%)' : 'translateX(10%)',
      top: '8px'
    };

    // Calculate dynamic counts based on live activeAlertItems and tick fluctuation
    const baseCritical = activeAlertItems.filter(a => a.severity === 'critical').length;
    const baseWarning = activeAlertItems.filter(a => a.severity === 'warning').length;

    const criticalCount = Math.max(0, baseCritical + Math.round(Math.sin(tick * 0.15) * 1.2));
    const warningCount = Math.max(0, baseWarning + Math.round(Math.cos(tick * 0.2) * 1.5));
    const activeCount = criticalCount + warningCount;

    const criticalPercent = 30 + (criticalCount % 5);
    const warningDiff = 8 + (warningCount % 4);
    const activeDiff = criticalCount + warningDiff;

    // Helper for sparklines on Cards 1-3 (viewBox 0 0 50 15)
    const getSparklinePoints = (type: 'red' | 'amber' | 'blue', t: number) => {
      const basePoints = 
        type === 'red' ? [12, 6, 11, 4, 9, 2] :
        type === 'amber' ? [10, 12, 5, 9, 6, 8] :
        [8, 5, 12, 7, 10, 4];
      
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const x = i * 10;
        const offset = Math.sin(t * 0.5 + i * 1.5) * 1.5;
        const y = Math.max(1, Math.min(14, basePoints[i] + offset));
        pts.push({ x, y });
      }
      return pts;
    };

    const redPoints = getSparklinePoints('red', tick);
    const amberPoints = getSparklinePoints('amber', tick);
    const bluePoints = getSparklinePoints('blue', tick);

    const redLine = redPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`).join(' ');
    const redFill = `${redLine} L 50,15 L 0,15 Z`;

    const amberLine = amberPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`).join(' ');
    const amberFill = `${amberLine} L 50,15 L 0,15 Z`;

    const blueLine = bluePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`).join(' ');
    const blueFill = `${blueLine} L 50,15 L 0,15 Z`;

    // Bottom wave for Card 4 (viewBox 0 0 100 30)
    const bellPoints = [];
    const baseBellY = [22, 18, 25, 12, 20, 24, 15, 22];
    for (let i = 0; i < 8; i++) {
      const x = (i * 100) / 7;
      const offset = Math.cos(tick * 0.4 + i * 1.2) * 3;
      const y = Math.max(4, Math.min(28, baseBellY[i] + offset));
      bellPoints.push({ x, y });
    }
    const bellLine = bellPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`).join(' ');
    const bellFill = `${bellLine} L 100,30 L 0,30 Z`;

    return (
      <div className="space-y-6">
        <style>{`
          @keyframes kpi-bell-swing {
            0%, 100% { transform: rotate(0deg); }
            20% { transform: rotate(15deg); }
            40% { transform: rotate(-10deg); }
            60% { transform: rotate(5deg); }
            80% { transform: rotate(-5deg); }
          }
          .animate-kpi-bell {
            animation: kpi-bell-swing 2s infinite;
            transform-origin: top center;
          }
        `}</style>
        
        {/* KPI Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          {/* KPI 1 */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between h-[130px] transition-all duration-300 hover:shadow-md hover:border-red-100">
            <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Critical Alarms</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-3xl font-black text-red-500 leading-none">{criticalCount}</span>
              <div className="h-8 w-20">
                <svg className="w-full h-full" viewBox="0 0 50 15">
                  <defs>
                    <linearGradient id="kpi-grad-red" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#EF4444" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <motion.path
                    d={redFill}
                    fill="url(#kpi-grad-red)"
                    transition={{ type: 'spring', stiffness: 80, damping: 15 }}
                  />
                  <motion.path
                    d={redLine}
                    fill="none"
                    stroke="#EF4444"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    transition={{ type: 'spring', stiffness: 80, damping: 15 }}
                  />
                </svg>
              </div>
            </div>
            <span className="text-[8px] text-red-500 font-bold mt-1 flex items-center gap-1">
              <TrendingUp className="w-2.5 h-2.5" />
              {criticalPercent}% versus yesterday
            </span>
          </div>

          {/* KPI 2 */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between h-[130px] transition-all duration-300 hover:shadow-md hover:border-amber-100">
            <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Warning Alarms</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-3xl font-black text-amber-500 leading-none">{warningCount}</span>
              <div className="h-8 w-20">
                <svg className="w-full h-full" viewBox="0 0 50 15">
                  <defs>
                    <linearGradient id="kpi-grad-amber" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <motion.path
                    d={amberFill}
                    fill="url(#kpi-grad-amber)"
                    transition={{ type: 'spring', stiffness: 80, damping: 15 }}
                  />
                  <motion.path
                    d={amberLine}
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    transition={{ type: 'spring', stiffness: 80, damping: 15 }}
                  />
                </svg>
              </div>
            </div>
            <span className="text-[8px] text-amber-500 font-bold mt-1 flex items-center gap-1">
              <TrendingUp className="w-2.5 h-2.5" />
              {warningDiff} versus yesterday
            </span>
          </div>

          {/* KPI 3 */}
          <div className="rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between h-[130px] transition-all duration-300 hover:shadow-md hover:border-blue-100">
            <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider">Active Alarms</span>
            <div className="flex items-baseline justify-between mt-1">
              <span className="text-3xl font-black text-blue-500 leading-none">{activeCount}</span>
              <div className="h-8 w-20">
                <svg className="w-full h-full" viewBox="0 0 50 15">
                  <defs>
                    <linearGradient id="kpi-grad-blue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#3B82F6" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <motion.path
                    d={blueFill}
                    fill="url(#kpi-grad-blue)"
                    transition={{ type: 'spring', stiffness: 80, damping: 15 }}
                  />
                  <motion.path
                    d={blueLine}
                    fill="none"
                    stroke="#3B82F6"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    transition={{ type: 'spring', stiffness: 80, damping: 15 }}
                  />
                </svg>
              </div>
            </div>
            <span className="text-[8px] text-blue-500 font-bold mt-1 flex items-center gap-1">
              <TrendingUp className="w-2.5 h-2.5" />
              {activeDiff} versus yesterday
            </span>
          </div>

          {/* KPI 4 */}
          <div className="relative overflow-hidden rounded-[24px] border border-slate-100 bg-white p-5 shadow-sm flex flex-col justify-between h-[130px] transition-all duration-300 hover:shadow-md hover:border-red-100">
            <div className="flex items-start justify-between relative z-10">
              <span className="text-[10px] text-slate-400 font-black uppercase tracking-wider leading-tight">
                Critical<br />Alarms
              </span>
              <div className="text-red-500 p-1.5 bg-red-50 rounded-xl relative">
                <span className="absolute inset-0 rounded-xl bg-red-400 opacity-20 animate-ping" />
                <Bell className="w-4 h-4 animate-kpi-bell" />
              </div>
            </div>
            <div className="mt-1 relative z-10">
              <span className="text-3xl font-black text-red-500 leading-none">{criticalCount}</span>
            </div>
            
            {/* Wavy bottom decoration spanning the entire width */}
            <div className="absolute bottom-0 left-0 right-0 h-10 pointer-events-none z-0">
              <svg className="w-full h-full" viewBox="0 0 100 30" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="kpi-grad-bell" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EF4444" stopOpacity="0.4" />
                    <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <motion.path
                  d={bellFill}
                  fill="url(#kpi-grad-bell)"
                  transition={{ type: 'spring', stiffness: 80, damping: 15 }}
                />
                <motion.path
                  d={bellLine}
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="1.5"
                  transition={{ type: 'spring', stiffness: 80, damping: 15 }}
                />
              </svg>
            </div>
          </div>

        </div>

        {/* Large Stacked Area Alarm Trend Card */}
        <div className="rounded-[24px] border border-slate-100 bg-white p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-base font-black text-slate-800">Alarm Trend</h3>
              <p className="text-xs text-slate-400 mt-0.5">Occurrence distribution of system thresholds crossed over time.</p>
            </div>

            {/* Time grain selector */}
            <div className="flex bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              {['1h', '6h', '12h', '24h'].map(grain => (
                <button
                  key={grain}
                  onClick={() => {
                    setAlarmTimeGrain(grain as any);
                    setSelectedAlertIdx(5); // Reset to default point 5 on grain change
                  }}
                  className={`px-3 py-1 rounded-md text-[10px] font-black uppercase tracking-wider transition ${
                    alarmTimeGrain === grain ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-400 hover:text-slate-700'
                  }`}
                >
                  {grain}
                </button>
              ))}
            </div>
          </div>

          {/* Color Indicators Legend */}
          <div className="flex items-center gap-4 text-xs font-bold text-slate-600 mb-6">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              <span>Critical</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              <span>Warning</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />
              <span>Normal</span>
            </div>
          </div>

          {/* SVG Stacked Area Chart */}
          <div className="h-64 w-full relative pt-4">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 500 120" preserveAspectRatio="none">
              {/* Gridlines */}
              <line x1="0" y1="20" x2="500" y2="20" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="0" y1="50" x2="500" y2="50" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="0" y1="80" x2="500" y2="80" stroke="#f1f5f9" strokeWidth="1" />
              <line x1="0" y1="110" x2="500" y2="110" stroke="#e2e8f0" strokeWidth="1" />

              {/* Area 1: Critical Alarms (stacked at top) */}
              <path
                d={criticalArea}
                fill="#FCA5A5"
                fillOpacity="0.7"
              />
              
              {/* Area 2: Warning Alarms (stacked in middle) */}
              <path
                d={warningArea}
                fill="#FCD34D"
                fillOpacity="0.6"
              />

              {/* Area 3: Normal Alarms (stacked at bottom) */}
              <path
                d={normalArea}
                fill="#93C5FD"
                fillOpacity="0.5"
              />

              {/* Borders between curves */}
              <path d={criticalLine} fill="none" stroke="#EF4444" strokeWidth="1.5" />
              <path d={warningLine} fill="none" stroke="#F59E0B" strokeWidth="1.5" />
              <path d={normalLine} fill="none" stroke="#3B82F6" strokeWidth="1.5" />

              {/* Tooltip marker vertical line */}
              <line x1={activeX} y1={activeYCritical} x2={activeX} y2="110" stroke="#EF4444" strokeWidth="1.5" />
              
              {/* Intersection dots */}
              <circle cx={activeX} cy={activeYCritical} r="3.5" fill="#EF4444" stroke="white" strokeWidth="1" />
              <circle cx={activeX} cy={activeYWarning} r="3.5" fill="#F59E0B" stroke="white" strokeWidth="1" />
              <circle cx={activeX} cy={activeYNormal} r="3.5" fill="#3B82F6" stroke="white" strokeWidth="1" />

              {/* X-axis time marks */}
              {currentData.labels.map((lbl, i) => (
                <text key={lbl} x={i * 80 + 10} y="119" fill="#94a3b8" fontSize="8" fontWeight="bold" textAnchor="middle">
                  {lbl}
                </text>
              ))}

              {/* Transparent Overlay Interaction Areas */}
              {xCoords.map((x, idx) => (
                <rect
                  key={idx}
                  x={x - 40}
                  y={0}
                  width={80}
                  height={110}
                  fill="transparent"
                  className="cursor-pointer"
                  onClick={() => setSelectedAlertIdx(idx)}
                  onMouseEnter={() => setSelectedAlertIdx(idx)}
                />
              ))}
            </svg>

            {/* Dynamic Tooltip Box */}
            <div 
              className="absolute bg-white border border-slate-200 rounded-xl p-3 shadow-lg text-[10px] font-bold z-10 w-36 pointer-events-none transition-all duration-200"
              style={tooltipStyle}
            >
              <p className="text-slate-400 font-extrabold uppercase">{currentData.labels[safeIndex]}</p>
              <div className="space-y-1 mt-2">
                <p className="flex items-center justify-between text-red-500"><span>● Critical:</span> <span>{currentData.critical[safeIndex]}</span></p>
                <p className="flex items-center justify-between text-amber-500"><span>● Warning:</span> <span>{currentData.warning[safeIndex]}</span></p>
                <p className="flex items-center justify-between text-blue-500"><span>● Normal:</span> <span>{currentData.normal[safeIndex]}</span></p>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Alert Notifications detailing system, equipment, and sensor */}
        <div className="rounded-[24px] border border-slate-100 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-black text-slate-800">Alert Notifications</h3>
              <p className="text-xs text-slate-400 mt-0.5">Real-time alerts mapped to specific systems, equipment, and sensors.</p>
            </div>
            <span className="text-[10px] font-black uppercase text-red-600 bg-red-50 px-2.5 py-1 rounded-md animate-pulse">
              Live Monitor
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Severity</th>
                  <th className="py-3 px-4">System</th>
                  <th className="py-3 px-4">Equipment</th>
                  <th className="py-3 px-4">Sensor</th>
                  <th className="py-3 px-4">Message</th>
                </tr>
              </thead>
              <tbody className="text-xs font-bold text-slate-600 divide-y divide-slate-50">
                {activeAlertItems.map((alert) => (
                  <tr key={alert.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3.5 px-4 text-slate-400">{alert.timestamp}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                        alert.severity === 'critical' 
                          ? 'bg-red-50 text-red-500 border border-red-100' 
                          : 'bg-amber-50 text-amber-500 border border-amber-100'
                      }`}>
                        {alert.severity}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-850 font-black">{alert.systemName}</td>
                    <td className="py-3.5 px-4 text-slate-700">{alert.equipmentName}</td>
                    <td className="py-3.5 px-4 text-blue-600 font-extrabold">{alert.sensorName}</td>
                    <td className="py-3.5 px-4 text-slate-500">{alert.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    );
  }
}
