'use client';

import { useEffect, useState, useCallback } from 'react';
import FiltersBar from '@/components/FiltersBar';
import KpiCard from '@/components/KpiCard';
import ChartPanel from '@/components/ChartPanel';
import SalesTrendChart from '@/components/SalesTrendChart';
import CategoryBarChart from '@/components/CategoryBarChart';
import OutletBarChart from '@/components/OutletBarChart';
import SettlementPieChart from '@/components/SettlementPieChart';
import {
  FilterState,
  MetaResponse,
  KpiResponse,
  TrendPoint,
  CategoryRow,
  OutletRow,
  SettlementRow,
} from '@/lib/types';
import { formatCurrency, formatNumber } from '@/lib/format';

const EMPTY_FILTERS: FilterState = { from: '', to: '', outlet: 'all', category: 'all' };

function toQuery(filters: FilterState): string {
  const params = new URLSearchParams();
  if (filters.from) params.set('from', filters.from);
  if (filters.to) params.set('to', filters.to);
  if (filters.outlet && filters.outlet !== 'all') params.set('outlet', filters.outlet);
  if (filters.category && filters.category !== 'all') params.set('category', filters.category);
  return params.toString();
}

export default function DashboardPage() {
  const [meta, setMeta] = useState<MetaResponse | null>(null);
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);

  const [kpis, setKpis] = useState<KpiResponse | null>(null);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [outlets, setOutlets] = useState<OutletRow[]>([]);
  const [settlement, setSettlement] = useState<SettlementRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Load filter dropdown metadata once on mount.
  useEffect(() => {
    fetch('/api/meta')
      .then((r) => r.json())
      .then((data: MetaResponse) => setMeta(data))
      .catch(() => setMeta(null));
  }, []);

  // Refetch all dashboard data whenever filters change.
  useEffect(() => {
    const controller = new AbortController();
    const qs = toQuery(filters);
    setLoading(true);

    Promise.all([
      fetch(`/api/kpis?${qs}`, { signal: controller.signal }).then((r) => r.json()),
      fetch(`/api/trends?${qs}`, { signal: controller.signal }).then((r) => r.json()),
      fetch(`/api/categories?${qs}`, { signal: controller.signal }).then((r) => r.json()),
      fetch(`/api/outlets-chart?${qs}`, { signal: controller.signal }).then((r) => r.json()),
      fetch(`/api/settlement?${qs}`, { signal: controller.signal }).then((r) => r.json()),
    ])
      .then(([k, t, c, o, s]) => {
        setKpis(k);
        setTrend(t.trend);
        setCategories(c.categories);
        setOutlets(o.outlets);
        setSettlement(s.settlement);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') setLoading(false);
      });

    return () => controller.abort();
  }, [filters]);

  const handleChange = useCallback((next: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...next }));
  }, []);

  const handleReset = useCallback(() => setFilters(EMPTY_FILTERS), []);

  return (
    <main className="min-h-screen bg-ink">
      <header className="border-b border-line px-6 py-6 md:px-10">
        <div className="max-w-7xl mx-auto flex items-center justify-between flex-wrap gap-3">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.25em] text-sky-400 mb-1">
              Order Line — Analytics
            </div>
            <h1 className="font-display text-3xl md:text-4xl uppercase tracking-wide text-paper">
              Sales Dashboard
            </h1>
          </div>
          {meta?.dateRange.min && meta?.dateRange.max && (
            <div className="font-mono text-xs text-faint text-right">
              Data on file
              <br />
              {meta.dateRange.min} — {meta.dateRange.max}
            </div>
          )}
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 md:px-10 py-8 flex flex-col gap-6">
        <FiltersBar filters={filters} meta={meta} onChange={handleChange} onReset={handleReset} />

        {/* KPI ticket strip */}
        <div className="bg-stub border border-line flex flex-wrap divide-y md:divide-y-0 divide-line">
          <KpiCard
            index="01"
            label="Total revenue"
            value={kpis ? formatCurrency(kpis.totalRevenue) : '—'}
            sublabel={loading ? 'Loading…' : `${formatNumber(kpis?.totalLineItems ?? 0)} line items`}
            accent="sky"
          />
          <KpiCard
            index="02"
            label="Total orders"
            value={kpis ? formatNumber(kpis.totalOrders) : '—'}
            sublabel="Unique bills"
            accent="blue"
          />
          <KpiCard
            index="03"
            label="Avg bill value"
            value={kpis ? formatCurrency(kpis.avgBillValue) : '—'}
            sublabel="Revenue ÷ orders"
            accent="sky"
          />
          <KpiCard
            index="04"
            label="Top category"
            value={kpis?.topCategory ?? '—'}
            sublabel={kpis ? formatCurrency(kpis.topCategoryRevenue) + ' in revenue' : undefined}
            accent="indigo"
            last
          />
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartPanel eyebrow="Trend" title="Sales Over Time" className="lg:col-span-2">
            <SalesTrendChart data={trend} />
          </ChartPanel>

          <ChartPanel eyebrow="Menu" title="Top Categories">
            <CategoryBarChart data={categories} />
          </ChartPanel>

          <ChartPanel eyebrow="Outlets" title="Revenue by Outlet">
            <OutletBarChart data={outlets} />
          </ChartPanel>

          <ChartPanel eyebrow="Payments" title="Settlement Channels" className="lg:col-span-2">
            <div className="max-w-md mx-auto w-full">
              <SettlementPieChart data={settlement} />
            </div>
          </ChartPanel>
        </div>
      </div>

      <footer className="max-w-7xl mx-auto px-6 md:px-10 pb-10">
        <p className="font-mono text-[10px] text-faint tracking-wide">
          Served from a pre-indexed SQLite snapshot (orders.db) via Next.js API routes[cite: 7].
        </p>
      </footer>
    </main>
  );
}