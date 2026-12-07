#!/usr/bin/env python3
"""
Nexstock - Flask Web Application
Retail Product Demand Estimation & Stockout Risk Analysis
"""
import io
from datetime import datetime
import numpy as np
import pandas as pd
from flask import Flask, render_template, request, jsonify, send_file

import stocksense as S

app = Flask(__name__)
app.config["SECRET_KEY"] = "nexstock-production-secret-2026"
app.config["TEMPLATES_AUTO_RELOAD"] = True
app.config["SEND_FILE_MAX_AGE_DEFAULT"] = 0


@app.after_request
def add_no_cache_headers(response):
    response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
    response.headers["Pragma"] = "no-cache"
    response.headers["Expires"] = "0"
    return response

# Global in-memory cache
APP_STATE = {
    "cfg": dict(S.CFG),
    "base": None,
    "master": None,
    "last_updated": None,
}


def clean_records(df):
    """Safely convert DataFrame to JSON-serializable list of dicts with None for NaNs."""
    return df.replace({np.nan: None}).to_dict(orient="records")


def compute_projected_margin_saved(master, cost_ratio=0.60):
    """Estimate £ protected from perishable wastage salvage and margin-capped markdown clearance."""
    if master.empty:
        return 0.0
    disc_mask = (master["discount_pct"].fillna(0) > 0) & (master["expiry_status"] != "Expired")
    sub = master[disc_mask]
    if sub.empty:
        return 0.0

    unit_price = pd.to_numeric(sub["unit_price"], errors="coerce").fillna(0.0)
    disc_price = pd.to_numeric(sub["discounted_price"], errors="coerce").fillna(0.0)
    stock = pd.to_numeric(sub["current_stock"], errors="coerce").fillna(0.0)
    wastage = pd.to_numeric(sub["wastage_units"], errors="coerce").fillna(0.0)
    days_exp = pd.to_numeric(sub["days_to_expiry"], errors="coerce").fillna(0.0)
    forecast = pd.to_numeric(sub["forecast_next_week"], errors="coerce").fillna(0.0)
    new_dem = pd.to_numeric(sub["new_weekly_demand_est"], errors="coerce").fillna(0.0)

    extra_weekly = np.maximum(0.0, new_dem - forecast)
    salvaged_units = np.where(
        (wastage > 0) & (days_exp > 0),
        np.minimum(wastage, extra_weekly * (days_exp / 7.0)),
        0.0,
    )
    salvage_value = salvaged_units * disc_price

    sellable_stock = np.maximum(0.0, stock - wastage)
    unit_margin_after = np.maximum(0.0, disc_price - (unit_price * float(cost_ratio)))
    clearance_margin = sellable_stock * unit_margin_after

    return round(float((salvage_value + clearance_margin).sum()), 2)


