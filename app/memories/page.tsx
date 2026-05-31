import Link from "next/link";
import { listAlbums, listOccasions } from "@/lib/memories";
import { formattedDate, MemoryShell } from "./components/MemoryShell";

export default async function MemoriesHome() {
  const [occasions, albums] = await Promise.all([listOccasions(), listAlbums()]);
  const recentAlbums = albums.slice(0, 3);
  const albumsByOccasionId = albums.reduce<Record<string, typeof albums>>(
    (groups, album) => {
      if (!album.occasion_id) return groups;
      groups[album.occasion_id] = groups[album.occasion_id] || [];
      groups[album.occasion_id].push(album);
      return groups;
    },
    {}
  );
  const visibleOccasionIds = new Set(occasions.map((occasion) => occasion.id));
  const relatedAlbumIds = new Set(
    albums
      .filter(
        (album) => album.occasion_id && visibleOccasionIds.has(album.occasion_id)
      )
      .map((album) => album.id)
  );
  const timelineItems = [
    ...occasions.map((occasion) => ({
      id: `occasion-${occasion.id}`,
      title: occasion.title,
      category: occasion.category,
      date: occasion.event_date,
      description: occasion.description,
      image: occasion.cover_image_url,
      href: occasion.dedicated_page_url || `/memories/occasions`,
      label: occasion.is_custom_page ? "Dedicated Page" : "Occasion",
      relatedAlbums: albumsByOccasionId[occasion.id] || [],
    })),
    ...albums
      .filter((album) => !relatedAlbumIds.has(album.id))
      .map((album) => ({
        id: `album-${album.id}`,
        title: album.title,
        category: album.category || "Album",
        date: album.event_date,
        description: album.description,
        image: album.cover_photo_url,
        href: `/memories/albums/${album.slug}`,
        label: "Photo Album",
        relatedAlbums: [],
      })),
  ].sort((a, b) => {
    const aTime = a.date ? new Date(a.date).getTime() : 0;
    const bTime = b.date ? new Date(b.date).getTime() : 0;
    return bTime - aTime;
  });
  const timelineByYear = timelineItems.reduce<Record<string, typeof timelineItems>>(
    (groups, item) => {
      const year = item.date ? String(new Date(item.date).getFullYear()) : "Undated";
      groups[year] = groups[year] || [];
      groups[year].push(item);
      return groups;
    },
    {}
  );

  return (
    <MemoryShell>
      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.28em] text-[#8f4c3a]">
            Memories, gathered properly
          </p>
          <h2 className="mt-4 max-w-3xl text-4xl font-semibold leading-tight text-[#17221c] sm:text-5xl">
            A home for every occasion, album, caption, and little story.
          </h2>
          <p className="mt-5 max-w-2xl text-base leading-7 text-[#5d655f]">
            Keep dedicated event pages separate, create reusable photo albums for
            future milestones, and give each memory a place that is easy to find
            again.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/memories/occasions"
              className="bg-[#23362c] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#8f4c3a]"
            >
              Browse Occasions
            </Link>
            <Link
              href="/memories/admin"
              className="border border-[#23362c] px-5 py-3 text-sm font-semibold text-[#23362c] transition hover:bg-white"
            >
              Create Album
            </Link>
          </div>
        </div>

        <div className="grid gap-3 border-l-4 border-[#8f4c3a] bg-[#fffaf1] p-5 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#8f4c3a]">
            First dedicated page
          </p>
          <h3 className="text-2xl font-semibold">Red Dot Baby Shower</h3>
          <p className="text-sm leading-6 text-[#6c6256]">
            The existing page stays untouched and now lives as its own
            dedicated occasion page.
          </p>
          <Link
            href="/red-dot-baby-shower"
            className="mt-2 inline-flex w-fit border border-[#d5c7b3] bg-white px-4 py-2 text-sm font-semibold text-[#23362c] hover:border-[#8f4c3a]"
          >
            Open Dedicated Page
          </Link>
        </div>
      </section>

      <section className="border-y border-[#ded2bf] bg-[#fbf8f1]">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-10 md:grid-cols-3">
          <div>
            <p className="text-3xl font-semibold">{occasions.length}</p>
            <p className="mt-1 text-sm text-[#6c6256]">Occasions indexed</p>
          </div>
          <div>
            <p className="text-3xl font-semibold">{albums.length}</p>
            <p className="mt-1 text-sm text-[#6c6256]">Dynamic albums created</p>
          </div>
          <div>
            <p className="text-3xl font-semibold">1</p>
            <p className="mt-1 text-sm text-[#6c6256]">Custom page preserved</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[#8f4c3a]">
              Life timeline
            </p>
            <h3 className="mt-2 text-3xl font-semibold">Every chapter in order</h3>
          </div>
          <Link href="/memories/occasions" className="text-sm font-semibold text-[#8f4c3a]">
            Occasion corner
          </Link>
        </div>

        <div className="grid gap-10">
          {Object.entries(timelineByYear).map(([year, items]) => (
            <div key={year} className="grid gap-5 md:grid-cols-[120px_1fr]">
              <div>
                <p className="sticky top-4 text-3xl font-semibold text-[#8f4c3a]">
                  {year}
                </p>
              </div>
              <div className="grid gap-4 border-l border-[#d5c7b3] pl-5">
                {items.map((item) => (
                  <article
                    key={item.id}
                    className="grid gap-4 bg-white p-4 shadow-sm sm:grid-cols-[200px_1fr]"
                  >
                    <div className="min-h-[180px] bg-[#e7ddcc] sm:h-full">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap gap-2">
                        <span className="border border-[#d5c7b3] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#8f4c3a]">
                          {item.label}
                        </span>
                        <span className="border border-[#d5c7b3] px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#23362c]">
                          {item.category}
                        </span>
                      </div>
                      <h4 className="mt-3 text-xl font-semibold">{item.title}</h4>
                      <p className="mt-1 text-sm text-[#6c6256]">
                        {formattedDate(item.date)}
                      </p>
                      {item.description ? (
                        <p className="mt-3 line-clamp-2 text-sm leading-6 text-[#5d655f]">
                          {item.description}
                        </p>
                      ) : null}
                      <div className="mt-4 flex flex-wrap gap-2">
                        <Link
                          href={item.href}
                          className="border border-[#d5c7b3] bg-[#fffaf1] px-4 py-2 text-sm font-semibold text-[#23362c] hover:border-[#8f4c3a]"
                        >
                          {item.label === "Photo Album"
                            ? "Open Photo Album"
                            : "Open Occasion"}
                        </Link>
                        {item.relatedAlbums.map((album) => (
                          <Link
                            key={album.id}
                            href={`/memories/albums/${album.slug}`}
                            className="bg-[#23362c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8f4c3a]"
                          >
                            Photo Album: {album.title}
                          </Link>
                        ))}
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-12">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-[#8f4c3a]">
              Recently added
            </p>
            <h3 className="mt-2 text-3xl font-semibold">Albums</h3>
          </div>
          <Link href="/memories/albums" className="text-sm font-semibold text-[#8f4c3a]">
            View all albums
          </Link>
        </div>

        {recentAlbums.length > 0 ? (
          <div className="grid gap-5 md:grid-cols-3">
            {recentAlbums.map((album) => (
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
          <div className="bg-white p-8 text-[#5d655f]">
            No dynamic albums yet. Use the admin page to create the first one.
          </div>
        )}
      </section>
    </MemoryShell>
  );
}
