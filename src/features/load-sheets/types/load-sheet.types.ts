export type LoadSheetStatus = "DRAFT" | "CONFIRMED" | "CANCELLED";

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
  lines: LoadSheetLine[];
  invoices: LoadSheetInvoiceSummary[];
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
