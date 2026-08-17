interface KpiCardProps {
  index: string; // e.g. "01"
  label: string;
  value: string;
  sublabel?: string;
  accent?: 'sky' | 'blue' | 'indigo' | 'amber' | 'green' | 'ketchup';
  last?: boolean;
}

const accentColor: Record<NonNullable<KpiCardProps['accent']>, string> = {
  sky: 'text-sky-400',
  blue: 'text-blue-400',
  indigo: 'text-indigo-400',
  amber: 'text-sky-400',
  green: 'text-blue-400',
  ketchup: 'text-indigo-400',
};

export default function KpiCard({
  index,
  label,
  value,
  sublabel,
  accent = 'sky',
  last = false,
}: KpiCardProps) {
  return (
    <div className={`relative flex-1 min-w-[220px] px-6 py-5 ${!last ? 'perforated' : ''}`}>
      <div className="flex items-baseline justify-between mb-3">
        <span className="font-mono text-[11px] tracking-[0.2em] text-faint">{index}</span>
        <span className="font-mono text-[11px] tracking-[0.15em] uppercase text-faint">
          {label}
        </span>
      </div>
      <div className={`font-mono text-3xl md:text-4xl font-medium leading-none ${accentColor[accent]}`}>
        {value}
      </div>
      {sublabel && (
        <div className="mt-2 text-xs text-faint truncate" title={sublabel}>
          {sublabel}
        </div>
      )}
    </div>
  );
}