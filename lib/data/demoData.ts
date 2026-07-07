/**
 * ReturnIQ AI — Deterministic demo dataset.
 *
 * IMPORTANT: everything here is generated from a fixed seed and a fixed base
 * date. No Math.random(), no Date.now(). This guarantees the server and client
 * produce byte-identical data (no React hydration mismatches) and that charts,
 * risk scores, and insights are stable across reloads.
 *
 * The data is intentionally shaped to produce meaningful insights:
 *   - Formalwear = high sales but the worst return-adjusted margin loss.
 *   - Apparel & shoes cluster on sizing returns.
 *   - Home/fragile cluster on damage & color-mismatch.
 *   - Accessories = low return, highly profitable.
 *   - A handful of customers show serial-return / chargeback patterns.
 */

import type {
  Chargeback,
  Company,
  Customer,
  InventoryRecovery,
  Order,
  OrderLine,
  Product,
  ProductReview,
  ReturnInspection,
  ReturnIQDataset,
  ReturnRequest,
  SalesChannel,
  SupportTicket,
  PolicyScenario,
  ReturnReason,
  ReturnReasonCategory,
  ConditionGrade,
  InventoryRoute,
  RefundDecision,
} from "@/lib/types";
import { round, clamp } from "@/lib/utils/validators";

/* -------------------------------------------------------------------------- */
/* Determinism primitives                                                     */
/* -------------------------------------------------------------------------- */

const COMPANY_ID = "co_returniq_demo";
/** Fixed "today" for the demo. All relative dates derive from this. */
const BASE_DATE = new Date("2026-07-06T12:00:00.000Z");

function isoDaysAgo(days: number): string {
  const d = new Date(BASE_DATE.getTime() - days * 86_400_000);
  return d.toISOString();
}

/** mulberry32 — tiny deterministic PRNG. */
function makeRng(seed: number) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = makeRng(20260706);
const randInt = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;
const pick = <T>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
const chance = (p: number) => rng() < p;

/* -------------------------------------------------------------------------- */
/* Company                                                                    */
/* -------------------------------------------------------------------------- */

export const demoCompany: Company = {
  id: COMPANY_ID,
  name: "Northwind Apparel & Home",
  platform: "shopify",
  defaultCurrency: "USD",
  defaultReturnWindowDays: 30,
  defaultTargetMargin: 0.45,
  defaultReturnShippingCost: 9.0,
  defaultRestockingCost: 4.5,
  defaultFraudRiskTolerance: 56,
  instantRefundThreshold: 120,
  warehouseSLADays: 5,
  createdAt: isoDaysAgo(720),
  updatedAt: isoDaysAgo(1),
};

/* -------------------------------------------------------------------------- */
/* Products (24)                                                              */
/* -------------------------------------------------------------------------- */

interface ProductSeed {
  name: string;
  category: string;
  brand: string;
  cost: number;
  price: number;
  returnRate: number;
  weight: number;
  size: Product["sizeComplexity"];
  conditionSensitive: boolean;
  resale: number; // resaleValuePercent
  refurbishable: boolean;
  liquidation: number;
  pageQuality: number;
  imageAccuracy: number;
  sizeGuide: boolean;
  descQuality: number;
}

