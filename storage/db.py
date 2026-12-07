"""
storage/db.py - MySQL Database Manager & CRUD Engine for Nexstock
Provides full Create, Read, Update, Delete operations on MySQL Server 8.0
with persistence and SQL dump export.
"""
import os
import json
from datetime import datetime, date, timedelta
import pymysql
import pymysql.cursors
import pandas as pd
import numpy as np

CONFIG_PATH = os.path.join(os.path.dirname(__file__), "db_config.json")
SCHEMA_PATH = os.path.join(os.path.dirname(__file__), "schema.sql")
BACKUP_PATH = os.path.join(os.path.dirname(__file__), "backup.sql")


def load_config():
    if os.path.exists(CONFIG_PATH):
        with open(CONFIG_PATH, "r") as f:
            return json.load(f)
    return {
        "host": "localhost",
        "port": 3306,
        "user": "root",
        "password": "",
        "database": "nexstock"
    }


def get_connection(use_database=True):
    cfg = load_config()
    kwargs = {
        "host": cfg.get("host", "localhost"),
        "port": int(cfg.get("port", 3306)),
        "user": cfg.get("user", "root"),
        "password": cfg.get("password", ""),
        "charset": "utf8mb4",
        "cursorclass": pymysql.cursors.DictCursor,
        "autocommit": True,
    }
    if use_database:
        kwargs["database"] = cfg.get("database", "nexstock")
    return pymysql.connect(**kwargs)


def init_db():
    """Create database and tables from schema.sql."""
    cfg = load_config()
    db_name = cfg.get("database", "nexstock")

    # Connect to MySQL server without choosing database first
    conn = get_connection(use_database=False)
    with conn.cursor() as cur:
        cur.execute(f"CREATE DATABASE IF NOT EXISTS `{db_name}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;")
    conn.close()

    # Now connect directly to the database and run schema statements
    conn = get_connection(use_database=True)
    with open(SCHEMA_PATH, "r", encoding="utf-8") as f:
        schema_sql = f.read()

    # Execute individual SQL statements separated by ';'
    statements = [s.strip() for s in schema_sql.split(";") if s.strip()]
    with conn.cursor() as cur:
        for stmt in statements:
            # Skip USE or CREATE DATABASE as we already connected to target db
            if stmt.upper().startswith("USE ") or stmt.upper().startswith("CREATE DATABASE"):
                continue
            cur.execute(stmt)
        _ensure_trash_tables(cur)
    conn.close()
    return True


# =============================================================================
# CRUD: CREATE
# =============================================================================

def create_product(code, name, price, stock, regions, lead_time=7, perishable=False, shelf_days=None,
                   weekly_sales=None, est_demand=None, source="user"):
    """
    [CREATE] Add a new product to the database with regional inventory and sales history.
    """
    conn = get_connection()
    today = date.today().isoformat()
    ptype = "Perishable" if perishable else "Non-perishable"
    code = str(code).strip()
    name = str(name).strip()

    with conn.cursor() as cur:
        # 1. Insert into products
        cur.execute("""
            INSERT INTO products(stock_code, name, unit_price, product_type, shelf_life_days,
                                expiry_entered_on, source, est_weekly_demand, date_added, is_deleted)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 0)
            ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                unit_price = VALUES(unit_price),
                product_type = VALUES(product_type),
                shelf_life_days = VALUES(shelf_life_days),
                expiry_entered_on = VALUES(expiry_entered_on),
                source = VALUES(source),
                est_weekly_demand = VALUES(est_weekly_demand),
                is_deleted = 0
        """, (code, name, price, ptype, shelf_days if perishable else None,
              today if perishable else None, source, est_demand, today))

        # 2. Insert into inventory for each region
        for r in regions:
            cur.execute("""
                INSERT INTO inventory(stock_code, region, current_stock, lead_time_days, stock_source)
                VALUES (%s, %s, %s, %s, 'user-provided')
                ON DUPLICATE KEY UPDATE
                    current_stock = VALUES(current_stock),
                    lead_time_days = VALUES(lead_time_days),
                    stock_source = 'user-provided'
            """, (code, r, stock, lead_time))

            # 3. Weekly sales history
            if weekly_sales:
                cur.execute("DELETE FROM weekly_sales WHERE stock_code=%s AND region=%s", (code, r))
                for i, q in enumerate(weekly_sales):
                    cur.execute("""
                        INSERT INTO weekly_sales(stock_code, region, week_idx, quantity)
                        VALUES (%s, %s, %s, %s)
                    """, (code, r, i, float(q)))

        # 4. Remove from deleted_products if it was previously removed
        cur.execute("DELETE FROM deleted_products WHERE stock_code=%s", (code,))

    conn.close()
    return True


# =============================================================================
# CRUD: READ
# =============================================================================

def read_products():
    """[READ] Get all active products from MySQL."""
    conn = get_connection()
    df = pd.read_sql("SELECT * FROM products WHERE is_deleted=0", conn)
    conn.close()
    return df


