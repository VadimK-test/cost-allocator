from decimal import Decimal
from typing import Any

def run_allocation(
    purchases: list[dict[str, Any]],
    rules: list[dict[str, Any]],
) -> tuple[list[dict[str, Any]], list[str]]:
    allocated: list[dict[str, Any]] = []
    unallocated: list[str] = []

    for purchase in purchases:
        purchase_id = purchase["id"]
        amount = purchase["amount"]
        matched_rules = _matching_rules(purchase, rules)

        if not matched_rules:
            unallocated.append(purchase_id)
            continue

        for rule in matched_rules:
            targets = rule["targets"]
            driver = rule["driver_type"]

            for target in targets:
                product_id = target["product_id"]

                if driver == "EQUAL":
                    share = Decimal("1") / Decimal(len(targets))
                    allocated_amount = (amount * share).quantize(Decimal("0.01"))
                elif driver == "FIXED_SHARE":
                    share = target["share_percent"] / Decimal("100")
                    allocated_amount = (amount * share).quantize(Decimal("0.01"))
                else:
                    raise ValueError(f"Unknown driver_type: {driver}")

                allocated.append({
                    "purchase_id": purchase_id,
                    "product_id": product_id,
                    "rule_id": rule["id"],
                    "source_amount": amount,
                    "allocated_amount": allocated_amount,
                    "allocation_percent": round(share * 100, 2),
                })

    allocated = _fix_rounding(allocated)
    return allocated, unallocated

def _matching_rules(purchase: dict, rules: list[dict]) -> list[dict]:
    matched = []
    for rule in rules:
        cat_match = (
            rule.get("cost_category_id") is None
            or rule["cost_category_id"] == purchase["cost_category_id"]
        )
        type_match = (
            rule.get("purchase_type") is None
            or rule["purchase_type"] == purchase["purchase_type"]
        )
        if cat_match and type_match:
            matched.append(rule)
    return matched

def _fix_rounding(allocated: list[dict]) -> list[dict]:
    from collections import defaultdict
    by_purchase: dict[str, list[dict]] = defaultdict(list)
    for row in allocated:
        by_purchase[row["purchase_id"]].append(row)

    for purchase_id, rows in by_purchase.items():
        source = rows[0]["source_amount"]
        total_allocated = sum((r["allocated_amount"] for r in rows), Decimal("0"))
        diff = source - total_allocated
        if diff != 0:
            rows[0]["allocated_amount"] += diff
            rows[0]["allocation_percent"] = float(
                (rows[0]["allocated_amount"] / source) * 100
            )

    return allocated