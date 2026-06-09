import { motion } from 'framer-motion';
import { Fan, Leaf, ShieldCheck, Wind, Zap } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import buildingImage from '../../01_assets/01_A_building.png';

/* ── Sensor dots on the building (% of the building image container) ── */
const sensorNodes = [
  { id: 'energy',   className: 'left-[33%] top-[43%]' },
  { id: 'security', className: 'left-[30%] top-[70%]' },
  { id: 'hvac',     className: 'right-[29%] top-[55%]' },
  { id: 'air',      className: 'right-[29%] top-[78%]' },
];

/* ── Map each card to its matching sensor and the side the line exits ── */
interface ConnectorDef {
  cardId: string;
  sensorId: string;
  side: 'right' | 'left';
  delay: number;
}

const connectorDefs: ConnectorDef[] = [
  { cardId: 'card-energy',   sensorId: 'sensor-energy',   side: 'right', delay: 0.2 },
  { cardId: 'card-security', sensorId: 'sensor-security', side: 'right', delay: 0.45 },
  { cardId: 'card-hvac',     sensorId: 'sensor-hvac',     side: 'left',  delay: 0.35 },
  { cardId: 'card-air',      sensorId: 'sensor-air',      side: 'left',  delay: 0.55 },
];

export function BuildingScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [paths, setPaths] = useState<{ d: string; delay: number }[]>([]);

  const computePaths = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();

    const newPaths: { d: string; delay: number }[] = [];

    for (const def of connectorDefs) {
      const cardEl = container.querySelector(`[data-connector-id="${def.cardId}"]`);
      const sensorEl = container.querySelector(`[data-connector-id="${def.sensorId}"]`);
      if (!cardEl || !sensorEl) continue;

      const cardRect = cardEl.getBoundingClientRect();
      const sensorRect = sensorEl.getBoundingClientRect();

      /* Card anchor: mid-right or mid-left edge */
      const cx =
        def.side === 'right'
          ? cardRect.right - cRect.left
          : cardRect.left - cRect.left;
      const cy = cardRect.top - cRect.top + cardRect.height / 2;

      /* Sensor anchor: center */
      const sx = sensorRect.left - cRect.left + sensorRect.width / 2;
      const sy = sensorRect.top - cRect.top + sensorRect.height / 2;

      /* Build an L-shaped (right-angle) path: horizontal from card, then vertical to sensor */
      const d = `M ${cx} ${cy} L ${sx} ${cy} L ${sx} ${sy}`;
      newPaths.push({ d, delay: def.delay });
    }

    setPaths(newPaths);
  }, []);

  useEffect(() => {
    /* Wait for images + layout to settle */
    const timer = setTimeout(computePaths, 350);
    window.addEventListener('resize', computePaths);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', computePaths);
    };
  }, [computePaths]);

  return (
    <div
      ref={containerRef}
      className="relative mx-auto flex min-h-[620px] w-full max-w-6xl items-center justify-center overflow-hidden px-4 py-8 lg:min-h-[720px]"
    >
      <div className="absolute inset-x-8 bottom-28 h-32 rounded-[100%] bg-blue-200/25 blur-3xl" />

      {/* ── SVG connection lines ── */}
      <ConnectionLines paths={paths} />

      {/* ── Metric cards ── */}
      <MetricCard
        connectorId="card-energy"
        className="left-[4%] top-[18%]"
        delay={0.1}
        icon={<Zap />}
        label="Energy"
        value="480 kWh"
        detail="+12% efficiency"
      />
      <MetricCard
        connectorId="card-hvac"
        className="right-[6%] top-[31%]"
        delay={0.3}
        icon={<Fan />}
        label="HVAC Status"
        value="Optimal"
      />
      <MetricCard
        connectorId="card-air"
        className="right-[7%] bottom-[24%]"
        delay={0.5}
        icon={<Wind />}
        label="Air Quality"
        value="Good"
      />
      <MetricCard
        connectorId="card-security"
        className="left-[2%] bottom-[36%]"
        delay={0.7}
        icon={<ShieldCheck />}
        label="Security Status"
        value="Secure"
        tone="green"
      />

      {/* ── Building image ── */}
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="relative z-10 mt-8 h-[560px] w-[840px] max-w-[84vw] drop-shadow-[0_35px_55px_rgba(59,130,246,0.14)]"
        aria-label="Smart glass office tower with connected IoT sensors"
        role="img"
      >
        <img
          src={buildingImage}
          alt=""
          className="absolute inset-0 h-full w-full object-contain"
          draggable={false}
          onLoad={computePaths}
        />

        <div className="absolute bottom-4 left-[13%] h-16 w-[72%] rounded-[100%] bg-slate-300/30 blur-xl" />
        <div className="absolute bottom-8 left-[8%] h-16 w-8 rounded-full bg-green-300/40 blur-sm" />
        <div className="absolute bottom-5 right-[8%] h-20 w-10 rounded-full bg-green-300/40 blur-sm" />

        {sensorNodes.map((node, index) => (
          <motion.span
            key={node.id}
            data-connector-id={`sensor-${node.id}`}
            className={`absolute z-20 h-7 w-7 rounded-full border-2 border-blue-300 bg-blue-400/60 shadow-glow ${node.className}`}
            animate={{ scale: [1, 1.28, 1], opacity: [0.9, 1, 0.9] }}
            transition={{ duration: 2.2, delay: index * 0.25, repeat: Infinity }}
          >
            <span className="absolute inset-1 rounded-full bg-white/70" />
          </motion.span>
        ))}
      </motion.div>
    </div>
  );
}

