import { useTranslation } from "react-i18next";
import { SelectMenu } from "@/components/select-menu";
import { useCategories, useCategoryLook } from "@/hooks/use-categories";
import { pickableCategories } from "@/lib/categories";
import type { Category } from "@/lib/api";

/** Stands for "every category", since a choice cannot be empty. */
const ALL = "*";

/** Narrows the bookings to one category, or shows all of them. */
export function CategorySelect({
  value,
  onChange,
}: {
  value: Category | null;
  onChange: (category: Category | null) => void;
}) {
  const { t } = useTranslation();
  const categories = useCategories();
  const look = useCategoryLook();
  return (
    <SelectMenu
      label={t("transactions.category_filter")}
      value={value ?? ALL}
      options={[
        { value: ALL, label: t("transactions.all_categories") },
        ...pickableCategories(categories.data ?? [], value).map((category) => ({ value: category.key, label: look(category.key).label })),
      ]}
      onChange={(category) => onChange(category === ALL ? null : category)}
      className="max-w-52 shrink-0 bg-card"
    />
  );
}