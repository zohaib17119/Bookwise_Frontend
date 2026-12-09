import type { LucideIcon } from "lucide-react";
import {
  Archive,
  BadgeDollarSign,
  BookOpenText,
  Boxes,
  Building2,
  CircleDollarSign,
  FileBarChart2,
  FileClock,
  FolderKanban,
  Landmark,
  LayoutDashboard,
  Receipt,
  ReceiptText,
  Settings,
  ShieldCheck,
  Truck,
  Users,
  Wallet,
} from "lucide-react";

export interface CompanyNavigationItem {
  label: string;
  segment: string;
  icon: LucideIcon;
  permissionKeys?: string[];
  disabled?: boolean;
  /** Hidden unless company.isDistributor is true */
  requiresDistributor?: boolean;
}

export interface CompanyNavigationGroup {
  title: string;
  items: CompanyNavigationItem[];
}

export const workspaceNavigation = [
  {
    label: "Companies",
    to: "/app/companies",
    icon: Building2,
  },
] as const;

export const companyNavigationGroups: CompanyNavigationGroup[] = [
  {
    title: "Overview",
    items: [
      {
        label: "Dashboard",
        segment: "dashboard",
        icon: LayoutDashboard,
      },
    ],
  },
  {
    title: "Sales",
    items: [
      {
        label: "Customers",
        segment: "customers",
        icon: Users,
        permissionKeys: ["customers.view", "customers.read", "customers.manage"],
      },
      {
        label: "Investors",
        segment: "investors",
        icon: Landmark,
        permissionKeys: ["investors.view", "investors.read", "investors.manage"],
      },
      {
        label: "Estimates",
        segment: "estimates",
        icon: FileClock,
        permissionKeys: ["estimates.view", "estimates.read", "estimates.manage"],
      },
      {
        label: "Invoices",
        segment: "invoices",
        icon: ReceiptText,
        permissionKeys: ["invoices.view", "invoices.read", "invoices.manage"],
      },
      {
        label: "Credit Notes",
        segment: "credit-notes",
        icon: Receipt,
        permissionKeys: ["invoices.view", "invoices.read", "invoices.manage"],
      },
      {
        label: "Debit Notes",
        segment: "debit-notes",
        icon: ReceiptText,
        permissionKeys: ["invoices.view", "invoices.read", "invoices.manage"],
      },
      {
        label: "POS",
        segment: "pos",
        icon: CircleDollarSign,
        permissionKeys: ["pos.manage", "invoices.manage"],
      },
      {
        label: "Customer Payments",
        segment: "customer-payments",
        icon: BadgeDollarSign,
        permissionKeys: [
          "customer-payments.view",
          "customer-payments.read",
          "customer-payments.manage",
          "customer_payments.view",
          "customer_payments.read",
          "customer_payments.manage",
        ],
      },
    ],
  },
  {
    title: "Distribution",
    items: [
      {
        label: "Shop assignments",
        segment: "customers",
        icon: Users,
        requiresDistributor: true,
        permissionKeys: [
          "customers.view",
          "customers.read",
          "customers.manage",
        ],
      },
      {
        label: "Bookers & suppliers",
        segment: "settings/team",
        icon: ShieldCheck,
        requiresDistributor: true,
        permissionKeys: [
          "company.view",
          "settings.read",
          "settings.manage",
          "company.update",
        ],
      },
      {
        label: "Load sheets",
        segment: "load-sheets",
        icon: Truck,
        requiresDistributor: true,
        permissionKeys: [
          "load_sheets.view",
          "load_sheets.read",
          "load_sheets.manage",
          "load_sheets.confirm",
        ],
      },
    ],
  },
  {
    title: "Purchases",
    items: [
      {
        label: "Vendors",
        segment: "vendors",
        icon: Building2,
        permissionKeys: ["vendors.view", "vendors.read", "vendors.manage"],
      },
      {
        label: "Bills",
        segment: "bills",
        icon: Receipt,
        permissionKeys: ["bills.view", "bills.read", "bills.manage"],
      },
      {
        label: "Expenses",
        segment: "expenses",
        icon: CircleDollarSign,
        permissionKeys: ["expenses.view", "expenses.read", "expenses.manage"],
      },
      {
        label: "Bill Payments",
        segment: "bill-payments",
        icon: Wallet,
        permissionKeys: [
          "bill-payments.view",
          "bill-payments.read",
          "bill-payments.manage",
          "bill_payments.view",
          "bill_payments.read",
          "bill_payments.manage",
        ],
      },
    ],
  },
  {
    title: "Accounting",
    items: [
      {
        label: "Chart of Accounts",
        segment: "accounts",
        icon: BookOpenText,
        permissionKeys: ["accounts.view", "accounts.read", "accounts.manage"],
      },
      {
        label: "Journal Entries",
        segment: "journals",
        icon: Archive,
        permissionKeys: ["journals.view", "journals.read", "journals.manage"],
      },
      {
        label: "Reports",
        segment: "reports",
        icon: FileBarChart2,
        permissionKeys: ["reports.view", "reports.read", "reports.manage"],
      },
      {
        label: "Tax",
        segment: "tax",
        icon: Landmark,
        permissionKeys: ["tax.view", "tax.read", "tax.manage"],
      },
      {
        label: "Tax Payments",
        segment: "tax/payments",
        icon: CircleDollarSign,
        permissionKeys: ["tax.view", "tax.read", "tax.manage"],
      },
    ],
  },
  {
    title: "Banking",
    items: [
      {
        label: "Banking",
        segment: "banking",
        icon: Landmark,
        permissionKeys: ["banking.view", "banking.read", "banking.manage"],
      },
    ],
  },
  {
    title: "Inventory",
    items: [
      {
        label: "Items",
        segment: "items",
        icon: FolderKanban,
        permissionKeys: ["items.view", "items.read", "items.manage"],
      },
      {
        label: "Inventory",
        segment: "inventory",
        icon: Boxes,
        permissionKeys: ["inventory.view", "inventory.read", "inventory.manage"],
      },
    ],
  },
  {
    title: "Administration",
    items: [
      {
        label: "Audit Logs",
        segment: "audit",
        icon: ShieldCheck,
        permissionKeys: ["audit_logs.view", "audit.read", "audit.manage"],
      },
      {
        label: "Settings",
        segment: "settings",
        icon: Settings,
        permissionKeys: [
          "settings.read",
          "settings.manage",
          "company.update",
          "accounting_settings.view",
          "accounting_settings.manage",
          "tax.view",
          "tax.manage",
        ],
      },
    ],
  },
];
