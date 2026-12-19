import { useId } from "react";
import { useCategories, useCategoryLook } from "@/hooks/use-categories";
import { Label } from "@/components/ui/label";
import { pickableCategories } from "@/lib/categories";
import type { Category, CategoryKind } from "@/lib/api";
import { cn } from "@/lib/utils";
import { SelectMenu } from "@/components/select-menu";

/** A category picked from a list, the fitting kind first. */
export function CategoryField({
  label,
  value,
  kind,
  onChange,
  className,
}: {
  /** Visible above the select; without one it is only read out. */
  label: string;
  value: Category;
  kind?: CategoryKind;
  onChange: (category: Category) => void;
  className?: string;
}) {
  const id = useId();
  const categories = useCategories();
  const look = useCategoryLook();
  return (
    <div className={cn("grid content-start gap-2", className)}>
      <Label htmlFor={id}>{label}</Label>
      <SelectMenu
        id={id}
        value={value}
        options={pickableCategories(categories.data ?? [], value, kind).map((category) => ({ value: category.key, label: look(category.key).label }))}
        onChange={onChange}
      />
    </div>
  );
}
