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
      SELECT "Group" AS category, SUM("Line_Total") AS revenue, SUM("Quantity") AS units
      FROM order_items
      ${clause}
      GROUP BY "Group"
      ORDER BY revenue DESC
    `
    )
    .all(...params) as { category: string; revenue: number; units: number }[];

  return NextResponse.json({ categories: rows });
}