/* ── Connection Lines (SVG overlay) ── */
function ConnectionLines({ paths }: { paths: { d: string; delay: number }[] }) {
  return (
    <svg
      className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <filter id="connectorGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2" result="blur" />
          <feColorMatrix
            in="blur"
            type="matrix"
            values="0 0 0 0 0.231 0 0 0 0 0.510 0 0 0 0 0.965 0 0 0 0.45 0"
            result="blueGlow"
          />
          <feMerge>
            <feMergeNode in="blueGlow" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {paths.map((p, i) => (
        <g key={i} filter="url(#connectorGlow)">
          {/* Soft glow underlay */}
          <motion.path
            d={p.d}
            fill="none"
            stroke="#BFDBFE"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="5"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.28 }}
            transition={{ duration: 1.2, delay: p.delay }}
          />
          {/* Dashed foreground line */}
          <motion.path
            d={p.d}
            fill="none"
            stroke="#3B82F6"
            strokeDasharray="6 6"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.5"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 0.9 }}
            transition={{ duration: 1.2, delay: p.delay }}
          />
        </g>
      ))}
    </svg>
  );
}

/* ── Metric Card ── */
interface MetricCardProps {
  className: string;
  connectorId: string;
  delay: number;
  detail?: string;
  icon: JSX.Element;
  label: string;
  tone?: 'blue' | 'green';
  value: string;
}

function MetricCard({ className, connectorId, delay, detail, icon, label, tone = 'blue', value }: MetricCardProps) {
  const iconColor = tone === 'green' ? 'text-emerald-500' : 'text-blue-600';

  return (
    <motion.div
      data-connector-id={connectorId}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: [0, -8, 0] }}
      transition={{
        opacity: { duration: 0.45, delay },
        y: { duration: 4, delay, repeat: Infinity, ease: 'easeInOut' },
      }}
      className={`absolute z-30 hidden min-w-44 rounded-xl border border-white/70 bg-white/70 p-4 shadow-glass backdrop-blur-xl sm:block ${className}`}
    >
      <div className="flex items-center gap-3">
        <div className={`${iconColor} [&>svg]:h-7 [&>svg]:w-7`}>{icon}</div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-normal text-slate-500">{label}</p>
          <p className="text-xl font-extrabold leading-tight text-slate-800">{value}</p>
          {detail ? (
            <p className="mt-1 flex items-center gap-1 text-xs font-bold text-emerald-600">
              <Leaf className="h-3 w-3" aria-hidden="true" />
              {detail}
            </p>
          ) : (
            <p className="mt-1 flex items-center gap-1 text-xs font-bold text-slate-500">
              <span className="h-2 w-2 rounded-full bg-success" />
              Normal
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
}
