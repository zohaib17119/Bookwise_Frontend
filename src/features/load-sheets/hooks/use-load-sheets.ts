import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  confirmLoadSheet,
  downloadLoadSheetExcel,
  getEligibleBookings,
  getLoadSheet,
  getLoadSheets,
  prepareLoadSheet,
} from "@/features/load-sheets/api/load-sheets.api";
import type { LoadSheetPreparePayload } from "@/features/load-sheets/types/load-sheet.types";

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
