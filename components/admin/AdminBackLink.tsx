import Link from "next/link";

// "← Все туры" link at the top of admin edit and create pages.
export function AdminBackLink({ href, label }: { href: string; label: string }) {
  return (
    <p className="mb-2 text-sm">
      <Link href={href} className="text-turquoise hover:text-indigo">
        ← {label}
      </Link>
    </p>
  );
}