def read_inventory():
    """[READ] Get regional warehouse stock from MySQL."""
    conn = get_connection()
    df = pd.read_sql("SELECT * FROM inventory", conn)
    conn.close()
    return df


def read_weekly_sales():
    """[READ] Get weekly sales from MySQL."""
    conn = get_connection()
    df = pd.read_sql("SELECT * FROM weekly_sales", conn)
    conn.close()
    return df


def read_deleted_codes():
    """[READ] Get all deleted stock codes."""
    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("SELECT stock_code FROM deleted_products")
        rows = cur.fetchall()
    conn.close()
    return set(r["stock_code"] for r in rows)


def get_db_status():
    """[READ] Check connection and table statistics."""
    try:
        conn = get_connection()
        with conn.cursor() as cur:
            cur.execute("SELECT COUNT(*) AS c FROM products WHERE is_deleted=0")
            prod_count = cur.fetchone()["c"]
            cur.execute("SELECT COUNT(*) AS c FROM inventory")
            inv_count = cur.fetchone()["c"]
            cur.execute("SELECT COUNT(*) AS c FROM master_records")
            master_count = cur.fetchone()["c"]
            cur.execute("SELECT COUNT(*) AS c FROM deleted_products")
            deleted_count = cur.fetchone()["c"]
        conn.close()
        return {
            "connected": True,
            "database": load_config().get("database", "nexstock"),
            "host": load_config().get("host", "localhost"),
            "port": load_config().get("port", 3306),
            "products_count": prod_count,
            "inventory_count": inv_count,
            "master_count": master_count,
            "deleted_count": deleted_count,
        }
    except Exception as e:
        return {
            "connected": False,
            "error": str(e),
        }


# =============================================================================
# CRUD: UPDATE
# =============================================================================

def update_product_stock(code, region, stock, lead_time):
    """[UPDATE] Update warehouse stock and lead time for a product in a region."""
    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute("""
            INSERT INTO inventory(stock_code, region, current_stock, lead_time_days, stock_source)
            VALUES (%s, %s, %s, %s, 'user-provided')
            ON DUPLICATE KEY UPDATE
                current_stock = VALUES(current_stock),
                lead_time_days = VALUES(lead_time_days),
                stock_source = 'user-provided'
        """, (str(code).strip(), region, float(stock), int(lead_time)))
    conn.close()
    return True


def _clean_name(val):
    if val is None or pd.isna(val):
        return None
    s = str(val).strip()
    if not s or s.lower() in ("product", "nan", "none"):
        return None
    return s


def update_product(code, region=None, name=None, price=None, stock=None, lead_time=None, perishable=None, shelf_days=None, est_demand=None):
    """[UPDATE] Comprehensive product update across MySQL products, inventory, and master_records."""
    code = str(code).strip()
    conn = get_connection()
    today = date.today().isoformat()
    ptype = "Perishable" if perishable else "Non-perishable"
    clean_input_name = _clean_name(name)

    with conn.cursor() as cur:
        # Resolve existing name if not provided
        if not clean_input_name:
            cur.execute("SELECT name FROM products WHERE stock_code=%s AND is_deleted=0", (code,))
            ex_row = cur.fetchone()
            ex_name = _clean_name(ex_row.get("name")) if ex_row else None
            if ex_name:
                resolved_name = ex_name
            else:
                cur.execute("SELECT description FROM master_records WHERE stock_code=%s LIMIT 1", (code,))
                m_row = cur.fetchone()
                resolved_name = (_clean_name(m_row.get("description")) if m_row else None) or "PRODUCT"
        else:
            resolved_name = clean_input_name

        # 1. Update products table
        updates = []
        params = []
        if clean_input_name:
            updates.append("name = %s")
            params.append(clean_input_name)
        if price is not None and float(price) > 0:
            updates.append("unit_price = %s")
            params.append(float(price))
        if perishable is not None:
            updates.append("product_type = %s")
            params.append(ptype)
            updates.append("shelf_life_days = %s")
            params.append(int(shelf_days) if perishable and shelf_days else None)
            updates.append("expiry_entered_on = %s")
            params.append(today if perishable else None)
        if est_demand is not None:
            updates.append("est_weekly_demand = %s")
            params.append(float(est_demand) if float(est_demand) > 0 else None)

        if updates:
            sql = f"""
                INSERT INTO products (stock_code, name, unit_price, product_type, shelf_life_days, expiry_entered_on, source, est_weekly_demand, is_deleted)
                VALUES (%s, %s, %s, %s, %s, %s, 'dataset', %s, 0)
                ON DUPLICATE KEY UPDATE {', '.join(updates)}
            """
            cur.execute(sql, (
                code,
                resolved_name,
                float(price) if price else 0.0,
                ptype,
                int(shelf_days) if perishable and shelf_days else None,
                today if perishable else None,
                float(est_demand) if (est_demand and float(est_demand) > 0) else None,
                *params
            ))

        # 2. Update inventory table
        if stock is not None or lead_time is not None:
            s_val = float(stock) if stock is not None else 0.0
            l_val = int(lead_time) if lead_time is not None else 7

            if region and region != "All":
                cur.execute("""
                    INSERT INTO inventory (stock_code, region, current_stock, lead_time_days, stock_source)
                    VALUES (%s, %s, %s, %s, 'user-provided')
                    ON DUPLICATE KEY UPDATE
                        current_stock = %s,
                        lead_time_days = %s,
                        stock_source = 'user-provided'
                """, (code, region, s_val, l_val, s_val, l_val))
            else:
                cur.execute("""
                    UPDATE inventory
                    SET current_stock = %s, lead_time_days = %s, stock_source = 'user-provided'
                    WHERE stock_code = %s
                """, (s_val, l_val, code))

    conn.close()
    return True