const productSeeds: ProductSeed[] = [
  // Apparel — sizing-driven returns
  { name: "Denim Jacket", category: "Apparel", brand: "Northwind", cost: 22, price: 79, returnRate: 0.31, weight: 0.8, size: "high", conditionSensitive: false, resale: 0.7, refurbishable: false, liquidation: 0.3, pageQuality: 58, imageAccuracy: 62, sizeGuide: false, descQuality: 60 },
  { name: "Floral Maxi Dress", category: "Apparel", brand: "Bloom", cost: 18, price: 68, returnRate: 0.34, weight: 0.5, size: "high", conditionSensitive: false, resale: 0.65, refurbishable: false, liquidation: 0.28, pageQuality: 55, imageAccuracy: 54, sizeGuide: false, descQuality: 57 },
  { name: "Yoga Leggings", category: "Activewear", brand: "FlexFit", cost: 9, price: 42, returnRate: 0.26, weight: 0.3, size: "medium", conditionSensitive: false, resale: 0.5, refurbishable: false, liquidation: 0.25, pageQuality: 72, imageAccuracy: 70, sizeGuide: true, descQuality: 74 },
  { name: "Formal Suit Jacket", category: "Formalwear", brand: "Sterling", cost: 85, price: 320, returnRate: 0.42, weight: 1.4, size: "high", conditionSensitive: true, resale: 0.68, refurbishable: false, liquidation: 0.32, pageQuality: 60, imageAccuracy: 64, sizeGuide: false, descQuality: 62 },
  { name: "Cocktail Dress", category: "Formalwear", brand: "Sterling", cost: 42, price: 185, returnRate: 0.46, weight: 0.6, size: "high", conditionSensitive: true, resale: 0.6, refurbishable: false, liquidation: 0.3, pageQuality: 57, imageAccuracy: 55, sizeGuide: false, descQuality: 58 },
  { name: "Winter Coat", category: "Apparel", brand: "Northwind", cost: 55, price: 210, returnRate: 0.28, weight: 2.1, size: "high", conditionSensitive: false, resale: 0.66, refurbishable: false, liquidation: 0.35, pageQuality: 68, imageAccuracy: 66, sizeGuide: true, descQuality: 70 },
  // Shoes — sizing
  { name: "Running Shoes", category: "Footwear", brand: "Stride", cost: 28, price: 95, returnRate: 0.33, weight: 0.9, size: "high", conditionSensitive: true, resale: 0.55, refurbishable: false, liquidation: 0.28, pageQuality: 64, imageAccuracy: 68, sizeGuide: true, descQuality: 66 },
  { name: "Kids Sneakers", category: "Footwear", brand: "Stride", cost: 14, price: 48, returnRate: 0.3, weight: 0.5, size: "high", conditionSensitive: true, resale: 0.5, refurbishable: false, liquidation: 0.25, pageQuality: 66, imageAccuracy: 67, sizeGuide: true, descQuality: 65 },
  // Accessories — low return, profitable
  { name: "Leather Wallet", category: "Accessories", brand: "Craft&Co", cost: 8, price: 45, returnRate: 0.06, weight: 0.15, size: "none", conditionSensitive: false, resale: 0.8, refurbishable: false, liquidation: 0.4, pageQuality: 84, imageAccuracy: 86, sizeGuide: false, descQuality: 82 },
  { name: "Phone Case", category: "Accessories", brand: "GuardX", cost: 3, price: 24, returnRate: 0.09, weight: 0.05, size: "low", conditionSensitive: false, resale: 0.7, refurbishable: false, liquidation: 0.35, pageQuality: 80, imageAccuracy: 82, sizeGuide: false, descQuality: 78 },
  { name: "Sunglasses", category: "Accessories", brand: "Solaire", cost: 11, price: 65, returnRate: 0.12, weight: 0.1, size: "low", conditionSensitive: true, resale: 0.72, refurbishable: false, liquidation: 0.34, pageQuality: 78, imageAccuracy: 74, sizeGuide: false, descQuality: 76 },
  { name: "Stainless Water Bottle", category: "Accessories", brand: "HydroPeak", cost: 5, price: 29, returnRate: 0.07, weight: 0.35, size: "none", conditionSensitive: false, resale: 0.6, refurbishable: false, liquidation: 0.3, pageQuality: 85, imageAccuracy: 88, sizeGuide: false, descQuality: 84 },
  { name: "Backpack", category: "Accessories", brand: "TrailHead", cost: 19, price: 78, returnRate: 0.11, weight: 0.9, size: "low", conditionSensitive: false, resale: 0.68, refurbishable: false, liquidation: 0.33, pageQuality: 82, imageAccuracy: 80, sizeGuide: false, descQuality: 80 },
  { name: "Travel Duffel Bag", category: "Accessories", brand: "TrailHead", cost: 24, price: 89, returnRate: 0.1, weight: 1.1, size: "low", conditionSensitive: false, resale: 0.66, refurbishable: false, liquidation: 0.32, pageQuality: 81, imageAccuracy: 79, sizeGuide: false, descQuality: 79 },
  { name: "Smartwatch Band", category: "Accessories", brand: "GuardX", cost: 4, price: 22, returnRate: 0.18, weight: 0.05, size: "medium", conditionSensitive: false, resale: 0.5, refurbishable: false, liquidation: 0.25, pageQuality: 62, imageAccuracy: 60, sizeGuide: false, descQuality: 58 },
  // Electronics — quality / compatibility
  { name: "Wireless Earbuds", category: "Electronics", brand: "SonicPro", cost: 21, price: 89, returnRate: 0.24, weight: 0.1, size: "none", conditionSensitive: true, resale: 0.45, refurbishable: true, liquidation: 0.3, pageQuality: 66, imageAccuracy: 72, sizeGuide: false, descQuality: 64 },
  { name: "Laptop Stand", category: "Electronics", brand: "DeskPro", cost: 12, price: 49, returnRate: 0.15, weight: 0.8, size: "low", conditionSensitive: false, resale: 0.55, refurbishable: true, liquidation: 0.3, pageQuality: 70, imageAccuracy: 71, sizeGuide: false, descQuality: 68 },
  { name: "Coffee Maker", category: "Electronics", brand: "BrewWell", cost: 34, price: 129, returnRate: 0.2, weight: 3.2, size: "none", conditionSensitive: true, resale: 0.4, refurbishable: true, liquidation: 0.28, pageQuality: 63, imageAccuracy: 65, sizeGuide: false, descQuality: 60 },
  // Home / fragile — damage & color
  { name: "Ceramic Dinner Set", category: "Home", brand: "Hearth", cost: 26, price: 98, returnRate: 0.27, weight: 4.5, size: "none", conditionSensitive: true, resale: 0.35, refurbishable: false, liquidation: 0.2, pageQuality: 61, imageAccuracy: 58, sizeGuide: false, descQuality: 59 },
  { name: "Home Decor Mirror", category: "Home", brand: "Hearth", cost: 30, price: 115, returnRate: 0.29, weight: 3.8, size: "none", conditionSensitive: true, resale: 0.38, refurbishable: false, liquidation: 0.2, pageQuality: 56, imageAccuracy: 52, sizeGuide: false, descQuality: 55 },
  { name: "Area Rug", category: "Home", brand: "Hearth", cost: 48, price: 175, returnRate: 0.25, weight: 6.0, size: "low", conditionSensitive: false, resale: 0.42, refurbishable: false, liquidation: 0.25, pageQuality: 59, imageAccuracy: 54, sizeGuide: false, descQuality: 57 },
  // Bulky home goods
  { name: "Office Chair", category: "Furniture", brand: "ErgoLine", cost: 62, price: 219, returnRate: 0.22, weight: 14.0, size: "none", conditionSensitive: true, resale: 0.5, refurbishable: true, liquidation: 0.28, pageQuality: 67, imageAccuracy: 69, sizeGuide: false, descQuality: 66 },
  { name: "Weighted Blanket", category: "Home", brand: "CalmNest", cost: 20, price: 79, returnRate: 0.19, weight: 4.8, size: "medium", conditionSensitive: false, resale: 0.4, refurbishable: false, liquidation: 0.24, pageQuality: 71, imageAccuracy: 70, sizeGuide: true, descQuality: 69 },
  // Low return
  { name: "Skincare Gift Set", category: "Beauty", brand: "Lumière", cost: 12, price: 55, returnRate: 0.05, weight: 0.6, size: "none", conditionSensitive: true, resale: 0.3, refurbishable: false, liquidation: 0.15, pageQuality: 83, imageAccuracy: 85, sizeGuide: false, descQuality: 82 },
];

