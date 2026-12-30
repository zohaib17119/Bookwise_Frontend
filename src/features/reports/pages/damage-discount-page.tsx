import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DateRangeToolbar } from "@/components/accounting/date-range-toolbar";
import { ReportFilterBar } from "@/components/accounting/report-filter-bar";
import { ReportPageLayout } from "@/components/accounting/report-page-layout";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { useActiveCompany } from "@/features/companies/hooks/use-active-company";
import { getCompanyBaseCurrency } from "@/features/companies/utils/company-currency";
import { useDamageDiscountReport } from "@/features/reports/hooks/use-reports";
import { defaultMonthToTodayRange, toIsoDateLocal } from "@/features/reports/types/ledger-report.types";
import type { ReportFilterParams } from "@/features/reports/types/report.types";
import { canViewEntity } from "@/features/permissions/utils/module-permissions";
import { formatCurrency, formatDate } from "@/lib/utils/format";

function buildDefaultFilters(): ReportFilterParams {
  const range = defaultMonthToTodayRange();
  return {
    fromDate: range.fromDate,
    toDate: range.toDate,
  };
}

export function DamageDiscountPage() {
  const { companyId, company, permissions } = useActiveCompany();
  const canView = canViewEntity(permissions, "reports");
  const [filters, setFilters] = useState<ReportFilterParams>(buildDefaultFilters);
  const query = useDamageDiscountReport(companyId, filters);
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
        description="Damage discount is available for distributor companies."
        title="Report unavailable"
      />
    );
  }

  return (
    <ReportPageLayout
      content={
        query.error ? (
          <ErrorState description={query.error.message} title="Unable to load report" />
        ) : query.isLoading ? (
          <div className="surface p-6 text-sm text-muted-foreground">Loading report...</div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-6 text-sm">
              <div>
                <p className="text-xs text-muted-foreground">Damage total</p>
                <p className="font-medium tabular-nums">
                  {formatCurrency(query.data?.totals.amount ?? "0", currencyCode)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Claimed</p>
                <p className="font-medium tabular-nums">
                  {formatCurrency(query.data?.totals.claimedAmount ?? "0", currencyCode)}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">In hand</p>
                <p className="font-medium tabular-nums">
                  {formatCurrency(query.data?.totals.inHandAmount ?? "0", currencyCode)}
                </p>
              </div>
            </div>
            {!rows.length ? (
              <EmptyState
                description="No damage discounts in the selected date range."
                title="No damage rows"
              />
            ) : (
              <div className="surface overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Invoice</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                      <th className="px-4 py-3">Vendor split</th>
                      <th className="px-4 py-3 text-right">Claimed</th>
                      <th className="px-4 py-3 text-right">In hand</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr className="border-b last:border-0" key={`${row.invoiceId}-${row.date}`}>
                        <td className="px-4 py-3">{formatDate(row.date)}</td>
                        <td className="px-4 py-3">{row.customerName}</td>
                        <td className="px-4 py-3">{row.invoiceNumber}</td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatCurrency(row.amount, currencyCode)}
                        </td>
                        <td className="px-4 py-3">
                          {row.vendorSplits
                            .map((split) => `${split.vendorName} ${split.amount}`)
                            .join(", ")}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatCurrency(row.claimedAmount, currencyCode)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {formatCurrency(row.inHandAmount, currencyCode)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )
      }
      description="Customer damage discounts recorded on load-sheet close, with vendor split and claimed versus in-hand amounts."
      eyebrow="Reports"
      filters={
        <ReportFilterBar
          actions={
            <>
              <Button onClick={() => setFilters(buildDefaultFilters())} type="button" variant="secondary">
                Reset
              </Button>
              <Button onClick={() => void query.refetch()} type="button">
                Refresh
              </Button>
            </>
          }
        >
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
      title="Damage Discount"
    />
  );
}
