'use client';

import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';
import { SettlementRow } from '@/lib/types';
import { formatCurrency } from '@/lib/format';

const PALETTE = ['#38bdf8', '#0284c7', '#2563eb', '#6366f1', '#4f46e5', '#818cf8'];

export default function SettlementPieChart({ data }: { data: SettlementRow[] }) {
  if (!data.length) {
    return <EmptyState />;
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie
          data={data}
          dataKey="revenue"
          nameKey="channel"
          innerRadius={58}
          outerRadius={92}
          paddingAngle={2}
          stroke="#111827"
          strokeWidth={2}
        >
          {data.map((_, i) => (
            <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
          ))}
        </Pie>
        <Tooltip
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
        <Legend
          verticalAlign="bottom"
          height={36}
          formatter={(value) => <span className="text-faint text-xs font-mono">{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}

function EmptyState() {
  return (
    <div className="h-[280px] flex items-center justify-center text-faint text-sm font-mono">
      No settlement data in this range.
    </div>
  );
}