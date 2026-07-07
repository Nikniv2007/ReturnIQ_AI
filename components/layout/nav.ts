import {
  LayoutDashboard,
  TrendingDown,
  ShieldAlert,
  Banknote,
  PackageSearch,
  ScanBarcode,
  SlidersHorizontal,
  Users,
  Gavel,
  Warehouse,
  FileBarChart,
  Workflow,
  Database,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  description: string;
  group: "Command" | "Risk & Fraud" | "Operations" | "Finance" | "System";
}

export const navItems: NavItem[] = [
  {
    href: "/dashboard",
    label: "Command Center",
    icon: LayoutDashboard,
    description: "Return-economics overview and AI briefing.",
    group: "Command",
  },
  {
    href: "/return-risk",
    label: "Return Risk",
    icon: TrendingDown,
    description: "Predict which orders are most likely to be returned.",
    group: "Risk & Fraud",
  },
  {
    href: "/fraud-monitor",
    label: "Fraud Monitor",
    icon: ShieldAlert,
    description: "Possible refund-abuse indicators across returns.",
    group: "Risk & Fraud",
  },
  {
    href: "/refund-decisioning",
    label: "Refund Decisioning",
    icon: Banknote,
    description: "Instant, scan, inspection, or manual-review routing.",
    group: "Risk & Fraud",
  },
  {
    href: "/chargeback-defense",
    label: "Chargeback Defense",
    icon: Gavel,
    description: "Representment posture and exposure by dispute.",
    group: "Risk & Fraud",
  },
  {
    href: "/inventory-routing",
    label: "Inventory Routing",
    icon: ScanBarcode,
    description: "Route returned inventory to best recovery.",
    group: "Operations",
  },
  {
    href: "/warehouse-queue",
    label: "Warehouse Queue",
    icon: Warehouse,
    description: "Reverse-logistics inspection and disposition queue.",
    group: "Operations",
  },
  {
    href: "/product-insights",
    label: "Product Insights",
    icon: PackageSearch,
    description: "Product-page issues driving avoidable returns.",
    group: "Operations",
  },
  {
    href: "/policy-simulator",
    label: "Policy Simulator",
    icon: SlidersHorizontal,
    description: "Model profit impact of return-policy changes.",
    group: "Finance",
  },
  {
    href: "/customer-profitability",
    label: "Customer Profitability",
    icon: Users,
    description: "True return-adjusted contribution by customer.",
    group: "Finance",
  },
  {
    href: "/reports",
    label: "CFO Reports",
    icon: FileBarChart,
    description: "Weekly return-loss and margin reporting.",
    group: "Finance",
  },
  {
    href: "/automation",
    label: "Automation",
    icon: Workflow,
    description: "Rules that route refunds and inventory automatically.",
    group: "System",
  },
  {
    href: "/data-room",
    label: "Data Room",
    icon: Database,
    description: "Import catalog, orders, returns, and customers.",
    group: "System",
  },
  {
    href: "/settings",
    label: "Settings",
    icon: Settings,
    description: "Company defaults, thresholds, and policy.",
    group: "System",
  },
];

export const navGroups = ["Command", "Risk & Fraud", "Operations", "Finance", "System"] as const;

export function findNavItem(pathname: string): NavItem | undefined {
  return navItems.find((n) => n.href === pathname);
}
