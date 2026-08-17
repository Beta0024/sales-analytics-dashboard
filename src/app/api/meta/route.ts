import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  const db = getDb();

  const outlets = db
    .prepare('SELECT DISTINCT "Outlet_Name" AS name FROM order_items ORDER BY name')
    .all() as { name: string }[];

  const categories = db
    .prepare('SELECT DISTINCT "Group" AS name FROM order_items ORDER BY name')
    .all() as { name: string }[];

  const range = db
    .prepare(
      'SELECT MIN("Order_Datetime") AS min_dt, MAX("Order_Datetime") AS max_dt FROM order_items'
    )
    .get() as { min_dt: string; max_dt: string };

  return NextResponse.json({
    outlets: outlets.map((o) => o.name),
    categories: categories.map((c) => c.name),
    dateRange: {
      min: range.min_dt?.slice(0, 10) ?? null,
      max: range.max_dt?.slice(0, 10) ?? null,
    },
  });
}