export const demoProducts: Product[] = productSeeds.map((s, i) => {
  const grossMargin = round((s.price - s.cost) / s.price, 4);
  return {
    id: `prod_${String(i + 1).padStart(3, "0")}`,
    companyId: COMPANY_ID,
    sku: `NW-${s.category.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(3, "0")}`,
    name: s.name,
    category: s.category,
    brand: s.brand,
    costOfGoods: s.cost,
    sellingPrice: s.price,
    grossMargin,
    historicalReturnRate: s.returnRate,
    targetReturnRate: round(Math.max(0.04, s.returnRate * 0.55), 4),
    targetMargin: 0.45,
    weight: s.weight,
    sizeComplexity: s.size,
    conditionSensitive: s.conditionSensitive,
    resaleValuePercent: s.resale,
    refurbishable: s.refurbishable,
    liquidationValuePercent: s.liquidation,
    productPageQualityScore: s.pageQuality,
    imageAccuracyScore: s.imageAccuracy,
    sizeGuideAvailable: s.sizeGuide,
    descriptionQualityScore: s.descQuality,
    active: true,
    createdAt: isoDaysAgo(600 - i * 3),
    updatedAt: isoDaysAgo(2),
  };
});

const productById = new Map(demoProducts.map((p) => [p.id, p]));

/* -------------------------------------------------------------------------- */
/* Customers (22)                                                            */
/* -------------------------------------------------------------------------- */

interface CustomerSeed {
  name: string;
  segment: Customer["segment"];
  tier: Customer["loyaltyTier"];
  ageDays: number;
  orders: number;
  revenue: number;
  returns: number;
  refunds: number;
  chargebacks: number;
  tickets: number;
  risk: number;
}

