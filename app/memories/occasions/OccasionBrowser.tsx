"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Occasion } from "@/lib/memories";
import { EmptyState, formattedDate } from "../components/MemoryShell";

export function OccasionBrowser({
  occasions,
  categories,
}: {
  occasions: Occasion[];
  categories: string[];
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [year, setYear] = useState("all");
  const [kind, setKind] = useState("all");

  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set([...categories, ...occasions.map((occasion) => occasion.category)])
      ).sort(),
    [occasions, categories]
  );
  const years = useMemo(
    () =>
      Array.from(
        new Set(
          occasions
            .map((occasion) =>
              occasion.event_date
                ? String(new Date(occasion.event_date).getFullYear())
                : ""
            )
            .filter(Boolean)
        )
      ).sort((a, b) => Number(b) - Number(a)),
    [occasions]
  );

  const filteredOccasions = occasions.filter((occasion) => {
    const normalizedQuery = query.trim().toLowerCase();
    const matchesQuery =
      !normalizedQuery ||
      occasion.title.toLowerCase().includes(normalizedQuery) ||
      (occasion.description || "").toLowerCase().includes(normalizedQuery);
    const matchesCategory = category === "all" || occasion.category === category;
    const occasionYear = occasion.event_date
      ? String(new Date(occasion.event_date).getFullYear())
      : "";
    const matchesYear = year === "all" || occasionYear === year;
    const matchesKind =
      kind === "all" ||
      (kind === "dedicated" && occasion.is_custom_page) ||
      (kind === "standard" && !occasion.is_custom_page);

    return matchesQuery && matchesCategory && matchesYear && matchesKind;
  });

  return (
    <div className="grid gap-6">
      <div className="grid gap-3 bg-white p-4 shadow-sm md:grid-cols-[1fr_180px_160px_180px]">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="border border-[#d5c7b3] px-4 py-3 text-sm outline-none focus:border-[#8f4c3a]"
          placeholder="Search occasions"
        />
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className="border border-[#d5c7b3] px-4 py-3 text-sm outline-none focus:border-[#8f4c3a]"
        >
          <option value="all">All categories</option>
          {categoryOptions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          value={year}
          onChange={(event) => setYear(event.target.value)}
          className="border border-[#d5c7b3] px-4 py-3 text-sm outline-none focus:border-[#8f4c3a]"
        >
          <option value="all">All years</option>
          {years.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <select
          value={kind}
          onChange={(event) => setKind(event.target.value)}
          className="border border-[#d5c7b3] px-4 py-3 text-sm outline-none focus:border-[#8f4c3a]"
        >
          <option value="all">All types</option>
          <option value="dedicated">Dedicated pages</option>
          <option value="standard">Standard occasions</option>
        </select>
      </div>

      {filteredOccasions.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredOccasions.map((occasion) => {
            const href = occasion.dedicated_page_url || `/memories/albums/${occasion.slug}`;

            return (
              <Link
                key={occasion.id}
                href={href}
                className="group grid overflow-hidden bg-white shadow-sm sm:grid-cols-[180px_1fr]"
              >
                <div className="aspect-[4/3] bg-[#e7ddcc] sm:aspect-auto">
                  {occasion.cover_image_url ? (
                    <img
                      src={occasion.cover_image_url}
                      alt=""
                      className="h-full w-full object-cover transition group-hover:scale-[1.02]"
                    />
                  ) : null}
                </div>
                <div className="p-5">
                  <div className="flex flex-wrap gap-2">
                    <span className="border border-[#d5c7b3] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#8f4c3a]">
                      {occasion.category}
                    </span>
                    {occasion.is_custom_page ? (
                      <span className="border border-[#d5c7b3] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#23362c]">
                        Dedicated Page
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-4 text-2xl font-semibold">{occasion.title}</h3>
                  <p className="mt-2 text-sm text-[#6c6256]">
                    {formattedDate(occasion.event_date)}
                  </p>
                  <p className="mt-4 line-clamp-3 text-sm leading-6 text-[#5d655f]">
                    {occasion.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No matching occasions"
          message="Try a different search, category, year, or type."
        />
      )}
    </div>
  );
}
