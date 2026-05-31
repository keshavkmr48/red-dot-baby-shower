"use client";

import Link from "next/link";
import { useState } from "react";

export function AlbumActions({
  albumSlug,
  isAdmin,
  contributionEnabled,
}: {
  albumSlug: string;
  isAdmin: boolean;
  contributionEnabled: boolean;
}) {
  const [copied, setCopied] = useState("");

  async function copyPath(path: string, key: string) {
    const url = `${window.location.origin}${path}`;
    await navigator.clipboard.writeText(url);
    setCopied(key);
    window.setTimeout(() => setCopied(""), 1800);
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={() => copyPath(`/memories/albums/${albumSlug}`, "album")}
        className="w-fit border border-[#d5c7b3] bg-white px-4 py-2 text-sm font-semibold text-[#23362c] hover:border-[#8f4c3a]"
      >
        {copied === "album" ? "Copied" : "Copy Album Link"}
      </button>
      {contributionEnabled ? (
        <>
          <Link
            href={`/memories/contribute/${albumSlug}`}
            className="w-fit border border-[#d5c7b3] bg-white px-4 py-2 text-sm font-semibold text-[#23362c] hover:border-[#8f4c3a]"
          >
            Contribute Photos
          </Link>
          <button
            type="button"
            onClick={() =>
              copyPath(`/memories/contribute/${albumSlug}`, "contribute")
            }
            className="w-fit border border-[#d5c7b3] bg-white px-4 py-2 text-sm font-semibold text-[#23362c] hover:border-[#8f4c3a]"
          >
            {copied === "contribute" ? "Copied" : "Copy Guest Link"}
          </button>
        </>
      ) : null}
      {isAdmin ? (
        <>
          <Link
            href="/memories/admin"
            className="w-fit border border-[#23362c] px-4 py-2 text-sm font-semibold text-[#23362c] hover:bg-white"
          >
            Add Photos
          </Link>
          <Link
            href={`/memories/albums/${albumSlug}/edit`}
            className="w-fit bg-[#23362c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8f4c3a]"
          >
            Edit Album
          </Link>
        </>
      ) : null}
    </div>
  );
}
