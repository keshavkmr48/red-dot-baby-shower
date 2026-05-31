import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isAdminAuthenticated, isAdminConfigured } from "@/lib/admin-auth";
import { getAlbumWithPhotos, listCategories } from "@/lib/memories";
import { MemoryShell } from "../../../components/MemoryShell";
import { EditAlbumPanel } from "./EditAlbumPanel";

export default async function EditAlbumPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  if (!isAdminConfigured() || !(await isAdminAuthenticated())) {
    redirect("/memories/admin/login");
  }

  const { slug } = await params;
  const [result, categories] = await Promise.all([
    getAlbumWithPhotos(slug, {
      includeDrafts: true,
      includePending: true,
    }),
    listCategories(),
  ]);

  if (!result) notFound();

  return (
    <MemoryShell>
      <section className="mx-auto max-w-6xl px-5 py-12">
        <Link
          href={`/memories/albums/${result.album.slug}`}
          className="text-sm font-semibold text-[#8f4c3a]"
        >
          Back to album
        </Link>
        <div className="mt-6 max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#8f4c3a]">
            Manage album
          </p>
          <h2 className="mt-3 text-4xl font-semibold">{result.album.title}</h2>
          <p className="mt-4 leading-7 text-[#5d655f]">
            Edit the event story, choose a cover, and maintain captions after
            photos have been uploaded.
          </p>
        </div>
        <EditAlbumPanel
          album={result.album}
          photos={result.photos}
          categories={categories}
        />
      </section>
    </MemoryShell>
  );
}
