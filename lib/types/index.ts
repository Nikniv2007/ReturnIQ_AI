/**
 * ReturnIQ AI — Core domain model.
 *
 * These types are the single source of truth for the entire app. Demo data,
 * the deterministic calculation engine, risk scoring, and every UI component
 * are typed against this file.
 *
 * Design rule: deterministic math and risk scoring own all financial and
 * fraud decisions. AI only explains, classifies, summarizes, and recommends.
 */

/* -------------------------------------------------------------------------- */
/* Shared enums                                                               */
/* -------------------------------------------------------------------------- */

export type RiskLevel = "low" | "medium" | "high" | "critical";

export type SalesChannel =
  | "shopify"
  | "amazon"
  | "retail_store"
  | "wholesale"
  | "marketplace";

export type Platform =
  | "shopify"
  | "amazon"
  | "woocommerce"
  | "bigcommerce"
  | "retail_pos"
  | "custom";

export type OrderStatus =
  | "pending"
  | "fulfilled"
  | "delivered"
  | "partially_returned"
  | "returned"
  | "cancelled";

export type LoyaltyTier = "new" | "bronze" | "silver" | "gold" | "platinum";

export type CustomerSegment =
  | "loyal"
  | "new"
  | "high_value"
  | "serial_returner"
  | "at_risk"
  | "standard";

export type ReturnReasonCategory =
  | "sizing"
  | "color"
  | "damage"
  | "not_as_described"
  | "changed_mind"
  | "wrong_item"
  | "missing_accessory"
  | "quality"
  | "late_delivery"
  | "wardrobing"
  | "not_received"
  | "empty_box"
  | "defective"
  | "compatibility";

export type ReturnReason =
  | "too_small"
  | "too_large"
  | "color_not_as_expected"
  | "damaged_on_arrival"
  | "item_not_as_described"
  | "changed_mind"
  | "wrong_item"
  | "missing_accessory"
  | "quality_issue"
  | "arrived_late"
  | "used_for_event"
  | "empty_box_claim"
  | "item_not_received_claim"
  | "defective"
  | "compatibility_issue";

export type ReturnStatus =
  | "requested"
  | "approved"
  | "in_transit"
  | "received"
  | "inspected"
  | "refunded"
  | "rejected"
  | "manual_review";

export type ReturnWindowStatus = "within_window" | "near_deadline" | "expired";

export type RefundDecision =
  | "instant_refund"
  | "refund_after_carrier_scan"
  | "refund_after_inspection"
  | "manual_review"
  | "deny";

export type ConditionGrade =
  | "new"
  | "like_new"
  | "open_box"
  | "minor_damage"
  | "major_damage"
  | "missing_parts"
  | "unsellable";

export type CosmeticDamageLevel = "none" | "light" | "moderate" | "heavy";

export type InventoryRoute =
  | "restock"
  | "open_box"
  | "refurbish"
  | "liquidate"
  | "donate"
  | "recycle"
  | "dispose";

export type InventoryRecoveryStatus =
  | "pending"
  | "in_progress"
  | "recovered"
  | "written_off";

export type ChargebackStatus =
  | "open"
  | "evidence_submitted"
  | "won"
  | "lost"
  | "accepted";

export type ChargebackReasonCode =
  | "fraudulent"
  | "product_not_received"
  | "product_not_as_described"
  | "duplicate"
  | "credit_not_processed"
  | "subscription_canceled";

export type EvidenceStrength = "strong" | "moderate" | "weak" | "none";

export type Sentiment = "positive" | "neutral" | "negative";

export type SupportTicketType =
  | "return"
  | "refund"
  | "damage"
  | "sizing"
  | "delivery"
  | "product_question"
  | "complaint";

export type SizeComplexity = "none" | "low" | "medium" | "high";

export type RecommendationType =
  | "return_risk"
  | "fraud_risk"
  | "refund_decision"
  | "inventory_routing"
  | "product_insight"
  | "policy_simulation"
  | "customer_profitability"
  | "chargeback_defense"
  | "executive_briefing";

/* -------------------------------------------------------------------------- */
/* Company / Store                                                            */
/* -------------------------------------------------------------------------- */

