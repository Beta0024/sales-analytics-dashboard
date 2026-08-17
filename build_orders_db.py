"""
build_orders_db.py

Converts the raw Excel line-item dataset (~300K rows) into an indexed
SQLite database (orders.db) suitable for fast querying by a dashboard
backend.

Usage:
    python build_orders_db.py --input data.xlsx --output orders.db

What it does:
    1. Reads the Excel file with pandas (openpyxl engine).
    2. Normalizes column names / dtypes.
    3. Adds a computed `Line_Total` column (Price * Quantity).
    4. Writes the line-item table `order_items` to SQLite.
    5. Builds a pre-aggregated `bill_totals` table (one row per BillNo)
       since dashboards usually need order-level totals, not just
       line-item-level totals.
    6. Creates indexes on Order_Datetime, Outlet_Name, and Group (and a
       few other high-value columns) to keep filtered queries fast at
       300K+ rows.

Design notes (for the README / assessment write-up):
    - SQLite is used as a lightweight, file-based, zero-ops database.
      At ~300K rows this comfortably fits SQLite's sweet spot; a
      heavier RDBMS (Postgres/MySQL) would be overkill unless the
      dataset were expected to grow into the tens of millions of rows
      or need concurrent writes.
    - Indexes are added *after* the bulk insert (not before), which is
      much faster than incrementally updating indexes row-by-row
      during insert.
    - `Group` is a SQL reserved word, so it's quoted as "Group" in raw
      SQL and consistently referenced as such in the index definition.
    - A separate `bill_totals` aggregate table trades a small amount
      of extra storage for much faster dashboard summary queries
      (avoids re-aggregating 300K rows on every page load).
"""

import argparse
import sqlite3
import sys
import time
from pathlib import Path

import pandas as pd


REQUIRED_COLUMNS = [
    "BillNo",
    "Outlet_Name",
    "Order_Datetime",
    "Group",
    "Item",
    "Price",
    "Quantity",
    "Order_Type",
    "Settlement",
]


def load_excel(input_path: Path) -> pd.DataFrame:
    print(f"[1/5] Reading Excel file: {input_path} ...")
    t0 = time.time()
    df = pd.read_excel(input_path, engine="openpyxl")
    print(f"      Loaded {len(df):,} rows in {time.time() - t0:.1f}s")

    missing = [c for c in REQUIRED_COLUMNS if c not in df.columns]
    if missing:
        sys.exit(f"ERROR: missing expected columns: {missing}")

    return df


def clean_and_enrich(df: pd.DataFrame) -> pd.DataFrame:
    print("[2/5] Cleaning and enriching data ...")

    # Parse datetime robustly (source format is DD-MM-YYYY HH:MM:SS,
    # but pandas/openpyxl may already hand back real datetimes)
    df["Order_Datetime"] = pd.to_datetime(
        df["Order_Datetime"], dayfirst=True, errors="coerce"
    )

    n_bad_dates = df["Order_Datetime"].isna().sum()
    if n_bad_dates:
        print(f"      WARNING: {n_bad_dates} rows had unparseable dates")

    # Ensure numeric columns are numeric (coerce bad values to NaN -> 0)
    df["Price"] = pd.to_numeric(df["Price"], errors="coerce").fillna(0)
    df["Quantity"] = pd.to_numeric(df["Quantity"], errors="coerce").fillna(0)

    # Computed line-item revenue
    df["Line_Total"] = df["Price"] * df["Quantity"]

    # Handy derived columns for dashboard filtering (date only, and
    # year-month bucket for trend charts)
    df["Order_Date"] = df["Order_Datetime"].dt.date.astype(str)
    df["Order_YearMonth"] = df["Order_Datetime"].dt.to_period("M").astype(str)

    # Store datetime as ISO string for SQLite (SQLite has no native
    # datetime type; ISO 8601 strings sort correctly and are easy to
    # query/filter with BETWEEN / date() functions)
    df["Order_Datetime"] = df["Order_Datetime"].dt.strftime("%Y-%m-%d %H:%M:%S")

    return df


