import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { DateRangeToolbar } from "@/components/accounting/date-range-toolbar";
import { ReportFilterBar } from "@/components/accounting/report-filter-bar";
import { ReportPageLayout } from "@/components/accounting/report-page-layout";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { useActiveCompany } from "@/features/companies/hooks/use-active-company";
import { getCompanyBaseCurrency } from "@/features/companies/utils/company-currency";
import { useVendorLedgerReport } from "@/features/reports/hooks/use-reports";
import { defaultMonthToTodayRange, toIsoDateLocal } from "@/features/reports/types/ledger-report.types";
import type { ReportFilterParams } from "@/features/reports/types/report.types";
import { useVendorOptions } from "@/features/vendors/hooks/use-vendors";
import { canViewEntity } from "@/features/permissions/utils/module-permissions";
import { formatCurrency, formatDate } from "@/lib/utils/format";

function buildDefaultFilters(): ReportFilterParams {
  const range = defaultMonthToTodayRange();
  return {
    fromDate: range.fromDate,
    toDate: range.toDate,
  };
}

export function VendorLedgerPage() {
  const { companyId, company, permissions } = useActiveCompany();
  const canView = canViewEntity(permissions, "reports");
  const vendorsQuery = useVendorOptions(companyId);
  const [filters, setFilters] = useState<ReportFilterParams>(buildDefaultFilters);
  const query = useVendorLedgerReport(companyId, filters);
  const currencyCode = query.data?.currencyCode ?? getCompanyBaseCurrency(company);
  const rows = query.data?.rows ?? [];

  if (!canView) {
    return (
      <ErrorState
        description="Your current company membership does not include report visibility."
        title="Report access restricted"
      />
    );
  }

  if (!company?.isDistributor) {
    return (
      <ErrorState
        description="Vendor ledger is available for distributor companies."
        title="Report unavailable"
      />
    );
  }

  return (
    <ReportPageLayout
      content={
        !filters.vendorId ? (
          <EmptyState
            description="Select a vendor to see date-wise bills, payments, and running balance."
            title="Select a vendor"
          />
        ) : query.error ? (
          <ErrorState description={query.error.message} title="Unable to load report" />
        ) : query.isLoading ? (
          <div className="surface p-6 text-sm text-muted-foreground">Loading report...</div>
        ) : !rows.length ? (
          <EmptyState
            description="No bills or payments in the selected date range."
            title="No ledger rows"
          />
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-6 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Opening</p>
                <p className="font-medium tabular-nums">
                  {formatCurrency(query.data?.openingBalance ?? "0", currencyCode)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Closing</p>
                <p className="font-medium tabular-nums">
                  {formatCurrency(query.data?.closingBalance ?? "0", currencyCode)}
                </p>
              </div>
            </div>
            <div className="surface overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Bill / payment reference</th>
                    <th className="px-4 py-3 text-right">Credit</th>
                    <th className="px-4 py-3 text-right">Debit</th>
                    <th className="px-4 py-3 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, index) => (
                    <tr className="border-b last:border-0" key={`${row.reference}-${index}`}>
                      <td className="px-4 py-3">{formatDate(row.date)}</td>
                      <td className="px-4 py-3">{row.reference}</td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(row.credit, currencyCode)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(row.debit, currencyCode)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        {formatCurrency(row.balance, currencyCode)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      }
      description="Vendor-wise credit, debit, and running balance by date."
      eyebrow="Reports"
      filters={
        <ReportFilterBar
          actions={
            <>
              <Button
                onClick={() => setFilters(buildDefaultFilters())}
                type="button"
                variant="secondary"
              >
                Reset
              </Button>
              <Button onClick={() => void query.refetch()} type="button">
                Refresh
              </Button>
            </>
          }
        >
          <div className="w-full sm:w-auto sm:min-w-[220px]">
            <Select
              onChange={(event) =>
                setFilters((current) => ({
                  ...current,
                  vendorId: event.target.value || undefined,
                }))
              }
              value={filters.vendorId ?? ""}
            >
              <option value="">Select vendor</option>
              {(vendorsQuery.data ?? []).map((vendor) => (
                <option key={vendor.id} value={vendor.id}>
                  {vendor.displayName}
                </option>
              ))}
            </Select>
          </div>
          <DateRangeToolbar
            fromDate={filters.fromDate ?? toIsoDateLocal(new Date())}
            toDate={filters.toDate ?? toIsoDateLocal(new Date())}
            onFromDateChange={(value) =>
              setFilters((current) => ({ ...current, fromDate: value || undefined }))
            }
            onToDateChange={(value) =>
              setFilters((current) => ({ ...current, toDate: value || undefined }))
            }
          />
        </ReportFilterBar>
      }
      title="Vendor Ledger"
    />
  );
}
