"""
Verification tests for stocksense.py  -  run:  python test_stocksense.py
(needs Online_Retail.xlsx next to the file; takes ~1-2 minutes)

What is checked (and why it matters in a viva):
  1. Features are CAUSAL     - changing the future never changes a past feature (no data leakage)
  2. No train/test overlap   - every training target lies before the first test target
  3. Train-only selection    - evaluation products are chosen using TRAIN-period sales only
  4. Model selection         - the forecaster is chosen on a validation window, not on the test set
  5. Inventory rules hold    - 3000 random cases against the business rules
  6. Outputs are complete    - no missing values in key columns, valid categories
  7. Search is safe          - special characters in search never crash
"""
import sys
import numpy as np
import pandas as pd
import stocksense as S

results = []


def check(name, ok, detail=""):
    results.append(ok)
    print(f"[{'PASS' if ok else 'FAIL'}] {name}" + (f"  ({detail})" if detail else ""))


cfg = dict(S.CFG)
raw, _ = S.load_active_raw(cfg)
df = S.clean(raw, cfg, verbose=False)
df, regions = S.map_regions(df, cfg)
g, names = S.build_weekly(df, cfg)
a = S.add_relative(S.add_features(g.copy()), regions)

# 1. causality ---------------------------------------------------------------------------
cutoff = sorted(a["Week"].unique())[30]
g2 = g.copy()
g2.loc[g2["Week"] > cutoff, ["demand", "customers"]] = 0              # destroy the future
b = S.add_relative(S.add_features(g2), regions)
feats = S.FEATURES_BASE + ["ew_0.3", "roll_mean_4", "roll_mean_8", "lag_0", "lag_1", "lag_3"]
A = a[a["Week"] <= cutoff].reset_index(drop=True)
B = b[b["Week"] <= cutoff].reset_index(drop=True)
leaky = [f for f in feats if not np.allclose(A[f].fillna(-9), B[f].fillna(-9))]
check("1. features use only past data", not leaky, f"leaking: {leaky}" if leaky else "")

# 2/3/4. split integrity -------------------------------------------------------------------
ev = S.evaluate_models(S.add_relative(S.add_features(g.copy()), regions), regions, cfg, verbose=False)
tr, te, te_end = ev["train"], ev["test"], ev["train_end"]
check("2a. last training target is on/before train_end",
      (tr["Week"].max() + pd.Timedelta(days=7)) <= te_end, f"{(tr['Week'].max() + pd.Timedelta(days=7)).date()} <= {te_end.date()}")
check("2b. first test target is after train_end",
      (te["Week"].min() + pd.Timedelta(days=7)) > te_end)
eval_codes = set(g.loc[g["in_eval"], "StockCode"])
d = df.copy()
d["Week"] = d["InvoiceDate"].dt.to_period("W").dt.start_time
d = d[(d["Week"] >= g["Week"].min()) & (d["Week"] <= g["Week"].max())]      # same complete weeks as the engine
top_train = set(d[d["Week"] <= te_end].groupby("StockCode")["Quantity"].sum().nlargest(cfg["top_n_products"]).index)
check("3. evaluation products chosen from train-period sales only", eval_codes == top_train)
res = ev["results"]
check("4. forecaster selected by validation MAE (not test)", ev["best"] == res["val_MAE"].idxmin(),
      f"selected={ev['best']}; test-best={ev['test_best']}")

# 5. inventory rules -------------------------------------------------------------------
rng = np.random.default_rng(1)
bad = 0
for _ in range(3000):
    f = rng.uniform(0, 500)
    rec = dict(forecast=f, err_std=rng.uniform(0, 2) * f, stock=rng.uniform(0, 3000),
               lead_days=int(rng.choice([7, 14])), price=rng.uniform(.5, 20), avg8=f,
               demand_class=str(rng.choice(["High", "Medium", "Low"])), falling=bool(rng.integers(2)),
               product_type=str(rng.choice(["Perishable", "Non-perishable"])), shelf_life_days=int(rng.integers(1, 120)),
               days_left=int(rng.integers(-5, 120)))
    if rec["product_type"] == "Non-perishable":
        rec["days_left"] = None
    o = S.evaluate_item(rec, cfg)
    ok = [o["reorder_point"] >= o["lead_time_demand"] - 0.11,                     # ROP >= lead-time demand
          0 <= o["risk_score"] <= 100,
          o["recommended_order_qty"] == 0 if o["risk_level"] == "Low" else True,  # no order when stock is healthy
          o["discount_pct"] == 0 if rec["demand_class"] == "High" else True,      # never discount High demand
          o["discount_pct"] <= 34.01,                                              # margin cap
          o["recommended_order_qty"] == 0 if o["expiry_status"] == "Expired" else True]
    if rec["product_type"] == "Perishable" and rec["days_left"] and rec["days_left"] > 0:
        sellable = f / 7 * rec["days_left"]
        ok.append(o["recommended_order_qty"] <= max(0, np.floor(sellable - rec["stock"])) + 1e-9)   # expiry cap
    if not all(ok):
        bad += 1
check("5. inventory/expiry/discount rules (3000 random cases)", bad == 0, f"violations: {bad}")

# 6. outputs --------------------------------------------------------------------------
ctx = S.run_pipeline(cfg, verbose=False, save=False)
m = ctx["master"]
key = ["forecast_next_week", "safety_stock", "reorder_point", "days_of_cover", "risk_level", "risk_score",
       "recommended_order_qty", "demand_class", "discount_pct"]
check("6a. no missing values in key output columns", not m[key].isna().any().any())
check("6b. categories valid", set(m["risk_level"]) <= {"High", "Medium", "Low"} and
      set(m["demand_class"]) <= {"High", "Medium", "Low"})
check("6c. regions present", set(m["region"]) <= set(ctx["regions"]) and m["region"].nunique() >= 5,
      f"{m['region'].nunique()} regions, {len(m)} rows")
check("6d. High-demand items have no discount", (m.loc[m["demand_class"] == "High", "discount_pct"] == 0).all())
check("6e. orders only when stock < reorder point",
      (m.loc[m["current_stock"] >= m["reorder_point"] + 0.1, "recommended_order_qty"] == 0).all())   # +0.1 = display rounding

# 7. safe search ------------------------------------------------------------------------
try:
    S.filter_sort(m, search="(")
    S.filter_sort(m, search="[*")
    ok = True
except Exception:
    ok = False
check("7. search with special characters does not crash", ok)

print(f"\n{sum(results)}/{len(results)} checks passed")
sys.exit(0 if all(results) else 1)
