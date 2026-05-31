import Link from "next/link";
import { getAlbumPhotoStats, listAlbums, listCategories } from "@/lib/memories";
import { MemoryShell } from "../components/MemoryShell";
import { AlbumBrowser } from "./AlbumBrowser";

export default async function AlbumsPage() {
  const [albums, photoStats, categories] = await Promise.all([
    listAlbums(),
    getAlbumPhotoStats(),
    listCategories(),
  ]);

  return (
    <MemoryShell>
      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#8f4c3a]">
              Photo albums
            </p>
            <h2 className="mt-3 text-4xl font-semibold">Browse albums</h2>
            <p className="mt-4 leading-7 text-[#5d655f]">
              Reusable albums for upcoming events, each with a story, photos,
              and captions.
            </p>
          </div>
          <Link
            href="/memories/admin"
            className="w-fit bg-[#23362c] px-5 py-3 text-sm font-semibold text-white hover:bg-[#8f4c3a]"
          >
            New Album
          </Link>
        </div>

        <AlbumBrowser
          albums={albums}
          photoStats={photoStats}
          categories={categories.map((item) => item.name)}
        />
      </section>
    </MemoryShell>
  );
}
