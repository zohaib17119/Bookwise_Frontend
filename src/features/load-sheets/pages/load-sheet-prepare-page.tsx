import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ErrorState } from "@/components/shared/error-state";
import { useActiveCompany } from "@/features/companies/hooks/use-active-company";
import {
  useConfirmLoadSheet,
  useEligibleBookings,
  usePrepareLoadSheet,
} from "@/features/load-sheets/hooks/use-load-sheets";
import { useCompanyMembers } from "@/features/permissions/hooks/use-team";
import { canManageEntity, canUsePermission } from "@/features/permissions/utils/module-permissions";
import type { LoadSheetPreparePreview } from "@/features/load-sheets/types/load-sheet.types";

export function LoadSheetPreparePage() {
  const navigate = useNavigate();
  const { companyId, company, permissions } = useActiveCompany();
  const canManage = canManageEntity(permissions, "load_sheets");
  const canConfirm = canUsePermission(permissions, ["load_sheets.confirm", "load_sheets.manage"]);
  const membersQuery = useCompanyMembers(companyId);
  const [supplierMemberId, setSupplierMemberId] = useState("");
  const [sheetDate, setSheetDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [includeOtherBookers, setIncludeOtherBookers] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [preview, setPreview] = useState<LoadSheetPreparePreview | null>(null);

  const eligibleQuery = useEligibleBookings(companyId, {
    supplierMemberId: supplierMemberId || undefined,
    includeOtherBookers,
  });
  const prepareMutation = usePrepareLoadSheet(companyId);
  const confirmMutation = useConfirmLoadSheet(companyId);

  const suppliers = useMemo(
    () =>
      (membersQuery.data ?? []).filter(
        (m) => m.status === "ACTIVE" && (m.role === "SUPPLIER" || m.role === "STAFF" || m.role === "ADMIN"),
      ),
    [membersQuery.data],
  );

  if (!company?.isDistributor) {
    return (
      <ErrorState
        title="Distributor mode required"
        description="Enable Distributor company in Settings → Company."
      />
    );
  }

  if (!canManage) {
    return <ErrorState title="Access denied" description="You cannot prepare load sheets." />;
  }

  const bookings = eligibleQuery.data ?? [];

  const toggleId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    setPreview(null);
  };

  const payload = {
    supplierMemberId,
    sheetDate,
    invoiceIds: selectedIds,
    notes: notes || undefined,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Prepare load sheet</h1>
          <p className="mt-1 text-sm text-slate-600">
            Select draft bookings, preview packaging breakdown, then confirm to issue + deduct stock.
          </p>
        </div>
        <Button asChild variant="ghost">
          <Link to={`/app/company/${companyId}/load-sheets`}>Back</Link>
        </Button>
      </div>

      {(prepareMutation.error || confirmMutation.error) && (
        <Alert
          title={(prepareMutation.error || confirmMutation.error)?.message ?? "Error"}
          variant="destructive"
        />
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <label className="space-y-1 text-sm">
          <span className="font-medium">Supplier</span>
          <Select
            value={supplierMemberId}
            onChange={(e) => {
              setSupplierMemberId(e.target.value);
              setSelectedIds([]);
              setPreview(null);
            }}
          >
            <option value="">Select supplier</option>
            {suppliers.map((m) => (
              <option key={m.id} value={m.id}>
                {m.user.fullName} ({m.role})
              </option>
            ))}
          </Select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Sheet date</span>
          <Input type="date" value={sheetDate} onChange={(e) => setSheetDate(e.target.value)} />
        </label>
        <label className="flex items-end gap-2 pb-2 text-sm">
          <input
            type="checkbox"
            checked={includeOtherBookers}
            onChange={(e) => {
              setIncludeOtherBookers(e.target.checked);
              setPreview(null);
            }}
          />
          Include other bookers&apos; drafts
        </label>
      </div>

      <div className="rounded-xl border bg-white">
        <div className="border-b px-4 py-3 font-medium">Eligible draft bookings</div>
        <div className="divide-y">
          {!supplierMemberId ? (
            <p className="p-4 text-sm text-slate-500">Select a supplier to load bookings.</p>
          ) : eligibleQuery.isLoading ? (
            <p className="p-4 text-sm text-slate-500">Loading…</p>
          ) : bookings.length === 0 ? (
            <p className="p-4 text-sm text-slate-500">No eligible draft bookings.</p>
          ) : (
            bookings.map((b) => (
              <label key={b.id} className="flex cursor-pointer items-center gap-3 px-4 py-3 text-sm">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(b.id)}
                  onChange={() => toggleId(b.id)}
                />
                <div className="flex-1">
                  <div className="font-medium">
                    #{b.invoiceNumber} — {b.customerName ?? b.customerId}
                  </div>
                  <div className="text-slate-500">
                    Booker: {b.bookerName ?? "—"} · Total {b.total}
                  </div>
                </div>
              </label>
            ))
          )}
        </div>
      </div>

      <label className="block space-y-1 text-sm">
        <span className="font-medium">Notes</span>
        <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
      </label>

      <div className="flex flex-wrap gap-3">
        <Button
          disabled={!supplierMemberId || selectedIds.length === 0}
          isLoading={prepareMutation.isPending}
          onClick={async () => {
            const result = await prepareMutation.mutateAsync(payload);
            setPreview(result);
          }}
        >
          Prepare preview
        </Button>
        {canConfirm ? (
          <Button
            disabled={!preview || confirmMutation.isPending}
            isLoading={confirmMutation.isPending}
            variant="default"
            onClick={async () => {
              const sheet = await confirmMutation.mutateAsync(payload);
              navigate(`/app/company/${companyId}/load-sheets/${sheet.id}`);
            }}
          >
            Confirm (issue + stock)
          </Button>
        ) : null}
      </div>

      {preview ? (
        <div className="rounded-xl border bg-white">
          <div className="border-b px-4 py-3 font-medium">Aggregate preview</div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-slate-500">
                <th className="px-4 py-2">Item</th>
                <th className="px-4 py-2">Base qty</th>
                <th className="px-4 py-2">Breakdown</th>
              </tr>
            </thead>
            <tbody>
              {preview.lines.map((line, idx) => (
                <tr key={`${line.itemId ?? line.itemName}-${idx}`} className="border-b">
                  <td className="px-4 py-2">{line.itemName}</td>
                  <td className="px-4 py-2">{line.quantityBase}</td>
                  <td className="px-4 py-2">{line.breakdownLabel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
