import { apiClient } from "@/lib/api/client";
import { extractListData, extractPaginated } from "@/lib/api/response";
import type { Item, ItemListParams, ItemPayload } from "@/features/items/types/item.types";
import { itemListPath } from "@/features/companies/utils/document-api-prefix";

function buildQuery(params: ItemListParams) {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.includeInactive) query.set("includeInactive", "true");
  if (params.type) query.set("type", params.type);
  if (typeof params.taxable === "boolean") query.set("taxable", String(params.taxable));
  if (typeof params.trackQuantity === "boolean") {
    query.set("trackQuantity", String(params.trackQuantity));
  }
  if (params.preferredVendorId) query.set("preferredVendorId", params.preferredVendorId);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  const serialized = query.toString();
  return serialized ? `?${serialized}` : "";
}

export async function getItems(companyId: string, params: ItemListParams = {}) {
  const { data } = await apiClient.get<Item[]>(
    `${await itemListPath(companyId)}${buildQuery(params)}`,
  );
  return extractListData(data);
}

export async function getItemsPaginated(companyId: string, params: ItemListParams = {}) {
  const { data } = await apiClient.get<Item[]>(
    `${await itemListPath(companyId)}${buildQuery(params)}`,
  );
  return extractPaginated<Item>(data);
}

export async function getItem(companyId: string, itemId: string) {
  const { data } = await apiClient.get<Item>(`/companies/${companyId}/items/${itemId}`);
  return data;
}

/** Exact match on barcode, sku, or itemCode (POS scan). */
export async function lookupItemByCode(companyId: string, code: string) {
  const { data } = await apiClient.get<Item>(
    `/companies/${companyId}/items/lookup?code=${encodeURIComponent(code.trim())}`,
  );
  return data;
}

export async function getNextItemSku(companyId: string) {
  const { data } = await apiClient.get<{ sku: string }>(`/companies/${companyId}/items/next-sku`);
  return data.sku;
}

export async function createItem(companyId: string, payload: ItemPayload) {
  const { data } = await apiClient.post<Item>(`/companies/${companyId}/items`, payload);
  return data;
}

export async function updateItem(companyId: string, itemId: string, payload: ItemPayload) {
  const { data } = await apiClient.patch<Item>(
    `/companies/${companyId}/items/${itemId}`,
    payload,
  );
  return data;
}

export async function deleteItem(companyId: string, itemId: string) {
  await apiClient.delete(`/companies/${companyId}/items/${itemId}`);
}

export async function replaceItemPackaging(
  companyId: string,
  itemId: string,
  levels: Array<{ name: string; sortOrder: number; qtyInParent: string }>,
) {
  const { data } = await apiClient.put<Item>(
    `/companies/${companyId}/items/${itemId}/packaging`,
    { levels },
  );
  return data;
}
