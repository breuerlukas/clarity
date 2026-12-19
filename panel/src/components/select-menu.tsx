import { Select } from "radix-ui";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A choice of one from a list, drawn by the panel instead of the browser:
 * a field like the text inputs that opens a rounded list under it, with
 * the current choice ticked. Works with the keyboard and typeahead like a
 * native select. Values must not be empty, which Radix keeps for "none".
 */
export function SelectMenu<Value extends string>({
  id,
  value,
  options,
  onChange,
  label,
  prefix,
  className,
}: {
  /** Lets a visible label point at the field. */
  id?: string;
  value: Value;
  options: { value: Value; label: string }[];
  onChange: (value: Value) => void;
  /** Read out when there is no visible label. */
  label?: string;
  /** Shown muted before the choice, naming what is chosen. */
  prefix?: string;
  className?: string;
}) {
  return (
    <Select.Root value={value} onValueChange={(next) => onChange(next as Value)}>
      <Select.Trigger
        id={id}
        aria-label={label}
        className={cn(
          "group flex h-11 min-w-0 items-center justify-between gap-2 rounded-[12px] border border-control bg-panel px-3.5 text-left text-sm font-semibold text-foreground outline-none transition-colors hover:bg-raised focus-visible:border-primary data-[state=open]:border-primary",
          className,
        )}
      >
        <span className="min-w-0 truncate">
          {prefix && <span className="mr-1.5 font-medium text-muted-foreground">{prefix}</span>}
          <Select.Value />
        </span>
        <Select.Icon>
          <ChevronDown className="size-4 text-muted-foreground transition-transform group-data-[state=open]:rotate-180" aria-hidden />
        </Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={6}
          className="z-50 max-h-[min(20rem,var(--radix-select-content-available-height))] min-w-(--radix-select-trigger-width) origin-(--radix-select-content-transform-origin) overflow-y-auto overscroll-contain rounded-[14px] [scrollbar-width:thin] border border-control bg-popover text-popover-foreground shadow-[0_18px_40px_-12px_rgb(0_0_0/0.55)] data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-1 data-[side=top]:slide-in-from-bottom-1"
        >
          <Select.Viewport className="p-1">
            {options.map((option) => (
              <Select.Item
                key={option.value}
                value={option.value}
                className="flex cursor-pointer items-center justify-between gap-3 rounded-[9px] px-3 py-2 text-sm font-semibold text-muted-foreground outline-none select-none data-[highlighted]:bg-raised-strong data-[highlighted]:text-foreground data-[state=checked]:text-foreground"
              >
                <Select.ItemText>{option.label}</Select.ItemText>
                <Select.ItemIndicator>
                  <Check className="size-4 text-brand-text" aria-hidden />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}