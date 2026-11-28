import type { ReactNode } from "react";

export function Card({
  title,
  subtitle,
  children,
  className = "",
  headerExtra,
}: {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
  headerExtra?: ReactNode;
}) {
  return (
    <section className={`card overflow-hidden ${className}`}>
      {title ? (
        <div className="card-header border-b-4 border-[var(--ink)] bg-[var(--gold)] p-4 flex flex-col justify-center">
          {subtitle ? (
            <p className="text-xs font-black uppercase text-[var(--ink-secondary)]">{subtitle}</p>
          ) : null}
          <h2 className="text-xl font-black uppercase text-[var(--ink)] tracking-tight drop-shadow-[2px_2px_0px_#FFF]">{title}</h2>
          {headerExtra}
        </div>
      ) : null}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function FieldLabel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={`mb-2 text-sm font-black uppercase text-[var(--ink)] tracking-tight ${className}`}>
      ► {children}
    </p>
  );
}
