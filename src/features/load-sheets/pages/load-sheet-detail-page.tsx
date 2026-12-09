import { Link, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { useActiveCompany } from "@/features/companies/hooks/use-active-company";
import {
  useDownloadLoadSheetExcel,
  useLoadSheet,
} from "@/features/load-sheets/hooks/use-load-sheets";
import { canViewEntity } from "@/features/permissions/utils/module-permissions";

export function LoadSheetDetailPage() {
  const { loadSheetId } = useParams();
  const { companyId, company, permissions } = useActiveCompany();
  const canView = canViewEntity(permissions, "load_sheets");
  const detailQuery = useLoadSheet(companyId, loadSheetId);
  const downloadMutation = useDownloadLoadSheetExcel(companyId);

  if (!company?.isDistributor || !canView) {
    return <ErrorState title="Access denied" description="Load sheet is not available." />;
  }

  if (detailQuery.isLoading) {
    return <LoadingSkeleton />;
  }

  if (detailQuery.error || !detailQuery.data) {
    return (
      <ErrorState
        title="Unable to load sheet"
        description={detailQuery.error?.message ?? "Not found"}
      />
    );
  }

  const sheet = detailQuery.data;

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
          {sheet.status === "CONFIRMED" ? (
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

      <div className="rounded-xl border bg-white">
        <div className="border-b px-4 py-3 font-medium">Lines</div>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-slate-500">
              <th className="px-4 py-2">Item</th>
              <th className="px-4 py-2">Base qty</th>
              <th className="px-4 py-2">Breakdown</th>
            </tr>
          </thead>
          <tbody>
            {sheet.lines.map((line) => (
              <tr key={line.id ?? `${line.itemName}-${line.quantityBase}`} className="border-b">
                <td className="px-4 py-2">{line.itemName}</td>
                <td className="px-4 py-2">{line.quantityBase}</td>
                <td className="px-4 py-2">{line.breakdownLabel}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border bg-white">
        <div className="border-b px-4 py-3 font-medium">Bookings</div>
        <ul className="divide-y text-sm">
          {sheet.invoices.map((inv) => (
            <li key={inv.id} className="px-4 py-3">
              #{inv.invoiceNumber} — {inv.customerName ?? inv.customerId} · {inv.status} ·{" "}
              {inv.total}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
