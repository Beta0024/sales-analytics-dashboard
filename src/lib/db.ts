import Database from 'better-sqlite3';
import path from 'path';

// A single read-only connection is reused across API route invocations
// (Next.js keeps the Node.js module cache warm between requests in the
// same server process/lambda instance).
let db: Database.Database | null = null;

export function getDb(): Database.Database {
  if (db) return db;

  const dbPath = path.join(process.cwd(), 'orders.db');
  // Opened readonly: the dashboard never writes to orders.db, and a
  // readonly connection can't set journal_mode (that itself requires a
  // write), so we skip pragma tuning here.
  db = new Database(dbPath, { readonly: true, fileMustExist: true });
  return db;
}

export interface OrderFilters {
  from?: string | null; // YYYY-MM-DD
  to?: string | null; // YYYY-MM-DD
  outlet?: string | null; // 'all' or a specific Outlet_Name
  category?: string | null; // 'all' or a specific Group
}

/**
 * Builds a shared WHERE clause + params array for the order_items table
 * from the standard filter set used across every API route. Centralizing
 * this keeps the SQL consistent between the KPI, chart, and trend
 * endpoints, and keeps user input out of raw string interpolation.
 */
export function buildWhere(filters: OrderFilters): { clause: string; params: unknown[] } {
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (filters.from) {
    conditions.push('"Order_Datetime" >= ?');
    params.push(`${filters.from} 00:00:00`);
  }
  if (filters.to) {
    conditions.push('"Order_Datetime" <= ?');
    params.push(`${filters.to} 23:59:59`);
  }
  if (filters.outlet && filters.outlet !== 'all') {
    conditions.push('"Outlet_Name" = ?');
    params.push(filters.outlet);
  }
  if (filters.category && filters.category !== 'all') {
    conditions.push('"Group" = ?');
    params.push(filters.category);
  }

  const clause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return { clause, params };
}

export function parseFilters(searchParams: URLSearchParams): OrderFilters {
  return {
    from: searchParams.get('from'),
    to: searchParams.get('to'),
    outlet: searchParams.get('outlet'),
    category: searchParams.get('category'),
  };
}