def sync_master_records(master_df):
    """[UPDATE] Sync the entire calculated master DataFrame to MySQL master_records."""
    if master_df.empty:
        return
    conn = get_connection()
    records = master_df.replace({np.nan: None}).to_dict(orient="records")

    cols = [
        "stock_code", "region", "description", "source", "forecast_confidence",
        "unit_price", "demand_class", "avg_weekly_demand_8w", "current_stock",
        "stock_source", "lead_time_days", "product_type", "forecast_next_week",
        "lead_time_demand", "safety_stock", "reorder_point", "days_of_cover",
        "risk_level", "risk_score", "shelf_life_days", "days_to_expiry",
        "expiry_status", "expected_sold_before_expiry", "wastage_units",
        "wastage_value", "recommended_order_qty", "order_value_gbp",
        "order_cost_est_gbp", "reorder_status", "discount_pct",
        "discount_reason", "discounted_price", "new_weekly_demand_est",
        "days_to_clear_before", "days_to_clear_after", "weekly_revenue_change",
        "weekly_margin_change", "action"
    ]
    col_str = ", ".join(cols)
    placeholders = ", ".join(["%s"] * len(cols))
    update_str = ", ".join([f"{c}=VALUES({c})" for c in cols if c not in ("stock_code", "region")])

    sql = f"INSERT INTO master_records ({col_str}) VALUES ({placeholders}) ON DUPLICATE KEY UPDATE {update_str}"

    data_tuples = []
    for r in records:
        data_tuples.append(tuple(r.get(c) for c in cols))

    with conn.cursor() as cur:
        cur.executemany(sql, data_tuples)
    conn.close()


# =============================================================================
# CRUD: DELETE
# =============================================================================

def delete_product(code, reason="Deleted via website"):
    """
    [DELETE] Permanently delete a product across all MySQL tables.
    Also registers the code in deleted_products so it is persistently excluded.
    """
    code = str(code).strip()
    conn = get_connection()
    with conn.cursor() as cur:
        # 1. Register in deleted_products
        cur.execute("""
            INSERT INTO deleted_products(stock_code, deleted_at, reason)
            VALUES (%s, CURRENT_TIMESTAMP, %s)
            ON DUPLICATE KEY UPDATE deleted_at = CURRENT_TIMESTAMP, reason = VALUES(reason)
        """, (code, reason))

        # 2. Mark deleted in products table
        cur.execute("UPDATE products SET is_deleted = 1 WHERE stock_code = %s", (code,))

        # 3. Delete from inventory
        cur.execute("DELETE FROM inventory WHERE stock_code = %s", (code,))

        # 4. Delete from weekly_sales
        cur.execute("DELETE FROM weekly_sales WHERE stock_code = %s", (code,))

        # 5. Delete from master_records
        cur.execute("DELETE FROM master_records WHERE stock_code = %s", (code,))

    # 6. Delete from purchase_orders & trash_bin (+ trash_snapshots via FK or explicit)
        try:
            cur.execute("DELETE FROM purchase_orders WHERE stock_code = %s", (code,))
        except Exception:
            pass
        try:
            cur.execute("DELETE FROM trash_snapshots WHERE stock_code = %s", (code,))
        except Exception:
            pass
        try:
            cur.execute("DELETE FROM trash_bin WHERE stock_code = %s", (code,))
        except Exception:
            pass

    conn.close()
    return True


# =============================================================================
# TRASH BIN (SOFT DELETE, RESTORE, PERMANENT DELETE)
# =============================================================================

_TRASH_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS trash_bin (
    stock_code VARCHAR(64) NOT NULL,
    description VARCHAR(255) NOT NULL,
    source VARCHAR(32) NOT NULL DEFAULT 'dataset',
    unit_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    total_stock FLOAT NOT NULL DEFAULT 0,
    forecast_next_week FLOAT NOT NULL DEFAULT 0,
    inventory_value_gbp DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    weekly_revenue_gbp DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    region_count INT NOT NULL DEFAULT 0,
    deleted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (stock_code)
) ENGINE=InnoDB;
"""

_TRASH_SNAPSHOT_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS trash_snapshots (
    stock_code VARCHAR(64) NOT NULL,
    regions_json TEXT NOT NULL,
    snapshot_json LONGTEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (stock_code),
    CONSTRAINT fk_trash_snapshot_sku FOREIGN KEY (stock_code)
        REFERENCES trash_bin(stock_code) ON DELETE CASCADE
) ENGINE=InnoDB;
"""

