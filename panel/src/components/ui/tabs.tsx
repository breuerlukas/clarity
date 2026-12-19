import * as React from "react";
import { Tabs as TabsPrimitive } from "radix-ui";
import { PILL_CLASS, useSlidingPill } from "@/hooks/use-sliding-pill";
import { cn } from "@/lib/utils";

function Tabs(props: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return <TabsPrimitive.Root data-slot="tabs" {...props} />;
}

function TabsList({ className, children, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  const { container, pill } = useSlidingPill<HTMLDivElement>('[data-state="active"]');
  return (
    <TabsPrimitive.List
      ref={container}
      data-slot="tabs-list"
      className={cn(
        "relative inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-[12px] border bg-card p-[3px]",
        className,
      )}
      {...props}
    >
      <span ref={pill} aria-hidden="true" className={cn(PILL_CLASS, "rounded-[9px] bg-raised-strong")} />
      {children}
    </TabsPrimitive.List>
  );
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "relative inline-flex h-9 shrink-0 items-center gap-2 rounded-[9px] px-3.5 text-[13px] font-bold whitespace-nowrap text-muted-foreground transition-colors duration-300 hover:text-foreground data-[state=active]:text-foreground [&_svg]:size-[15px]",
        className,
      )}
      {...props}
    />
  );
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn(
        "mt-4 outline-none data-[state=active]:animate-in data-[state=active]:fade-in-0 data-[state=active]:slide-in-from-bottom-2 data-[state=active]:duration-300 data-[state=active]:ease-out",
        className,
      )}
      {...props}
    />
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
