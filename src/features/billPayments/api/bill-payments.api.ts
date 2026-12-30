import { apiClient } from "@/lib/api/client";
import {
  billPaymentCollectionPath,
  companyUsesDistributorApis,
} from "@/features/companies/utils/document-api-prefix";
import { extractListData } from "@/lib/api/response";
import type {
  BillPayment,
  BillPaymentAllocationPayload,
  BillPaymentListParams,
  BillPaymentPayload,
} from "@/features/billPayments/types/bill-payment.types";
import { omitEmptyFields, serializeMoneyField } from "@/features/shared/utils/api-payload";

function buildQuery(params: BillPaymentListParams) {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.vendorId) query.set("vendorId", params.vendorId);
  query.set("limit", String(params.limit ?? 100));
  if (params.page) query.set("page", String(params.page));
  const serialized = query.toString();
  return serialized ? `?${serialized}` : "";
}

function serializeBillPaymentPayload(payload: BillPaymentPayload): BillPaymentPayload {
  return {
    vendorId: payload.vendorId,
    paymentMethod: payload.paymentMethod,
    amount: serializeMoneyField(payload.amount),
    ...omitEmptyFields({
      paymentDate: payload.paymentDate || undefined,
      referenceNumber: payload.referenceNumber || undefined,
      currencyCode: payload.currencyCode || undefined,
      exchangeRate: payload.exchangeRate || undefined,
      notes: payload.notes || undefined,
      paymentAccountId: payload.paymentAccountId || undefined,
      damageClaimAmount: payload.damageClaimAmount || undefined,
    }),
    ...(payload.allocations?.length
      ? {
          allocations: payload.allocations.map((allocation) => ({
            billId: allocation.billId,
            amount: serializeMoneyField(allocation.amount),
          })),
        }
      : {}),
  };
}

function serializeBillPaymentAllocationPayload(
  payload: BillPaymentAllocationPayload,
): BillPaymentAllocationPayload {
  return {
    allocations: payload.allocations.map((allocation) => ({
      billId: allocation.billId,
      amount: serializeMoneyField(allocation.amount),
    })),
  };
}

export async function getBillPayments(
  companyId: string,
  params: BillPaymentListParams = {},
) {
  const { data } = await apiClient.get<BillPayment[]>(
    `${await billPaymentCollectionPath(companyId)}${buildQuery(params)}`,
  );
  return extractListData(data);
}

export async function getVendorDamageInHand(companyId: string, vendorId: string) {
  const { data } = await apiClient.get<{ vendorId: string; inHand: string }>(
    `/companies/${companyId}/distributor/vendors/${vendorId}/damage-in-hand`,
  );
  return data;
}

export async function getBillPayment(companyId: string, paymentId: string) {
  const { data } = await apiClient.get<BillPayment>(
    `${await billPaymentCollectionPath(companyId)}/${paymentId}`,
  );
  return data;
}

export async function createBillPayment(
  companyId: string,
  payload: BillPaymentPayload,
) {
  const { data } = await apiClient.post<BillPayment>(
    await billPaymentCollectionPath(companyId),
    serializeBillPaymentPayload(payload),
  );
  return data;
}

export async function allocateBillPayment(
  paymentId: string,
  payload: BillPaymentAllocationPayload,
  companyId?: string,
) {
  const distributor = companyId ? await companyUsesDistributorApis(companyId) : false;
  const { data } = await apiClient.post<BillPayment>(
    distributor
      ? `/companies/${companyId}/distributor/bill-payments/${paymentId}/allocate`
      : `/bill-payments/${paymentId}/allocate`,
    serializeBillPaymentAllocationPayload(payload),
  );
  return data;
}

export async function unallocateBillPayment(paymentId: string, billId: string, companyId?: string) {
  const distributor = companyId ? await companyUsesDistributorApis(companyId) : false;
  const { data } = await apiClient.post<BillPayment>(
    distributor
      ? `/companies/${companyId}/distributor/bill-payments/${paymentId}/unallocate`
      : `/bill-payments/${paymentId}/unallocate`,
    { billId },
  );
  return data;
}

export async function updateBillPayment(
  companyId: string,
  paymentId: string,
  payload: { amount: string },
) {
  const { data } = await apiClient.patch<BillPayment>(
    `${await billPaymentCollectionPath(companyId)}/${paymentId}`,
    { amount: serializeMoneyField(payload.amount) },
  );
  return data;
}