_TRASH_VIEW_SQL = """
CREATE OR REPLACE VIEW trash_view AS
SELECT
    stock_code AS code,
    LEFT(description, 26) AS product,
    unit_price AS price,
    ROUND(total_stock, 0) AS stock,
    inventory_value_gbp AS inv_gbp,
    weekly_revenue_gbp AS rev_gbp,
    region_count AS regs,
    DATE_FORMAT(deleted_at, '%Y-%m-%d %H:%i') AS deleted_at
FROM trash_bin
ORDER BY deleted_at DESC, stock_code ASC;
"""


def _ensure_trash_tables(cur):
    """Ensure normalized trash_bin + trash_snapshots + compact trash_view exist, migrating legacy inline JSON columns."""
    cur.execute(_TRASH_TABLE_SQL)
    cur.execute(_TRASH_SNAPSHOT_TABLE_SQL)
    cur.execute("SHOW COLUMNS FROM trash_bin")
    cols = {r["Field"] for r in cur.fetchall()}

    if "region_count" not in cols:
        cur.execute("ALTER TABLE trash_bin ADD COLUMN region_count INT NOT NULL DEFAULT 0 AFTER weekly_revenue_gbp")

    if "snapshot_json" in cols or "regions_json" in cols:
        reg_col = "regions_json" if "regions_json" in cols else "'[]'"
        snap_col = "snapshot_json" if "snapshot_json" in cols else "'{}'"
        cur.execute(f"""
            INSERT INTO trash_snapshots(stock_code, regions_json, snapshot_json)
            SELECT stock_code, COALESCE({reg_col}, '[]'), COALESCE({snap_col}, '{{}}')
            FROM trash_bin
            ON DUPLICATE KEY UPDATE
                regions_json = VALUES(regions_json),
                snapshot_json = VALUES(snapshot_json)
        """)
        if "regions_json" in cols:
            cur.execute("SELECT stock_code, regions_json FROM trash_bin")
            for r in cur.fetchall():
                try:
                    n_reg = len(json.loads(r.get("regions_json") or "[]"))
                except Exception:
                    n_reg = 0
                cur.execute("UPDATE trash_bin SET region_count = %s WHERE stock_code = %s", (n_reg, r["stock_code"]))
            cur.execute("ALTER TABLE trash_bin DROP COLUMN regions_json")
        if "snapshot_json" in cols:
            cur.execute("ALTER TABLE trash_bin DROP COLUMN snapshot_json")
    cur.execute(_TRASH_VIEW_SQL)


def _json_serialize(obj):
    return json.dumps(obj, default=lambda x: float(x) if hasattr(x, "as_tuple") else str(x))


def _serialize_trash_row(row):
    if not row:
        return None
    try:
        regions = json.loads(row.get("regions_json") or "[]")
    except Exception:
        regions = []
    return {
        "stock_code": str(row["stock_code"]),
        "description": str(row.get("description") or row["stock_code"]),
        "source": str(row.get("source") or "dataset"),
        "unit_price": float(row.get("unit_price") or 0.0),
        "total_stock": float(row.get("total_stock") or 0.0),
        "forecast_next_week": float(row.get("forecast_next_week") or 0.0),
        "inventory_value_gbp": float(row.get("inventory_value_gbp") or 0.0),
        "weekly_revenue_gbp": float(row.get("weekly_revenue_gbp") or 0.0),
        "regions": regions,
        "deleted_at": str(row["deleted_at"]) if row.get("deleted_at") else None,
    }


def read_trash_bin():
    """[READ] Get all products currently in the Trash Bin."""
    conn = get_connection()
    with conn.cursor() as cur:
        _ensure_trash_tables(cur)
        cur.execute("""
            SELECT tb.*, ts.regions_json
            FROM trash_bin tb
            LEFT JOIN trash_snapshots ts ON ts.stock_code = tb.stock_code
            ORDER BY tb.deleted_at DESC, tb.stock_code ASC
        """)
        rows = cur.fetchall()
    conn.close()
    return [_serialize_trash_row(r) for r in rows]


