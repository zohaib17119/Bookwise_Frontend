import { Link } from "react-router-dom";
import { EntityListPage } from "@/components/shared/entity-list-page";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/shared/data-table";
import { useActiveCompany } from "@/features/companies/hooks/use-active-company";
import {
  useDownloadLoadSheetExcel,
  useLoadSheets,
} from "@/features/load-sheets/hooks/use-load-sheets";
import type { LoadSheet } from "@/features/load-sheets/types/load-sheet.types";
import { canManageEntity, canUsePermission, canViewEntity } from "@/features/permissions/utils/module-permissions";

export function LoadSheetsPage() {
  const { companyId, company, permissions } = useActiveCompany();
  const canView = canViewEntity(permissions, "load_sheets");
  const canManage = canManageEntity(permissions, "load_sheets");
  const canClose = canUsePermission(permissions, ["load_sheets.confirm"]);
  const listQuery = useLoadSheets(companyId);
  const downloadMutation = useDownloadLoadSheetExcel(companyId);

  if (!company?.isDistributor) {
    return (
      <ErrorState
        title="Distributor mode required"
        description="Enable Distributor company in Settings → Company to use load sheets."
      />
    );
  }

  if (!canView) {
    return (
      <ErrorState
        title="Access denied"
        description="You do not have permission to view load sheets."
      />
    );
  }

  const rows = listQuery.data?.items ?? [];

  const columns: DataTableColumn<LoadSheet>[] = [
    {
      key: "sheetDate",
      header: "Date",
      render: (row) => String(row.sheetDate).slice(0, 10),
    },
    {
      key: "supplier",
      header: "Supplier",
      render: (row) => row.supplierName ?? row.supplierMemberId,
    },
    {
      key: "status",
      header: "Status",
      render: (row) => row.status,
    },
    {
      key: "invoices",
      header: "Bookings",
      render: (row) => String(row.invoices?.length ?? 0),
    },
    {
      key: "actions",
      header: "",
      className: "w-[220px]",
      render: (row) => (
        <div className="flex justify-end gap-2">
          <Button asChild size="sm" variant="ghost">
            <Link to={`/app/company/${companyId}/load-sheets/${row.id}`}>Open</Link>
          </Button>
          {row.status === "CONFIRMED" && canClose ? (
            <Button asChild size="sm">
              <Link to={`/app/company/${companyId}/load-sheets/${row.id}/close`}>Close day</Link>
            </Button>
          ) : null}
          {row.status === "CONFIRMED" || row.status === "CLOSED" ? (
            <Button
              isLoading={downloadMutation.isPending}
              onClick={() => downloadMutation.mutate(row.id)}
              size="sm"
              variant="outline"
            >
              Excel
            </Button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <EntityListPage
      description="Prepare and confirm supplier load sheets from draft bookings."
      headerActions={
        canManage ? (
          <Button asChild>
            <Link to={`/app/company/${companyId}/load-sheets/prepare`}>Prepare load sheet</Link>
          </Button>
        ) : null
      }
      title="Load sheets"
      content={
        listQuery.error ? (
          <ErrorState title="Unable to load sheets" description={listQuery.error.message} />
        ) : (
          <DataTable
            columns={columns}
            data={rows}
            emptyTitle="No load sheets yet"
            emptyDescription="Prepare a load sheet from draft bookings."
            getRowKey={(row) => row.id}
            isLoading={listQuery.isLoading}
          />
        )
      }
    />
  );
}
