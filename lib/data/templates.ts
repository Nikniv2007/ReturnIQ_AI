/**
 * CSV import templates for the Data Room. Columns align 1:1 with the entity
 * importers in importers.ts so a downloaded template imports cleanly.
 */

import { toCsv } from "@/lib/data/csvParser";
import type { EntityKey } from "@/lib/data/importers";

export interface ImportTemplate {
  id: EntityKey;
  label: string;
  description: string;
  fileName: string;
  headers: string[];
  sampleRow: Record<string, string>;
}

export const importTemplates: ImportTemplate[] = [
  {
    id: "products",
    label: "Products",
    description: "Catalog with cost, price, and return/resale characteristics.",
    fileName: "returniq_products_template.csv",
    headers: [
      "sku", "name", "category", "brand", "costOfGoods", "sellingPrice",
      "historicalReturnRate", "targetReturnRate", "resaleValuePercent", "refurbishable",
      "liquidationValuePercent", "productPageQualityScore", "imageAccuracyScore",
      "sizeGuideAvailable", "descriptionQualityScore",
    ],
    sampleRow: {
      sku: "NW-APP-001", name: "Denim Jacket", category: "Apparel", brand: "Northwind",
      costOfGoods: "22", sellingPrice: "79", historicalReturnRate: "0.31", targetReturnRate: "0.17",
      resaleValuePercent: "0.70", refurbishable: "false", liquidationValuePercent: "0.30",
      productPageQualityScore: "58", imageAccuracyScore: "62", sizeGuideAvailable: "false",
      descriptionQualityScore: "60",
    },
  },
  {
    id: "orders",
    label: "Orders",
    description: "Order-level revenue, cost, channel, and delivery proof.",
    fileName: "returniq_orders_template.csv",
    headers: [
      "orderNumber", "customerId", "orderDate", "channel", "grossRevenue", "discountAmount",
      "shippingCharged", "shippingCost", "totalCostOfGoods", "paymentMethod", "deliveryDate",
      "trackingNumber", "deliveryProofAvailable",
    ],
    sampleRow: {
      orderNumber: "#10001", customerId: "cust_001", orderDate: "2026-06-01", channel: "shopify",
      grossRevenue: "158.00", discountAmount: "12.00", shippingCharged: "6.99", shippingCost: "8.50",
      totalCostOfGoods: "44.00", paymentMethod: "visa", deliveryDate: "2026-06-04",
      trackingNumber: "1Z999US", deliveryProofAvailable: "true",
    },
  },
  {
    id: "returnRequests",
    label: "Returns",
    description: "Returns with reason, refund amount, and inspection flag.",
    fileName: "returniq_returns_template.csv",
    headers: [
      "returnNumber", "orderNumber", "customerId", "sku", "requestDate", "reason", "status",
      "requestedRefundAmount", "returnShippingCost", "restockingCost", "inspectionRequired",
    ],
    sampleRow: {
      returnNumber: "RMA-5001", orderNumber: "#10001", customerId: "cust_001", sku: "NW-APP-001",
      requestDate: "2026-06-15", reason: "too_small", status: "requested",
      requestedRefundAmount: "79.00", returnShippingCost: "9.00", restockingCost: "4.50",
      inspectionRequired: "false",
    },
  },
  {
    id: "customers",
    label: "Customers",
    description: "Customer history for profitability and risk scoring.",
    fileName: "returniq_customers_template.csv",
    headers: [
      "customerId", "name", "email", "segment", "accountAgeDays", "totalOrders", "totalRevenue",
      "totalReturns", "totalRefunds", "totalChargebacks", "supportTicketCount", "loyaltyTier",
    ],
    sampleRow: {
      customerId: "cust_001", name: "Amara Okafor", email: "amara.okafor@example.com",
      segment: "loyal", accountAgeDays: "900", totalOrders: "34", totalRevenue: "6120",
      totalReturns: "2", totalRefunds: "148", totalChargebacks: "0", supportTicketCount: "1",
      loyaltyTier: "platinum",
    },
  },
  {
    id: "inspections",
    label: "Warehouse inspections",
    description: "Condition grading and recovery outcomes for received returns.",
    fileName: "returniq_inspections_template.csv",
    headers: [
      "returnNumber", "receivedDate", "inspectedDate", "conditionGrade", "packagingCondition",
      "missingAccessories", "functional", "cosmeticDamageLevel", "notes", "actualRecoveryValue",
    ],
    sampleRow: {
      returnNumber: "RMA-5001", receivedDate: "2026-06-18", inspectedDate: "2026-06-19",
      conditionGrade: "like_new", packagingCondition: "open_box", missingAccessories: "false",
      functional: "true", cosmeticDamageLevel: "none", notes: "Unworn, tags attached",
      actualRecoveryValue: "68.00",
    },
  },
  {
    id: "chargebacks",
    label: "Chargebacks",
    description: "Disputes with evidence flags for representment scoring.",
    fileName: "returniq_chargebacks_template.csv",
    headers: [
      "chargebackNumber", "orderNumber", "customerId", "reasonCode", "amount", "status",
      "deliveryProofAvailable", "customerMessagesAvailable", "policyAccepted", "refundAlreadyIssued",
    ],
    sampleRow: {
      chargebackNumber: "CB-800", orderNumber: "#10001", customerId: "cust_005",
      reasonCode: "product_not_received", amount: "158.00", status: "open",
      deliveryProofAvailable: "true", customerMessagesAvailable: "false", policyAccepted: "true",
      refundAlreadyIssued: "false",
    },
  },
  {
    id: "reviews",
    label: "Product reviews",
    description: "Reviews for product-page issue clustering.",
    fileName: "returniq_reviews_template.csv",
    headers: ["sku", "rating", "reviewText", "sentiment"],
    sampleRow: {
      sku: "NW-APP-001", rating: "2", reviewText: "Runs a full size small, had to return.",
      sentiment: "negative",
    },
  },
  {
    id: "supportTickets",
    label: "Support tickets",
    description: "Support contacts linked to customers, orders, and products.",
    fileName: "returniq_support_tickets_template.csv",
    headers: ["customerId", "orderNumber", "sku", "ticketType", "message", "issueCategory"],
    sampleRow: {
      customerId: "cust_001", orderNumber: "#10001", sku: "NW-APP-001", ticketType: "sizing",
      message: "Is this true to size?", issueCategory: "sizing",
    },
  },
];

export function templateToCsv(template: ImportTemplate): string {
  return toCsv(template.headers, [template.sampleRow]);
}

export function templateFor(entity: EntityKey): ImportTemplate | undefined {
  return importTemplates.find((t) => t.id === entity);
}