def trash_product(code, master_df=None):
    """Move a product into the Trash Bin while saving a full restore snapshot."""
    code = str(code).strip()
    conn = get_connection()
    with conn.cursor() as cur:
        _ensure_trash_tables(cur)

        cur.execute("SELECT * FROM products WHERE stock_code = %s", (code,))
        prod_row = cur.fetchone()
        cur.execute("SELECT * FROM inventory WHERE stock_code = %s", (code,))
        inv_rows = cur.fetchall()
        cur.execute("SELECT * FROM weekly_sales WHERE stock_code = %s", (code,))
        ws_rows = cur.fetchall()
        try:
            cur.execute("SELECT * FROM purchase_orders WHERE stock_code = %s", (code,))
            po_rows = cur.fetchall()
        except Exception:
            po_rows = []

        # Compute revenue & stock summary from active master_df or master_records
        desc = _clean_name(prod_row.get("name")) if prod_row else None
        source = (prod_row.get("source") if prod_row else None) or "dataset"
        unit_price = float(prod_row.get("unit_price") or 0.0) if prod_row else 0.0
        total_stock = sum(float(r.get("current_stock") or 0.0) for r in inv_rows)
        forecast_sum = 0.0
        inv_value = 0.0
        weekly_rev = 0.0
        regions = sorted(list({str(r["region"]) for r in inv_rows}))

        if master_df is not None and not master_df.empty:
            sub = master_df[master_df["stock_code"].astype(str).str.strip() == code]
            if not sub.empty:
                desc = _clean_name(sub.iloc[0].get("description")) or desc or code
                source = str(sub.iloc[0].get("source") or source)
                unit_price = float(sub.iloc[0].get("unit_price") or unit_price or 0.0)
                total_stock = float(pd.to_numeric(sub["current_stock"], errors="coerce").fillna(0.0).sum())
                forecast_sum = float(pd.to_numeric(sub["forecast_next_week"], errors="coerce").fillna(0.0).sum())
                prices = pd.to_numeric(sub["unit_price"], errors="coerce").fillna(unit_price)
                stocks = pd.to_numeric(sub["current_stock"], errors="coerce").fillna(0.0)
                fcs = pd.to_numeric(sub["forecast_next_week"], errors="coerce").fillna(0.0)
                inv_value = round(float((stocks * prices).sum()), 2)
                weekly_rev = round(float((fcs * prices).sum()), 2)
                regions = sorted(list({str(x) for x in sub["region"].tolist()}))
        else:
            cur.execute("SELECT * FROM master_records WHERE stock_code = %s", (code,))
            m_rows = cur.fetchall()
            if m_rows:
                desc = _clean_name(m_rows[0].get("description")) or desc or code
                source = str(m_rows[0].get("source") or source)
                unit_price = float(m_rows[0].get("unit_price") or unit_price or 0.0)
                total_stock = sum(float(r.get("current_stock") or 0.0) for r in m_rows)
                forecast_sum = sum(float(r.get("forecast_next_week") or 0.0) for r in m_rows)
                inv_value = round(sum(float(r.get("current_stock") or 0.0) * float(r.get("unit_price") or 0.0) for r in m_rows), 2)
                weekly_rev = round(sum(float(r.get("forecast_next_week") or 0.0) * float(r.get("unit_price") or 0.0) for r in m_rows), 2)
                regions = sorted(list({str(r["region"]) for r in m_rows}))

        desc = desc or code
        snapshot = {
            "product": prod_row,
            "inventory": inv_rows,
            "weekly_sales": ws_rows,
            "purchase_orders": po_rows,
        }
        reg_json = _json_serialize(regions)
        snap_json = _json_serialize(snapshot)

        cur.execute("""
            INSERT INTO trash_bin(stock_code, description, source, unit_price, total_stock, forecast_next_week,
                                  inventory_value_gbp, weekly_revenue_gbp, region_count, deleted_at)
            VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, CURRENT_TIMESTAMP)
            ON DUPLICATE KEY UPDATE
                description = VALUES(description),
                source = VALUES(source),
                unit_price = VALUES(unit_price),
                total_stock = VALUES(total_stock),
                forecast_next_week = VALUES(forecast_next_week),
                inventory_value_gbp = VALUES(inventory_value_gbp),
                weekly_revenue_gbp = VALUES(weekly_revenue_gbp),
                region_count = VALUES(region_count),
                deleted_at = CURRENT_TIMESTAMP
        """, (
            code, desc, source, round(unit_price, 2), total_stock, round(forecast_sum, 2),
            inv_value, weekly_rev, len(regions)
        ))

        cur.execute("""
            INSERT INTO trash_snapshots(stock_code, regions_json, snapshot_json)
            VALUES (%s, %s, %s)
            ON DUPLICATE KEY UPDATE
                regions_json = VALUES(regions_json),
                snapshot_json = VALUES(snapshot_json)
        """, (code, reg_json, snap_json))

        # Remove from active tables while keeping code excluded via deleted_products
        cur.execute("""
            INSERT INTO deleted_products(stock_code, deleted_at, reason)
            VALUES (%s, CURRENT_TIMESTAMP, 'Moved to Trash Bin')
            ON DUPLICATE KEY UPDATE deleted_at = CURRENT_TIMESTAMP, reason = 'Moved to Trash Bin'
        """, (code,))
        cur.execute("UPDATE products SET is_deleted = 1 WHERE stock_code = %s", (code,))
        cur.execute("DELETE FROM inventory WHERE stock_code = %s", (code,))
        cur.execute("DELETE FROM weekly_sales WHERE stock_code = %s", (code,))
        cur.execute("DELETE FROM master_records WHERE stock_code = %s", (code,))
        try:
            cur.execute("DELETE FROM purchase_orders WHERE stock_code = %s", (code,))
        except Exception:
            pass

        cur.execute("""
            SELECT tb.*, ts.regions_json
            FROM trash_bin tb
            LEFT JOIN trash_snapshots ts ON ts.stock_code = tb.stock_code
            WHERE tb.stock_code = %s
        """, (code,))
        trashed_row = cur.fetchone()
    conn.close()
    return _serialize_trash_row(trashed_row)


