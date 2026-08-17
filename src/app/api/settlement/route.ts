import { NextRequest, NextResponse } from 'next/server';
import { getDb, buildWhere, parseFilters } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const db = getDb();
  const filters = parseFilters(req.nextUrl.searchParams);
  const { clause, params } = buildWhere(filters);

  const rows = db
    .prepare(
      `
      SELECT "Settlement" AS channel, SUM("Line_Total") AS revenue, COUNT(DISTINCT "BillNo") AS orders
      FROM order_items
      ${clause}
      GROUP BY "Settlement"
      ORDER BY revenue DESC
    `
    )
    .all(...params) as { channel: string; revenue: number; orders: number }[];

  return NextResponse.json({ settlement: rows });
}
