from decimal import Decimal
from app.services.allocation_engine import run_allocation

def make_purchase(id_, cat, ptype, amount):
    return {"id": id_, "cost_category_id": cat, "purchase_type": ptype, "amount": Decimal(amount)}

def make_rule(id_, driver, cat, ptype, targets):
    return {"id": id_, "driver_type": driver, "cost_category_id": cat, "purchase_type": ptype, "targets": targets}

class TestAllocationEngine:
    def test_equal_distribution(self):
        purchases = [make_purchase("p1", "cat1", "LICENSE", "100.00")]
        rules = [make_rule("r1", "EQUAL", "cat1", "LICENSE", [
            {"product_id": "prodA", "share_percent": None},
            {"product_id": "prodB", "share_percent": None},
        ])]
        allocated, unalloc = run_allocation(purchases, rules)
        assert len(unalloc) == 0
        amounts = [row["allocated_amount"] for row in allocated]
        assert sum(amounts) == Decimal("100.00")
        assert amounts[0] == Decimal("50.00")

    def test_fixed_share(self):
        purchases = [make_purchase("p1", "cat1", "EQUIPMENT", "200.00")]
        rules = [make_rule("r1", "FIXED_SHARE", "cat1", "EQUIPMENT", [
            {"product_id": "prodA", "share_percent": Decimal("70")},
            {"product_id": "prodB", "share_percent": Decimal("30")},
        ])]
        allocated, unalloc = run_allocation(purchases, rules)
        assert len(unalloc) == 0
        amounts = [row["allocated_amount"] for row in allocated]
        assert sum(amounts) == Decimal("200.00")

    def test_unmatched_purchase(self):
        purchases = [make_purchase("p1", "cat2", "MAINTENANCE", "50.00")]
        rules = [make_rule("r1", "EQUAL", "cat1", "LICENSE", [
            {"product_id": "prodA", "share_percent": None},
        ])]
        allocated, unalloc = run_allocation(purchases, rules)
        assert len(allocated) == 0
        assert unalloc == ["p1"]

    def test_null_rule_matches_all(self):
        purchases = [
            make_purchase("p1", "catX", "LICENSE", "30.00"),
            make_purchase("p2", "catY", "MAINTENANCE", "70.00"),
        ]
        rules = [make_rule("r_default", "EQUAL", None, None, [
            {"product_id": "prodA", "share_percent": None},
            {"product_id": "prodB", "share_percent": None},
        ])]
        allocated, unalloc = run_allocation(purchases, rules)
        assert len(unalloc) == 0
        assert len(allocated) == 4

    def test_rounding_correction(self):
        purchases = [make_purchase("p1", "cat1", "LICENSE", "100.00")]
        rules = [make_rule("r1", "EQUAL", "cat1", "LICENSE", [
            {"product_id": "pA", "share_percent": None},
            {"product_id": "pB", "share_percent": None},
            {"product_id": "pC", "share_percent": None},
        ])]
        allocated, _ = run_allocation(purchases, rules)
        total = sum((row["allocated_amount"] for row in allocated), Decimal("0"))
        assert total == Decimal("100.00")