def restore_from_trash(code):
    """Restore a trashed product and all its overrides, sales history, and POs back to active state."""
    code = str(code).strip()
    conn = get_connection()
    with conn.cursor() as cur:
        _ensure_trash_tables(cur)
        cur.execute("""
            SELECT tb.*, ts.snapshot_json
            FROM trash_bin tb
            LEFT JOIN trash_snapshots ts ON ts.stock_code = tb.stock_code
            WHERE tb.stock_code = %s
        """, (code,))
        row = cur.fetchone()
        if not row:
            conn.close()
            return False

        snap = json.loads(row.get("snapshot_json") or "{}")
        prod = snap.get("product")
        if prod:
            cur.execute("""
                INSERT INTO products(stock_code, name, unit_price, product_type, shelf_life_days,
                                     expiry_entered_on, source, est_weekly_demand, date_added, is_deleted)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 0)
                ON DUPLICATE KEY UPDATE
                    name = VALUES(name),
                    unit_price = VALUES(unit_price),
                    product_type = VALUES(product_type),
                    shelf_life_days = VALUES(shelf_life_days),
                    expiry_entered_on = VALUES(expiry_entered_on),
                    source = VALUES(source),
                    est_weekly_demand = VALUES(est_weekly_demand),
                    date_added = VALUES(date_added),
                    is_deleted = 0
            """, (
                code,
                prod.get("name") or row.get("description") or code,
                float(prod.get("unit_price") or 0.0),
                prod.get("product_type") or "Non-perishable",
                prod.get("shelf_life_days"),
                prod.get("expiry_entered_on"),
                prod.get("source") or "dataset",
                prod.get("est_weekly_demand"),
                prod.get("date_added"),
            ))
        else:
            cur.execute("UPDATE products SET is_deleted = 0 WHERE stock_code = %s", (code,))

        for inv in (snap.get("inventory") or []):
            cur.execute("""
                INSERT INTO inventory(stock_code, region, current_stock, lead_time_days, stock_source)
                VALUES (%s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE
                    current_stock = VALUES(current_stock),
                    lead_time_days = VALUES(lead_time_days),
                    stock_source = VALUES(stock_source)
            """, (
                code,
                inv["region"],
                float(inv.get("current_stock") or 0.0),
                int(inv.get("lead_time_days") or 7),
                inv.get("stock_source") or "simulated",
            ))

        for ws in (snap.get("weekly_sales") or []):
            cur.execute("""
                INSERT INTO weekly_sales(stock_code, region, week_idx, quantity)
                VALUES (%s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE quantity = VALUES(quantity)
            """, (
                code,
                ws["region"],
                int(ws["week_idx"]),
                float(ws.get("quantity") or 0.0),
            ))

        po_list = snap.get("purchase_orders") or []
        if po_list:
            cur.execute(_PO_TABLE_SQL)
            for po in po_list:
                cur.execute("""
                    INSERT INTO purchase_orders(stock_code, region, ordered_qty, order_cost_est_gbp,
                                                status, ordered_at, expected_arrival_date, received_at)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                """, (
                    code,
                    po["region"],
                    int(po["ordered_qty"]),
                    float(po.get("order_cost_est_gbp") or 0.0),
                    po.get("status") or "Ordered",
                    po["ordered_at"],
                    po["expected_arrival_date"],
                    po.get("received_at"),
                ))

        cur.execute("DELETE FROM deleted_products WHERE stock_code = %s", (code,))
        cur.execute("DELETE FROM trash_snapshots WHERE stock_code = %s", (code,))
        cur.execute("DELETE FROM trash_bin WHERE stock_code = %s", (code,))
    conn.close()
    return True


def permanent_delete_from_trash(code):
    """Permanently delete a product from the Trash Bin and all active tables."""
    code = str(code).strip()
    conn = get_connection()
    with conn.cursor() as cur:
        _ensure_trash_tables(cur)
        cur.execute("SELECT source FROM trash_bin WHERE stock_code = %s", (code,))
        t_row = cur.fetchone()
        source = (t_row.get("source") if t_row else None) or "dataset"

        cur.execute("DELETE FROM trash_snapshots WHERE stock_code = %s", (code,))
        cur.execute("DELETE FROM trash_bin WHERE stock_code = %s", (code,))
        cur.execute("DELETE FROM inventory WHERE stock_code = %s", (code,))
        cur.execute("DELETE FROM weekly_sales WHERE stock_code = %s", (code,))
        cur.execute("DELETE FROM master_records WHERE stock_code = %s", (code,))
        try:
            cur.execute("DELETE FROM purchase_orders WHERE stock_code = %s", (code,))
        except Exception:
            pass
        cur.execute("DELETE FROM products WHERE stock_code = %s", (code,))

        if source.startswith("user"):
            cur.execute("DELETE FROM deleted_products WHERE stock_code = %s", (code,))
        else:
            cur.execute("""
                INSERT INTO deleted_products(stock_code, deleted_at, reason)
                VALUES (%s, CURRENT_TIMESTAMP, 'Permanently deleted from Trash Bin')
                ON DUPLICATE KEY UPDATE deleted_at = CURRENT_TIMESTAMP, reason = 'Permanently deleted from Trash Bin'
            """, (code,))
    conn.close()
    return True


