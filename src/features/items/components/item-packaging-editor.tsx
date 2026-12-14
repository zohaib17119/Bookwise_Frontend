import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

export type PackagingLevelDraft = {
  name: string;
  sortOrder: number;
  qtyInParent: string;
};

/** Editor-only row: qty is relative to the selected "contains" unit. */
type UiRow = {
  name: string;
  /** Index of the smaller unit this packaging holds. Ignored for base (index 0). */
  containsIndex: number;
  /** How many of the contains-unit fit in this packaging. Ignored for base. */
  qty: string;
};

interface ItemPackagingEditorProps {
  levels: PackagingLevelDraft[];
  onChange: (levels: PackagingLevelDraft[]) => void;
  disabled?: boolean;
}

function sortApiLevels(levels: PackagingLevelDraft[]): PackagingLevelDraft[] {
  return [...levels].sort((a, b) => a.sortOrder - b.sortOrder);
}

function fingerprint(levels: PackagingLevelDraft[]): string {
  return sortApiLevels(levels)
    .map((l) => `${l.sortOrder}:${l.name}:${l.qtyInParent}`)
    .join("|");
}

function apiToUi(levels: PackagingLevelDraft[]): UiRow[] {
  const sorted = sortApiLevels(levels);
  if (sorted.length === 0) {
    return [{ name: "pcs", containsIndex: 0, qty: "1" }];
  }
  return sorted.map((level, index) => ({
    name: level.name,
    containsIndex: index === 0 ? 0 : index - 1,
    qty: index === 0 ? "1" : level.qtyInParent || "1",
  }));
}

function trimQty(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "1";
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toFixed(6)));
}

/**
 * Convert UI rows (qty vs selected ancestor) into linear API levels
 * where qtyInParent is always vs the immediate previous level.
 */
function uiToApi(rows: UiRow[]): PackagingLevelDraft[] {
  const unitsOfBase: number[] = [];
  const result: PackagingLevelDraft[] = [];

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    if (i === 0) {
      result.push({ name: row.name, sortOrder: 0, qtyInParent: "1" });
      unitsOfBase.push(1);
      continue;
    }

    const containsIndex = Math.min(Math.max(0, row.containsIndex), i - 1);
    const entered = Number(row.qty);
    const enteredQty = Number.isFinite(entered) && entered > 0 ? entered : 1;
    const selectedUnits = unitsOfBase[containsIndex] ?? 1;
    const prevUnits = unitsOfBase[i - 1] ?? 1;

    let qtyInParent = enteredQty;
    if (containsIndex !== i - 1 && prevUnits > 0) {
      qtyInParent = (enteredQty * selectedUnits) / prevUnits;
    }

    result.push({
      name: row.name,
      sortOrder: i,
      qtyInParent: trimQty(qtyInParent),
    });
    unitsOfBase.push(prevUnits * qtyInParent);
  }

  return result;
}

function labelFor(row: UiRow, index: number): string {
  const name = row.name.trim();
  if (name) return name;
  return index === 0 ? `Unit ${index + 1}` : `Packaging ${index + 1}`;
}

export function ItemPackagingEditor({ levels, onChange, disabled }: ItemPackagingEditorProps) {
  const [rows, setRows] = useState<UiRow[]>(() => apiToUi(levels));
  const lastEmitted = useRef(fingerprint(levels));

  // Reload UI when parent replaces levels (open item / reset), not on our own emits.
  useEffect(() => {
    const next = fingerprint(levels);
    if (next === lastEmitted.current) return;
    lastEmitted.current = next;
    setRows(apiToUi(levels));
  }, [levels]);

  const emit = (nextRows: UiRow[]) => {
    setRows(nextRows);
    const api = uiToApi(nextRows);
    lastEmitted.current = fingerprint(api);
    onChange(api);
  };

  const updateRow = (index: number, patch: Partial<UiRow>) => {
    emit(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  const removeRow = (index: number) => {
    if (index === 0 || rows.length <= 1) return;
    const next = rows
      .filter((_, i) => i !== index)
      .map((row, i) =>
        i === 0
          ? { ...row, containsIndex: 0, qty: "1" }
          : {
              ...row,
              containsIndex: Math.min(row.containsIndex, i - 1),
            },
      );
    emit(next);
  };

  const addRow = () => {
    emit([
      ...rows,
      {
        name: "",
        containsIndex: Math.max(0, rows.length - 1),
        qty: "1",
      },
    ]);
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Smallest unit first. Each packaging says how many of a smaller unit it holds.
      </p>

      {rows.map((row, index) => {
        const isBase = index === 0;
        return (
          <div
            className={
              isBase
                ? "grid grid-cols-[1fr_auto] gap-2"
                : "grid grid-cols-[1fr_minmax(7rem,1fr)_5.5rem_auto] gap-2"
            }
            key={index}
          >
            <div className="space-y-1">
              {isBase ? (
                <label className="text-xs text-muted-foreground">Base unit name</label>
              ) : (
                <label className="text-xs text-muted-foreground">Packaging name</label>
              )}
              <Input
                disabled={disabled}
                placeholder={isBase ? "e.g. pcs" : "e.g. box, carton"}
                value={row.name}
                onChange={(e) => updateRow(index, { name: e.target.value })}
              />
            </div>

            {!isBase ? (
              <>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Contains</label>
                  <Select
                    disabled={disabled}
                    value={String(Math.min(row.containsIndex, index - 1))}
                    onChange={(e) =>
                      updateRow(index, { containsIndex: Number(e.target.value) || 0 })
                    }
                  >
                    {rows.slice(0, index).map((opt, optIndex) => (
                      <option key={optIndex} value={optIndex}>
                        {labelFor(opt, optIndex)}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">Qty</label>
                  <Input
                    disabled={disabled}
                    inputMode="decimal"
                    placeholder="Qty"
                    value={row.qty}
                    onChange={(e) => updateRow(index, { qty: e.target.value })}
                  />
                </div>
                <div className="flex items-end">
                  <Button
                    disabled={disabled}
                    onClick={() => removeRow(index)}
                    type="button"
                    variant="ghost"
                  >
                    Remove
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex items-end pb-2">
                <span className="text-xs text-muted-foreground">Least unit</span>
              </div>
            )}
          </div>
        );
      })}

      <Button disabled={disabled} onClick={addRow} type="button" variant="secondary">
        Add packaging
      </Button>
    </div>
  );
}