def write_line_items(df: pd.DataFrame, conn: sqlite3.Connection) -> None:
    print("[3/5] Writing order_items table ...")
    t0 = time.time()
    df.to_sql("order_items", conn, if_exists="replace", index=False, chunksize=10000)
    print(f"      Wrote {len(df):,} rows in {time.time() - t0:.1f}s")


def write_bill_totals(conn: sqlite3.Connection) -> None:
    print("[4/5] Building bill_totals aggregate table ...")
    t0 = time.time()
    conn.execute("DROP TABLE IF EXISTS bill_totals")
    conn.execute(
        """
        CREATE TABLE bill_totals AS
        SELECT
            BillNo,
            Outlet_Name,
            Brand,
            Order_Type,
            Settlement,
            MIN(Order_Datetime)  AS Order_Datetime,
            MIN(Order_Date)      AS Order_Date,
            MIN(Order_YearMonth) AS Order_YearMonth,
            COUNT(*)             AS Item_Count,
            SUM(Quantity)        AS Total_Quantity,
            SUM(Line_Total)      AS Bill_Total
        FROM order_items
        GROUP BY BillNo
        """
    )
    conn.commit()
    n = conn.execute("SELECT COUNT(*) FROM bill_totals").fetchone()[0]
    print(f"      Built {n:,} aggregated bills in {time.time() - t0:.1f}s")


def build_indexes(conn: sqlite3.Connection) -> None:
    print("[5/5] Creating indexes ...")
    t0 = time.time()

    index_statements = [
        # order_items: the line-item detail table
        'CREATE INDEX IF NOT EXISTS idx_items_datetime ON order_items ("Order_Datetime")',
        'CREATE INDEX IF NOT EXISTS idx_items_outlet   ON order_items ("Outlet_Name")',
        'CREATE INDEX IF NOT EXISTS idx_items_group    ON order_items ("Group")',
        'CREATE INDEX IF NOT EXISTS idx_items_billno   ON order_items ("BillNo")',
        'CREATE INDEX IF NOT EXISTS idx_items_ordertype ON order_items ("Order_Type")',
        # composite index for the common "date range + outlet" filter pattern
        'CREATE INDEX IF NOT EXISTS idx_items_datetime_outlet ON order_items ("Order_Datetime", "Outlet_Name")',

        # bill_totals: the pre-aggregated order-level table
        'CREATE INDEX IF NOT EXISTS idx_bills_datetime ON bill_totals ("Order_Datetime")',
        'CREATE INDEX IF NOT EXISTS idx_bills_outlet   ON bill_totals ("Outlet_Name")',
        'CREATE INDEX IF NOT EXISTS idx_bills_billno   ON bill_totals ("BillNo")',
    ]

    for stmt in index_statements:
        conn.execute(stmt)

    conn.commit()
    print(f"      Created {len(index_statements)} indexes in {time.time() - t0:.1f}s")


def optimize(conn: sqlite3.Connection) -> None:
    # ANALYZE lets SQLite's query planner make better use of the new
    # indexes; VACUUM reclaims space and defragments the file.
    conn.execute("ANALYZE")
    conn.execute("VACUUM")
    conn.commit()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", default="data.xlsx", help="Path to source Excel file")
    parser.add_argument("--output", default="orders.db", help="Path to output SQLite file")
    args = parser.parse_args()

    input_path = Path(args.input)
    output_path = Path(args.output)

    if not input_path.exists():
        sys.exit(f"ERROR: input file not found: {input_path}")

    if output_path.exists():
        output_path.unlink()

    df = load_excel(input_path)
    df = clean_and_enrich(df)

    conn = sqlite3.connect(output_path)
    try:
        # Bulk-load first, index second: much faster than indexing
        # incrementally during insert.
        write_line_items(df, conn)
        write_bill_totals(conn)
        build_indexes(conn)
        optimize(conn)
    finally:
        conn.close()

    size_mb = output_path.stat().st_size / (1024 * 1024)
    print(f"\nDone. {output_path} ready ({size_mb:.1f} MB).")


if __name__ == "__main__":
    main()
