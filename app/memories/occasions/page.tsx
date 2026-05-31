import { listCategories, listOccasions } from "@/lib/memories";
import { MemoryShell } from "../components/MemoryShell";
import { OccasionBrowser } from "./OccasionBrowser";

export default async function OccasionsPage() {
  const [occasions, categories] = await Promise.all([
    listOccasions(),
    listCategories(),
  ]);

  return (
    <MemoryShell>
      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="mb-8 max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#8f4c3a]">
            Occasions corner
          </p>
          <h2 className="mt-3 text-4xl font-semibold">Dedicated event pages</h2>
          <p className="mt-4 leading-7 text-[#5d655f]">
            This is the separate corner for special occasion pages. Some can be
            fully custom, like the baby shower page, while future ones can be
            generated from albums.
          </p>
        </div>

        <OccasionBrowser
          occasions={occasions}
          categories={categories.map((item) => item.name)}
        />
      </section>
    </MemoryShell>
  );
}
