'use client';

import { FilterState, MetaResponse } from '@/lib/types';

interface FiltersBarProps {
  filters: FilterState;
  meta: MetaResponse | null;
  onChange: (next: Partial<FilterState>) => void;
  onReset: () => void;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 min-w-[150px]">
      <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
        {label}
      </span>
      {children}
    </label>
  );
}

const selectClass =
  'bg-char border border-line rounded-none px-3 py-2 text-sm text-paper font-body focus:outline-none focus:ring-1 focus:ring-sky-400 focus:border-sky-400 transition-colors';

export default function FiltersBar({ filters, meta, onChange, onReset }: FiltersBarProps) {
  return (
    <div className="bg-stub border border-line px-5 py-4 flex flex-wrap items-end gap-4">
      <Field label="Date from">
        <input
          type="date"
          className={selectClass}
          value={filters.from}
          min={meta?.dateRange.min ?? undefined}
          max={filters.to || meta?.dateRange.max || undefined}
          onChange={(e) => onChange({ from: e.target.value })}
        />
      </Field>

      <Field label="Date to">
        <input
          type="date"
          className={selectClass}
          value={filters.to}
          min={filters.from || meta?.dateRange.min || undefined}
          max={meta?.dateRange.max ?? undefined}
          onChange={(e) => onChange({ to: e.target.value })}
        />
      </Field>

      <Field label="Outlet">
        <select
          className={selectClass}
          value={filters.outlet}
          onChange={(e) => onChange({ outlet: e.target.value })}
        >
          <option value="all">All outlets</option>
          {meta?.outlets.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Menu category">
        <select
          className={selectClass}
          value={filters.category}
          onChange={(e) => onChange({ category: e.target.value })}
        >
          <option value="all">All categories</option>
          {meta?.categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </Field>

      <button
        onClick={onReset}
        className="ml-auto font-mono text-[11px] uppercase tracking-[0.18em] text-faint hover:text-sky-400 border border-line hover:border-sky-400 px-4 py-2 transition-colors"
      >
        Clear filters
      </button>
    </div>
  );
}