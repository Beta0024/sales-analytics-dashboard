interface ChartPanelProps {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
  className?: string;
}

export default function ChartPanel({ eyebrow, title, children, className = '' }: ChartPanelProps) {
  return (
    <div className={`bg-stub border border-line p-5 flex flex-col ${className}`}>
      <div className="mb-4">
        <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-sky-400 mb-1">
          {eyebrow}
        </div>
        <h2 className="font-display text-lg tracking-wide text-paper uppercase">{title}</h2>
      </div>
      <div className="flex-1 min-h-0">{children}</div>
    </div>
  );
}