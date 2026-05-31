import Link from "next/link";
import type { ReactNode } from "react";

const navItems = [
  { href: "/", label: "Home" },
  { href: "/memories/occasions", label: "Occasions" },
  { href: "/memories/albums", label: "Albums" },
  { href: "/memories/admin", label: "Admin" },
];

export function MemoryShell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-[#f7f3ea] text-[#1d2621]">
      <header className="border-b border-[#ded2bf] bg-[#fbf8f1]/95">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#8f4c3a]">
              Family Archive
            </p>
            <h1 className="text-2xl font-semibold text-[#1d2621]">
              Little Chapters
            </h1>
          </Link>
          <nav className="flex flex-wrap gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-full border border-[#d5c7b3] bg-white px-4 py-2 text-sm font-medium text-[#38423c] transition hover:border-[#8f4c3a] hover:text-[#8f4c3a]"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      {children}
    </main>
  );
}

export function EmptyState({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <div className="border border-dashed border-[#cabaa2] bg-[#fffaf1] px-6 py-10 text-center">
      <h2 className="text-xl font-semibold text-[#243029]">{title}</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm leading-6 text-[#6c6256]">
        {message}
      </p>
    </div>
  );
}

export function formattedDate(value: string | null) {
  if (!value) return "Date to be added";

  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(value));
}
