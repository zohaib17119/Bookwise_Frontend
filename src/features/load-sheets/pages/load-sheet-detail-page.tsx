import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { useActiveCompany } from "@/features/companies/hooks/use-active-company";
import {
  useDownloadLoadSheetExcel,
  useLoadSheet,
} from "@/features/load-sheets/hooks/use-load-sheets";
import { canUsePermission, canViewEntity } from "@/features/permissions/utils/module-permissions";

export function LoadSheetDetailPage() {
  const { loadSheetId } = useParams();
  const { companyId, company, permissions } = useActiveCompany();
  const canView = canViewEntity(permissions, "load_sheets");
  const canClose = canUsePermission(permissions, ["load_sheets.confirm"]);
  const detailQuery = useLoadSheet(companyId, loadSheetId);
  const downloadMutation = useDownloadLoadSheetExcel(companyId);
  const [bookerFilter, setBookerFilter] = useState("");
  const sheet = detailQuery.data;
  const bookerOptions = useMemo(() => {
    const seen = new Map<string, string>();
    for (const row of sheet?.returnAllocations ?? []) {
      if (row.bookerMemberId) seen.set(row.bookerMemberId, row.bookerName ?? row.bookerMemberId);
    }
    return [...seen.entries()];
  }, [sheet?.returnAllocations]);

  if (!company?.isDistributor || !canView) {
    return <ErrorState title="Access denied" description="Load sheet is not available." />;
  }

  if (detailQuery.isLoading) {
    return <LoadingSkeleton />;
  }

  if (detailQuery.error || !sheet) {
    return (
      <ErrorState
        title="Unable to load sheet"
        description={detailQuery.error?.message ?? "Not found"}
      />
    );
  }

  const visibleAllocations = (sheet.returnAllocations ?? []).filter(
    (row) => !bookerFilter || row.bookerMemberId === bookerFilter,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Load sheet · {String(sheet.sheetDate).slice(0, 10)}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {sheet.supplierName ?? sheet.supplierMemberId} · {sheet.status}
          </p>
        </div>
        <div className="flex gap-2">
          {sheet.status === "CONFIRMED" && canClose ? (
            <Button asChild>
              <Link to={`/app/company/${companyId}/load-sheets/${sheet.id}/close`}>Close day</Link>
            </Button>
          ) : null}
          {sheet.status === "CONFIRMED" || sheet.status === "CLOSED" ? (
            <Button
              isLoading={downloadMutation.isPending}
              onClick={() => downloadMutation.mutate(sheet.id)}
              variant="outline"
            >
              Download Excel
            </Button>
          ) : null}
          <Button asChild variant="ghost">
            <Link to={`/app/company/${companyId}/load-sheets`}>Back</Link>
          </Button>
        </div>
      </div>

      {sheet.status === "CLOSED" ? (
        <div className="rounded-xl border bg-white p-4 text-sm">
          <div>Collectible: {sheet.cashExpected ?? "—"}</div>
          <div>Cash received: {sheet.cashReceived ?? "—"}</div>
          <div>Supplier advance: {sheet.supplierAdvanceAmount ?? "0"}</div>
          <div>
            Damage discount:{" "}
            {(sheet.damageDiscounts ?? []).reduce((sum, row) => sum + Number(row.amount || 0), 0).toFixed(2)}
          </div>
          {sheet.supplierAdvanceReason ? <div>Reason: {sheet.supplierAdvanceReason}</div> : null}
        </div>
      ) : null}

      <div className="rounded-xl border bg-white">
        <div className="border-b px-4 py-3 font-medium">Lines</div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-slate-500">
              <th className="px-4 py-2">Item</th>
              <th className="px-4 py-2">Base qty</th>
              <th className="px-4 py-2">Breakdown</th>
              {sheet.status === "CLOSED" ? <th className="px-4 py-2">Returned</th> : null}
            </tr>
          </thead>
          <tbody>
            {sheet.lines.map((line) => {
              const returned = sheet.returns?.find(
                (row) => (row.itemId ?? row.itemName) === (line.itemId ?? line.itemName),
              );
              return (
                <tr key={line.id ?? `${line.itemName}-${line.quantityBase}`} className="border-b">
                  <td className="px-4 py-2">{line.itemName}</td>
                  <td className="px-4 py-2">{line.quantityBase}</td>
                  <td className="px-4 py-2">{line.breakdownLabel}</td>
                  {sheet.status === "CLOSED" ? (
                    <td className="px-4 py-2">{returned?.returnedQtyBase ?? "0"}</td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border bg-white">
        <div className="border-b px-4 py-3 font-medium">Bookings</div>
        <ul className="divide-y text-sm">
          {sheet.invoices.map((inv) => (
            <li key={inv.id} className="px-4 py-3">
              #{inv.invoiceNumber} — {inv.customerName ?? inv.customerId}
              {inv.bookerName ? ` · Booker ${inv.bookerName}` : ""} · {inv.status} · {inv.total}
              {Number(inv.damageDiscountAmount ?? 0) > 0
                ? ` · Damage ${inv.damageDiscountAmount} · Cash ${inv.amountPaid ?? "0"}`
                : ""}
            </li>
          ))}
        </ul>
      </div>

      {sheet.status === "CLOSED" && (sheet.damageDiscounts?.length ?? 0) > 0 ? (
        <div className="rounded-xl border bg-white">
          <div className="border-b px-4 py-3 font-medium">Damage discount</div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-slate-500">
                <th className="px-4 py-2">Customer</th>
                <th className="px-4 py-2">Amount</th>
                <th className="px-4 py-2">Vendor split</th>
              </tr>
            </thead>
            <tbody>
              {sheet.damageDiscounts!.map((row) => (
                <tr className="border-b" key={row.id}>
                  <td className="px-4 py-2">{row.customerName ?? row.customerId}</td>
                  <td className="px-4 py-2">{row.amount}</td>
                  <td className="px-4 py-2">
                    {row.vendorSplits
                      .map((split) => `${split.vendorName ?? split.vendorId} ${split.amount}`)
                      .join(", ")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {sheet.status === "CLOSED" && (sheet.returnAllocations?.length ?? 0) > 0 ? (
        <div className="rounded-xl border bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
            <div className="font-medium">Ordered / returned / delivered</div>
            <Select
              onChange={(event) => setBookerFilter(event.target.value)}
              value={bookerFilter}
            >
              <option value="">All bookers</option>
              {bookerOptions.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </Select>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-slate-500">
                <th className="px-4 py-2">Booker</th>
                <th className="px-4 py-2">Item</th>
                <th className="px-4 py-2">Ordered</th>
                <th className="px-4 py-2">Returned</th>
                <th className="px-4 py-2">Delivered</th>
              </tr>
            </thead>
            <tbody>
              {visibleAllocations.map((row) => (
                <tr key={`${row.invoiceLineId}-${row.itemName}`} className="border-b">
                  <td className="px-4 py-2">{row.bookerName ?? "—"}</td>
                  <td className="px-4 py-2">{row.itemName}</td>
                  <td className="px-4 py-2">
                    {row.orderedQtyBase} · {row.orderedAmount}
                  </td>
                  <td className="px-4 py-2">
                    {row.returnedQtyBase} · {row.returnedAmount}
                  </td>
                  <td className="px-4 py-2">
                    {row.deliveredQtyBase} · {row.deliveredAmount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