def compute_kpis(master, cost_ratio=None):
    if cost_ratio is None:
        cost_ratio = float(APP_STATE["cfg"].get("cost_ratio", 0.60))

    need_order = master[master["recommended_order_qty"] > 0]
    stock_vals = pd.to_numeric(master["current_stock"], errors="coerce").fillna(0.0)
    price_vals = pd.to_numeric(master["unit_price"], errors="coerce").fillna(0.0)
    total_inventory_value_gbp = round(float((stock_vals * price_vals).sum()), 2)

    high_risk = master[master["risk_level"] == "High"]
    if not high_risk.empty:
        ltd = pd.to_numeric(high_risk["lead_time_demand"], errors="coerce").fillna(0.0)
        hr_stock = pd.to_numeric(high_risk["current_stock"], errors="coerce").fillna(0.0)
        hr_price = pd.to_numeric(high_risk["unit_price"], errors="coerce").fillna(0.0)
        shortfall = np.maximum(0.0, ltd - hr_stock)
        revenue_at_risk_gbp = round(float((shortfall * hr_price).sum()), 2)
    else:
        revenue_at_risk_gbp = 0.0

    at_risk_wastage_gbp = round(float(pd.to_numeric(master["wastage_value"], errors="coerce").fillna(0.0).sum()), 2)
    projected_margin_saved_gbp = compute_projected_margin_saved(master, cost_ratio=cost_ratio)
    forecast_vals = pd.to_numeric(master["forecast_next_week"], errors="coerce").fillna(0.0)
    projected_weekly_revenue_gbp = round(float((forecast_vals * price_vals).sum()), 2)

    return {
        "total_products": int(master["stock_code"].nunique()),
        "total_rows": len(master),
        "high_demand": int((master["demand_class"] == "High").sum()),
        "medium_demand": int((master["demand_class"] == "Medium").sum()),
        "low_demand": int((master["demand_class"] == "Low").sum()),
        "urgent_risks": int((master["risk_level"] == "High").sum()),
        "soon_risks": int((master["risk_level"] == "Medium").sum()),
        "ok_risks": int((master["risk_level"] == "Low").sum()),
        "discount_suggestions": int((master["discount_pct"] > 0).sum()),
        "expiry_warnings": int(master["expiry_status"].isin(["Expiring Soon", "Expiry Risk", "Expired"]).sum()),
        "perishable_count": int((master["product_type"] == "Perishable").sum()),
        "reorders_needed": len(need_order),
        "total_units_to_order": int(need_order["recommended_order_qty"].sum()),
        "order_value_gbp": round(float(need_order["order_value_gbp"].sum()), 2),
        "order_cost_est_gbp": round(float(need_order["order_cost_est_gbp"].sum()), 2),
        "urgent_reorders": int(((master["risk_level"] == "High") & (master["recommended_order_qty"] > 0)).sum()),
        "soon_reorders": int(((master["risk_level"] == "Medium") & (master["recommended_order_qty"] > 0)).sum()),
        "total_inventory_value_gbp": total_inventory_value_gbp,
        "projected_weekly_revenue_gbp": projected_weekly_revenue_gbp,
        "revenue_at_risk_gbp": revenue_at_risk_gbp,
        "at_risk_wastage_gbp": at_risk_wastage_gbp,
        "projected_margin_saved_gbp": projected_margin_saved_gbp,
    }


def compute_overview(master):
    ov = S.reorder_overview(master)
    # Convert breakdown tables to clean dicts
    by_risk = ov["by_risk"].reset_index().rename(columns={"risk_level": "Risk Level", "items": "Products", "units": "Units to Order"})
    by_class = ov["by_demand_class"].reset_index().rename(columns={"demand_class": "Demand Level"})
    by_region = ov["by_region"].reset_index().rename(columns={
        "region": "Region", "items": "Products", "urgent": "Urgent Items",
        "reorders": "Reorders Needed", "units": "Units to Order", "value_gbp": "Order Value (£)"
    })
    return {
        "by_risk": clean_records(by_risk),
        "by_demand_class": clean_records(by_class),
        "by_region": clean_records(by_region),
    }


def init_engine():
    """Compute base and master on startup."""
    if APP_STATE["base"] is None:
        print("[Startup] Initializing ML engine (compute_base)...")
        try:
            from storage import db as mysql_db
            mysql_db.init_db()
            saved = mysql_db.load_settings()
            if "service_level" in saved:
                APP_STATE["cfg"]["service_level"] = float(saved["service_level"])
            if "default_lead_days" in saved:
                new_lead = int(float(saved["default_lead_days"]))
                APP_STATE["cfg"]["default_lead_days"] = new_lead
                APP_STATE["cfg"]["region_lead_days"] = {"Rest of World": new_lead * 2}
            if "review_weeks" in saved:
                APP_STATE["cfg"]["review_weeks"] = float(saved["review_weeks"])
            if "elasticity" in saved:
                APP_STATE["cfg"]["elasticity"] = float(saved["elasticity"])
        except Exception as e:
            print("[Startup] MySQL settings notice:", e)

        APP_STATE["base"] = S.compute_base(APP_STATE["cfg"], verbose=True)
        APP_STATE["master"] = S.build_master(APP_STATE["base"], APP_STATE["cfg"], demo_expiry=False)
        APP_STATE["last_updated"] = datetime.now().isoformat(timespec="seconds")
        print(f"[Startup] Engine ready! Master rows: {len(APP_STATE['master'])}")
        try:
            from storage import db as mysql_db
            mysql_db.seed_from_engine(APP_STATE["master"])
            db_name = mysql_db.load_config().get("database", "nexstock")
            print(f"[Startup] MySQL Database ({db_name}) initialized & synced!")
        except Exception as e:
            print("[Startup] MySQL notice:", e)



