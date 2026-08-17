'use client';

import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { OutletRow } from '@/lib/types';
import { formatCompactCurrency, formatCurrency } from '@/lib/format';

export default function OutletBarChart({ data }: { data: OutletRow[] }) {
  if (!data.length) {
    return <EmptyState />;
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="#334155" strokeDasharray="2 4" vertical={false} />
        <XAxis
          dataKey="outlet"
          tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
          tickLine={false}
          axisLine={{ stroke: '#334155' }}
          interval={0}
          angle={-20}
          textAnchor="end"
          height={50}
        />
        <YAxis
          tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v) => formatCompactCurrency(v)}
          width={64}
        />
        <Tooltip
          cursor={{ fill: 'rgba(56,189,248,0.08)' }}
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
        <Bar dataKey="revenue" fill="#0284c7" radius={[2, 2, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function EmptyState() {
  return (
    <div className="h-[280px] flex items-center justify-center text-faint text-sm font-mono">
      No outlet data in this range.
    </div>
  );
}