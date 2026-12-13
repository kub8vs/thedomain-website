import Link from "next/link";

export function Logo({ href = "/", sub = "rezerwacje" }: { href?: string; sub?: string }) {
  return (
    <Link href={href} className="logo" aria-label="The Domain rezerwacje">
      <b>D<i /></b>
      <span>{sub}</span>
    </Link>
  );
}
