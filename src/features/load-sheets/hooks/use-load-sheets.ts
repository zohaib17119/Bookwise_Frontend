import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  closeLoadSheet,
  confirmLoadSheet,
  downloadLoadSheetExcel,
  getEligibleBookings,
  getInvoiceDamageDiscount,
  getInvoiceReturnHistory,
  getLoadSheet,
  getLoadSheetClosing,
  getLoadSheets,
  prepareLoadSheet,
} from "@/features/load-sheets/api/load-sheets.api";
import type {
  CloseLoadSheetPayload,
  LoadSheetPreparePayload,
} from "@/features/load-sheets/types/load-sheet.types";

export function useLoadSheets(companyId?: string) {
  return useQuery({
    queryKey: ["companies", companyId, "load-sheets"],
    queryFn: () => getLoadSheets(companyId!),
    enabled: Boolean(companyId),
  });
}

export function useLoadSheet(companyId?: string, loadSheetId?: string) {
  return useQuery({
    queryKey: ["companies", companyId, "load-sheets", loadSheetId],
    queryFn: () => getLoadSheet(companyId!, loadSheetId!),
    enabled: Boolean(companyId && loadSheetId),
  });
}

export function useEligibleBookings(
  companyId?: string,
  params?: { supplierMemberId?: string; includeOtherBookers?: boolean },
) {
  return useQuery({
    queryKey: ["companies", companyId, "load-sheets", "eligible", params],
    queryFn: () => getEligibleBookings(companyId!, params),
    enabled: Boolean(companyId && params?.supplierMemberId),
  });
}

export function usePrepareLoadSheet(companyId?: string) {
  return useMutation({
    mutationFn: (payload: LoadSheetPreparePayload) => prepareLoadSheet(companyId!, payload),
  });
}

export function useConfirmLoadSheet(companyId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: LoadSheetPreparePayload) => confirmLoadSheet(companyId!, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["companies", companyId, "load-sheets"] });
      void queryClient.invalidateQueries({ queryKey: ["companies", companyId, "invoices"] });
    },
  });
}

export function useLoadSheetClosing(companyId?: string, loadSheetId?: string) {
  return useQuery({
    queryKey: ["companies", companyId, "load-sheets", loadSheetId, "closing"],
    queryFn: () => getLoadSheetClosing(companyId!, loadSheetId!),
    enabled: Boolean(companyId && loadSheetId),
  });
}

export function useCloseLoadSheet(companyId?: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ loadSheetId, payload }: { loadSheetId: string; payload: CloseLoadSheetPayload }) =>
      closeLoadSheet(companyId!, loadSheetId, payload),
    onSuccess: (_data, vars) => {
      void queryClient.invalidateQueries({ queryKey: ["companies", companyId, "load-sheets"] });
      void queryClient.invalidateQueries({ queryKey: ["companies", companyId, "invoices"] });
      void queryClient.invalidateQueries({
        queryKey: ["companies", companyId, "load-sheets", vars.loadSheetId],
      });
    },
  });
}

export function useInvoiceReturnHistory(companyId?: string, invoiceId?: string, enabled = true) {
  return useQuery({
    queryKey: ["companies", companyId, "invoices", invoiceId, "returns"],
    queryFn: () => getInvoiceReturnHistory(companyId!, invoiceId!),
    enabled: Boolean(companyId && invoiceId && enabled),
  });
}

export function useInvoiceDamageDiscount(companyId?: string, invoiceId?: string, enabled = true) {
  return useQuery({
    queryKey: ["companies", companyId, "invoices", invoiceId, "damage-discount"],
    queryFn: () => getInvoiceDamageDiscount(companyId!, invoiceId!),
    enabled: Boolean(companyId && invoiceId && enabled),
  });
}

export function useDownloadLoadSheetExcel(companyId?: string) {
  return useMutation({
    mutationFn: async (loadSheetId: string) => {
      const blob = await downloadLoadSheetExcel(companyId!, loadSheetId);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `load-sheet-${loadSheetId}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
    },
  });
}
