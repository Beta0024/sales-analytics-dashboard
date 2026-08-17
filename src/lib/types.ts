export interface FilterState {
  from: string;
  to: string;
  outlet: string;
  category: string;
}

export interface MetaResponse {
  outlets: string[];
  categories: string[];
  dateRange: { min: string | null; max: string | null };
}

export interface KpiResponse {
  totalRevenue: number;
  totalOrders: number;
  totalLineItems: number;
  avgBillValue: number;
  topCategory: string | null;
  topCategoryRevenue: number;
}

export interface TrendPoint {
  date: string;
  revenue: number;
  orders: number;
}

export interface CategoryRow {
  category: string;
  revenue: number;
  units: number;
}

export interface OutletRow {
  outlet: string;
  revenue: number;
  orders: number;
}

export interface SettlementRow {
  channel: string;
  revenue: number;
  orders: number;
}
