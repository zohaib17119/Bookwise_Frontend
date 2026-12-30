export type LoadSheetStatus = "DRAFT" | "CONFIRMED" | "CLOSED" | "CANCELLED";

export interface LoadSheetLine {
  id?: string;
  itemId: string | null;
  itemName: string;
  quantityBase: string;
  breakdownLabel: string | null;
}

export interface LoadSheetInvoiceSummary {
  id: string;
  invoiceNumber: string;
  status?: string;
  customerId?: string;
  customerName?: string | null;
  total?: string | null;
  bookerMemberId?: string | null;
  bookerName?: string | null;
  amountDue?: string | null;
  amountPaid?: string | null;
  damageDiscountAmount?: string | null;
}

export interface LoadSheetReturnRow {
  itemId: string | null;
  itemName: string;
  loadedQtyBase: string;
  returnedQtyBase: string;
}

export interface LoadSheetReturnAllocation {
  invoiceId: string;
  invoiceLineId: string;
  bookerMemberId?: string | null;
  bookerName?: string | null;
  customerId: string;
  itemName: string;
  orderedQtyBase: string;
  orderedAmount: string;
  returnedQtyBase: string;
  returnedAmount: string;
  deliveredQtyBase: string;
  deliveredAmount: string;
}

export interface LoadSheetClosingLine {
  itemId: string | null;
  itemName: string;
  quantityBase: string;
  breakdownLabel: string;
  leastUnitName: string;
  returnedQtyBase: string;
}

export interface LoadSheetClosingInvoiceLine {
  id: string;
  itemId: string | null;
  itemName: string;
  quantity: string;
  orderedQuantity: string;
  packagingQty: string | null;
  lineTotal: string;
  orderedLineTotal: string;
}

export interface LoadSheetClosingInvoice {
  id: string;
  invoiceNumber: string;
  status: string;
  customerId: string;
  customerName: string;
  bookerMemberId?: string | null;
  bookerName?: string | null;
  total: string;
  amountDue: string;
  amountPaid?: string;
  damageDiscountAmount?: string;
  lines: LoadSheetClosingInvoiceLine[];
}

export interface LoadSheetDamageVendorSplit {
  vendorId: string;
  vendorName?: string | null;
  amount: string;
  claimedAmount: string;
}

export interface LoadSheetDamageDiscount {
  id: string;
  invoiceId: string;
  customerId: string;
  customerName?: string | null;
  amount: string;
  discountDate?: string;
  vendorSplits: LoadSheetDamageVendorSplit[];
}

export interface LoadSheetClosingPreview {
  id: string;
  status: LoadSheetStatus;
  sheetDate: string;
  supplierMemberId: string;
  supplierName?: string | null;
  cashExpected?: string | null;
  cashReceived?: string | null;
  supplierAdvanceAmount?: string | null;
  supplierAdvanceReason?: string | null;
  lines: LoadSheetClosingLine[];
  invoices: LoadSheetClosingInvoice[];
  returnAllocations: LoadSheetReturnAllocation[];
  damageDiscounts?: LoadSheetDamageDiscount[];
}

export interface CloseLoadSheetPayload {
  returns: Array<{ itemId?: string | null; itemName: string; returnedQtyBase: string }>;
  allocations: Array<{ invoiceId: string; invoiceLineId: string; returnedQtyBase: string }>;
  cashReceived: string;
  advanceReason?: string;
  damageDiscounts?: Array<{
    invoiceId: string;
    amount: string;
    vendorSplits: Array<{ vendorId: string; amount: string }>;
  }>;
}

export interface LoadSheet {
  id: string;
  companyId: string;
  supplierMemberId: string;
  supplierName?: string | null;
  sheetDate: string;
  status: LoadSheetStatus;
  notes?: string | null;
  confirmedAt?: string | null;
  closedAt?: string | null;
  cashExpected?: string | null;
  cashReceived?: string | null;
  supplierAdvanceAmount?: string | null;
  supplierAdvanceReason?: string | null;
  lines: LoadSheetLine[];
  invoices: LoadSheetInvoiceSummary[];
  returns?: LoadSheetReturnRow[];
  returnAllocations?: LoadSheetReturnAllocation[];
  damageDiscounts?: LoadSheetDamageDiscount[];
  createdAt?: string;
  updatedAt?: string;
}

export interface EligibleBooking {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerName?: string | null;
  bookerMemberId?: string | null;
  bookerName?: string | null;
  total: string;
  issueDate?: string;
  createdAt?: string;
}

export interface LoadSheetPreparePreview {
  supplierMemberId: string;
  sheetDate: string;
  invoiceIds: string[];
  notes?: string;
  lines: LoadSheetLine[];
  invoices: LoadSheetInvoiceSummary[];
}

export interface LoadSheetPreparePayload {
  supplierMemberId: string;
  sheetDate: string;
  invoiceIds: string[];
  notes?: string;
}
