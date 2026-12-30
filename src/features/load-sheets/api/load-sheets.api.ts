import { apiClient } from "@/lib/api/client";
import { extractListData, extractPaginated } from "@/lib/api/response";
import type {
  CloseLoadSheetPayload,
  EligibleBooking,
  LoadSheet,
  LoadSheetClosingPreview,
  LoadSheetPreparePayload,
  LoadSheetPreparePreview,
  LoadSheetDamageDiscount,
  LoadSheetReturnAllocation,
} from "@/features/load-sheets/types/load-sheet.types";
import { loadSheetCollectionPath } from "@/features/companies/utils/document-api-prefix";

export async function getLoadSheets(companyId: string) {
  const { data } = await apiClient.get<LoadSheet[]>(await loadSheetCollectionPath(companyId));
  return extractPaginated<LoadSheet>(data);
}

export async function getLoadSheet(companyId: string, loadSheetId: string) {
  const { data } = await apiClient.get<LoadSheet>(
    `${await loadSheetCollectionPath(companyId)}/${loadSheetId}`,
  );
  return data;
}

export async function getEligibleBookings(
  companyId: string,
  params: { supplierMemberId?: string; includeOtherBookers?: boolean } = {},
) {
  const query = new URLSearchParams();
  if (params.supplierMemberId) query.set("supplierMemberId", params.supplierMemberId);
  if (params.includeOtherBookers) query.set("includeOtherBookers", "true");
  const qs = query.toString();
  const { data } = await apiClient.get<EligibleBooking[]>(
    `${await loadSheetCollectionPath(companyId)}/eligible-bookings${qs ? `?${qs}` : ""}`,
  );
  return extractListData(data);
}

export async function prepareLoadSheet(companyId: string, payload: LoadSheetPreparePayload) {
  const { data } = await apiClient.post<LoadSheetPreparePreview>(
    `${await loadSheetCollectionPath(companyId)}/prepare`,
    payload,
  );
  return data;
}

export async function confirmLoadSheet(companyId: string, payload: LoadSheetPreparePayload) {
  const { data } = await apiClient.post<LoadSheet>(
    `${await loadSheetCollectionPath(companyId)}/confirm`,
    payload,
  );
  return data;
}

export async function getLoadSheetClosing(companyId: string, loadSheetId: string) {
  const { data } = await apiClient.get<LoadSheetClosingPreview>(
    `${await loadSheetCollectionPath(companyId)}/${loadSheetId}/closing`,
  );
  return data;
}

export async function closeLoadSheet(
  companyId: string,
  loadSheetId: string,
  payload: CloseLoadSheetPayload,
) {
  const { data } = await apiClient.post<LoadSheetClosingPreview>(
    `${await loadSheetCollectionPath(companyId)}/${loadSheetId}/close`,
    payload,
  );
  return data;
}

export async function getInvoiceReturnHistory(companyId: string, invoiceId: string) {
  const { data } = await apiClient.get<LoadSheetReturnAllocation[]>(
    `/companies/${companyId}/distributor/invoices/${invoiceId}/returns`,
  );
  return extractListData(data);
}

export async function getInvoiceDamageDiscount(companyId: string, invoiceId: string) {
  const { data } = await apiClient.get<LoadSheetDamageDiscount | null>(
    `/companies/${companyId}/distributor/invoices/${invoiceId}/damage-discount`,
  );
  return data;
}

export async function downloadLoadSheetExcel(companyId: string, loadSheetId: string) {
  const response = await apiClient.get<Blob>(
    `${await loadSheetCollectionPath(companyId)}/${loadSheetId}/excel`,
    { responseType: "blob" },
  );
  return response.data;
}
