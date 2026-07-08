/**
 * Entity CSV import + validation + data-quality analysis.
 *
 * Builds on the low-level parser in csvParser.ts. Each importer:
 *   - validates required columns
 *   - maps rows to fully-typed domain entities (defaults for absent fields)
 *   - runs field-level and referential data-quality checks
 *   - returns success/failed rows and issues for the Data Room UI.
 */

import type {
  ReturnIQDataset,
  Product,
  Order,
  ReturnRequest,
  Customer,
  ReturnInspection,
  Chargeback,
  ProductReview,
  SupportTicket,
} from "@/lib/types";
import { parseCsv } from "@/lib/data/csvParser";
import { num, round } from "@/lib/utils/validators";

export type EntityKey =
  | "products"
  | "orders"
  | "returnRequests"
  | "customers"
  | "inspections"
  | "chargebacks"
  | "reviews"
  | "supportTickets";

export interface ImportIssue {
  row: number; // 1-based data row (excludes header)
  column?: string;
  severity: "error" | "warning";
  message: string;
}

export interface ImportResult {
  entity: EntityKey;
  label: string;
  headers: string[];
  rawRows: Record<string, string>[];
  parsed: unknown[];
  missingColumns: string[];
  issues: ImportIssue[];
  successCount: number;
  failedCount: number;
  warningCount: number;
}

interface EntitySpec {
  key: EntityKey;
  label: string;
  required: string[];
  optional: string[];
}

export const ENTITY_SPECS: Record<string, EntitySpec> = {
  products: {
    key: "products",
    label: "Products",
    required: ["sku", "name", "category", "costOfGoods", "sellingPrice"],
    optional: [
      "brand",
      "historicalReturnRate",
      "targetReturnRate",
      "resaleValuePercent",
      "refurbishable",
      "liquidationValuePercent",
      "productPageQualityScore",
      "imageAccuracyScore",
      "sizeGuideAvailable",
      "descriptionQualityScore",
    ],
  },
  orders: {
    key: "orders",
    label: "Orders",
    required: ["orderNumber", "customerId", "orderDate", "grossRevenue"],
    optional: [
      "channel",
      "discountAmount",
      "shippingCharged",
      "shippingCost",
      "totalCostOfGoods",
      "paymentMethod",
      "deliveryDate",
      "trackingNumber",
      "deliveryProofAvailable",
    ],
  },
  returnRequests: {
    key: "returnRequests",
    label: "Returns",
    required: ["returnNumber", "orderNumber", "sku", "requestDate", "reason"],
    optional: [
      "customerId",
      "status",
      "requestedRefundAmount",
      "returnShippingCost",
      "restockingCost",
      "inspectionRequired",
    ],
  },
  customers: {
    key: "customers",
    label: "Customers",
    required: ["customerId", "name", "email"],
    optional: [
      "segment",
      "accountAgeDays",
      "totalOrders",
      "totalRevenue",
      "totalReturns",
      "totalRefunds",
      "totalChargebacks",
      "supportTicketCount",
      "loyaltyTier",
    ],
  },
  inspections: {
    key: "inspections",
    label: "Warehouse inspections",
    required: ["returnNumber", "conditionGrade"],
    optional: [
      "receivedDate",
      "inspectedDate",
      "packagingCondition",
      "missingAccessories",
      "functional",
      "cosmeticDamageLevel",
      "notes",
      "actualRecoveryValue",
    ],
  },
  chargebacks: {
    key: "chargebacks",
    label: "Chargebacks",
    required: ["chargebackNumber", "orderNumber", "customerId", "reasonCode", "amount"],
    optional: [
      "status",
      "deliveryProofAvailable",
      "customerMessagesAvailable",
      "policyAccepted",
      "refundAlreadyIssued",
    ],
  },
  reviews: {
    key: "reviews",
    label: "Product reviews",
    required: ["sku", "rating"],
    optional: ["reviewText", "sentiment"],
  },
  supportTickets: {
    key: "supportTickets",
    label: "Support tickets",
    required: ["customerId", "ticketType"],
    optional: ["orderNumber", "sku", "message", "issueCategory"],
  },
};

