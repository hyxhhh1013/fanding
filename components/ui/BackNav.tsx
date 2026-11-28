import Link from "next/link";

export function BackNav({
  href,
  label = "返回",
  className = "",
}: {
  href: string;
  label?: string;
  className?: string;
}) {
  return (
    <Link href={href} className={`back-nav ${className}`.trim()}>
      ← {label}
    </Link>
  );
}
