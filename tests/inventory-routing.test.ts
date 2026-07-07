import { describe, it, expect } from "vitest";
import { routeReturnedItem } from "@/lib/finance/inventoryRouting";

describe("inventory routing", () => {
  it("new condition restocks at full recovery", () => {
    const d = routeReturnedItem({
      originalSalePrice: 100,
      costOfGoods: 40,
      conditionGrade: "new",
      functional: true,
      missingAccessories: false,
      resaleValuePercent: 0.7,
      liquidationValuePercent: 0.3,
      refurbishable: false,
    });
    expect(d.best).toBe("restock");
    expect(d.bestNetRecovery).toBeGreaterThan(80);
  });

  it("unsellable condition routes to recycle or dispose", () => {
    const d = routeReturnedItem({
      originalSalePrice: 100,
      costOfGoods: 40,
      conditionGrade: "unsellable",
      functional: false,
      missingAccessories: true,
      resaleValuePercent: 0.1,
      liquidationValuePercent: 0.1,
      refurbishable: false,
    });
    expect(["recycle", "dispose", "donate"]).toContain(d.best);
  });

  it("always returns the highest net-recovery feasible route", () => {
    const d = routeReturnedItem({
      originalSalePrice: 200,
      costOfGoods: 80,
      conditionGrade: "minor_damage",
      functional: true,
      missingAccessories: false,
      resaleValuePercent: 0.6,
      liquidationValuePercent: 0.3,
      refurbishable: true,
    });
    const best = d.ranked[0];
    for (const r of d.ranked) {
      expect(best.netRecovery).toBeGreaterThanOrEqual(r.netRecovery);
    }
    expect(d.feasibleRoutes.length).toBeGreaterThan(0);
  });

  it("open-box beats liquidation for lightly-used high-resale items", () => {
    const d = routeReturnedItem({
      originalSalePrice: 100,
      costOfGoods: 30,
      conditionGrade: "open_box",
      functional: true,
      missingAccessories: false,
      resaleValuePercent: 0.8,
      liquidationValuePercent: 0.2,
      refurbishable: false,
    });
    const open = d.feasibleRoutes.find((r) => r.route === "open_box");
    const liq = d.feasibleRoutes.find((r) => r.route === "liquidate");
    if (open && liq) expect(open.netRecovery).toBeGreaterThan(liq.netRecovery);
  });
});
