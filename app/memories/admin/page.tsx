import { redirect } from "next/navigation";
import { isAdminAuthenticated, isAdminConfigured } from "@/lib/admin-auth";
import {
  getAlbumPhotoStats,
  getMemoryDashboardStats,
  listCategories,
  listAlbums,
  listOccasions,
  listPendingPhotos,
} from "@/lib/memories";
import { MemoryShell } from "../components/MemoryShell";
import { AdminPanel } from "./AdminPanel";

export default async function MemoriesAdminPage() {
  if (!isAdminConfigured() || !(await isAdminAuthenticated())) {
    redirect("/memories/admin/login");
  }

  const [albums, occasions, pendingPhotos, photoStats, categories] = await Promise.all([
    listAlbums({ includeDrafts: true }),
    listOccasions({ includeDrafts: true }),
    listPendingPhotos(),
    getAlbumPhotoStats(),
    listCategories(),
  ]);
  const dashboardStats = await getMemoryDashboardStats(albums, occasions);

  return (
    <MemoryShell>
      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="mb-8 max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#8f4c3a]">
            Admin
          </p>
          <h2 className="mt-3 text-4xl font-semibold">Create and maintain albums</h2>
          <p className="mt-4 leading-7 text-[#5d655f]">
            Create future event albums here, upload photos, and add captions.
            Login protection can be added next, but the content model is ready.
          </p>
        </div>
        <AdminPanel
          initialAlbums={albums}
          initialOccasions={occasions}
          initialPendingPhotos={pendingPhotos}
          initialPhotoStats={photoStats}
          dashboardStats={dashboardStats}
          initialCategories={categories}
        />
      </section>
    </MemoryShell>
  );
}