const customerSeeds: CustomerSeed[] = [
  { name: "Amara Okafor", segment: "loyal", tier: "platinum", ageDays: 900, orders: 34, revenue: 6120, returns: 2, refunds: 148, chargebacks: 0, tickets: 1, risk: 8 },
  { name: "Ben Carter", segment: "loyal", tier: "gold", ageDays: 620, orders: 21, revenue: 3480, returns: 1, refunds: 79, chargebacks: 0, tickets: 0, risk: 10 },
  { name: "Chloe Nguyen", segment: "high_value", tier: "platinum", ageDays: 780, orders: 28, revenue: 8940, returns: 5, refunds: 640, chargebacks: 0, tickets: 2, risk: 22 },
  { name: "Diego Ramirez", segment: "standard", tier: "silver", ageDays: 410, orders: 12, revenue: 1580, returns: 3, refunds: 210, chargebacks: 0, tickets: 1, risk: 28 },
  { name: "Elena Volkov", segment: "serial_returner", tier: "silver", ageDays: 340, orders: 18, revenue: 3260, returns: 11, refunds: 1740, chargebacks: 1, tickets: 5, risk: 82 },
  { name: "Frank Mueller", segment: "at_risk", tier: "bronze", ageDays: 190, orders: 9, revenue: 2210, returns: 6, refunds: 1290, chargebacks: 2, tickets: 4, risk: 88 },
  { name: "Grace Park", segment: "new", tier: "new", ageDays: 24, orders: 2, revenue: 168, returns: 1, refunds: 68, chargebacks: 0, tickets: 1, risk: 44 },
  { name: "Hassan Ali", segment: "standard", tier: "silver", ageDays: 520, orders: 15, revenue: 2040, returns: 2, refunds: 110, chargebacks: 0, tickets: 0, risk: 16 },
  { name: "Isabella Rossi", segment: "high_value", tier: "gold", ageDays: 660, orders: 24, revenue: 7120, returns: 7, refunds: 980, chargebacks: 0, tickets: 3, risk: 34 },
  { name: "Jamal Thompson", segment: "serial_returner", tier: "bronze", ageDays: 210, orders: 14, revenue: 2680, returns: 9, refunds: 1520, chargebacks: 1, tickets: 6, risk: 79 },
  { name: "Keiko Tanaka", segment: "loyal", tier: "gold", ageDays: 700, orders: 26, revenue: 4180, returns: 2, refunds: 96, chargebacks: 0, tickets: 1, risk: 12 },
  { name: "Liam O'Brien", segment: "standard", tier: "silver", ageDays: 380, orders: 11, revenue: 1420, returns: 2, refunds: 140, chargebacks: 0, tickets: 2, risk: 26 },
  { name: "Maria Santos", segment: "new", tier: "new", ageDays: 12, orders: 1, revenue: 320, returns: 0, refunds: 0, chargebacks: 0, tickets: 0, risk: 40 },
  { name: "Noah Weber", segment: "at_risk", tier: "bronze", ageDays: 150, orders: 7, revenue: 1890, returns: 4, refunds: 720, chargebacks: 1, tickets: 3, risk: 71 },
  { name: "Olivia Chen", segment: "high_value", tier: "platinum", ageDays: 840, orders: 31, revenue: 9650, returns: 6, refunds: 1120, chargebacks: 0, tickets: 2, risk: 24 },
  { name: "Priya Sharma", segment: "loyal", tier: "gold", ageDays: 580, orders: 19, revenue: 2960, returns: 1, refunds: 54, chargebacks: 0, tickets: 0, risk: 9 },
  { name: "Quentin Blake", segment: "standard", tier: "bronze", ageDays: 95, orders: 4, revenue: 540, returns: 1, refunds: 88, chargebacks: 0, tickets: 1, risk: 38 },
  { name: "Rosa Delgado", segment: "serial_returner", tier: "silver", ageDays: 300, orders: 16, revenue: 2980, returns: 10, refunds: 1610, chargebacks: 2, tickets: 5, risk: 84 },
  { name: "Samuel Idris", segment: "standard", tier: "silver", ageDays: 440, orders: 13, revenue: 1760, returns: 3, refunds: 190, chargebacks: 0, tickets: 1, risk: 30 },
  { name: "Tara Whitfield", segment: "high_value", tier: "gold", ageDays: 720, orders: 22, revenue: 5980, returns: 4, refunds: 560, chargebacks: 0, tickets: 2, risk: 27 },
  { name: "Umar Farooq", segment: "at_risk", tier: "bronze", ageDays: 170, orders: 8, revenue: 1640, returns: 5, refunds: 940, chargebacks: 1, tickets: 4, risk: 74 },
  { name: "Vera Lindqvist", segment: "loyal", tier: "platinum", ageDays: 860, orders: 29, revenue: 5420, returns: 2, refunds: 120, chargebacks: 0, tickets: 1, risk: 11 },
];

export const demoCustomers: Customer[] = customerSeeds.map((s, i) => {
  const aov = round(s.revenue / Math.max(1, s.orders));
  const returnRate = round(s.returns / Math.max(1, s.orders), 4);
  // Deterministic profitability score: revenue-weighted, penalized by returns/chargebacks.
  const profitabilityScore = round(
    clamp(
      70 - returnRate * 90 - s.chargebacks * 12 + Math.min(20, s.revenue / 500),
      0,
      100,
    ),
    1,
  );
  const clv = round(s.revenue * 1.35 + s.orders * 12);
  return {
    id: `cust_${String(i + 1).padStart(3, "0")}`,
    companyId: COMPANY_ID,
    name: s.name,
    email: `${s.name.toLowerCase().replace(/[^a-z]+/g, ".")}@example.com`,
    segment: s.segment,
    accountAgeDays: s.ageDays,
    totalOrders: s.orders,
    totalRevenue: s.revenue,
    totalReturns: s.returns,
    totalRefunds: s.refunds,
    totalChargebacks: s.chargebacks,
    supportTicketCount: s.tickets,
    averageOrderValue: aov,
    returnRate,
    customerLifetimeValue: clv,
    loyaltyTier: s.tier,
    riskScore: s.risk,
    profitabilityScore,
    createdAt: isoDaysAgo(s.ageDays),
    updatedAt: isoDaysAgo(1),
  };
});

const customerById = new Map(demoCustomers.map((c) => [c.id, c]));

/* -------------------------------------------------------------------------- */
/* Orders + OrderLines (160)                                                 */
/* -------------------------------------------------------------------------- */

const CHANNELS: SalesChannel[] = [
  "shopify",
  "shopify",
  "shopify",
  "amazon",
  "amazon",
  "marketplace",
  "retail_store",
  "wholesale",
];
const PAYMENT_METHODS = ["visa", "mastercard", "amex", "paypal", "shop_pay", "apple_pay"];

const demoOrders: Order[] = [];
const demoOrderLines: OrderLine[] = [];

