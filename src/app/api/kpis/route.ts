import { NextRequest, NextResponse } from 'next/server';
import { getDb, buildWhere, parseFilters } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const db = getDb();
  const filters = parseFilters(req.nextUrl.searchParams);
  const { clause, params } = buildWhere(filters);

  const totals = db
    .prepare(
      `
      SELECT
        COALESCE(SUM("Line_Total"), 0)      AS total_revenue,
        COUNT(DISTINCT "BillNo")            AS total_orders,
        COUNT(*)                            AS total_line_items
      FROM order_items
      ${clause}
    `
    )
    .get(...params) as { total_revenue: number; total_orders: number; total_line_items: number };

  const topCategoryRow = db
    .prepare(
      `
      SELECT "Group" AS category, SUM("Line_Total") AS revenue
      FROM order_items
      ${clause}
      GROUP BY "Group"
      ORDER BY revenue DESC
      LIMIT 1
    `
    )
    .get(...params) as { category: string; revenue: number } | undefined;

  const avgBillValue = totals.total_orders > 0 ? totals.total_revenue / totals.total_orders : 0;

  return NextResponse.json({
    totalRevenue: totals.total_revenue,
    totalOrders: totals.total_orders,
    totalLineItems: totals.total_line_items,
    avgBillValue,
    topCategory: topCategoryRow?.category ?? null,
    topCategoryRevenue: topCategoryRow?.revenue ?? 0,
  });
}
