"""
test_refactor.py - Tests proving refactored stocksense.py works identically.
Checks:
  1. compute_base + build_master matches run_pipeline output
  2. outputs/weekly_history.csv exists and matches base["hist"]
  3. db_delete_product removes product, inventory, and sales
"""
import os
import sys
import numpy as np
import pandas as pd

# Add parent directory to path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
import stocksense as S


def main():
    print("Testing refactored stocksense.py...")
    cfg = dict(S.CFG)
    
    # 1. Test compute_base
    base = S.compute_base(cfg, verbose=False)
    required_keys = [
        "latest", "names", "price_avg", "results", "best", "best_ml",
        "err_tables", "thresholds", "cv_pool", "alpha", "regions",
        "last_week", "hist", "n_series", "final_models", "features", "train_end"
    ]
    for k in required_keys:
        assert k in base, f"Missing key in base: {k}"
    print("[PASS] compute_base returns all required keys")

    # 2. Test weekly_history.csv exists and has correct columns and rows
    hist_file = f"{cfg['out_dir']}/weekly_history.csv"
    assert os.path.exists(hist_file), f"{hist_file} does not exist"
    hist_df = pd.read_csv(hist_file)
    assert set(["Region", "StockCode", "Week", "demand"]).issubset(hist_df.columns), f"Columns missing: {hist_df.columns}"
    assert len(hist_df) == len(base["hist"]), f"Length mismatch: {len(hist_df)} vs {len(base['hist'])}"
    print("[PASS] weekly_history.csv saved and matches base['hist']")

    # 3. Test build_master produces valid master DataFrame
    master = S.build_master(base, cfg, demo_expiry=False)
    assert isinstance(master, pd.DataFrame), "build_master should return DataFrame"
    assert len(master) >= 900, f"Expected ~930 rows, got {len(master)}"
    
    # 4. Compare with run_pipeline
    ctx = S.run_pipeline(cfg, demo_expiry=False, verbose=False, save=True)
    master_pipe = ctx["master"]
    
    # Check shape
    assert master.shape == master_pipe.shape, f"Shape mismatch: {master.shape} vs {master_pipe.shape}"
    assert list(master.columns) == list(master_pipe.columns), "Columns mismatch"
    
    # Check numeric columns match
    num_cols = ["forecast_next_week", "safety_stock", "reorder_point", "days_of_cover", "risk_score", "recommended_order_qty", "discount_pct"]
    for c in num_cols:
        diff = np.abs(master[c] - master_pipe[c]).max()
        assert diff < 1e-6, f"Difference in column {c}: max diff = {diff}"
    print("[PASS] build_master produces identical results to run_pipeline")

    # 5. Test db_delete_product
    test_code = "TESTDEL99"
    S.db_add_product(cfg, test_code, "DELETE ME ITEM", 5.0, 100, ["United Kingdom"], 7, False, None, [10, 15, 20])
    prod, inv, ws = S.db_read(cfg)
    assert test_code in prod["stock_code"].values, "Product was not added to DB"
    
    S.db_delete_product(cfg, test_code)
    prod_after, inv_after, ws_after = S.db_read(cfg)
    assert test_code not in prod_after["stock_code"].values, "Product not removed from products table"
    assert test_code not in inv_after["stock_code"].values, "Product not removed from inventory table"
    assert test_code not in ws_after["stock_code"].values, "Product not removed from weekly_sales table"
    print("[PASS] db_delete_product successfully removes product and linked records")

    print("\nALL REFACTOR TESTS PASSED!")


if __name__ == "__main__":
    main()
