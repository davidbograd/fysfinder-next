// Updated: 2026-12-07 - Crossfade a label with opacity, scale, and blur so state changes do not snap.
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface CrossfadeLabelProps {
  active: boolean;
  children: ReactNode;
  className?: string;
}

export const CrossfadeLabel = ({
  active,
  children,
  className,
}: CrossfadeLabelProps) => {
  return (
    <span
      className={cn(
        "col-start-1 row-start-1 inline-flex items-center gap-1 whitespace-nowrap transition-[opacity,filter,scale] duration-200 ease-[var(--ease-icon)] motion-reduce:transition-none",
        active
          ? "scale-100 opacity-100 blur-none"
          : "pointer-events-none scale-[0.25] opacity-0 blur-[4px]",
        className
      )}
      aria-hidden={!active}
    >
      {children}
    </span>
  );
};
