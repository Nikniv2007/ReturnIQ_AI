/**
 * CSV import templates. The Data Room page (Part 2) offers these as downloads
 * so brands can map their exports (Shopify, Amazon, etc.) into ReturnIQ.
 */

import { toCsv } from "@/lib/data/csvParser";

export interface ImportTemplate {
  id: string;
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
      "sku",
      "name",
      "category",
      "brand",
      "costOfGoods",
      "sellingPrice",
      "historicalReturnRate",
      "resaleValuePercent",
      "liquidationValuePercent",
      "refurbishable",
    ],
    sampleRow: {
      sku: "NW-APP-001",
      name: "Denim Jacket",
      category: "Apparel",
      brand: "Northwind",
      costOfGoods: "22",
      sellingPrice: "79",
      historicalReturnRate: "0.31",
      resaleValuePercent: "0.70",
      liquidationValuePercent: "0.30",
      refurbishable: "false",
    },
  },
  {
    id: "orders",
    label: "Orders",
    description: "Order-level revenue, cost, channel, and delivery proof.",
    fileName: "returniq_orders_template.csv",
    headers: [
      "orderNumber",
      "customerEmail",
      "orderDate",
      "channel",
      "grossRevenue",
      "discountAmount",
      "shippingCost",
      "totalCostOfGoods",
      "deliveryProofAvailable",
    ],
    sampleRow: {
      orderNumber: "#10001",
      customerEmail: "amara.okafor@example.com",
      orderDate: "2026-06-01",
      channel: "shopify",
      grossRevenue: "158.00",
      discountAmount: "12.00",
      shippingCost: "8.50",
      totalCostOfGoods: "44.00",
      deliveryProofAvailable: "true",
    },
  },
  {
    id: "returns",
    label: "Return requests",
    description: "Returns with reason, refund amount, and window status.",
    fileName: "returniq_returns_template.csv",
    headers: [
      "returnNumber",
      "orderNumber",
      "sku",
      "requestDate",
      "reason",
      "requestedRefundAmount",
      "returnShippingCost",
    ],
    sampleRow: {
      returnNumber: "RMA-5001",
      orderNumber: "#10001",
      sku: "NW-APP-001",
      requestDate: "2026-06-15",
      reason: "too_small",
      requestedRefundAmount: "79.00",
      returnShippingCost: "9.00",
    },
  },
  {
    id: "customers",
    label: "Customers",
    description: "Customer history for profitability and risk scoring.",
    fileName: "returniq_customers_template.csv",
    headers: [
      "email",
      "name",
      "accountAgeDays",
      "totalOrders",
      "totalRevenue",
      "totalReturns",
      "totalRefunds",
      "totalChargebacks",
    ],
    sampleRow: {
      email: "amara.okafor@example.com",
      name: "Amara Okafor",
      accountAgeDays: "900",
      totalOrders: "34",
      totalRevenue: "6120",
      totalReturns: "2",
      totalRefunds: "148",
      totalChargebacks: "0",
    },
  },
];

/** Build a downloadable CSV string for a template (headers + one sample row). */
export function templateToCsv(template: ImportTemplate): string {
  return toCsv(template.headers, [template.sampleRow]);
}
