import { notFound } from "next/navigation";
import { getAlbumWithPhotos } from "@/lib/memories";
import { MemoryShell } from "../../components/MemoryShell";
import { ContributeForm } from "./ContributeForm";

export default async function ContributePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const result = await getAlbumWithPhotos(slug);

  if (!result) notFound();

  const { album } = result;

  return (
    <MemoryShell>
      <section className="mx-auto max-w-3xl px-5 py-12">
        <div className="bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#8f4c3a]">
            Share your photos
          </p>
          <h2 className="mt-3 text-4xl font-semibold">{album.title}</h2>
          <p className="mt-4 text-sm leading-6 text-[#6c6256]">
            Upload photos from this event with captions. Submissions are reviewed
            before they appear in the public album.
          </p>
          {album.contribution_enabled ? (
            <ContributeForm albumId={album.id} albumSlug={album.slug} />
          ) : (
            <p className="mt-6 border border-[#d5c7b3] bg-[#fffaf1] p-4 text-sm text-[#6c6256]">
              This album is not accepting guest uploads right now.
            </p>
          )}
        </div>
      </section>
    </MemoryShell>
  );
}
