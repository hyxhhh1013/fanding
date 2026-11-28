import type { ReactNode } from "react";
import { CAMPUS_ZONES } from "@/lib/constants";

type ShellVariant = "default" | "home" | "room";

const SHELL_CLASS: Record<ShellVariant, string> = {
  default:
    "app-shell mx-auto flex min-h-screen w-full max-w-md flex-col px-5 pb-12 pt-8",
  home:
    "home-shell app-shell mx-auto flex min-h-screen w-full max-w-[min(100%,26rem)] flex-col px-4 pb-[max(3rem,env(safe-area-inset-bottom))] pt-5 sm:max-w-md sm:px-5 sm:pt-7 lg:max-w-[min(100%,78rem)] lg:px-6 lg:pb-3 lg:pt-4",
  room:
    "room-shell app-shell mx-auto flex min-h-screen w-full max-w-md flex-col px-4 pb-12 pt-5 sm:px-5 lg:max-w-[min(100%,80rem)] lg:px-6 lg:pb-4 lg:pt-4",
};

export function AppShell({
  children,
  footer,
  wide = false,
  variant,
}: {
  children: ReactNode;
  footer?: ReactNode;
  /** @deprecated 用 variant="home" */
  wide?: boolean;
  variant?: ShellVariant;
}) {
  const resolved: ShellVariant = variant ?? (wide ? "home" : "default");

  return (
    <div className="app-bg min-h-screen">
      <div className={SHELL_CLASS[resolved]}>
        {children}
        {footer ? (
          <footer className="mt-auto pt-10 text-center text-xs leading-relaxed text-[var(--ink-muted)]">
            {footer}
          </footer>
        ) : null}
      </div>
    </div>
  );
}

export function ZoneTags() {
  return (
    <div className="flex flex-wrap justify-center gap-1.5">
      {CAMPUS_ZONES.map((z) => (
        <span key={z} className="zone-tag">
          {z}
        </span>
      ))}
    </div>
  );
}
