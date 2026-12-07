-- =============================================================================
-- Nexstock Database Schema (MySQL 8.0)
-- Retail Product Demand Estimation and Stockout Risk Analysis
-- =============================================================================

CREATE DATABASE IF NOT EXISTS nexstock
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nexstock;

-- 1. Products Catalog Table
CREATE TABLE IF NOT EXISTS products (
    stock_code VARCHAR(64) NOT NULL,
    name VARCHAR(255) NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    product_type VARCHAR(32) NOT NULL DEFAULT 'Non-perishable',
    shelf_life_days INT NULL,
    expiry_entered_on DATE NULL,
    source VARCHAR(32) NOT NULL DEFAULT 'dataset',
    est_weekly_demand FLOAT NULL,
    date_added DATE NULL,
    is_deleted TINYINT(1) NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (stock_code)
) ENGINE=InnoDB;

-- 2. Regional Warehouse Inventory Table
CREATE TABLE IF NOT EXISTS inventory (
    stock_code VARCHAR(64) NOT NULL,
    region VARCHAR(64) NOT NULL,
    current_stock FLOAT NOT NULL DEFAULT 0,
    lead_time_days INT NOT NULL DEFAULT 7,
    stock_source VARCHAR(32) NOT NULL DEFAULT 'simulated',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (stock_code, region)
) ENGINE=InnoDB;

-- 3. Weekly Sales History Table (for cold-start & trend lookups)
CREATE TABLE IF NOT EXISTS weekly_sales (
    stock_code VARCHAR(64) NOT NULL,
    region VARCHAR(64) NOT NULL,
    week_idx INT NOT NULL,
    quantity FLOAT NOT NULL DEFAULT 0,
    PRIMARY KEY (stock_code, region, week_idx)
) ENGINE=InnoDB;

-- 4. Computed Master Telemetry Table (persisted forecast and risk state)
CREATE TABLE IF NOT EXISTS master_records (
    stock_code VARCHAR(64) NOT NULL,
    region VARCHAR(64) NOT NULL,
    description VARCHAR(255),
    source VARCHAR(32),
    forecast_confidence VARCHAR(64),
    unit_price DECIMAL(10, 2),
    demand_class VARCHAR(16),
    avg_weekly_demand_8w FLOAT,
    current_stock INT,
    stock_source VARCHAR(32),
    lead_time_days INT,
    product_type VARCHAR(32),
    forecast_next_week FLOAT,
    lead_time_demand FLOAT,
    safety_stock FLOAT,
    reorder_point FLOAT,
    days_of_cover FLOAT,
    risk_level VARCHAR(16),
    risk_score INT,
    shelf_life_days INT NULL,
    days_to_expiry INT NULL,
    expiry_status VARCHAR(64),
    expected_sold_before_expiry FLOAT NULL,
    wastage_units INT,
    wastage_value DECIMAL(10, 2),
    recommended_order_qty INT,
    order_value_gbp DECIMAL(10, 2),
    order_cost_est_gbp DECIMAL(10, 2),
    reorder_status VARCHAR(16),
    discount_pct FLOAT,
    discount_reason VARCHAR(255),
    discounted_price DECIMAL(10, 2),
    new_weekly_demand_est FLOAT,
    days_to_clear_before FLOAT,
    days_to_clear_after FLOAT,
    weekly_revenue_change DECIMAL(10, 2),
    weekly_margin_change DECIMAL(10, 2),
    action VARCHAR(255),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (stock_code, region)
) ENGINE=InnoDB;

-- 5. Deleted Products Registry (guarantees persistent deletion of dataset items)
CREATE TABLE IF NOT EXISTS deleted_products (
    stock_code VARCHAR(64) NOT NULL,
    deleted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reason VARCHAR(255) DEFAULT 'Deleted via website',
    PRIMARY KEY (stock_code)
) ENGINE=InnoDB;

-- 6. Global System Settings Table
CREATE TABLE IF NOT EXISTS settings (
    setting_key VARCHAR(64) NOT NULL,
    setting_value TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (setting_key)
) ENGINE=InnoDB;

-- 7. Purchase Orders (PO) Tracking Table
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

-- 8. Trash Bin (Clean summary of soft-deleted products)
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

-- 9. Trash Snapshots (Full restore payloads separated so trash_bin stays readable)
CREATE TABLE IF NOT EXISTS trash_snapshots (
    stock_code VARCHAR(64) NOT NULL,
    regions_json TEXT NOT NULL,
    snapshot_json LONGTEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (stock_code),
    CONSTRAINT fk_trash_snapshot_sku FOREIGN KEY (stock_code)
        REFERENCES trash_bin(stock_code) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 10. Compact CLI View for narrow terminals (<105 cols)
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