const COMPANY_ID = "co_returniq_demo";
const bool = (v: string | undefined) => /^(true|1|yes|y)$/i.test((v ?? "").trim());
const nowIso = "2026-07-06T12:00:00.000Z";

/* -------------------------------------------------------------------------- */
/* Mappers                                                                    */
/* -------------------------------------------------------------------------- */

function mapProduct(r: Record<string, string>, i: number): Product {
  const cost = num(r.costOfGoods);
  const price = num(r.sellingPrice);
  return {
    id: `imp_prod_${i}`,
    companyId: COMPANY_ID,
    sku: r.sku,
    name: r.name,
    category: r.category || "Uncategorized",
    brand: r.brand || "—",
    costOfGoods: cost,
    sellingPrice: price,
    grossMargin: price > 0 ? round((price - cost) / price, 4) : 0,
    historicalReturnRate: num(r.historicalReturnRate),
    targetReturnRate: num(r.targetReturnRate, num(r.historicalReturnRate) * 0.55),
    targetMargin: 0.45,
    weight: 0.5,
    sizeComplexity: "medium",
    conditionSensitive: false,
    resaleValuePercent: num(r.resaleValuePercent, 0.5),
    refurbishable: bool(r.refurbishable),
    liquidationValuePercent: num(r.liquidationValuePercent, 0.3),
    productPageQualityScore: num(r.productPageQualityScore, 70),
    imageAccuracyScore: num(r.imageAccuracyScore, 70),
    sizeGuideAvailable: bool(r.sizeGuideAvailable),
    descriptionQualityScore: num(r.descriptionQualityScore, 70),
    active: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function mapOrder(r: Record<string, string>, i: number): Order {
  const gross = num(r.grossRevenue);
  const cogs = num(r.totalCostOfGoods, gross * 0.55);
  return {
    id: `imp_ord_${i}`,
    companyId: COMPANY_ID,
    orderNumber: r.orderNumber,
    customerId: r.customerId,
    orderDate: r.orderDate ? new Date(r.orderDate).toISOString() : nowIso,
    channel: (r.channel as Order["channel"]) || "shopify",
    status: r.deliveryDate ? "delivered" : "fulfilled",
    grossRevenue: gross,
    discountAmount: num(r.discountAmount),
    shippingCharged: num(r.shippingCharged),
    shippingCost: num(r.shippingCost),
    taxAmount: round(gross * 0.08),
    totalCostOfGoods: cogs,
    grossProfit: round(gross - cogs),
    paymentMethod: r.paymentMethod || "visa",
    deliveryDate: r.deliveryDate ? new Date(r.deliveryDate).toISOString() : null,
    trackingNumber: r.trackingNumber || null,
    deliveryProofAvailable: bool(r.deliveryProofAvailable),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function mapReturn(r: Record<string, string>, i: number): ReturnRequest {
  const refund = num(r.requestedRefundAmount);
  const reason = (r.reason as ReturnRequest["reason"]) || "changed_mind";
  return {
    id: `imp_ret_${i}`,
    companyId: COMPANY_ID,
    returnNumber: r.returnNumber,
    orderId: r.orderNumber, // referential link by orderNumber in demo import
    customerId: r.customerId || "",
    productId: r.sku,
    requestDate: r.requestDate ? new Date(r.requestDate).toISOString() : nowIso,
    reason,
    reasonCategory: reasonToCategory(reason),
    status: (r.status as ReturnRequest["status"]) || "requested",
    returnWindowStatus: "within_window",
    requestedRefundAmount: refund,
    approvedRefundAmount: null,
    returnShippingCost: num(r.returnShippingCost, 9),
    restockingCost: num(r.restockingCost, 4.5),
    inspectionRequired: bool(r.inspectionRequired),
    fraudRiskScore: 0,
    returnRiskScore: 0,
    recommendedDecision: "refund_after_carrier_scan",
    finalDecision: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function mapCustomer(r: Record<string, string>, i: number): Customer {
  const orders = num(r.totalOrders);
  const revenue = num(r.totalRevenue);
  const returns = num(r.totalReturns);
  return {
    id: r.customerId || `imp_cust_${i}`,
    companyId: COMPANY_ID,
    name: r.name,
    email: r.email,
    segment: (r.segment as Customer["segment"]) || "standard",
    accountAgeDays: num(r.accountAgeDays, 120),
    totalOrders: orders,
    totalRevenue: revenue,
    totalReturns: returns,
    totalRefunds: num(r.totalRefunds),
    totalChargebacks: num(r.totalChargebacks),
    supportTicketCount: num(r.supportTicketCount),
    averageOrderValue: orders > 0 ? round(revenue / orders) : 0,
    returnRate: orders > 0 ? round(returns / orders, 4) : 0,
    customerLifetimeValue: round(revenue * 1.35),
    loyaltyTier: (r.loyaltyTier as Customer["loyaltyTier"]) || "bronze",
    riskScore: round(Math.min(100, (orders > 0 ? returns / orders : 0) * 120 + num(r.totalChargebacks) * 15)),
    profitabilityScore: 60,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function mapInspection(r: Record<string, string>, i: number): ReturnInspection {
  return {
    id: `imp_insp_${i}`,
    returnRequestId: r.returnNumber,
    receivedDate: r.receivedDate ? new Date(r.receivedDate).toISOString() : nowIso,
    inspectedDate: r.inspectedDate ? new Date(r.inspectedDate).toISOString() : null,
    conditionGrade: (r.conditionGrade as ReturnInspection["conditionGrade"]) || "open_box",
    packagingCondition: (r.packagingCondition as ReturnInspection["packagingCondition"]) || "open_box",
    missingAccessories: bool(r.missingAccessories),
    functional: r.functional ? bool(r.functional) : true,
    cosmeticDamageLevel: (r.cosmeticDamageLevel as ReturnInspection["cosmeticDamageLevel"]) || "none",
    photosAvailable: false,
    notes: r.notes || "",
    recommendedRouting: "open_box",
    finalRouting: null,
    estimatedRecoveryValue: num(r.actualRecoveryValue),
    actualRecoveryValue: r.actualRecoveryValue ? num(r.actualRecoveryValue) : null,
    inspectorName: "Imported",
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function mapChargeback(r: Record<string, string>, i: number): Chargeback {
  return {
    id: `imp_cb_${i}`,
    companyId: COMPANY_ID,
    chargebackNumber: r.chargebackNumber,
    orderId: r.orderNumber,
    customerId: r.customerId,
    reasonCode: (r.reasonCode as Chargeback["reasonCode"]) || "fraudulent",
    amount: num(r.amount),
    status: (r.status as Chargeback["status"]) || "open",
    evidenceStrength: bool(r.deliveryProofAvailable) ? "moderate" : "weak",
    deliveryProofAvailable: bool(r.deliveryProofAvailable),
    customerMessagesAvailable: bool(r.customerMessagesAvailable),
    policyAccepted: bool(r.policyAccepted),
    refundAlreadyIssued: bool(r.refundAlreadyIssued),
    recommendation: "",
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

function mapReview(r: Record<string, string>, i: number): ProductReview {
  const rating = num(r.rating, 3);
  return {
    id: `imp_rev_${i}`,
    companyId: COMPANY_ID,
    productId: r.sku,
    rating,
    reviewText: r.reviewText || "",
    sentiment: (r.sentiment as ProductReview["sentiment"]) || (rating >= 4 ? "positive" : rating === 3 ? "neutral" : "negative"),
    mentionsSizing: /siz|fit/i.test(r.reviewText || ""),
    mentionsColor: /colou?r/i.test(r.reviewText || ""),
    mentionsQuality: /qualit|cheap|broke/i.test(r.reviewText || ""),
    mentionsDamage: /damag|crack|broke/i.test(r.reviewText || ""),
    mentionsDescriptionMismatch: /describ|not as/i.test(r.reviewText || ""),
    createdAt: nowIso,
  };
}

function mapTicket(r: Record<string, string>, i: number): SupportTicket {
  return {
    id: `imp_tkt_${i}`,
    companyId: COMPANY_ID,
    customerId: r.customerId,
    orderId: r.orderNumber || null,
    productId: r.sku || null,
    ticketType: (r.ticketType as SupportTicket["ticketType"]) || "return",
    message: r.message || "",
    sentiment: "neutral",
    issueCategory: (r.issueCategory as SupportTicket["issueCategory"]) || "changed_mind",
    createdAt: nowIso,
  };
}

function reasonToCategory(reason: ReturnRequest["reason"]): ReturnRequest["reasonCategory"] {
  const map: Record<string, ReturnRequest["reasonCategory"]> = {
    too_small: "sizing",
    too_large: "sizing",
    color_not_as_expected: "color",
    damaged_on_arrival: "damage",
    item_not_as_described: "not_as_described",
    changed_mind: "changed_mind",
    wrong_item: "wrong_item",
    missing_accessory: "missing_accessory",
    quality_issue: "quality",
    arrived_late: "late_delivery",
    used_for_event: "wardrobing",
    empty_box_claim: "empty_box",
    item_not_received_claim: "not_received",
    defective: "defective",
    compatibility_issue: "compatibility",
  };
  return map[reason] ?? "changed_mind";
}

/* -------------------------------------------------------------------------- */
/* Import + quality analysis                                                  */
/* -------------------------------------------------------------------------- */

const MAPPERS: Record<EntityKey, (r: Record<string, string>, i: number) => unknown> = {
  products: mapProduct,
  orders: mapOrder,
  returnRequests: mapReturn,
  customers: mapCustomer,
  inspections: mapInspection,
  chargebacks: mapChargeback,
  reviews: mapReview,
  supportTickets: mapTicket,
};

export function importCsv(
  entity: EntityKey,
  csvText: string,
  context?: ReturnIQDataset,
): ImportResult {
  const spec = ENTITY_SPECS[entity];
  const parsed = parseCsv(csvText);
  const missingColumns = spec.required.filter((c) => !parsed.headers.includes(c));

  const issues: ImportIssue[] = [];
  const entities: unknown[] = [];
  const seenReturnIds = new Set<string>();
  const orderNumbers = new Set(context?.orders.map((o) => o.orderNumber));

  parsed.rows.forEach((row, idx) => {
    const rowNum = idx + 1;
    let rowValid = true;

    // Required-field presence
    for (const col of spec.required) {
      if (!row[col] || row[col].trim() === "") {
        issues.push({ row: rowNum, column: col, severity: "error", message: `Missing required "${col}"` });
        rowValid = false;
      }
    }

    // Field-level quality checks
    runQualityChecks(entity, row, rowNum, issues, seenReturnIds, orderNumbers);

    if (rowValid && missingColumns.length === 0) {
      entities.push(MAPPERS[entity](row, idx));
    }
  });

  const errorRows = new Set(issues.filter((i) => i.severity === "error").map((i) => i.row));
  const warningCount = issues.filter((i) => i.severity === "warning").length;

  return {
    entity,
    label: spec.label,
    headers: parsed.headers,
    rawRows: parsed.rows,
    parsed: entities,
    missingColumns,
    issues,
    successCount: entities.length,
    failedCount: errorRows.size,
    warningCount,
  };
}

function runQualityChecks(
  entity: EntityKey,
  row: Record<string, string>,
  rowNum: number,
  issues: ImportIssue[],
  seenReturnIds: Set<string>,
  orderNumbers: Set<string>,
) {
  const warn = (message: string, column?: string) =>
    issues.push({ row: rowNum, column, severity: "warning", message });

  if (entity === "products") {
    if (num(row.sellingPrice) < 0) warn("Negative selling price", "sellingPrice");
    if (row.costOfGoods === "" || row.costOfGoods == null) warn("Missing cost of goods", "costOfGoods");
    if (!row.category) warn("Product has no category", "category");
  }

  if (entity === "orders") {
    if (num(row.grossRevenue) < 0) warn("Negative gross revenue", "grossRevenue");
    if (!row.customerId) warn("Missing customer ID", "customerId");
  }

  if (entity === "returnRequests") {
    if (row.returnNumber) {
      if (seenReturnIds.has(row.returnNumber)) warn(`Duplicate return ID "${row.returnNumber}"`, "returnNumber");
      seenReturnIds.add(row.returnNumber);
    }
    if (!row.reason) warn("Missing return reason", "reason");
    if (!row.requestDate) warn("Missing return date", "requestDate");
    if (orderNumbers.size > 0 && row.orderNumber && !orderNumbers.has(row.orderNumber)) {
      warn(`Return references unknown order "${row.orderNumber}"`, "orderNumber");
    }
  }

  if (entity === "customers") {
    if (!row.customerId) warn("Missing customer ID", "customerId");
    if (num(row.totalOrders) === 0) warn("Customer has no order history", "totalOrders");
  }

  if (entity === "inspections") {
    if (!row.conditionGrade) warn("Inspection without condition grade", "conditionGrade");
  }

  if (entity === "chargebacks") {
    if (!bool(row.deliveryProofAvailable) && !bool(row.customerMessagesAvailable)) {
      warn("Chargeback without supporting evidence", "deliveryProofAvailable");
    }
  }
}

/**
 * Dataset-level quality audit (used by Data Room to score the loaded dataset).
 */
export interface QualityFinding {
  entity: string;
  message: string;
  count: number;
  severity: "error" | "warning";
}

export function auditDataset(data: ReturnIQDataset): QualityFinding[] {
  const findings: QualityFinding[] = [];
  const orderIds = new Set(data.orders.map((o) => o.id));
  const productIds = new Set(data.products.map((p) => p.id));
  const orderById = new Map(data.orders.map((o) => [o.id, o]));

  const negativePrice = data.products.filter((p) => p.sellingPrice < 0).length;
  if (negativePrice) findings.push({ entity: "Products", message: "Negative selling price", count: negativePrice, severity: "error" });

  const noCategory = data.products.filter((p) => !p.category || p.category === "Uncategorized").length;
  if (noCategory) findings.push({ entity: "Products", message: "Product with no category", count: noCategory, severity: "warning" });

  const orphanReturns = data.returnRequests.filter((r) => !orderIds.has(r.orderId)).length;
  if (orphanReturns) findings.push({ entity: "Returns", message: "Return without a matching original order", count: orphanReturns, severity: "warning" });

  const missingProduct = data.returnRequests.filter((r) => !productIds.has(r.productId)).length;
  if (missingProduct) findings.push({ entity: "Returns", message: "Return references unknown product", count: missingProduct, severity: "warning" });

  const refundOverOrder = data.returnRequests.filter((r) => {
    const order = orderById.get(r.orderId);
    return order ? r.requestedRefundAmount > order.grossRevenue + 0.01 : false;
  }).length;
  if (refundOverOrder) findings.push({ entity: "Returns", message: "Refund greater than order value", count: refundOverOrder, severity: "error" });

  const dupReturns = data.returnRequests.length - new Set(data.returnRequests.map((r) => r.returnNumber)).size;
  if (dupReturns > 0) findings.push({ entity: "Returns", message: "Duplicate return ID", count: dupReturns, severity: "error" });

  const noEvidence = data.chargebacks.filter((c) => !c.deliveryProofAvailable && !c.customerMessagesAvailable).length;
  if (noEvidence) findings.push({ entity: "Chargebacks", message: "Chargeback without evidence", count: noEvidence, severity: "warning" });

  return findings;
}