# =============================================================================
# ROUTES
# =============================================================================

@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/state", methods=["GET"])
def get_state():
    init_engine()
    master = APP_STATE["master"]
    base = APP_STATE["base"]
    cfg = APP_STATE["cfg"]

    kpis = compute_kpis(master)
    overview = compute_overview(master)

    best_res = base["results"].loc[base["best"]]
    model_info = {
        "best_forecaster": base["best"],
        "best_ml_model": base["best_ml"],
        "MAE": round(float(best_res["MAE"]), 1),
        "RMSE": round(float(best_res["RMSE"]), 1),
        "R2": round(float(best_res["R2"]), 3),
        "WAPE": round(float(best_res["WAPE_%"]), 1),
    }

    settings_info = {
        "service_level": cfg["service_level"],
        "default_lead_days": cfg["default_lead_days"],
        "review_weeks": cfg["review_weeks"],
        "elasticity": cfg["elasticity"],
        "cost_ratio": cfg["cost_ratio"],
        "min_margin": cfg["min_margin"],
    }

    return jsonify({
        "success": True,
        "kpis": kpis,
        "overview": overview,
        "regions": ["All"] + list(base["regions"]),
        "thresholds": [round(float(base["thresholds"][0]), 1), round(float(base["thresholds"][1]), 1)],
        "last_week": str(pd.Timestamp(base["last_week"]).date()),
        "model_info": model_info,
        "settings": settings_info,
        "last_updated": APP_STATE["last_updated"],
        "purchase_orders": S.db_read_purchase_orders(cfg),
        "trash": S.db_read_trash(cfg),
        "master": clean_records(master),
    })


@app.route("/api/history/<stock_code>", methods=["GET"])
def get_history(stock_code):
    init_engine()
    region = request.args.get("region")
    hist = APP_STATE["base"]["hist"]
    
    sub = hist[hist["StockCode"] == str(stock_code)]
    if region and region != "All":
        sub = sub[sub["Region"] == region]
    else:
        # If all regions, aggregate demand per week
        sub = sub.groupby("Week")["demand"].sum().reset_index()

    sub = sub.sort_values("Week").tail(26)
    data = []
    for _, r in sub.iterrows():
        data.append({
            "week": str(pd.Timestamp(r["Week"]).date()),
            "demand": float(round(r["demand"], 1)),
        })
    return jsonify({"success": True, "stock_code": stock_code, "history": data})


@app.route("/api/weekly_trend", methods=["GET"])
def get_weekly_trend():
    init_engine()
    region = request.args.get("region")
    hist = APP_STATE["base"]["hist"]
    master = APP_STATE["master"]
    if master is not None and not master.empty:
        active_codes = set(master["stock_code"].astype(str).unique())
        hist = hist[hist["StockCode"].astype(str).isin(active_codes)]
    else:
        hist = hist.iloc[0:0]

    if region and region != "All":
        sub = hist[hist["Region"] == region].groupby("Week")["demand"].sum().reset_index()
    else:
        sub = hist.groupby("Week")["demand"].sum().reset_index()

    sub = sub.sort_values("Week")
    data = []
    for _, r in sub.iterrows():
        data.append({
            "week": str(pd.Timestamp(r["Week"]).date()),
            "demand": int(round(r["demand"])),
        })
    return jsonify({"success": True, "region": region or "All", "trend": data})