export interface Company {
  id: string;
  name: string;
  platform: Platform;
  defaultCurrency: string;
  defaultReturnWindowDays: number;
  defaultTargetMargin: number; // fraction 0..1
  defaultReturnShippingCost: number;
  defaultRestockingCost: number;
  defaultFraudRiskTolerance: number; // 0..100 — score above which manual review is forced
  instantRefundThreshold: number; // max order value eligible for instant refund
  warehouseSLADays: number;
  createdAt: string;
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/* Product                                                                    */
/* -------------------------------------------------------------------------- */

export interface Product {
  id: string;
  companyId: string;
  sku: string;
  name: string;
  category: string;
  brand: string;
  costOfGoods: number;
  sellingPrice: number;
  grossMargin: number; // fraction 0..1
  historicalReturnRate: number; // fraction 0..1
  targetReturnRate: number; // fraction 0..1
  targetMargin: number; // fraction 0..1
  weight: number; // kg
  sizeComplexity: SizeComplexity;
  conditionSensitive: boolean;
  resaleValuePercent: number; // fraction 0..1 of selling price recoverable as open-box
  refurbishable: boolean;
  liquidationValuePercent: number; // fraction 0..1 of cost recoverable via liquidation
  productPageQualityScore: number; // 0..100
  imageAccuracyScore: number; // 0..100
  sizeGuideAvailable: boolean;
  descriptionQualityScore: number; // 0..100
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/* Order + OrderLine                                                          */
/* -------------------------------------------------------------------------- */

export interface Order {
  id: string;
  companyId: string;
  orderNumber: string;
  customerId: string;
  orderDate: string;
  channel: SalesChannel;
  status: OrderStatus;
  grossRevenue: number;
  discountAmount: number;
  shippingCharged: number;
  shippingCost: number;
  taxAmount: number;
  totalCostOfGoods: number;
  grossProfit: number;
  paymentMethod: string;
  deliveryDate: string | null;
  trackingNumber: string | null;
  deliveryProofAvailable: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OrderLine {
  id: string;
  orderId: string;
  productId: string;
  sku: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  discountAmount: number;
  grossMargin: number; // fraction 0..1
  variant: string | null;
  size: string | null;
  color: string | null;
  createdAt: string;
}

/* -------------------------------------------------------------------------- */
/* Customer                                                                   */
/* -------------------------------------------------------------------------- */

export interface Customer {
  id: string;
  companyId: string;
  name: string;
  email: string;
  segment: CustomerSegment;
  accountAgeDays: number;
  totalOrders: number;
  totalRevenue: number;
  totalReturns: number;
  totalRefunds: number;
  totalChargebacks: number;
  supportTicketCount: number;
  averageOrderValue: number;
  returnRate: number; // fraction 0..1
  customerLifetimeValue: number;
  loyaltyTier: LoyaltyTier;
  riskScore: number; // 0..100
  profitabilityScore: number; // 0..100
  createdAt: string;
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/* Return lifecycle                                                           */
/* -------------------------------------------------------------------------- */

export interface ReturnRequest {
  id: string;
  companyId: string;
  returnNumber: string;
  orderId: string;
  customerId: string;
  productId: string;
  requestDate: string;
  reason: ReturnReason;
  reasonCategory: ReturnReasonCategory;
  status: ReturnStatus;
  returnWindowStatus: ReturnWindowStatus;
  requestedRefundAmount: number;
  approvedRefundAmount: number | null;
  returnShippingCost: number;
  restockingCost: number;
  inspectionRequired: boolean;
  fraudRiskScore: number; // 0..100
  returnRiskScore: number; // 0..100
  recommendedDecision: RefundDecision;
  finalDecision: RefundDecision | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReturnInspection {
  id: string;
  returnRequestId: string;
  receivedDate: string;
  inspectedDate: string | null;
  conditionGrade: ConditionGrade;
  packagingCondition: ConditionGrade;
  missingAccessories: boolean;
  functional: boolean;
  cosmeticDamageLevel: CosmeticDamageLevel;
  photosAvailable: boolean;
  notes: string;
  recommendedRouting: InventoryRoute;
  finalRouting: InventoryRoute | null;
  estimatedRecoveryValue: number;
  actualRecoveryValue: number | null;
  inspectorName: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryRecovery {
  id: string;
  returnRequestId: string;
  productId: string;
  route: InventoryRoute;
  expectedRecoveryValue: number;
  actualRecoveryValue: number | null;
  processingCost: number;
  resaleDiscountPercent: number; // fraction 0..1
  timeToRecoveryDays: number;
  status: InventoryRecoveryStatus;
  createdAt: string;
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/* Chargebacks                                                                */
/* -------------------------------------------------------------------------- */

export interface Chargeback {
  id: string;
  companyId: string;
  chargebackNumber: string;
  orderId: string;
  customerId: string;
  reasonCode: ChargebackReasonCode;
  amount: number;
  status: ChargebackStatus;
  evidenceStrength: EvidenceStrength;
  deliveryProofAvailable: boolean;
  customerMessagesAvailable: boolean;
  policyAccepted: boolean;
  refundAlreadyIssued: boolean;
  recommendation: string;
  createdAt: string;
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/* Reviews + Support                                                          */
/* -------------------------------------------------------------------------- */

export interface ProductReview {
  id: string;
  companyId: string;
  productId: string;
  rating: number; // 1..5
  reviewText: string;
  sentiment: Sentiment;
  mentionsSizing: boolean;
  mentionsColor: boolean;
  mentionsQuality: boolean;
  mentionsDamage: boolean;
  mentionsDescriptionMismatch: boolean;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  companyId: string;
  customerId: string;
  orderId: string | null;
  productId: string | null;
  ticketType: SupportTicketType;
  message: string;
  sentiment: Sentiment;
  issueCategory: ReturnReasonCategory;
  createdAt: string;
}

/* -------------------------------------------------------------------------- */
/* Policy scenarios                                                           */
/* -------------------------------------------------------------------------- */

export interface PolicyScenario {
  id: string;
  companyId: string;
  name: string;
  returnWindowDays: number;
  freeReturns: boolean;
  exchangeFirst: boolean;
  restockingFeePercent: number; // fraction 0..1
  categoryExclusions: string[];
  instantRefundRules: string;
  expectedConversionImpact: number; // fraction, signed
  expectedReturnRateImpact: number; // fraction, signed
  expectedProfitImpact: number; // absolute currency, signed
  createdAt: string;
}

/* -------------------------------------------------------------------------- */
/* AI recommendations                                                         */
/* -------------------------------------------------------------------------- */

export interface AIRecommendation {
  id: string;
  companyId: string;
  entityType: RecommendationType;
  entityId: string;
  recommendationType: RecommendationType;
  riskLevel: RiskLevel;
  confidence: number; // 0..1
  executiveSummary: string;
  keyFindings: string[];
  recommendedActions: string[];
  assumptions: string[];
  disclaimer: string;
  createdAt: string;
}

/* -------------------------------------------------------------------------- */
/* Scoring result shape (returned by every risk-scoring function)             */
/* -------------------------------------------------------------------------- */

export interface ScoreDriver {
  label: string;
  weight: number; // contribution to the score (points)
  detail?: string;
}

export interface RiskScoreResult {
  score: number; // 0..100
  riskLevel: RiskLevel;
  topDrivers: ScoreDriver[];
  recommendedAction: string;
  explanation: string;
}

/* -------------------------------------------------------------------------- */
/* Calculation result shape (raw + display, with labels)                      */
/* -------------------------------------------------------------------------- */

export interface CalcResult {
  label: string;
  value: number; // raw numeric value
  display: string; // formatted for UI
  unit?: "currency" | "percent" | "number" | "days";
  note?: string;
}

/* -------------------------------------------------------------------------- */
/* Aggregate dataset (what the demo layer produces / persists)                */
/* -------------------------------------------------------------------------- */

export interface ReturnIQDataset {
  company: Company;
  products: Product[];
  customers: Customer[];
  orders: Order[];
  orderLines: OrderLine[];
  returnRequests: ReturnRequest[];
  inspections: ReturnInspection[];
  inventoryRecoveries: InventoryRecovery[];
  chargebacks: Chargeback[];
  reviews: ProductReview[];
  supportTickets: SupportTicket[];
  policyScenarios: PolicyScenario[];
}
