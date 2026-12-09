import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type PackagingLevelDraft = {
  name: string;
  sortOrder: number;
  qtyInParent: string;
};

interface ItemPackagingEditorProps {
  levels: PackagingLevelDraft[];
  onChange: (levels: PackagingLevelDraft[]) => void;
  disabled?: boolean;
}

export function ItemPackagingEditor({ levels, onChange, disabled }: ItemPackagingEditorProps) {
  const updateRow = (index: number, patch: Partial<PackagingLevelDraft>) => {
    onChange(levels.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">
        Base level first (qty in parent = 1). Example: pcs → box (12) → carton (10 boxes).
      </p>
      {levels.map((row, index) => (
        <div className="grid grid-cols-[1fr_80px_100px_auto] gap-2" key={`${row.sortOrder}-${index}`}>
          <Input
            disabled={disabled}
            placeholder="Level name"
            value={row.name}
            onChange={(e) => updateRow(index, { name: e.target.value })}
          />
          <Input
            disabled={disabled}
            type="number"
            value={row.sortOrder}
            onChange={(e) => updateRow(index, { sortOrder: Number(e.target.value) || 0 })}
          />
          <Input
            disabled={disabled}
            placeholder="Qty in parent"
            value={row.qtyInParent}
            onChange={(e) => updateRow(index, { qtyInParent: e.target.value })}
          />
          <Button
            disabled={disabled || levels.length <= 1}
            onClick={() => onChange(levels.filter((_, i) => i !== index))}
            type="button"
            variant="ghost"
          >
            Remove
          </Button>
        </div>
      ))}
      <Button
        disabled={disabled}
        onClick={() =>
          onChange([
            ...levels,
            {
              name: "",
              sortOrder: levels.length === 0 ? 0 : Math.max(...levels.map((l) => l.sortOrder)) + 1,
              qtyInParent: levels.length === 0 ? "1" : "1",
            },
          ])
        }
        type="button"
        variant="secondary"
      >
        Add level
      </Button>
    </div>
  );
}
