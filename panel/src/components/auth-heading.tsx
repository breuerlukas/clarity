import type { ReactNode } from "react";

/** Title and a short line below it, the same on every setup and login step. */
export function AuthHeading({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="grid gap-3">
      <h1 className="text-[26px] leading-tight font-extrabold tracking-[-0.02em]">
        {title}
      </h1>
      {children && <p className="text-muted-foreground">{children}</p>}
    </div>
  );
}