const ORDER_COUNT = 160;
for (let i = 0; i < ORDER_COUNT; i++) {
  const customer = pick(demoCustomers);
  const channel = pick(CHANNELS);
  const daysAgo = randInt(1, 175);
  const lineCount = randInt(1, 3);
  const orderId = `ord_${String(i + 1).padStart(4, "0")}`;

  let grossRevenue = 0;
  let totalCost = 0;
  let discountTotal = 0;

  for (let l = 0; l < lineCount; l++) {
    const product = pick(demoProducts);
    const qty = randInt(1, 2);
    const discount = chance(0.35) ? round(product.sellingPrice * pick([0.1, 0.15, 0.2, 0.25])) : 0;
    const unitPrice = product.sellingPrice;
    const lineRevenue = unitPrice * qty - discount;
    const lineCost = product.costOfGoods * qty;
    grossRevenue += lineRevenue;
    totalCost += lineCost;
    discountTotal += discount;

    demoOrderLines.push({
      id: `line_${orderId}_${l + 1}`,
      orderId,
      productId: product.id,
      sku: product.sku,
      quantity: qty,
      unitPrice,
      unitCost: product.costOfGoods,
      discountAmount: discount,
      grossMargin: round((unitPrice - product.costOfGoods) / unitPrice, 4),
      variant: chance(0.5) ? pick(["Standard", "Slim", "Regular"]) : null,
      size: product.sizeComplexity !== "none" ? pick(["XS", "S", "M", "L", "XL"]) : null,
      color: chance(0.6) ? pick(["Black", "Navy", "Charcoal", "Beige", "Olive", "Burgundy"]) : null,
      createdAt: isoDaysAgo(daysAgo),
    });
  }

  const shippingCharged = channel === "wholesale" ? 0 : chance(0.5) ? 0 : round(pick([4.99, 6.99, 9.99]));
  const shippingCost = round(6 + randInt(0, 8));
  const taxAmount = round(grossRevenue * 0.08);
  const grossProfit = round(grossRevenue - totalCost);
  const delivered = daysAgo > 4;
  const deliveryProof = delivered && chance(0.82);

  demoOrders.push({
    id: orderId,
    companyId: COMPANY_ID,
    orderNumber: `#${10000 + i}`,
    customerId: customer.id,
    orderDate: isoDaysAgo(daysAgo),
    channel,
    status: delivered ? "delivered" : "fulfilled",
    grossRevenue: round(grossRevenue),
    discountAmount: round(discountTotal),
    shippingCharged,
    shippingCost,
    taxAmount,
    totalCostOfGoods: round(totalCost),
    grossProfit,
    paymentMethod: pick(PAYMENT_METHODS),
    deliveryDate: delivered ? isoDaysAgo(daysAgo - randInt(2, 4)) : null,
    trackingNumber: delivered ? `1Z${randInt(100000, 999999)}US` : null,
    deliveryProofAvailable: deliveryProof,
    createdAt: isoDaysAgo(daysAgo),
    updatedAt: isoDaysAgo(Math.max(0, daysAgo - 3)),
  });
}

export { demoOrders, demoOrderLines };

/* -------------------------------------------------------------------------- */
/* Return requests (52)                                                      */
/* -------------------------------------------------------------------------- */

const REASONS: { reason: ReturnReason; category: ReturnReasonCategory }[] = [
  { reason: "too_small", category: "sizing" },
  { reason: "too_large", category: "sizing" },
  { reason: "color_not_as_expected", category: "color" },
  { reason: "damaged_on_arrival", category: "damage" },
  { reason: "item_not_as_described", category: "not_as_described" },
  { reason: "changed_mind", category: "changed_mind" },
  { reason: "wrong_item", category: "wrong_item" },
  { reason: "missing_accessory", category: "missing_accessory" },
  { reason: "quality_issue", category: "quality" },
  { reason: "arrived_late", category: "late_delivery" },
  { reason: "used_for_event", category: "wardrobing" },
  { reason: "empty_box_claim", category: "empty_box" },
  { reason: "item_not_received_claim", category: "not_received" },
  { reason: "defective", category: "defective" },
  { reason: "compatibility_issue", category: "compatibility" },
];

/** Bias reason by product category so clusters emerge. */
function reasonForCategory(category: string): { reason: ReturnReason; category: ReturnReasonCategory } {
  if (["Apparel", "Formalwear", "Activewear", "Footwear"].includes(category)) {
    return chance(0.62)
      ? pick([REASONS[0], REASONS[1], REASONS[10]])
      : pick(REASONS);
  }
  if (category === "Home" || category === "Furniture") {
    return chance(0.6) ? pick([REASONS[2], REASONS[3], REASONS[4]]) : pick(REASONS);
  }
  if (category === "Electronics") {
    return chance(0.6) ? pick([REASONS[8], REASONS[13], REASONS[14]]) : pick(REASONS);
  }
  return pick(REASONS);
}

function refundDecisionFor(fraud: number, orderValue: number, inspection: boolean): RefundDecision {
  if (fraud >= 76) return "manual_review";
  if (fraud >= 56 || inspection) return "refund_after_inspection";
  if (fraud >= 31) return "refund_after_carrier_scan";
  if (orderValue <= demoCompany.instantRefundThreshold) return "instant_refund";
  return "refund_after_carrier_scan";
}

const demoReturnRequests: ReturnRequest[] = [];
const RETURN_COUNT = 52;

// Only build returns from delivered orders.
const deliveredOrders = demoOrders.filter((o) => o.status === "delivered");

