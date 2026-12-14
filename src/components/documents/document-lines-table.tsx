import { formatCurrency } from "@/lib/utils/format";
import type {
  DocumentLineInput,
  DocumentPackagingLevel,
} from "@/features/shared/types/documents";
import { getLinePreviewTotal } from "@/features/shared/utils/document-calculations";

interface DocumentLinesTableProps {
  currencyCode?: string | null;
  fallbackCurrency?: string;
  lines: DocumentLineInput[];
  mode: "sales" | "purchase";
  /** Internal invoice detail only — not used on customer PDFs. */
  showHsCode?: boolean;
}

function formatTaxLabel(line: DocumentLineInput): string {
  return (
    line.taxName?.trim() ||
    line.taxCodeRef?.name?.trim() ||
    line.taxCodeRef?.code?.trim() ||
    line.taxCode?.trim() ||
    (line.taxRate ? `${line.taxRate}%` : "") ||
    "-"
  );
}

function packagingFactor(
  levels: DocumentPackagingLevel[] | undefined,
  levelId: string | null | undefined
): number {
  if (!levelId || !levels?.length) return 1;
  const sorted = [...levels].sort((a, b) => a.sortOrder - b.sortOrder);
  const idx = sorted.findIndex((l) => l.id === levelId);
  if (idx < 0) return 1;
  let factor = 1;
  for (let i = 1; i <= idx; i += 1) {
    const q = Number(sorted[i].qtyInParent);
    factor *= Number.isFinite(q) && q > 0 ? q : 1;
  }
  return factor;
}

function resolvePackagingDisplay(line: DocumentLineInput) {
  const levelId = line.packagingLevelId ?? null;
  if (!levelId) return null;

  const levels = line.item?.packagingLevels;
  const levelName =
    line.packagingLevel?.name?.trim() ||
    levels?.find((l) => l.id === levelId)?.name?.trim() ||
    "pack";
  const packagingQty = Number(line.packagingQty);
  const hasPkgQty = Number.isFinite(packagingQty) && packagingQty > 0;
  const baseQty = Number(line.quantity);
  let factor = 1;
  if (levels?.length) {
    factor = packagingFactor(levels, levelId);
  } else if (hasPkgQty && Number.isFinite(baseQty) && baseQty > 0) {
    factor = baseQty / packagingQty;
  }

  const baseUnit = Number(line.unitPrice ?? line.unitCost ?? 0);
  const packagingRate =
    Number.isFinite(baseUnit) && factor > 0 ? baseUnit * factor : baseUnit;

  const discountTotal = Number(line.discountAmount);
  const hasDiscountTotal = Number.isFinite(discountTotal) && discountTotal > 0;

  let perPackagingDiscount: number | null = null;
  if (line.discountType === "FIXED" && hasPkgQty && hasDiscountTotal) {
    perPackagingDiscount = discountTotal / packagingQty;
  } else if (
    line.discountType === "FIXED" &&
    hasPkgQty &&
    line.discountValue &&
    Number(line.discountValue) > 0
  ) {
    perPackagingDiscount = Number(line.discountValue) / packagingQty;
  }

  return {
    levelName,
    packagingQty: hasPkgQty ? packagingQty : null,
    packagingRate,
    perPackagingDiscount,
    discountTotal: hasDiscountTotal
      ? discountTotal
      : line.discountValue
        ? Number(line.discountValue)
        : null,
    discountType: line.discountType ?? null,
    discountValue: line.discountValue ?? null,
  };
}

function formatQtyCell(line: DocumentLineInput): string {
  const pkg = resolvePackagingDisplay(line);
  if (pkg?.packagingQty != null) {
    const base = line.quantity?.trim();
    const pkgLabel = `${trimNum(pkg.packagingQty)} ${pkg.levelName}`;
    return base && base !== String(pkg.packagingQty) ? `${pkgLabel}` : pkgLabel;
  }
  return line.quantity || "-";
}