@app.route("/api/settings", methods=["POST"])
def update_settings():
    init_engine()
    data = request.get_json() or {}
    cfg = APP_STATE["cfg"]
    to_save = {}

    if "service_level" in data:
        cfg["service_level"] = float(data["service_level"])
        to_save["service_level"] = cfg["service_level"]
    if "default_lead_days" in data:
        new_lead = int(data["default_lead_days"])
        cfg["default_lead_days"] = new_lead
        cfg["region_lead_days"] = {"Rest of World": new_lead * 2}
        to_save["default_lead_days"] = new_lead
        try:
            from storage import db as mysql_db
            conn = mysql_db.get_connection()
            with conn.cursor() as cur:
                cur.execute(
                    "UPDATE inventory SET lead_time_days = %s WHERE stock_source = 'simulated' AND region != 'Rest of World'",
                    (new_lead,)
                )
                cur.execute(
                    "UPDATE inventory SET lead_time_days = %s WHERE stock_source = 'simulated' AND region = 'Rest of World'",
                    (new_lead * 2,)
                )
            conn.close()
        except Exception:
            pass
    if "review_weeks" in data:
        cfg["review_weeks"] = float(data["review_weeks"])
        to_save["review_weeks"] = cfg["review_weeks"]
    if "elasticity" in data:
        cfg["elasticity"] = float(data["elasticity"])
        to_save["elasticity"] = cfg["elasticity"]

    # Instant re-computation of master DataFrame
    APP_STATE["master"] = S.build_master(APP_STATE["base"], cfg, demo_expiry=False)
    APP_STATE["last_updated"] = datetime.now().isoformat(timespec="seconds")

    try:
        from storage import db as mysql_db
        mysql_db.save_settings(to_save)
        mysql_db.sync_master_records(APP_STATE["master"])
    except Exception:
        pass

    return jsonify({
        "success": True,
        "kpis": compute_kpis(APP_STATE["master"]),
        "overview": compute_overview(APP_STATE["master"]),
        "master": clean_records(APP_STATE["master"]),
    })


@app.route("/api/product/edit", methods=["POST"])
def edit_product():
    init_engine()
    data = request.get_json() or {}
    code = str(data.get("stock_code", "")).strip()
    region = str(data.get("region", "")).strip()

    if not code:
        return jsonify({"success": False, "error": "Stock code is required"}), 400

    cfg = APP_STATE["cfg"]
    name = str(data.get("name", "")).strip() if data.get("name") else None
    price = float(data.get("price")) if (data.get("price") is not None and str(data.get("price")).strip() != "") else None
    stock = float(data.get("current_stock", 0))
    lead = int(data.get("lead_time_days", cfg["default_lead_days"]))
    perishable = bool(data.get("perishable", False))
    shelf_days = int(data.get("shelf_life_days")) if data.get("shelf_life_days") is not None else None
    est_demand = float(data["est_weekly_demand"]) if (data.get("est_weekly_demand") is not None and str(data.get("est_weekly_demand")).strip() != "") else None

    # Persist in MySQL products & inventory
    try:
        from storage import db as mysql_db
        mysql_db.update_product(
            code=code,
            region=region if (region and region != "All") else None,
            name=name,
            price=price,
            stock=stock,
            lead_time=lead,
            perishable=perishable,
            shelf_days=shelf_days,
            est_demand=est_demand,
        )
    except Exception as e:
        print(f"[MySQL Update Error] {e}")

    # Persist in SQLite
    if region and region != "All":
        S.db_set_stock(cfg, code, region, stock, lead)
    else:
        # Update for all regions where this product exists
        m = APP_STATE["master"]
        prods = m[m["stock_code"] == code]["region"].unique()
        for r in prods:
            S.db_set_stock(cfg, code, r, stock, lead)

    S.db_set_type(cfg, code, perishable, shelf_days, est_demand=est_demand, name=name, price=price)

    # Instant master refresh
    APP_STATE["master"] = S.build_master(APP_STATE["base"], cfg, demo_expiry=False)
    APP_STATE["last_updated"] = datetime.now().isoformat(timespec="seconds")

    # Sync master_records to MySQL
    try:
        from storage import db as mysql_db
        mysql_db.sync_master_records(APP_STATE["master"])
    except Exception:
        pass

    # Fetch updated product row(s)
    updated_rows = APP_STATE["master"][APP_STATE["master"]["stock_code"] == code]
    single_row = updated_rows[updated_rows["region"] == region] if (region and region != "All") else updated_rows.head(1)

    return jsonify({
        "success": True,
        "product": clean_records(single_row)[0] if not single_row.empty else None,
        "kpis": compute_kpis(APP_STATE["master"]),
        "overview": compute_overview(APP_STATE["master"]),
        "master": clean_records(APP_STATE["master"]),
    })