def empty_trash():
    """Permanently delete all products currently in the Trash Bin."""
    items = read_trash_bin()
    for item in items:
        permanent_delete_from_trash(item["stock_code"])
    return len(items)


# =============================================================================
# PURCHASE ORDERS (PO) TRACKING
# =============================================================================

_PO_TABLE_SQL = """
CREATE TABLE IF NOT EXISTS purchase_orders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    stock_code VARCHAR(64) NOT NULL,
    region VARCHAR(64) NOT NULL,
    ordered_qty INT NOT NULL,
    order_cost_est_gbp DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    status VARCHAR(24) NOT NULL DEFAULT 'Ordered',
    ordered_at DATE NOT NULL,
    expected_arrival_date DATE NOT NULL,
    received_at DATE NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_po_sku_region_status (stock_code, region, status)
) ENGINE=InnoDB;
"""


def _serialize_po_row(row):
    if not row:
        return None
    return {
        "id": int(row["id"]),
        "stock_code": str(row["stock_code"]),
        "region": str(row["region"]),
        "ordered_qty": int(row["ordered_qty"]),
        "order_cost_est_gbp": float(row.get("order_cost_est_gbp") or 0.0),
        "status": str(row["status"]),
        "ordered_at": str(row["ordered_at"]) if row.get("ordered_at") else None,
        "expected_arrival_date": str(row["expected_arrival_date"]) if row.get("expected_arrival_date") else None,
        "received_at": str(row["received_at"]) if row.get("received_at") else None,
    }


def read_active_purchase_orders():
    """[READ] Get all currently open ('Ordered') purchase orders."""
    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute(_PO_TABLE_SQL)
        cur.execute(
            "SELECT * FROM purchase_orders WHERE status = 'Ordered' ORDER BY expected_arrival_date ASC, id DESC"
        )
        rows = cur.fetchall()
    conn.close()
    return [_serialize_po_row(r) for r in rows]


def create_purchase_order(code, region, ordered_qty, order_cost_est_gbp=0.0, lead_time_days=7, expected_arrival_date=None):
    """[CREATE/UPDATE] Mark an item-region reorder as Ordered with expected arrival date."""
    code = str(code).strip()
    region = str(region).strip()
    qty = int(round(float(ordered_qty)))
    cost = round(float(order_cost_est_gbp or 0.0), 2)
    lead = max(1, int(lead_time_days or 7))
    ordered_dt = date.today()
    eta_dt = expected_arrival_date or (ordered_dt + timedelta(days=lead)).isoformat()

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute(_PO_TABLE_SQL)
        cur.execute(
            "SELECT id FROM purchase_orders WHERE stock_code = %s AND region = %s AND status = 'Ordered' ORDER BY id DESC LIMIT 1",
            (code, region),
        )
        existing = cur.fetchone()
        if existing:
            po_id = existing["id"]
            cur.execute(
                """
                UPDATE purchase_orders
                SET ordered_qty = %s, order_cost_est_gbp = %s, ordered_at = %s, expected_arrival_date = %s
                WHERE id = %s
                """,
                (qty, cost, ordered_dt.isoformat(), eta_dt, po_id),
            )
        else:
            cur.execute(
                """
                INSERT INTO purchase_orders (stock_code, region, ordered_qty, order_cost_est_gbp, status, ordered_at, expected_arrival_date)
                VALUES (%s, %s, %s, %s, 'Ordered', %s, %s)
                """,
                (code, region, qty, cost, ordered_dt.isoformat(), eta_dt),
            )
            po_id = cur.lastrowid

        cur.execute("SELECT * FROM purchase_orders WHERE id = %s", (po_id,))
        row = cur.fetchone()
    conn.close()
    return _serialize_po_row(row)


def receive_purchase_order(code, region):
    """[UPDATE] Mark an active ('Ordered') purchase order as Received and return it."""
    code = str(code).strip()
    region = str(region).strip()
    received_dt = date.today().isoformat()

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute(_PO_TABLE_SQL)
        cur.execute(
            "SELECT * FROM purchase_orders WHERE stock_code = %s AND region = %s AND status = 'Ordered' ORDER BY id DESC LIMIT 1",
            (code, region),
        )
        existing = cur.fetchone()
        if not existing:
            conn.close()
            return None

        cur.execute(
            "UPDATE purchase_orders SET status = 'Received', received_at = %s WHERE id = %s",
            (received_dt, existing["id"]),
        )
        cur.execute("SELECT * FROM purchase_orders WHERE id = %s", (existing["id"],))
        updated = cur.fetchone()
    conn.close()
    return _serialize_po_row(updated)