function formatDiscountCell(
  line: DocumentLineInput,
  currency: string
): { primary: string; secondary?: string } {
  const pkg = resolvePackagingDisplay(line);

  if (pkg && (pkg.discountType || pkg.discountTotal)) {
    if (pkg.discountType === "PERCENTAGE" && pkg.discountValue) {
      const total =
        pkg.discountTotal != null && Number.isFinite(pkg.discountTotal)
          ? formatCurrency(pkg.discountTotal, currency)
          : null;
      return {
        primary: `${pkg.discountValue}%`,
        secondary: total ? `Total ${total}` : undefined,
      };
    }

    if (pkg.perPackagingDiscount != null && Number.isFinite(pkg.perPackagingDiscount)) {
      const total =
        pkg.discountTotal != null && Number.isFinite(pkg.discountTotal)
          ? formatCurrency(pkg.discountTotal, currency)
          : null;
      return {
        primary: `${formatCurrency(pkg.perPackagingDiscount, currency)} / ${pkg.levelName}`,
        secondary: total ? `Total ${total}` : undefined,
      };
    }

    if (pkg.discountTotal != null && Number.isFinite(pkg.discountTotal) && pkg.discountTotal > 0) {
      return { primary: formatCurrency(pkg.discountTotal, currency) };
    }
  }

  if (line.discountType && line.discountValue) {
    if (line.discountType === "PERCENTAGE") {
      const total =
        line.discountAmount && Number(line.discountAmount) > 0
          ? formatCurrency(line.discountAmount, currency)
          : null;
      return {
        primary: `${line.discountValue}%`,
        secondary: total ? `Total ${total}` : undefined,
      };
    }
    const total =
      line.discountAmount && Number(line.discountAmount) > 0
        ? formatCurrency(line.discountAmount, currency)
        : formatCurrency(line.discountValue, currency);
    return { primary: total };
  }

  return { primary: "-" };
}

function trimNum(n: number): string {
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toFixed(4)));
}

export function DocumentLinesTable({
  currencyCode,
  fallbackCurrency,
  lines,
  mode,
  showHsCode = false,
}: DocumentLinesTableProps) {
  const currency = currencyCode ?? fallbackCurrency ?? "USD";

  const getItemName = (line: DocumentLineInput) => line.itemName ?? line.item?.name ?? null;

  return (
    <div className="overflow-x-auto rounded-2xl border border-border/70 bg-white">
      <table className="min-w-full text-left text-sm">
        <thead className="bg-secondary/50">
          <tr>
            <th className="px-4 py-3">Product/Service</th>
            {showHsCode ? <th className="px-4 py-3">HS / Item code</th> : null}
            <th className="px-4 py-3">Description</th>
            <th className="px-4 py-3 text-right">Qty</th>
            <th className="px-4 py-3 text-right">
              {mode === "sales" ? "Unit Price" : "Unit Cost"}
            </th>
            <th className="px-4 py-3 text-right">Discount</th>
            <th className="px-4 py-3 text-right">Tax</th>
            <th className="px-4 py-3 text-right">Line Total</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, index) => {
            const itemName = getItemName(line);
            const description = line.description?.trim();
            const showDescription =
              description && description !== itemName?.trim();
            const hsCode = line.hsCode ?? line.item?.hsCode ?? null;
            const itemCode = line.itemCode ?? line.item?.itemCode ?? null;
            const codeLabel = [hsCode, itemCode].filter(Boolean).join(" / ") || "-";
            const pkg = resolvePackagingDisplay(line);
            const unitAmount = pkg
              ? pkg.packagingRate
              : Number(line.unitPrice ?? line.unitCost ?? 0);
            const discount = formatDiscountCell(line, currency);

            return (
              <tr
                className="border-b border-border/60 transition-colors even:bg-secondary/15 hover:bg-secondary/30"
                key={`${line.itemId ?? "line"}-${index}`}
              >
                <td className="px-4 py-4">
                  <p className="font-medium">{itemName ?? "-"}</p>
                </td>
                {showHsCode ? (
                  <td className="px-4 py-4 tabular-nums text-muted-foreground">{codeLabel}</td>
                ) : null}
                <td className="px-4 py-4">
                  {showDescription ? (
                    <p className="text-xs text-muted-foreground">{description}</p>
                  ) : (
                    <span className="text-muted-foreground">-</span>
                  )}
                </td>
                <td className="px-4 py-4 text-right tabular-nums">
                  {formatQtyCell(line)}
                  {pkg?.packagingQty != null && line.quantity ? (
                    <p className="text-xs text-muted-foreground">
                      {line.quantity} base
                    </p>
                  ) : null}
                </td>
                <td className="px-4 py-4 text-right tabular-nums">
                  {formatCurrency(unitAmount, currency)}
                  {pkg ? (
                    <p className="text-xs text-muted-foreground">/ {pkg.levelName}</p>
                  ) : null}
                </td>
                <td className="px-4 py-4 text-right tabular-nums">
                  <p>{discount.primary}</p>
                  {discount.secondary ? (
                    <p className="text-xs text-muted-foreground">{discount.secondary}</p>
                  ) : null}
                </td>
                <td className="px-4 py-4 text-right tabular-nums">{formatTaxLabel(line)}</td>
                <td className="px-4 py-4 text-right font-medium tabular-nums">
                  {formatCurrency(getLinePreviewTotal(line), currency)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
