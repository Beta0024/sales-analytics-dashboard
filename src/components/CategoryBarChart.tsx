'use client';

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from 'recharts';
import { CategoryRow } from '@/lib/types';
import { formatCompactCurrency, formatCurrency } from '@/lib/format';

const PALETTE = ['#38bdf8', '#0284c7', '#2563eb', '#4f46e5', '#6366f1', '#818cf8', '#94a3b8'];

export default function CategoryBarChart({ data }: { data: CategoryRow[] }) {
  if (!data.length) {
    return <EmptyState />;
  }

  const top = data.slice(0, 8);

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={top} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid stroke="#334155" strokeDasharray="2 4" horizontal={false} />
        <XAxis
          type="number"
          tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
          tickLine={false}
          axisLine={{ stroke: '#334155' }}
          tickFormatter={(v) => formatCompactCurrency(v)}
        />
        <YAxis
          type="category"
          dataKey="category"
          tick={{ fill: '#f8fafc', fontSize: 12, fontFamily: 'Inter' }}
          tickLine={false}
          axisLine={false}
          width={92}
        />
        <Tooltip
          cursor={{ fill: 'rgba(56, 189, 248, 0.08)' }}
          contentStyle={{
            background: '#1e293b',
            border: '1px solid #334155',
            borderRadius: 0,
            fontFamily: 'IBM Plex Mono',
            fontSize: 12,
          }}
          labelStyle={{ color: '#f8fafc' }}
          formatter={(value: number) => [formatCurrency(value), 'Revenue']}
        />
        <Bar dataKey="revenue" radius={[0, 2, 2, 0]}>
          {top.map((_, i) => (
            <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

function EmptyState() {
  return (
    <div className="h-[280px] flex items-center justify-center text-faint text-sm font-mono">
      No category data in this range.
    </div>
  );
}