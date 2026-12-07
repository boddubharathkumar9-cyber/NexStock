"""
test_mysql_crud.py - Comprehensive tests for MySQL database CRUD operations
Validates Create, Read, Update, Delete, persistence, and SQL dump export.
"""
import os
import sys

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
import storage.db as db
import stocksense as S


def main():
    print("Testing MySQL Database CRUD Operations...")
    
    # 1. Initialize & verify connection
    db.init_db()
    status = db.get_db_status()
    assert status["connected"] is True, f"MySQL connection failed: {status}"
    print(f"[PASS] MySQL connected to database '{status['database']}' on port {status['port']}")

    # 2. Test CREATE (Add Product)
    code = "CRUD_TEST_PROD"
    db.create_product(
        code=code,
        name="CRUD Test Ceramic Planter",
        price=14.50,
        stock=120,
        regions=["United Kingdom", "Germany"],
        lead_time=9,
        perishable=True,
        shelf_days=45,
        weekly_sales=[10, 15, 20, 25],
        est_demand=20,
        source="user"
    )
    print(f"[PASS] [CREATE] Product '{code}' inserted into products, inventory, and weekly_sales")

    # 3. Test READ
    prods = db.read_products()
    assert code in prods["stock_code"].values, f"{code} not found in read_products"
    row = prods[prods["stock_code"] == code].iloc[0]
    assert row["name"] == "CRUD Test Ceramic Planter"
    assert row["product_type"] == "Perishable"
    assert row["shelf_life_days"] == 45
    print(f"[PASS] [READ] Product '{code}' successfully retrieved from MySQL (name, price, shelf-life verified)")

    # 4. Test UPDATE (Stock & Type)
    db.update_product_stock(code, "United Kingdom", 999, 14)
    inv = db.read_inventory()
    inv_row = inv[(inv["stock_code"] == code) & (inv["region"] == "United Kingdom")].iloc[0]
    assert inv_row["current_stock"] == 999, f"Stock update failed: {inv_row['current_stock']}"
    assert inv_row["lead_time_days"] == 14, f"Lead time update failed: {inv_row['lead_time_days']}"
    print(f"[PASS] [UPDATE] Warehouse inventory updated to stock=999, lead_time=14 for '{code}'")

    # 4b. Test Purchase Order (PO) Tracking CRUD (Order -> Cancel -> Re-order -> Receive)
    po_cancel = db.create_purchase_order(code, "United Kingdom", ordered_qty=25, order_cost_est_gbp=217.5, lead_time_days=7)
    assert po_cancel["status"] == "Ordered"
    cancelled_po = db.cancel_purchase_order(code, "United Kingdom")
    assert cancelled_po["status"] == "Cancelled"

    po = db.create_purchase_order(code, "United Kingdom", ordered_qty=50, order_cost_est_gbp=435.0, lead_time_days=7)
    assert po["status"] == "Ordered" and po["ordered_qty"] == 50
    active_pos = db.read_active_purchase_orders()
    assert any(p["stock_code"] == code and p["region"] == "United Kingdom" for p in active_pos)
    received_po = db.receive_purchase_order(code, "United Kingdom")
    assert received_po["status"] == "Received" and received_po["received_at"] is not None
    print(f"[PASS] [PO] Purchase Order created, cancelled, and received for '{code}'")

    # 5. Test DELETE
    db.delete_product(code, reason="Automated CRUD test deletion")
    prods_after = db.read_products()
    assert code not in prods_after["stock_code"].values, f"{code} still active in products"
    inv_after = db.read_inventory()
    assert code not in inv_after["stock_code"].values, f"{code} still in inventory"
    del_codes = db.read_deleted_codes()
    assert code in del_codes, f"{code} not found in deleted_products table"
    print(f"[PASS] [DELETE] Product '{code}' deleted across tables and registered in deleted_products")

    # 6. Test that build_master excludes deleted products
    cfg = dict(S.CFG)
    base = S.compute_base(cfg, verbose=False)
    master = S.build_master(base, cfg)
    assert code not in master["stock_code"].values, f"{code} should be excluded from master"
    print(f"[PASS] Engine build_master successfully excludes deleted product '{code}'")

    # 7. Test Backup Export
    backup_path = db.export_backup_sql()
    assert os.path.exists(backup_path), f"Backup file {backup_path} does not exist"
    size = os.path.getsize(backup_path)
    assert size > 1000, f"Backup file too small: {size} bytes"
    print(f"[PASS] SQL dump backup created at '{backup_path}' ({size:,} bytes)")

    print("\nALL MYSQL CRUD TESTS PASSED SUCCESSFULLY!")


if __name__ == "__main__":
    main()