for (let i = 0; i < RETURN_COUNT; i++) {
  const order = deliveredOrders[randInt(0, deliveredOrders.length - 1)];
  const line = demoOrderLines.find((l) => l.orderId === order.id)!;
  const product = productById.get(line.productId)!;
  const customer = customerById.get(order.customerId)!;
  const r = reasonForCategory(product.category);

  const requestDaysAgo = Math.max(1, relativeDaysFromOrder(order, randInt(2, 22)));
  const windowStatus =
    requestDaysAgo > demoCompany.defaultReturnWindowDays
      ? "expired"
      : requestDaysAgo > demoCompany.defaultReturnWindowDays - 5
        ? "near_deadline"
        : "within_window";

  // Deterministic risk scores derived from customer + product + reason signals.
  const abuseReason =
    r.category === "empty_box" || r.category === "not_received" || r.category === "wardrobing";
  let fraud = clamp(
    customer.riskScore * 0.5 +
      (abuseReason ? 30 : 0) +
      (customer.returnRate > 0.4 ? 18 : 0) +
      (windowStatus === "near_deadline" ? 8 : 0) +
      randInt(0, 10),
    0,
    100,
  );
  fraud = Math.round(fraud);

  const returnRisk = Math.round(
    clamp(
      product.historicalReturnRate * 60 +
        customer.returnRate * 30 +
        (r.category === "sizing" ? 12 : 0) +
        randInt(0, 8),
      0,
      100,
    ),
  );

  const refundAmount = round(line.unitPrice * line.quantity - line.discountAmount);
  const inspectionRequired = product.conditionSensitive || fraud >= 56 || refundAmount > 150;
  const recommendedDecision = refundDecisionFor(fraud, refundAmount, inspectionRequired);
  const received = requestDaysAgo > 6;
  const inspected = received && chance(0.75);

  let status: ReturnRequest["status"] = "requested";
  if (recommendedDecision === "manual_review") status = "manual_review";
  else if (inspected) status = "inspected";
  else if (received) status = "received";
  else if (chance(0.5)) status = "approved";

  const finalDecision: RefundDecision | null =
    status === "inspected" && fraud < 56 ? recommendedDecision : null;

  demoReturnRequests.push({
    id: `ret_${String(i + 1).padStart(4, "0")}`,
    companyId: COMPANY_ID,
    returnNumber: `RMA-${5000 + i}`,
    orderId: order.id,
    customerId: customer.id,
    productId: product.id,
    requestDate: isoDaysAgo(requestDaysAgo),
    reason: r.reason,
    reasonCategory: r.category,
    status,
    returnWindowStatus: windowStatus,
    requestedRefundAmount: refundAmount,
    approvedRefundAmount: finalDecision ? refundAmount : null,
    returnShippingCost: demoCompany.defaultReturnShippingCost,
    restockingCost: demoCompany.defaultRestockingCost,
    inspectionRequired,
    fraudRiskScore: fraud,
    returnRiskScore: returnRisk,
    recommendedDecision,
    finalDecision,
    createdAt: isoDaysAgo(requestDaysAgo),
    updatedAt: isoDaysAgo(Math.max(0, requestDaysAgo - 2)),
  });
}

function relativeDaysFromOrder(order: Order, offset: number): number {
  const orderDaysAgo = Math.round((BASE_DATE.getTime() - new Date(order.orderDate).getTime()) / 86_400_000);
  return Math.max(1, orderDaysAgo - offset);
}

export { demoReturnRequests };

/* -------------------------------------------------------------------------- */
/* Inspections + Inventory recovery                                          */
/* -------------------------------------------------------------------------- */

const CONDITION_GRADES: ConditionGrade[] = [
  "new",
  "like_new",
  "open_box",
  "minor_damage",
  "major_damage",
  "missing_parts",
  "unsellable",
];

const INSPECTORS = ["R. Alvarez", "T. Ng", "S. Kaur", "M. Johansson", "D. Owens"];

const demoInspections: ReturnInspection[] = [];
const demoInventoryRecoveries: InventoryRecovery[] = [];

demoReturnRequests
  .filter((r) => r.status === "received" || r.status === "inspected")
  .forEach((r, idx) => {
    const product = productById.get(r.productId)!;
    // Bias condition by reason.
    let grade: ConditionGrade;
    if (r.reasonCategory === "damage") grade = pick(["minor_damage", "major_damage"]);
    else if (r.reasonCategory === "quality" || r.reasonCategory === "defective")
      grade = pick(["minor_damage", "major_damage", "missing_parts"]);
    else if (r.reasonCategory === "empty_box") grade = "unsellable";
    else if (r.reasonCategory === "sizing" || r.reasonCategory === "changed_mind")
      grade = pick(["new", "like_new", "open_box"]);
    else grade = pick(CONDITION_GRADES);

    const functional = !["major_damage", "missing_parts", "unsellable"].includes(grade);
    const missingAccessories = grade === "missing_parts" || chance(0.15);
    const routing = defaultRouting(grade, product);
    const estRecovery = round(estimateRecovery(grade, product));
    const inspected = r.status === "inspected";

    demoInspections.push({
      id: `insp_${String(idx + 1).padStart(4, "0")}`,
      returnRequestId: r.id,
      receivedDate: r.updatedAt,
      inspectedDate: inspected ? r.updatedAt : null,
      conditionGrade: grade,
      packagingCondition: pick(["new", "like_new", "open_box", "minor_damage"]),
      missingAccessories,
      functional,
      cosmeticDamageLevel: grade === "new" ? "none" : pick(["none", "light", "moderate", "heavy"]),
      photosAvailable: chance(0.7),
      notes: inspectorNote(grade, r.reasonCategory),
      recommendedRouting: routing,
      finalRouting: inspected ? routing : null,
      estimatedRecoveryValue: estRecovery,
      actualRecoveryValue: inspected ? round(estRecovery * pick([0.85, 0.9, 0.95, 1.0])) : null,
      inspectorName: pick(INSPECTORS),
      createdAt: r.updatedAt,
      updatedAt: r.updatedAt,
    });

    demoInventoryRecoveries.push({
      id: `rec_${String(idx + 1).padStart(4, "0")}`,
      returnRequestId: r.id,
      productId: product.id,
      route: routing,
      expectedRecoveryValue: estRecovery,
      actualRecoveryValue: inspected ? round(estRecovery * 0.92) : null,
      processingCost: round(3 + randInt(0, 6)),
      resaleDiscountPercent: routing === "open_box" ? 0.2 : routing === "refurbish" ? 0.3 : 0,
      timeToRecoveryDays: randInt(2, 14),
      status: inspected ? pick(["recovered", "in_progress"]) : "pending",
      createdAt: r.updatedAt,
      updatedAt: r.updatedAt,
    });
  });