def cancel_purchase_order(code, region):
    """[UPDATE] Cancel an active ('Ordered') purchase order and return it."""
    code = str(code).strip()
    region = str(region).strip()

    conn = get_connection()
    with conn.cursor() as cur:
        cur.execute(_PO_TABLE_SQL)
        cur.execute(
            "SELECT * FROM purchase_orders WHERE stock_code = %s AND region = %s AND status = 'Ordered' ORDER BY id DESC LIMIT 1",
            (code, region),
        )
        existing = cur.fetchone()
        if not existing:
            conn.close()
            return None

        cur.execute(
            "UPDATE purchase_orders SET status = 'Cancelled' WHERE id = %s",
            (existing["id"],),
        )
        cur.execute("SELECT * FROM purchase_orders WHERE id = %s", (existing["id"],))
        updated = cur.fetchone()
    conn.close()
    return _serialize_po_row(updated)


# =============================================================================
# INITIAL SEEDING & SQL DUMP BACKUP
# =============================================================================

def load_settings():
    """[READ] Load persisted system settings from MySQL settings table."""
    conn = get_connection()
    out = {}
    with conn.cursor() as cur:
        cur.execute("SELECT setting_key, setting_value FROM settings")
        for row in cur.fetchall():
            out[row["setting_key"]] = row["setting_value"]
    conn.close()
    return out


def save_settings(settings_dict):
    """[UPDATE] Persist system settings to MySQL settings table."""
    if not settings_dict:
        return
    conn = get_connection()
    with conn.cursor() as cur:
        for k, v in settings_dict.items():
            cur.execute(
                """
                INSERT INTO settings(setting_key, setting_value)
                VALUES (%s, %s)
                ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)
                """,
                (str(k), str(v)),
            )
    conn.close()


def seed_from_engine(master_df):
    """Seed missing products and inventory rows from active master table."""
    init_db()
    conn = get_connection()
    deleted_codes = read_deleted_codes()

    if not master_df.empty:
        # Extract unique products
        prods = master_df.groupby("stock_code").first().reset_index()
        today = date.today().isoformat()
        with conn.cursor() as cur:
            for _, r in prods.iterrows():
                code = str(r["stock_code"]).strip()
                if code in deleted_codes:
                    continue
                desc = _clean_name(r.get("description")) or "UNKNOWN"
                cur.execute("""
                    INSERT IGNORE INTO products(stock_code, name, unit_price, product_type, shelf_life_days,
                                        expiry_entered_on, source, is_deleted, date_added)
                    VALUES (%s, %s, %s, %s, %s, %s, %s, 0, %s)
                """, (
                    code,
                    desc,
                    float(r["unit_price"]),
                    r["product_type"],
                    r.get("shelf_life_days") if pd.notna(r.get("shelf_life_days")) else None,
                    today if r["product_type"] == "Perishable" else None,
                    r.get("source", "dataset"),
                    today
                ))

            # Populate any missing regional inventory rows
            for _, r in master_df.iterrows():
                code = str(r["stock_code"]).strip()
                if code in deleted_codes:
                    continue
                cur.execute("""
                    INSERT IGNORE INTO inventory(stock_code, region, current_stock, lead_time_days, stock_source)
                    VALUES (%s, %s, %s, %s, %s)
                """, (
                    code,
                    r["region"],
                    float(r["current_stock"]),
                    int(r["lead_time_days"]),
                    r.get("stock_source", "simulated")
                ))
    conn.close()
    sync_master_records(master_df)
    export_backup_sql()


def export_backup_sql():
    """Generate a clean SQL backup dump and save to storage/backup.sql."""
    db_name = load_config().get("database", "nexstock")
    conn = get_connection()
    tables = ["products", "inventory", "weekly_sales", "deleted_products", "trash_bin", "trash_snapshots", "settings", "purchase_orders", "master_records"]
    lines = [
        "-- =============================================================================",
        f"-- Nexstock MySQL Database Backup Dump",
        f"-- Generated at: {datetime.now().isoformat()}",
        "-- =============================================================================\n",
        f"USE `{db_name}`;\n"
    ]

    with conn.cursor() as cur:
        for t in tables:
            cur.execute(f"SELECT * FROM `{t}`")
            rows = cur.fetchall()
            if not rows:
                continue

            lines.append(f"-- Data for table `{t}` ({len(rows)} rows)")
            cols = list(rows[0].keys())
            col_str = ", ".join([f"`{c}`" for c in cols])

            for row in rows:
                vals = []
                for c in cols:
                    v = row[c]
                    if v is None:
                        vals.append("NULL")
                    elif isinstance(v, (int, float)):
                        vals.append(str(v))
                    else:
                        escaped = str(v).replace("\\", "\\\\").replace("'", "''")
                        vals.append(f"'{escaped}'")
                val_str = ", ".join(vals)
                lines.append(f"INSERT INTO `{t}` ({col_str}) VALUES ({val_str}) ON DUPLICATE KEY UPDATE `{cols[0]}`=`{cols[0]}`;")
            lines.append("\n")

    conn.close()
    with open(BACKUP_PATH, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    return BACKUP_PATH
