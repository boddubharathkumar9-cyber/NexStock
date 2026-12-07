"""
test_server.py - Tests Flask backend endpoints and engine integration.
"""
import os
import sys
import json

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
from app import app, init_engine


def main():
    print("Testing Flask app endpoints...")
    init_engine()
    client = app.test_client()

    # 1. Test GET /
    res = client.get("/")
    assert res.status_code == 200, f"GET / failed: {res.status_code}"
    assert b"Nexstock" in res.data, "Brand not found in HTML"
    print("[PASS] GET / (HTML rendered successfully)")

    # 2. Test GET /api/state
    res = client.get("/api/state")
    assert res.status_code == 200, f"GET /api/state failed: {res.status_code}"
    data = res.get_json()
    assert data["success"] is True, "State request unsuccessful"
    assert len(data["master"]) >= 900, f"Expected >=900 master rows, got {len(data['master'])}"
    assert "kpis" in data, "kpis missing in state"
    assert "regions" in data, "regions missing in state"
    assert "thresholds" in data, "thresholds missing in state"
    print(f"[PASS] GET /api/state ({len(data['master'])} items loaded, KPIs valid)")

    # 3. Test GET /api/history/<code]?region=United Kingdom
    test_code = data["master"][0]["stock_code"]
    res = client.get(f"/api/history/{test_code}?region=United%20Kingdom")
    assert res.status_code == 200
    hdata = res.get_json()
    assert hdata["success"] is True
    print(f"[PASS] GET /api/history/{test_code} ({len(hdata['history'])} history points returned)")

    # 4. Test GET /api/weekly_trend
    res = client.get("/api/weekly_trend?region=All")
    assert res.status_code == 200
    tdata = res.get_json()
    assert tdata["success"] is True
    assert len(tdata["trend"]) > 0
    print(f"[PASS] GET /api/weekly_trend ({len(tdata['trend'])} weeks trend returned)")

    # 5. Test POST /api/settings
    res = client.post("/api/settings", json={"service_level": 0.99, "default_lead_days": 10})
    assert res.status_code == 200
    sdata = res.get_json()
    assert sdata["success"] is True
    assert "kpis" in sdata
    print("[PASS] POST /api/settings (instant recalculation of master & KPIs)")

    # 6. Test POST /api/product/edit
    item = data["master"][0]
    res = client.post("/api/product/edit", json={
        "stock_code": item["stock_code"],
        "region": item["region"],
        "current_stock": 777,
        "lead_time_days": 5,
        "perishable": True,
        "shelf_life_days": 40
    })
    assert res.status_code == 200
    edata = res.get_json()
    assert edata["success"] is True
    assert edata["product"]["current_stock"] == 777
    assert edata["product"]["product_type"] == "Perishable"
    print(f"[PASS] POST /api/product/edit (stock updated to 777, perishable set)")

    # 7 & 8. Test DELETE /api/product/<code> (Trash Bin) and POST /api/trash/restore/<code>
    trash_code = item["stock_code"]
    res = client.delete(f"/api/product/{trash_code}")
    assert res.status_code == 200
    ddata = res.get_json()
    assert ddata["success"] is True
    assert any(t["stock_code"] == trash_code for t in ddata["trash"])
    res = client.post(f"/api/trash/restore/{trash_code}")
    assert res.status_code == 200
    rdata = res.get_json()
    assert rdata["success"] is True
    assert all(t["stock_code"] != trash_code for t in rdata["trash"])
    print(f"[PASS] DELETE /api/product/{trash_code} -> Trash Bin & restore verified")

    # 9. Test GET /api/export/reorders
    res = client.get("/api/export/reorders")
    assert res.status_code == 200
    assert res.mimetype == "text/csv"
    assert b"Product Code" in res.data
    print("[PASS] GET /api/export/reorders (CSV download valid)")

    # 11. Test Financial Exposure KPIs in GET /api/state
    res = client.get("/api/state")
    assert res.status_code == 200
    s_data = res.get_json()
    for fin_key in (
        "total_inventory_value_gbp",
        "revenue_at_risk_gbp",
        "at_risk_wastage_gbp",
        "projected_margin_saved_gbp",
    ):
        assert fin_key in s_data["kpis"], f"Missing financial KPI: {fin_key}"
        assert s_data["kpis"][fin_key] >= 0, f"Financial KPI {fin_key} should be >= 0"
    assert "purchase_orders" in s_data
    print("[PASS] Financial Exposure KPIs present and valid in /api/state")

    # 12. Test PO Mark Ordered & Mark Received workflow
    po_prod = next(r for r in s_data["master"] if r["recommended_order_qty"] > 0 and r["product_type"] == "Non-perishable")
    po_code = po_prod["stock_code"]
    po_region = po_prod["region"]
    po_orig_stock = int(round(po_prod["current_stock"]))

    res = client.post("/api/po/order", json={
        "stock_code": po_code,
        "region": po_region,
        "ordered_qty": po_prod["recommended_order_qty"],
        "lead_time_days": 7,
    })
    assert res.status_code == 200
    po_res = res.get_json()
    assert po_res["success"] is True
    assert po_res["po"]["status"] == "Ordered"
    assert po_res["po"]["expected_arrival_date"] is not None

    # Test Cancel PO
    res = client.post("/api/po/cancel", json={
        "stock_code": po_code,
        "region": po_region,
    })
    assert res.status_code == 200
    cancel_res = res.get_json()
    assert cancel_res["success"] is True
    assert cancel_res["po"]["status"] == "Cancelled"
    assert all(p["stock_code"] != po_code or p["region"] != po_region for p in cancel_res["purchase_orders"])

    # Re-order with custom quantity and test Mark Received
    custom_qty = po_prod["recommended_order_qty"] + 25
    res = client.post("/api/po/order", json={
        "stock_code": po_code,
        "region": po_region,
        "ordered_qty": custom_qty,
        "lead_time_days": 7,
    })
    assert res.status_code == 200
    po_res = res.get_json()
    assert po_res["po"]["ordered_qty"] == custom_qty

    res = client.post("/api/po/receive", json={
        "stock_code": po_code,
        "region": po_region,
    })
    assert res.status_code == 200
    rec_res = res.get_json()
    assert rec_res["success"] is True
    assert rec_res["received"]["added_qty"] == custom_qty
    assert rec_res["received"]["new_stock"] == po_orig_stock + custom_qty
    assert rec_res["product"]["risk_level"] == "Low"
    assert rec_res["product"]["recommended_order_qty"] == 0
    assert all(p["stock_code"] != po_code or p["region"] != po_region for p in rec_res["purchase_orders"])

    print("[PASS] PO Mark Ordered & Mark Received workflow verified")

    print("\nALL FLASK ENDPOINT TESTS PASSED!")


if __name__ == "__main__":
    main()