@app.route("/api/product/<stock_code>", methods=["DELETE"])
def delete_product(stock_code):
    try:
        init_engine()
        code = str(stock_code).strip()
        cfg = APP_STATE["cfg"]

        trashed = S.db_trash_product(cfg, code, master_df=APP_STATE["master"])

        # Rebuild master instantly without the trashed product
        APP_STATE["master"] = S.build_master(APP_STATE["base"], cfg, demo_expiry=False)
        APP_STATE["last_updated"] = datetime.now().isoformat(timespec="seconds")

        try:
            from storage import db as mysql_db
            mysql_db.export_backup_sql()
        except Exception:
            pass

        return jsonify({
            "success": True,
            "message": f"Product {code} moved to Trash Bin. Overall revenue & inventory updated.",
            "trashed": trashed,
            "trash": S.db_read_trash(cfg),
            "purchase_orders": S.db_read_purchase_orders(cfg),
            "kpis": compute_kpis(APP_STATE["master"]),
            "overview": compute_overview(APP_STATE["master"]),
            "master": clean_records(APP_STATE["master"]),
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/trash", methods=["GET"])
def list_trash():
    try:
        init_engine()
        return jsonify({"success": True, "trash": S.db_read_trash(APP_STATE["cfg"])})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/trash/restore/<stock_code>", methods=["POST"])
def restore_trashed_product(stock_code):
    try:
        init_engine()
        code = str(stock_code).strip()
        cfg = APP_STATE["cfg"]

        ok = S.db_restore_product(cfg, code)
        if not ok:
            return jsonify({"success": False, "error": f"Product {code} not found in Trash Bin."}), 404

        APP_STATE["master"] = S.build_master(APP_STATE["base"], cfg, demo_expiry=False)
        APP_STATE["last_updated"] = datetime.now().isoformat(timespec="seconds")

        try:
            from storage import db as mysql_db
            mysql_db.sync_master_records(APP_STATE["master"])
            mysql_db.export_backup_sql()
        except Exception:
            pass

        return jsonify({
            "success": True,
            "message": f"Product {code} restored to active catalog.",
            "trash": S.db_read_trash(cfg),
            "purchase_orders": S.db_read_purchase_orders(cfg),
            "kpis": compute_kpis(APP_STATE["master"]),
            "overview": compute_overview(APP_STATE["master"]),
            "master": clean_records(APP_STATE["master"]),
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/trash/<stock_code>", methods=["DELETE"])
def permanent_delete_trashed_product(stock_code):
    try:
        init_engine()
        code = str(stock_code).strip()
        cfg = APP_STATE["cfg"]

        S.db_permanent_delete(cfg, code)

        try:
            from storage import db as mysql_db
            mysql_db.export_backup_sql()
        except Exception:
            pass

        return jsonify({
            "success": True,
            "message": f"Product {code} permanently deleted.",
            "trash": S.db_read_trash(cfg),
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/trash/empty", methods=["POST"])
def empty_trash_bin():
    try:
        init_engine()
        cfg = APP_STATE["cfg"]
        removed_count = S.db_empty_trash(cfg)

        try:
            from storage import db as mysql_db
            mysql_db.export_backup_sql()
        except Exception:
            pass

        return jsonify({
            "success": True,
            "message": f"Permanently deleted {removed_count} item(s) from Trash Bin.",
            "trash": [],
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/database/status", methods=["GET"])
def get_database_status():
    try:
        from storage import db as mysql_db
        status = mysql_db.get_db_status()
        return jsonify({"success": True, "database": status})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/po/order", methods=["POST"])
def mark_po_ordered():
    try:
        init_engine()
        data = request.get_json() or {}
        code = str(data.get("stock_code", "")).strip()
        region = str(data.get("region", "")).strip()

        if not code or not region:
            return jsonify({"success": False, "error": "stock_code and region are required."}), 400

        cfg = APP_STATE["cfg"]
        master = APP_STATE["master"]
        match = master[
            (master["stock_code"].astype(str).str.strip() == code)
            & (master["region"].astype(str).str.strip() == region)
        ]
        if match.empty:
            return jsonify({"success": False, "error": f"Product {code} in {region} not found."}), 404

        row = match.iloc[0]
        ordered_qty = data.get("ordered_qty")
        if ordered_qty is None or int(round(float(ordered_qty))) <= 0:
            ordered_qty = int(round(float(row["recommended_order_qty"])))
        else:
            ordered_qty = int(round(float(ordered_qty)))

        if ordered_qty <= 0:
            return jsonify({"success": False, "error": "Order quantity must be greater than 0."}), 400

        lead_raw = data.get("lead_time_days")
        if lead_raw is None or str(lead_raw).strip() == "":
            lead_raw = row["lead_time_days"] if pd.notna(row["lead_time_days"]) else cfg["default_lead_days"]
        lead_days = max(1, int(round(float(lead_raw))))

        unit_price = float(row["unit_price"] or 0.0)
        cost_est = round(ordered_qty * unit_price * float(cfg.get("cost_ratio", 0.60)), 2)
        expected_arrival = data.get("expected_arrival_date")

        po = S.db_mark_po_ordered(
            cfg=cfg,
            code=code,
            region=region,
            ordered_qty=ordered_qty,
            order_cost_est_gbp=cost_est,
            lead_time_days=lead_days,
            expected_arrival_date=expected_arrival,
        )

        try:
            from storage import db as mysql_db
            mysql_db.export_backup_sql()
        except Exception:
            pass

        return jsonify({
            "success": True,
            "message": f"Purchase order placed for {ordered_qty} units of {code} ({region}), arriving {po['expected_arrival_date']}.",
            "po": po,
            "purchase_orders": S.db_read_purchase_orders(cfg),
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/po/receive", methods=["POST"])
def mark_po_received():
    try:
        init_engine()
        data = request.get_json() or {}
        code = str(data.get("stock_code", "")).strip()
        region = str(data.get("region", "")).strip()

        if not code or not region:
            return jsonify({"success": False, "error": "stock_code and region are required."}), 400

        cfg = APP_STATE["cfg"]
        master = APP_STATE["master"]
        match = master[
            (master["stock_code"].astype(str).str.strip() == code)
            & (master["region"].astype(str).str.strip() == region)
        ]
        if match.empty:
            return jsonify({"success": False, "error": f"Product {code} in {region} not found."}), 404

        row = match.iloc[0]
        old_stock = int(round(float(row["current_stock"])))
        lead_raw = row["lead_time_days"] if pd.notna(row["lead_time_days"]) else cfg["default_lead_days"]
        lead_time = max(1, int(round(float(lead_raw))))

        po = S.db_mark_po_received(cfg, code, region)
        if not po:
            return jsonify({"success": False, "error": f"No active ordered PO found for {code} ({region})."}), 404

        added_qty = int(round(float(data.get("received_qty") or po["ordered_qty"])))
        new_stock = old_stock + added_qty

        # Persist updated stock in both MySQL and SQLite
        S.db_set_stock(cfg, code, region, new_stock, lead_time)

        # Rebuild master so risk alert & suggested order clear automatically
        APP_STATE["master"] = S.build_master(APP_STATE["base"], cfg, demo_expiry=False)
        APP_STATE["last_updated"] = datetime.now().isoformat(timespec="seconds")

        try:
            from storage import db as mysql_db
            mysql_db.sync_master_records(APP_STATE["master"])
            mysql_db.export_backup_sql()
        except Exception:
            pass

        updated_match = APP_STATE["master"][
            (APP_STATE["master"]["stock_code"].astype(str).str.strip() == code)
            & (APP_STATE["master"]["region"].astype(str).str.strip() == region)
        ]
        updated_row = clean_records(updated_match)[0] if not updated_match.empty else None

        return jsonify({
            "success": True,
            "message": f"Received {added_qty} units for {code} ({region}). Stock updated from {old_stock} to {new_stock}.",
            "po": po,
            "received": {
                "stock_code": code,
                "region": region,
                "added_qty": added_qty,
                "old_stock": old_stock,
                "new_stock": new_stock,
                "risk_level": updated_row["risk_level"] if updated_row else "Low",
                "recommended_order_qty": updated_row["recommended_order_qty"] if updated_row else 0,
            },
            "product": updated_row,
            "kpis": compute_kpis(APP_STATE["master"]),
            "overview": compute_overview(APP_STATE["master"]),
            "purchase_orders": S.db_read_purchase_orders(cfg),
            "master": clean_records(APP_STATE["master"]),
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/po/cancel", methods=["POST"])
def cancel_po():
    try:
        init_engine()
        data = request.get_json() or {}
        code = str(data.get("stock_code", "")).strip()
        region = str(data.get("region", "")).strip()

        if not code or not region:
            return jsonify({"success": False, "error": "stock_code and region are required."}), 400

        cfg = APP_STATE["cfg"]
        po = S.db_mark_po_cancelled(cfg, code, region)
        if not po:
            return jsonify({"success": False, "error": f"No active ordered PO found for {code} ({region})."}), 404

        try:
            from storage import db as mysql_db
            mysql_db.export_backup_sql()
        except Exception:
            pass

        return jsonify({
            "success": True,
            "message": f"Purchase order cancelled for {code} ({region}).",
            "po": po,
            "purchase_orders": S.db_read_purchase_orders(cfg),
        })
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/export/reorders", methods=["GET"])
def export_reorders():
    init_engine()
    master = APP_STATE["master"]
    region = request.args.get("region")
    if region and region != "All":
        master = master[master["region"] == region]
    need = master[master["recommended_order_qty"] > 0].sort_values(
        ["risk_score", "recommended_order_qty"], ascending=False
    )

    cols = [
        "stock_code", "description", "region", "demand_class", "current_stock",
        "lead_time_demand", "safety_stock", "reorder_point", "days_of_cover",
        "risk_level", "risk_score", "recommended_order_qty", "order_value_gbp",
        "order_cost_est_gbp", "action"
    ]
    sub = need[cols].copy()
    sub.rename(columns={
        "stock_code": "Product Code",
        "description": "Description",
        "region": "Region",
        "demand_class": "Demand Level",
        "current_stock": "Current Stock",
        "lead_time_demand": "Lead Time Demand",
        "safety_stock": "Buffer Stock",
        "reorder_point": "Reorder Level",
        "days_of_cover": "Days of Stock Left",
        "risk_level": "Stockout Risk",
        "risk_score": "Risk Score (0-100)",
        "recommended_order_qty": "Suggested Order (Units)",
        "order_value_gbp": "Retail Order Value (£)",
        "order_cost_est_gbp": "Est Supplier Cost (£)",
        "action": "Recommended Action"
    }, inplace=True)

    output = io.StringIO()
    sub.to_csv(output, index=False)
    output.seek(0)

    return send_file(
        io.BytesIO(output.getvalue().encode("utf-8")),
        mimetype="text/csv",
        as_attachment=True,
        download_name=f"Nexstock_Reorders_{datetime.now().strftime('%Y%m%d_%H%M')}.csv",
    )


if __name__ == "__main__":
    init_engine()
    print("\n" + "=" * 60)
    print(" Nexstock Web App Running at http://localhost:5000")
    print("=" * 60 + "\n")
    app.run(host="0.0.0.0", port=5000, debug=False)