function defaultRouting(grade: ConditionGrade, product: Product): InventoryRoute {
  switch (grade) {
    case "new":
      return "restock";
    case "like_new":
      return "open_box";
    case "open_box":
      return "open_box";
    case "minor_damage":
      return product.refurbishable ? "refurbish" : "liquidate";
    case "major_damage":
      return product.refurbishable ? "refurbish" : "liquidate";
    case "missing_parts":
      return "liquidate";
    case "unsellable":
      return chance(0.5) ? "recycle" : "dispose";
  }
}

function estimateRecovery(grade: ConditionGrade, product: Product): number {
  const discount: Record<ConditionGrade, number> = {
    new: 0.02,
    like_new: 0.12,
    open_box: 0.22,
    minor_damage: 0.4,
    major_damage: 0.65,
    missing_parts: 0.75,
    unsellable: 0.95,
  };
  if (grade === "unsellable") return product.costOfGoods * product.liquidationValuePercent;
  return Math.max(0, product.sellingPrice * (1 - discount[grade]) - 4);
}

function inspectorNote(grade: ConditionGrade, category: ReturnReasonCategory): string {
  if (grade === "new") return "Unworn, tags attached, resellable as new.";
  if (grade === "unsellable") return "Not resellable; route to recycle/dispose per policy.";
  if (category === "damage") return "Cosmetic damage on arrival confirmed via photos.";
  if (category === "empty_box") return "Package received without item — flag for review.";
  return "Standard used condition; suitable for open-box or refurb channel.";
}

export { demoInspections, demoInventoryRecoveries };

/* -------------------------------------------------------------------------- */
/* Chargebacks (10)                                                          */
/* -------------------------------------------------------------------------- */

const chargebackCustomers = demoCustomers.filter((c) => c.totalChargebacks > 0);

const demoChargebacks: Chargeback[] = Array.from({ length: 10 }).map((_, i) => {
  const customer = chargebackCustomers[i % chargebackCustomers.length];
  const order = deliveredOrders.find((o) => o.customerId === customer.id) ?? pick(deliveredOrders);
  const reasonCode = pick([
    "fraudulent",
    "product_not_received",
    "product_not_as_described",
    "duplicate",
  ] as Chargeback["reasonCode"][]);
  const deliveryProof = order.deliveryProofAvailable;
  const evidence: Chargeback["evidenceStrength"] = deliveryProof
    ? pick(["strong", "moderate"])
    : pick(["weak", "none", "moderate"]);
  const refundAlready = chance(0.3);

  return {
    id: `cb_${String(i + 1).padStart(3, "0")}`,
    companyId: COMPANY_ID,
    chargebackNumber: `CB-${800 + i}`,
    orderId: order.id,
    customerId: customer.id,
    reasonCode,
    amount: round(order.grossRevenue),
    status: pick(["open", "open", "evidence_submitted", "won", "lost"] as Chargeback["status"][]),
    evidenceStrength: evidence,
    deliveryProofAvailable: deliveryProof,
    customerMessagesAvailable: chance(0.6),
    policyAccepted: chance(0.7),
    refundAlreadyIssued: refundAlready,
    recommendation: deliveryProof
      ? "Representment viable — attach delivery proof and order records."
      : "Evidence thin — weigh cost of fighting vs. accepting.",
    createdAt: isoDaysAgo(randInt(5, 90)),
    updatedAt: isoDaysAgo(randInt(1, 5)),
  };
});

export { demoChargebacks };

/* -------------------------------------------------------------------------- */
/* Product reviews + support tickets (clusters)                              */
/* -------------------------------------------------------------------------- */

const demoReviews: ProductReview[] = [];
const demoSupportTickets: SupportTicket[] = [];

