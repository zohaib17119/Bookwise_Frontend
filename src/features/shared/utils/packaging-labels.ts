export type PackagingLevelOption = {
  id: string;
  name: string;
  sortOrder: number;
  qtyInParent: string;
};

function trimQty(raw: string): string {
  const n = Number(raw);
  if (!Number.isFinite(n)) return raw;
  if (Number.isInteger(n)) return String(n);
  return String(Number(n.toFixed(4)));
}

export function sortedPackagingLevels(
  levels: PackagingLevelOption[] | undefined | null,
): PackagingLevelOption[] {
  return [...(levels ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
}

/** Least unit: `Box`. Higher: `Carton contains 24 Box`. */
export function packagingOptionLabel(
  levels: PackagingLevelOption[] | undefined | null,
  index: number,
): string {
  const sorted = sortedPackagingLevels(levels);
  if (index < 0 || index >= sorted.length) return "Unit";
  const level = sorted[index];
  if (index === 0) return level.name;
  const prev = sorted[index - 1];
  return `${level.name} contains ${trimQty(level.qtyInParent)} ${prev.name}`;
}

export function packagingUnitsPerBase(
  levels: PackagingLevelOption[] | undefined | null,
  levelId: string | null | undefined,
): number {
  if (!levelId) return 1;
  const sorted = sortedPackagingLevels(levels);
  const idx = sorted.findIndex((level) => level.id === levelId);
  if (idx < 0) return 1;
  let factor = 1;
  for (let i = 1; i <= idx; i += 1) {
    const q = Number(sorted[i].qtyInParent);
    factor *= Number.isFinite(q) && q > 0 ? q : 1;
  }
  return factor;
}

export function packagingLevelName(
  levels: PackagingLevelOption[] | undefined | null,
  levelId: string | null | undefined,
  fallbackUnit?: string | null,
): string {
  if (!levelId) return fallbackUnit?.trim() || "unit";
  const match = sortedPackagingLevels(levels).find((level) => level.id === levelId);
  return match?.name ?? fallbackUnit?.trim() ?? "unit";
}
