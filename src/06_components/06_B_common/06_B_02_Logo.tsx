interface LogoProps {
  compact?: boolean;
  className?: string;
}

export function Logo({ compact = false, className = '' }: LogoProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div
        className="relative grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-white shadow-glow"
        aria-hidden="true"
      >
        <span className="h-5 w-5 rounded-full border-[7px] border-white border-r-transparent" />
        <span className="absolute right-2 h-8 w-1 rounded-full bg-white/90" />
      </div>
      <div className="leading-tight">
        <p className="text-xl font-extrabold tracking-normal text-slate-800">
          Smart {compact ? <br /> : null}Build AI
        </p>
        {!compact ? (
          <p className="text-sm font-medium text-slate-500">AI-Powered IoT Building Platform</p>
        ) : null}
      </div>
    </div>
  );
}