const REVIEW_TEXT = {
  sizing: [
    "Runs a full size small, had to return.",
    "Sizing chart is off — ordered my usual size and it didn't fit.",
    "Great quality but the fit was way too tight.",
  ],
  color: [
    "The color looked completely different from the photos.",
    "More orange than the pictured red.",
    "Washed-out compared to the listing images.",
  ],
  quality: [
    "Stopped working after a week.",
    "Feels cheaper than expected for the price.",
    "Battery life is nothing like advertised.",
  ],
  damage: [
    "Arrived cracked despite careful packaging.",
    "One piece was shattered in the box.",
    "Scratched on arrival.",
  ],
  desc: [
    "Dimensions were not what the description said.",
    "Not compatible with what the listing claimed.",
    "Material is not as described.",
  ],
  positive: [
    "Exactly as described — love it!",
    "Great value and fast shipping.",
    "Exceeded expectations, would buy again.",
  ],
};

let reviewCounter = 0;
demoProducts.forEach((product) => {
  const reviewCount = randInt(3, 7);
  for (let i = 0; i < reviewCount; i++) {
    reviewCounter++;
    // Clusters by category.
    let bucket: keyof typeof REVIEW_TEXT = "positive";
    const negative = chance(product.historicalReturnRate + 0.05);
    if (negative) {
      if (["Apparel", "Formalwear", "Footwear", "Activewear"].includes(product.category))
        bucket = "sizing";
      else if (["Home", "Furniture"].includes(product.category)) bucket = chance(0.5) ? "color" : "damage";
      else if (product.category === "Electronics") bucket = "quality";
      else bucket = "desc";
    }
    const rating = bucket === "positive" ? randInt(4, 5) : randInt(1, 3);
    demoReviews.push({
      id: `rev_${String(reviewCounter).padStart(4, "0")}`,
      companyId: COMPANY_ID,
      productId: product.id,
      rating,
      reviewText: pick(REVIEW_TEXT[bucket]),
      sentiment: rating >= 4 ? "positive" : rating === 3 ? "neutral" : "negative",
      mentionsSizing: bucket === "sizing",
      mentionsColor: bucket === "color",
      mentionsQuality: bucket === "quality",
      mentionsDamage: bucket === "damage",
      mentionsDescriptionMismatch: bucket === "desc",
      createdAt: isoDaysAgo(randInt(1, 160)),
    });
  }
});

let ticketCounter = 0;
demoReturnRequests.slice(0, 30).forEach((r) => {
  ticketCounter++;
  const customer = customerById.get(r.customerId)!;
  demoSupportTickets.push({
    id: `tkt_${String(ticketCounter).padStart(4, "0")}`,
    companyId: COMPANY_ID,
    customerId: customer.id,
    orderId: r.orderId,
    productId: r.productId,
    ticketType: pick(["return", "refund", "damage", "sizing", "delivery"] as SupportTicket["ticketType"][]),
    message: `Customer inquiry regarding ${r.reason.replace(/_/g, " ")} on ${r.returnNumber}.`,
    sentiment: r.fraudRiskScore > 55 ? "negative" : pick(["neutral", "negative", "positive"]),
    issueCategory: r.reasonCategory,
    createdAt: r.requestDate,
  });
});

export { demoReviews, demoSupportTickets };

/* -------------------------------------------------------------------------- */
/* Policy scenarios                                                          */
/* -------------------------------------------------------------------------- */

export const demoPolicyScenarios: PolicyScenario[] = [
  {
    id: "pol_001",
    companyId: COMPANY_ID,
    name: "Current — 30-day free returns",
    returnWindowDays: 30,
    freeReturns: true,
    exchangeFirst: false,
    restockingFeePercent: 0,
    categoryExclusions: [],
    instantRefundRules: "Instant refund under $120 for low-risk customers.",
    expectedConversionImpact: 0,
    expectedReturnRateImpact: 0,
    expectedProfitImpact: 0,
    createdAt: isoDaysAgo(120),
  },
  {
    id: "pol_002",
    companyId: COMPANY_ID,
    name: "Restocking fee on formalwear",
    returnWindowDays: 30,
    freeReturns: true,
    exchangeFirst: false,
    restockingFeePercent: 0.15,
    categoryExclusions: [],
    instantRefundRules: "Instant refund under $120; 15% restocking fee on Formalwear.",
    expectedConversionImpact: -0.01,
    expectedReturnRateImpact: -0.05,
    expectedProfitImpact: 14200,
    createdAt: isoDaysAgo(30),
  },
  {
    id: "pol_003",
    companyId: COMPANY_ID,
    name: "Exchange-first for apparel",
    returnWindowDays: 45,
    freeReturns: true,
    exchangeFirst: true,
    restockingFeePercent: 0,
    categoryExclusions: [],
    instantRefundRules: "Offer exchange before refund on Apparel & Footwear.",
    expectedConversionImpact: 0.02,
    expectedReturnRateImpact: -0.03,
    expectedProfitImpact: 9800,
    createdAt: isoDaysAgo(20),
  },
];

/* -------------------------------------------------------------------------- */
/* Assembled dataset                                                         */
/* -------------------------------------------------------------------------- */

export const demoDataset: ReturnIQDataset = {
  company: demoCompany,
  products: demoProducts,
  customers: demoCustomers,
  orders: demoOrders,
  orderLines: demoOrderLines,
  returnRequests: demoReturnRequests,
  inspections: demoInspections,
  inventoryRecoveries: demoInventoryRecoveries,
  chargebacks: demoChargebacks,
  reviews: demoReviews,
  supportTickets: demoSupportTickets,
  policyScenarios: demoPolicyScenarios,
};

export function getDemoDataset(): ReturnIQDataset {
  return demoDataset;
}
