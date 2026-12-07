# Nexstock 📦📈
**Retail Product Demand Estimation and Stockout Risk Analysis**

Nexstock is an interactive single-page web application and decision-support tool designed for retail inventory managers and evaluated for academic viva presentations.

Built with a **Python (Flask)** backend, **scikit-learn** machine learning models, and a **responsive vanilla HTML/CSS/JavaScript + Chart.js** frontend.

---

## 🚀 Quick Start (Windows / Mac / Linux)

### 1. Install Dependencies
```bash
pip install -r requirements.txt
```

### 2. Start the Server
```bash
python app.py
```

### 3. Open the Web App
Open your browser and navigate to:
**[http://localhost:5000](http://localhost:5000)**

---

## 🎓 Viva & Project Presentation Guide

### 1. Project Background
- **Dataset**: UCI Online Retail (541,909 rows, 38 countries, Dec 2010 – Dec 2011).
- **Regions**: Top 5 country markets by volume (*United Kingdom, Netherlands, EIRE, Germany, France*) + *Rest of World*.
- **Goal**: Forecast next-week sales for every product across every region to detect stockout risks before they happen, calculate optimal buffer (safety) stock, and trigger smart clearance discounts.

### 2. Real Accuracy (Academic Integrity)
Always show real, uninflated accuracy metrics produced by the ML engine:
- **Selected Best Model**: **Random Forest Regressor** (chosen automatically using a chronological validation window).
- **Average Miss (MAE)**: **~49 units**
- **Accuracy Score ($R^2$)**: **~0.56**
- **Average Miss % (WAPE)**: **~61%**

**Why are these metrics realistic and solid?**
1. **Wholesale Lumpiness**: Online Retail customers include commercial wholesalers who place orders for hundreds or thousands of units sporadically with zero sales in intervening weeks.
2. **One-Year Limitation**: The dataset covers only 12 months, which prevents any machine learning model from observing multi-year seasonal cycles.
3. **Beats Standard Baselines**: Random Forest consistently outperforms moving average, last-week lag, and exponential smoothing baselines on the chronological test set.

### 3. Simulation & Academic Disclosures
- The UCI dataset contains **invoices only** (no inventory-on-hand, no supplier delivery times, no expiry dates, and no supplier costs).
- Therefore, current stock, lead times, and shelf-life are **simulated using realistic retail distributions** or **typed in by the store manager**.
- All simulated figures are transparently badged with a **`Sample (simulated)`** label across all tables.

### 4. Plain-English Terminology Translation

| Technical Term | Plain-English Label | Meaning / One-Sentence Tooltip |
|---|---|---|
| `forecast_next_week` | **Expected sales next week** | Estimated number of units customers will buy next week. |
| `demand_class` | **Demand level** | High / Medium / Low volume classification (terciles). |
| `safety_stock` | **Buffer stock** | Extra stock kept for safety against demand spikes or delivery delays. |
| `reorder_point` | **Reorder level** | Order immediately when stock drops below this level. |
| `days_of_cover` | **Days of stock left** | How many days current stock will last at expected sales pace. |
| `lead_time_days` | **Delivery time (days)** | How many days supplier delivery takes to arrive. |
| `risk_level` | **Stockout risk** | Probability of running out of stock before delivery arrives (High / Medium / Low). |
| `recommended_order_qty` | **Suggested order (units)** | Recommended units to purchase right now. |
| `service_level` | **How safe do you want to be?** | Target order fulfillment rate (90%, 95%, 99%). |
| `MAE` | **Average miss (units)** | Average absolute deviation in units. |
| `WAPE` | **Average miss (%)** | Overall forecast percentage error. |
| `R2` | **Accuracy score** | Proportion of demand variance explained by the model (0 to 1). |
| `feature importance` | **What drives the forecast** | Relative influence of past sales, market growth, and seasonality. |
| `elasticity` | **Price elasticity** | Assumed customer price sensitivity (-1.5 default). |

---

## 🖥️ Website Structure (Single-Page, 4 Tabs)

### Top Navigation Bar
- **Logo**: "Nexstock"
- **4 Tabs**:
  1. **Dashboard**
  2. **Buffer & Reorders**
  3. **Discounts & Expiry**
  4. **Forecast Analytics**
- **Region Pills**: `All`, `United Kingdom`, `Netherlands`, `EIRE`, `Germany`, `France`, `Rest of World` that instantly filter all tabs and charts.
- **Light/Dark Switch**: Instant toggle persisting in `localStorage`.
- **Status Dot**: Green = Ready, Amber = Updating / Computing.

---

### Tab 1: Dashboard
- **5 KPI Number Cards**: Products Tracked, High-Demand Products, Urgent Stockout Risks, Discount Suggestions, Expiry Warnings.
- **Charts**:
  - Weekly total sales trend line chart (Chart.js).
  - Demand level distribution donut chart (Chart.js).
- **Controls**:
  - Demand pills (`All`, `High demand`, `Medium demand`, `Low demand`).
  - Search box (matches product title and code).
  - Stockout risk dropdown (`All`, `High`, `Medium`, `Low`).
  - Sort dropdown (Demand level, Stockout risk, Expected sales, Days of stock left, Discount %).
- **Interactive Products Table**:
  - 25 rows per page with page controls.
  - Real-time **Stock Bar**: Visual status bar comparing current stock against reorder level (Red = below delivery demand; Amber = below safety buffer; Green = healthy).
  - Clear `Sample (simulated)` badges for simulated stock and `Low confidence` for cold-start user items.
- **Slide-Out Side Panel (Drawer)**:
  - Click any row to slide out detailed product telemetry.
  - Editable warehouse stock and delivery lead time with immediate recalculation.
  - Mini 26-week historical sales trend chart.
  - Perishable toggle switch + shelf life days input.
  - Plain-English single-sentence advice summarizing required actions.
- **Modals**:
  - **Add Product**: Add new catalog item with cold-start forecast. Automatically opens the new product's side drawer.
  - **Upload Data**: Upload Excel or CSV with Merge or Replace options.

---

### Tab 2: Buffer & Reorders
- **Interactive Controls**:
  - *"How safe do you want to be?"* (90% / 95% / 99% safety levels).
  - *"Delivery time (days)"* interactive slider.
  - Instant re-evaluation in milliseconds without page reload.
- **KPI Summary Cards**: Products to reorder, Urgent, Soon, Healthy, Total units, Retail order value (£).
- **Reorders Table**: Sorted by urgency (High risk first).
- **Summary Tables**: Reorder breakdowns by Demand Level and Region.
- **Download CSV**: Direct export for purchasing departments.
- **Plain-English Formula**: `Reorder level = sales expected during delivery + buffer stock`.

---

### Tab 3: Discounts & Expiry
- **Automated Markdowns (Low-Demand Items Only)**:
  - High-demand items are **never discounted** to preserve margins.
  - Low-demand items receive rule-based discounts based on stock clearance days and impending expiry.
  - Strictly capped to preserve a minimum 10% profit margin above supplier cost.
- **Perishable Stock Tracker**:
  - Monitors items with expiring shelf lives.
  - Displays days remaining, expected sales before expiry, wastage units, and financial loss value at risk (£).

---

### Tab 4: Forecast Analytics
- **Model Comparison Table**:
  - Compares baselines (*Last week, 4-week moving average, Exponential smoothing*) vs pure ML (*Ridge Regression, Random Forest, Gradient Boosting*) vs Ensembles.
- **What Drives the Forecast (Feature Importance)**:
  - Horizontal bar chart translating technical features into plain words (e.g. `x_roll8` = *"Sales level of the last 8 weeks"*, `mkt_growth` = *"Overall market trend"*).
- **Forecast Error Breakdowns**: Error tables categorized by Demand Class, Region, and Month.
- **Highest Volatility Products**: Top 10 hardest-to-forecast items.

---

## ⚡ Architecture & Step 0 Refactor

To provide instantaneous frontend responsiveness, `stocksense.py` was refactored into two distinct stages:

```
+-------------------------------------------------------------+
|                 compute_base(cfg, verbose)                  |
|  - Data loading & cleaning                                  |
|  - Feature engineering (causal past-only)                  |
|  - Model training & chronological validation               |
|  - Forecast error spread (err_std) & demand thresholds      |
|  - Saves outputs/weekly_history.csv                         |
|  (Runs ONCE at startup / on dataset upload ~15-20 seconds)  |
+-------------------------------------------------------------+
                              |
                              v
+-------------------------------------------------------------+
|               build_master(base, cfg, demo)                 |
|  - Reads SQLite overrides & user products                   |
|  - Simulates or merges user stock                           |
|  - Evaluates inventory, buffer stock & reorders             |
|  - Applies markdown & expiry rules                          |
|  (Runs in <15ms for instant UI updates on edits/sliders)    |
+-------------------------------------------------------------+
```

### Automated Verification Tests
Run the test suites from the project root:
```bash
python test_stocksense.py        # 12 core tests: causality, inventory rules, no leakage
python tests/test_refactor.py    # Refactor tests: verify identical outputs between stages
python tests/test_server.py      # Flask REST API endpoints test suite
python tests/test_mysql_crud.py  # Full MySQL CRUD operations test suite
```

---

## 🗄️ MySQL Database & Storage Architecture

Nexstock integrates with **MySQL Server 8.0** to provide full, persistent CRUD capabilities.

### 1. Storage Folder (`storage/`)
The dedicated `storage/` directory contains:
- **`storage/db_config.json`**: MySQL connection credentials (host, port, user, password, database).
- **`storage/schema.sql`**: Full DDL schema for all tables (`products`, `inventory`, `weekly_sales`, `master_records`, `deleted_products`, `settings`).
- **`storage/db.py`**: Complete database access module handling connection pooling, schema initialization, and CRUD operations.
- **`storage/backup.sql`**: Auto-generated SQL dump backup of all tables and active inventory data.

### 2. Full CRUD Operations
| Operation | Implementation | Description |
|---|---|---|
| **Create** | `db.create_product(...)` | Adds new catalog products, regional stock, and past sales history. |
| **Read** | `db.read_products()`, `db.read_inventory()`, `db.read_master_records()` | Queries active catalog items and live warehouse inventory. |
| **Update** | `db.update_product_stock(...)`, `db.update_product_type(...)` | Updates stock quantities, supplier lead times, and shelf-life expiry dates. |
| **Delete** | `db.delete_product(...)` | **Permanently deletes any product** across all tables, registers it in `deleted_products`, and immediately removes it from the website, KPIs, and reports without page reload. |

---

## 📂 Project Structure

```
Project/
├── app.py                      # Flask web server & REST API
├── stocksense.py               # Core ML forecaster & inventory engine
├── test_stocksense.py          # Original 12 validation checks
├── requirements.txt            # Python package requirements
├── Online_Retail.xlsx          # Source retail dataset
├── Online_Retail.xlsx.cache.pkl # Cached dataset for fast startup
├── storage/                    # Dedicated database storage folder
│   ├── db_config.json          # MySQL connection parameters
│   ├── schema.sql              # MySQL table definitions
│   ├── db.py                   # Full CRUD database driver
│   └── backup.sql              # Exported SQL data dump backup
├── tests/
│   ├── test_refactor.py        # Automated regression test for compute_base & build_master
│   ├── test_server.py          # Automated Flask REST API test suite
│   └── test_mysql_crud.py      # Automated MySQL CRUD test suite
├── templates/
│   └── index.html              # Single-page semantic HTML template
├── static/
│   ├── style.css               # Light/Dark mode design system & tooltips
│   └── app.js                  # Frontend client application & Chart.js logic
└── outputs/                    # Exported CSV and JSON summaries
    ├── master_table.csv
    ├── weekly_history.csv
    ├── model_comparison.csv
    ├── summary.json
    └── ...
```

---

## 💡 Technologies Used
- **Backend & Database**: Python 3.14 / 3.12, MySQL Server 8.0, PyMySQL, Flask, Pandas, NumPy, Scikit-learn, OpenPyXL, Joblib, SQLite3.
- **Frontend**: HTML5, Modern CSS3 (Variables, Flexbox, Grid), Vanilla ES6+ JavaScript, Chart.js.

