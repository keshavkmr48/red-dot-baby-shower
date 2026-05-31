"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Album, AlbumPhotoStats } from "@/lib/memories";
import { EmptyState, formattedDate } from "../components/MemoryShell";

export function AlbumBrowser({
  albums,
  photoStats,
  categories,
}: {
  albums: Album[];
  photoStats: AlbumPhotoStats;
  categories: string[];
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [year, setYear] = useState("all");

  const categoryOptions = useMemo(
    () =>
      Array.from(
        new Set([...categories, ...albums.map((album) => album.category || "Album")])
      ).sort(),
    [albums, categories]
  );
  const years = useMemo(
    () =>
      Array.from(
        new Set(
          albums
            .map((album) =>
              album.event_date ? String(new Date(album.event_date).getFullYear()) : ""
            )
            .filter(Boolean)
        )
      ).sort((a, b) => Number(b) - Number(a)),
    [albums]
  );

  const filteredAlbums = albums.filter((album) => {
    const normalizedQuery = query.trim().toLowerCase();
    const matchesQuery =
      !normalizedQuery ||
      album.title.toLowerCase().includes(normalizedQuery) ||
      (album.description || "").toLowerCase().includes(normalizedQuery);
    const matchesCategory =
      category === "all" || (album.category || "Album") === category;
    const albumYear = album.event_date
      ? String(new Date(album.event_date).getFullYear())
      : "";
    const matchesYear = year === "all" || albumYear === year;

    return matchesQuery && matchesCategory && matchesYear;
  });

  if (albums.length === 0) {
    return (
      <EmptyState
        title="No albums yet"
        message="Create the first dynamic album from the admin page. The Red Dot Baby Shower stays as a dedicated occasion page, linked separately."
      />
    );
  }

  return (
    <div className="grid gap-6">
      <div className="grid gap-3 bg-white p-4 shadow-sm md:grid-cols-[1fr_180px_160px]">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="border border-[#d5c7b3] px-4 py-3 text-sm outline-none focus:border-[#8f4c3a]"
          placeholder="Search albums"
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
      </div>

      {filteredAlbums.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-3">
          {filteredAlbums.map((album) => {
            const stats = photoStats[album.id] || {
              total: 0,
              approved: 0,
              pending: 0,
              guest: 0,
            };

            return (
              <Link
                key={album.id}
                href={`/memories/albums/${album.slug}`}
                className="group overflow-hidden bg-white shadow-sm"
              >
                <div className="aspect-[4/3] bg-[#e7ddcc]">
                  {album.cover_photo_url ? (
                    <img
                      src={album.cover_photo_url}
                      alt=""
                      className="h-full w-full object-cover transition group-hover:scale-[1.02]"
                    />
                  ) : null}
                </div>
                <div className="p-5">
                  <div className="flex flex-wrap gap-2">
                    <span className="border border-[#d5c7b3] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#8f4c3a]">
                      {album.category || "Album"}
                    </span>
                    <span className="border border-[#d5c7b3] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#23362c]">
                      {stats.approved} photos
                    </span>
                  </div>
                  <h3 className="mt-3 text-xl font-semibold">{album.title}</h3>
                  <p className="mt-2 text-sm text-[#6c6256]">
                    {formattedDate(album.event_date)}
                  </p>
                  {album.description ? (
                    <p className="mt-4 line-clamp-3 text-sm leading-6 text-[#5d655f]">
                      {album.description}
                    </p>
                  ) : null}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="No matching albums"
          message="Try a different search, category, or year."
        />
      )}
    </div>
  );
}
