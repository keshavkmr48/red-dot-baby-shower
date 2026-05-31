import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getOccasionByDedicatedPath,
  listAlbums,
} from "@/lib/memories";
import { formattedDate, MemoryShell } from "../memories/components/MemoryShell";

type DedicatedOccasionPageProps = {
  params: Promise<{ dedicatedPath: string[] }>;
};

export default async function DedicatedOccasionPage({
  params,
}: DedicatedOccasionPageProps) {
  const { dedicatedPath } = await params;
  const path = `/${dedicatedPath.join("/")}`;
  const occasion = await getOccasionByDedicatedPath(path);

  if (!occasion) {
    notFound();
  }

  const albums = (await listAlbums()).filter(
    (album) => album.occasion_id === occasion.id
  );

  return (
    <MemoryShell>
      <section className="mx-auto grid max-w-6xl gap-8 px-5 py-12 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
        <div className="min-h-[360px] bg-[#e7ddcc]">
          {occasion.cover_image_url ? (
            <img
              src={occasion.cover_image_url}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : null}
        </div>
        <div>
          <div className="flex flex-wrap gap-2">
            <span className="border border-[#d5c7b3] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#8f4c3a]">
              Dedicated Page
            </span>
            <span className="border border-[#d5c7b3] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#23362c]">
              {occasion.category}
            </span>
          </div>
          <h2 className="mt-5 text-4xl font-semibold leading-tight text-[#17221c] sm:text-5xl">
            {occasion.title}
          </h2>
          <p className="mt-3 text-base text-[#6c6256]">
            {formattedDate(occasion.event_date)}
          </p>
          {occasion.description ? (
            <p className="mt-6 max-w-2xl text-base leading-7 text-[#5d655f]">
              {occasion.description}
            </p>
          ) : null}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/"
              className="border border-[#d5c7b3] bg-white px-5 py-3 text-sm font-semibold text-[#23362c] hover:border-[#8f4c3a]"
            >
              Back to Homepage
            </Link>
            {albums.length > 0 ? (
              <Link
                href={`/memories/albums/${albums[0].slug}`}
                className="bg-[#23362c] px-5 py-3 text-sm font-semibold text-white hover:bg-[#8f4c3a]"
              >
                Open Photo Album
              </Link>
            ) : null}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-12">
        <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[#8f4c3a]">
              Photo albums
            </p>
            <h3 className="mt-2 text-3xl font-semibold">
              Albums from this occasion
            </h3>
          </div>
          <Link href="/memories/albums" className="text-sm font-semibold text-[#8f4c3a]">
            View all albums
          </Link>
        </div>

        {albums.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-3">
            {albums.map((album) => (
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
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8f4c3a]">
                    {album.category || "Album"}
                  </p>
                  <h4 className="mt-2 text-xl font-semibold">{album.title}</h4>
                  <p className="mt-2 text-sm text-[#6c6256]">
                    {formattedDate(album.event_date)}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="bg-white p-8 text-sm leading-6 text-[#5d655f] shadow-sm">
            No photo album has been attached to this occasion yet.
          </div>
        )}
      </section>
    </MemoryShell>
  );
}
