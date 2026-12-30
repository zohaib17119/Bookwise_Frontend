import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { ErrorState } from "@/components/shared/error-state";
import { LoadingSkeleton } from "@/components/shared/loading-skeleton";
import { useActiveCompany } from "@/features/companies/hooks/use-active-company";
import {
  useCloseLoadSheet,
  useLoadSheetClosing,
} from "@/features/load-sheets/hooks/use-load-sheets";
import { canUsePermission } from "@/features/permissions/utils/module-permissions";
import { useVendorOptions } from "@/features/vendors/hooks/use-vendors";
import { getApiErrorMessage } from "@/lib/api/error";

function money(value: number) {
  return value.toFixed(2);
}

function qty(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");
}

type DamageSplitDraft = { vendorId: string; amount: string };
type DamageDraft = { amount: string; vendorSplits: DamageSplitDraft[] };

export function LoadSheetClosePage() {
  const { loadSheetId } = useParams();
  const navigate = useNavigate();
  const { companyId, company, permissions } = useActiveCompany();
  const canClose = canUsePermission(permissions, ["load_sheets.confirm"]);
  const previewQuery = useLoadSheetClosing(companyId, loadSheetId);
  const closeMutation = useCloseLoadSheet(companyId);
  const vendorsQuery = useVendorOptions(companyId);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [returns, setReturns] = useState<Record<string, string>>({});
  const [allocations, setAllocations] = useState<Record<string, string>>({});
  const [damageByInvoice, setDamageByInvoice] = useState<Record<string, DamageDraft>>({});
  const [cashReceived, setCashReceived] = useState("");
  const [advanceReason, setAdvanceReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const preview = previewQuery.data;

  const returnedItemKeys = useMemo(() => {
    if (!preview) return new Set<string>();
    return new Set(
      preview.lines
        .filter((line) => Number(returns[line.itemId ?? line.itemName] ?? line.returnedQtyBase ?? 0) > 0)
        .map((line) => line.itemId ?? line.itemName),
    );
  }, [preview, returns]);

  const invoicesWithReturnedItems = useMemo(() => {
    if (!preview) return [];
    return preview.invoices.filter((invoice) =>
      invoice.lines.some((line) => returnedItemKeys.has(line.itemId ?? line.itemName)),
    );
  }, [preview, returnedItemKeys]);

  const allocationTotals = useMemo(() => {
    const totals = new Map<string, number>();
    if (!preview) return totals;
    for (const invoice of preview.invoices) {
      for (const line of invoice.lines) {
        const key = line.itemId ?? line.itemName;
        const value = Number(allocations[line.id] ?? 0);
        totals.set(key, (totals.get(key) ?? 0) + (Number.isFinite(value) ? value : 0));
      }
    }
    return totals;
  }, [allocations, preview]);

  const returnsMatch = useMemo(() => {
    if (!preview) return false;
    return preview.lines.every((line) => {
      const key = line.itemId ?? line.itemName;
      const sheetReturn = Number(returns[key] ?? 0);
      const allocated = allocationTotals.get(key) ?? 0;
      return Math.abs(sheetReturn - allocated) < 0.0001;
    });
  }, [allocationTotals, preview, returns]);

  const deliveredByInvoice = useMemo(() => {
    const totals = new Map<string, number>();
    if (!preview) return totals;
    for (const invoice of preview.invoices) {
      const delivered = invoice.lines.reduce((lineSum, line) => {
        const orderedQty = Number(line.orderedQuantity || line.quantity);
        const orderedAmount = Number(line.orderedLineTotal || line.lineTotal);
        const returnedQty = Number(allocations[line.id] ?? 0);
        if (!orderedQty) return lineSum + orderedAmount;
        const deliveredQty = Math.max(orderedQty - returnedQty, 0);
        return lineSum + (orderedAmount * deliveredQty) / orderedQty;
      }, 0);
      totals.set(invoice.id, delivered);
    }
    return totals;
  }, [allocations, preview]);

  const damageTotal = useMemo(() => {
    return Object.values(damageByInvoice).reduce((sum, row) => sum + Number(row.amount || 0), 0);
  }, [damageByInvoice]);

  const collectible = useMemo(() => {
    const delivered = [...deliveredByInvoice.values()].reduce((sum, value) => sum + value, 0);
    return Math.max(delivered - damageTotal, 0);
  }, [damageTotal, deliveredByInvoice]);

  const damageErrors = useMemo(() => {
    if (!preview) return [];
    const errors: string[] = [];
    for (const invoice of preview.invoices) {
      const draft = damageByInvoice[invoice.id];
      const amount = Number(draft?.amount || 0);
      if (amount <= 0) continue;
      const delivered = deliveredByInvoice.get(invoice.id) ?? 0;
      if (amount - delivered > 0.001) {
        errors.push(`Damage on invoice #${invoice.invoiceNumber} cannot exceed delivered ${money(delivered)}.`);
      }
      const splits = (draft?.vendorSplits ?? []).filter((row) => Number(row.amount || 0) > 0);
      if (splits.length === 0) {
        errors.push(`Invoice #${invoice.invoiceNumber} needs at least one vendor split.`);
      }
      const splitTotal = splits.reduce((sum, row) => sum + Number(row.amount || 0), 0);
      if (Math.abs(splitTotal - amount) > 0.009) {
        errors.push(`Vendor splits on invoice #${invoice.invoiceNumber} must equal ${money(amount)}.`);
      }
      if (splits.some((row) => !row.vendorId)) {
        errors.push(`Select a vendor for every split on invoice #${invoice.invoiceNumber}.`);
      }
    }
    return errors;
  }, [damageByInvoice, deliveredByInvoice, preview]);

  if (!company?.isDistributor || !canClose) {
    return <ErrorState title="Access denied" description="Load sheet closing is not available." />;
  }
  if (previewQuery.isLoading) return <LoadingSkeleton />;
  if (previewQuery.error || !preview) {
    return <ErrorState title="Unable to load closing" description={previewQuery.error?.message ?? "Not found"} />;
  }
  if (preview.status === "CLOSED") {
    return (
      <ErrorState
        title="Already closed"
        description="This load sheet is already closed."
      />
    );
  }

  const shortfall = Math.max(collectible - Number(cashReceived || 0), 0);
  const allocationStep: 2 | 3 = returnedItemKeys.size > 0 ? 2 : 3;

  const damagePayload = preview.invoices
    .map((invoice) => {
      const draft = damageByInvoice[invoice.id];
      const amount = Number(draft?.amount || 0);
      if (amount <= 0) return null;
      return {
        invoiceId: invoice.id,
        amount: money(amount),
        vendorSplits: (draft?.vendorSplits ?? [])
          .filter((row) => Number(row.amount || 0) > 0)
          .map((row) => ({ vendorId: row.vendorId, amount: money(Number(row.amount)) })),
      };
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Close load sheet</h1>
          <p className="mt-1 text-sm text-slate-600">
            {preview.supplierName ?? preview.supplierMemberId} · {String(preview.sheetDate).slice(0, 10)}
          </p>
        </div>
        <Button asChild variant="ghost">
          <Link to={`/app/company/${companyId}/load-sheets/${preview.id}`}>Back</Link>
        </Button>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {step === 1 ? (
        <div className="rounded-xl border bg-white">
          <div className="border-b px-4 py-3 font-medium">Returns in least packaging</div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-slate-500">
                <th className="px-4 py-2">Item</th>
                <th className="px-4 py-2">Loaded</th>
                <th className="px-4 py-2">Least unit</th>
                <th className="px-4 py-2">Return</th>
              </tr>
            </thead>
            <tbody>
              {preview.lines.map((line) => {
                const key = line.itemId ?? line.itemName;
                return (
                  <tr key={key} className="border-b">
                    <td className="px-4 py-2">{line.itemName}</td>
                    <td className="px-4 py-2">
                      {line.quantityBase} · {line.breakdownLabel}
                    </td>
                    <td className="px-4 py-2">{line.leastUnitName}</td>
                    <td className="px-4 py-2">
                      <Input
                        min="0"
                        onChange={(event) =>
                          setReturns((current) => ({ ...current, [key]: event.target.value }))
                        }
                        step="0.0001"
                        type="number"
                        value={returns[key] ?? ""}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="flex justify-end p-4">
            <Button
              onClick={() => {
                setError(null);
                setStep(returnedItemKeys.size > 0 ? 2 : 3);
              }}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-4">
          <div className="rounded-xl border bg-white p-4 text-sm">
            Allocate returns invoice-wise. Each item total must equal the load sheet return exactly.
            <div className="mt-2 space-y-1">
              {preview.lines
                .filter((line) => Number(returns[line.itemId ?? line.itemName] ?? 0) > 0)
                .map((line) => {
                  const key = line.itemId ?? line.itemName;
                  const sheetReturn = Number(returns[key] ?? 0);
                  const allocated = allocationTotals.get(key) ?? 0;
                  return (
                    <div key={key}>
                      {line.itemName}: allocated {qty(allocated)} / {qty(sheetReturn)} {line.leastUnitName}
                    </div>
                  );
                })}
            </div>
          </div>
          {invoicesWithReturnedItems.map((invoice) => (
            <div className="rounded-xl border bg-white" key={invoice.id}>
              <div className="border-b px-4 py-3 font-medium">
                #{invoice.invoiceNumber} — {invoice.customerName}
                {invoice.bookerName ? ` · Booker ${invoice.bookerName}` : ""} · {invoice.total}
              </div>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-slate-500">
                    <th className="px-4 py-2">Item</th>
                    <th className="px-4 py-2">Ordered qty</th>
                    <th className="px-4 py-2">Return qty</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.lines
                    .filter((line) => returnedItemKeys.has(line.itemId ?? line.itemName))
                    .map((line) => (
                      <tr className="border-b" key={line.id}>
                        <td className="px-4 py-2">{line.itemName}</td>
                        <td className="px-4 py-2">{line.quantity}</td>
                        <td className="px-4 py-2">
                          <Input
                            min="0"
                            onChange={(event) =>
                              setAllocations((current) => ({ ...current, [line.id]: event.target.value }))
                            }
                            step="0.0001"
                            type="number"
                            value={allocations[line.id] ?? ""}
                          />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ))}
          <div className="flex justify-between">
            <Button onClick={() => setStep(1)} variant="outline">
              Back
            </Button>
            <Button
              disabled={!returnsMatch}
              onClick={() => {
                if (!returnsMatch) {
                  setError("Invoice return quantities must match the load sheet returns exactly.");
                  return;
                }
                setError(null);
                setStep(3);
              }}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-4">
          <div className="rounded-xl border bg-white p-4 text-sm">
            Damage discount is old damaged goods returned against today&apos;s bill. Sale quantity and
            invoice total stay the same. Split each damage amount by vendor.
          </div>
          {preview.invoices.map((invoice) => {
            const draft = damageByInvoice[invoice.id] ?? { amount: "", vendorSplits: [{ vendorId: "", amount: "" }] };
            const delivered = deliveredByInvoice.get(invoice.id) ?? 0;
            return (
              <div className="rounded-xl border bg-white p-4" key={invoice.id}>
                <div className="mb-3 font-medium">
                  #{invoice.invoiceNumber} — {invoice.customerName}
                  {invoice.bookerName ? ` · Booker ${invoice.bookerName}` : ""}
                </div>
                <p className="mb-3 text-sm text-slate-600">Delivered due {money(delivered)}</p>
                <label className="block text-sm">
                  Damage discount
                  <Input
                    className="mt-1"
                    min="0"
                    onChange={(event) =>
                      setDamageByInvoice((current) => ({
                        ...current,
                        [invoice.id]: { ...draft, amount: event.target.value },
                      }))
                    }
                    step="0.01"
                    type="number"
                    value={draft.amount}
                  />
                </label>
                <div className="mt-3 space-y-2">
                  {draft.vendorSplits.map((split, index) => (
                    <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_140px_auto]" key={`${invoice.id}-${index}`}>
                      <Select
                        onChange={(event) =>
                          setDamageByInvoice((current) => {
                            const nextSplits = draft.vendorSplits.map((row, rowIndex) =>
                              rowIndex === index ? { ...row, vendorId: event.target.value } : row,
                            );
                            return { ...current, [invoice.id]: { ...draft, vendorSplits: nextSplits } };
                          })
                        }
                        value={split.vendorId}
                      >
                        <option value="">Select vendor</option>
                        {(vendorsQuery.data ?? []).map((vendor) => (
                          <option key={vendor.id} value={vendor.id}>
                            {vendor.displayName}
                          </option>
                        ))}
                      </Select>
                      <Input
                        min="0"
                        onChange={(event) =>
                          setDamageByInvoice((current) => {
                            const nextSplits = draft.vendorSplits.map((row, rowIndex) =>
                              rowIndex === index ? { ...row, amount: event.target.value } : row,
                            );
                            return { ...current, [invoice.id]: { ...draft, vendorSplits: nextSplits } };
                          })
                        }
                        placeholder="Amount"
                        step="0.01"
                        type="number"
                        value={split.amount}
                      />
                      <Button
                        onClick={() =>
                          setDamageByInvoice((current) => ({
                            ...current,
                            [invoice.id]: {
                              ...draft,
                              vendorSplits: draft.vendorSplits.filter((_, rowIndex) => rowIndex !== index),
                            },
                          }))
                        }
                        type="button"
                        variant="outline"
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                  <Button
                    onClick={() =>
                      setDamageByInvoice((current) => ({
                        ...current,
                        [invoice.id]: {
                          ...draft,
                          vendorSplits: [...draft.vendorSplits, { vendorId: "", amount: "" }],
                        },
                      }))
                    }
                    type="button"
                    variant="outline"
                  >
                    Add vendor split
                  </Button>
                </div>
              </div>
            );
          })}
          {damageErrors.length ? (
            <p className="text-sm text-red-600">{damageErrors[0]}</p>
          ) : null}
          <div className="flex justify-between">
            <Button onClick={() => setStep(allocationStep === 2 ? 2 : 1)} variant="outline">
              Back
            </Button>
            <Button
              disabled={damageErrors.length > 0}
              onClick={() => {
                if (damageErrors.length) {
                  setError(damageErrors[0]);
                  return;
                }
                setError(null);
                setStep(4);
              }}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="space-y-4 rounded-xl border bg-white p-4">
          <div className="text-sm">
            Collectible after returns and damage: <strong>{money(collectible)}</strong>
          </div>
          {damageTotal > 0 ? (
            <div className="text-sm text-slate-600">Damage discount total: {money(damageTotal)}</div>
          ) : null}
          <label className="block text-sm">
            Cash received from supplier
            <Input
              className="mt-1"
              min="0"
              onChange={(event) => setCashReceived(event.target.value)}
              step="0.01"
              type="number"
              value={cashReceived}
            />
          </label>
          {shortfall > 0 ? (
            <label className="block text-sm">
              Advance reason ({money(shortfall)} kept by supplier)
              <Input
                className="mt-1"
                onChange={(event) => setAdvanceReason(event.target.value)}
                value={advanceReason}
              />
            </label>
          ) : null}
          <p className="text-sm text-slate-600">
            Customer invoices stay at delivered sale totals. Damage discount settles part of the due, and
            remaining cash is collected. Any cash shortfall is recorded as a supplier advance.
          </p>
          <div className="flex justify-between">
            <Button onClick={() => setStep(3)} variant="outline">
              Back
            </Button>
            <Button
              isLoading={closeMutation.isPending}
              onClick={() => {
                setError(null);
                closeMutation.mutate(
                  {
                    loadSheetId: preview.id,
                    payload: {
                      returns: preview.lines.map((line) => ({
                        itemId: line.itemId,
                        itemName: line.itemName,
                        returnedQtyBase: returns[line.itemId ?? line.itemName] || "0",
                      })),
                      allocations: preview.invoices.flatMap((invoice) =>
                        invoice.lines
                          .filter((line) => Number(allocations[line.id] ?? 0) > 0)
                          .map((line) => ({
                            invoiceId: invoice.id,
                            invoiceLineId: line.id,
                            returnedQtyBase: allocations[line.id] || "0",
                          })),
                      ),
                      damageDiscounts: damagePayload,
                      cashReceived: cashReceived || "0",
                      advanceReason: advanceReason || undefined,
                    },
                  },
                  {
                    onError: (err) => setError(getApiErrorMessage(err)),
                    onSuccess: () => navigate(`/app/company/${companyId}/load-sheets/${preview.id}`),
                  },
                );
              }}
            >
              Close day
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
