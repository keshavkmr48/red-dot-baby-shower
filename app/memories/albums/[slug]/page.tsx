import Link from "next/link";
import { notFound } from "next/navigation";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { getAlbumWithPhotos } from "@/lib/memories";
import { EmptyState, formattedDate, MemoryShell } from "../../components/MemoryShell";
import { AlbumActions } from "./AlbumActions";
import { AlbumGallery } from "./AlbumGallery";

export default async function AlbumDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const isAdmin = await isAdminAuthenticated();
  const result = await getAlbumWithPhotos(slug, { includeDrafts: isAdmin });

  if (!result) notFound();

  const { album, photos } = result;

  return (
    <MemoryShell>
      <section className="mx-auto max-w-6xl px-5 py-12">
        <Link href="/memories/albums" className="text-sm font-semibold text-[#8f4c3a]">
          Back to albums
        </Link>
        <div className="mt-6 grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#8f4c3a]">
              {album.category || "Album"}
            </p>
            <h2 className="mt-3 text-4xl font-semibold">{album.title}</h2>
            <p className="mt-3 text-[#6c6256]">{formattedDate(album.event_date)}</p>
            {album.description ? (
              <p className="mt-5 max-w-2xl whitespace-pre-line leading-7 text-[#4f5a53]">
                {album.description}
              </p>
            ) : null}
          </div>
          <div className="aspect-[4/3] bg-[#e7ddcc]">
            {album.cover_photo_url ? (
              <img
                src={album.cover_photo_url}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : null}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-14">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[#8f4c3a]">
              Gallery
            </p>
            <h3 className="mt-2 text-3xl font-semibold">Photos and captions</h3>
          </div>
          <AlbumActions
            albumSlug={album.slug}
            isAdmin={isAdmin}
            contributionEnabled={album.contribution_enabled ?? true}
          />
        </div>

        {photos.length > 0 ? (
          <AlbumGallery photos={photos} albumTitle={album.title} />
        ) : (
          <EmptyState
            title="No photos in this album yet"
            message="Upload photos from the admin page and they will appear here with captions."
          />
        )}
      </section>
    </MemoryShell>
  );
}
