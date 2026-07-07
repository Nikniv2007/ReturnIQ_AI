/**
 * Returned-inventory routing engine. Given a returned item's condition and
 * economics, compute the net recovery for every feasible route and pick the
 * best. Deterministic; the routing risk score (riskScoring.ts) provides the
 * explanatory layer.
 */

import type { ConditionGrade, InventoryRoute, Product } from "@/lib/types";
import {
  calculateOpenBoxRecovery,
  calculateRefurbishRecovery,
  calculateLiquidationRecovery,
  calculateDonationValue,
  calculateDisposalCost,
  calculateBestInventoryRoute,
  type RouteRecovery,
} from "@/lib/finance/calculations";
import { fraction, nonNegative, round } from "@/lib/utils/validators";
import { humanize } from "@/lib/utils/formatters";

export interface RoutingInput {
  originalSalePrice: number;
  costOfGoods: number;
  conditionGrade: ConditionGrade;
  functional: boolean;
  missingAccessories: boolean;
  resaleValuePercent: number; // fraction
  liquidationValuePercent: number; // fraction
  refurbishable: boolean;
  handlingCost?: number;
  refurbishCost?: number;
  disposalFee?: number;
}

export interface RoutingDecision {
  best: InventoryRoute;
  bestNetRecovery: number;
  ranked: RouteRecovery[];
  feasibleRoutes: RouteRecovery[];
  rationale: string;
}

/** Discount applied to a route's price based on condition grade. */
const conditionDiscount: Record<ConditionGrade, number> = {
  new: 0.0,
  like_new: 0.1,
  open_box: 0.2,
  minor_damage: 0.35,
  major_damage: 0.6,
  missing_parts: 0.7,
  unsellable: 0.95,
};

/** Which routes are even feasible for a given condition. */
function feasibleRouteSet(input: RoutingInput): InventoryRoute[] {
  const { conditionGrade, functional, missingAccessories, refurbishable } = input;

  if (conditionGrade === "new") return ["restock", "open_box"];
  if (conditionGrade === "like_new") return ["restock", "open_box", "refurbish"];
  if (conditionGrade === "open_box")
    return ["open_box", "refurbish", "liquidate"];
  if (conditionGrade === "minor_damage") {
    const routes: InventoryRoute[] = ["open_box", "liquidate", "donate"];
    if (refurbishable && functional) routes.unshift("refurbish");
    return routes;
  }
  if (conditionGrade === "major_damage") {
    const routes: InventoryRoute[] = ["liquidate", "donate", "recycle"];
    if (refurbishable && functional && !missingAccessories) routes.unshift("refurbish");
    return routes;
  }
  if (conditionGrade === "missing_parts") return ["liquidate", "recycle", "dispose"];
  return ["recycle", "dispose", "donate"]; // unsellable
}

export function routeReturnedItem(input: RoutingInput): RoutingDecision {
  const handlingCost = nonNegative(input.handlingCost ?? 3);
  const refurbishCost = nonNegative(input.refurbishCost ?? input.costOfGoods * 0.2);
  const disposalFee = nonNegative(input.disposalFee ?? 4);
  const gradeDiscount = conditionDiscount[input.conditionGrade];

  const feasible = feasibleRouteSet(input);
  const candidates: RouteRecovery[] = [];

  for (const route of feasible) {
    let netRecovery = 0;

    switch (route) {
      case "restock":
        // Full resale value, minimal handling.
        netRecovery = nonNegative(input.originalSalePrice - handlingCost);
        break;
      case "open_box":
        netRecovery = calculateOpenBoxRecovery({
          originalSalePrice: input.originalSalePrice,
          openBoxDiscountPercent: Math.max(gradeDiscount, 1 - fraction(input.resaleValuePercent)),
          handlingCost,
        }).value;
        break;
      case "refurbish":
        netRecovery = calculateRefurbishRecovery({
          originalSalePrice: input.originalSalePrice,
          resaleDiscountPercent: Math.max(0.25, gradeDiscount),
          refurbishCost,
          handlingCost,
        }).value;
        break;
      case "liquidate":
        netRecovery = calculateLiquidationRecovery({
          costOfGoods: input.costOfGoods,
          liquidationValuePercent: input.liquidationValuePercent,
        }).value - handlingCost;
        break;
      case "donate":
        netRecovery = calculateDonationValue({
          costOfGoods: input.costOfGoods,
          handlingCost,
        }).value;
        break;
      case "recycle":
        netRecovery = -handlingCost;
        break;
      case "dispose":
        netRecovery = -calculateDisposalCost({ disposalFee, handlingCost }).value;
        break;
    }

    candidates.push({
      route,
      netRecovery: round(netRecovery),
      label: humanize(route),
    });
  }

  const { best, ranked } = calculateBestInventoryRoute(candidates);
  const bestRoute = best?.route ?? "dispose";

  const rationale =
    best && best.netRecovery > 0
      ? `${humanize(bestRoute)} maximizes net recovery at an estimated ${best.netRecovery.toFixed(
          2,
        )} per unit given ${humanize(input.conditionGrade)} condition.`
      : `No route yields positive recovery for ${humanize(
          input.conditionGrade,
        )} condition; ${humanize(bestRoute)} minimizes loss.`;

  return {
    best: bestRoute,
    bestNetRecovery: best?.netRecovery ?? 0,
    ranked,
    feasibleRoutes: candidates,
    rationale,
  };
}

/** Convenience: build routing input from a Product + condition. */
export function routingInputFromProduct(
  product: Product,
  overrides: Partial<RoutingInput> & { conditionGrade: ConditionGrade; functional: boolean },
): RoutingInput {
  return {
    originalSalePrice: product.sellingPrice,
    costOfGoods: product.costOfGoods,
    resaleValuePercent: product.resaleValuePercent,
    liquidationValuePercent: product.liquidationValuePercent,
    refurbishable: product.refurbishable,
    missingAccessories: false,
    ...overrides,
  };
}
