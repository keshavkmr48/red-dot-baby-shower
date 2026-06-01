import Link from "next/link";
import {
  getOccasionTemplate,
  normalizeTemplateConfig,
  type OccasionTemplateRenderProps,
} from "@/lib/occasion-templates";
import { formattedDate, MemoryShell } from "../components/MemoryShell";

export function OccasionTemplatePage({
  occasion,
  albums,
}: Omit<OccasionTemplateRenderProps, "config">) {
  const template = getOccasionTemplate(occasion.template_key);
  const config = normalizeTemplateConfig(occasion.template_config);
  const accent = config.accentColor || template.accentColor;
  const subtitle =
    firstConfigValue(config, [
      "subtitle",
      "eyebrow",
      "heroLabel",
      "inviteLine",
      "magazineSection",
      "scrapbookLabel",
      "galleryLabel",
      "posterLine",
      "letterTo",
    ]) || occasion.category;
  const sectionTitle =
    firstConfigValue(config, ["sectionTitle"]) || "Photo albums";

  const props = { occasion, albums, config, accent, subtitle, sectionTitle };

  return (
    <MemoryShell>
      {template.key === "photo-first" ? (
        <PhotoFirst {...props} />
      ) : template.key === "timeline" ? (
        <TimelineTemplate {...props} />
      ) : template.key === "invitation" ? (
        <InvitationTemplate {...props} />
      ) : template.key === "magazine-feature" ? (
        <MagazineTemplate {...props} />
      ) : template.key === "family-scrapbook" ? (
        <ScrapbookTemplate {...props} />
      ) : template.key === "minimal-gallery" ? (
        <MinimalGalleryTemplate {...props} />
      ) : template.key === "celebration" ? (
        <CelebrationTemplate {...props} />
      ) : template.key === "travel-journal" ? (
        <TravelJournalTemplate {...props} />
      ) : template.key === "milestone-letter" ? (
        <MilestoneLetterTemplate {...props} />
      ) : template.key === "red-dot-journey" ? (
        <RedDotJourneyInfo occasion={occasion} />
      ) : (
        <ClassicStoryTemplate {...props} />
      )}
      {template.key !== "red-dot-journey" && <AlbumSection albums={albums} title={sectionTitle} accent={accent} />}
    </MemoryShell>
  );
}

type TemplateProps = OccasionTemplateRenderProps & {
  accent: string;
  subtitle: string;
  sectionTitle: string;
};

function firstConfigValue(
  config: OccasionTemplateRenderProps["config"],
  keys: string[]
) {
  return keys.map((key) => config[key]).find(Boolean);
}

function placeLabel(config: OccasionTemplateRenderProps["config"]) {
  return firstConfigValue(config, ["location", "place", "route"]);
}

function quoteLabel(config: OccasionTemplateRenderProps["config"]) {
  return firstConfigValue(config, [
    "quote",
    "pullQuote",
    "stickyNote",
    "memoryNote",
    "travelNote",
    "openingLine",
    "promise",
  ]);
}

function ClassicStoryTemplate({ occasion, config, accent, subtitle, albums }: TemplateProps) {
  return (
    <section className="mx-auto max-w-5xl px-5 py-12">
      <article className="grid gap-8 border-y border-[#d5c7b3] py-8 lg:grid-cols-[240px_1fr]">
        <aside>
          <Kicker occasion={occasion} accent={accent} />
          <p className="mt-6 text-sm leading-6 text-[#6c6256]">
            {formattedDate(occasion.event_date)}
            {placeLabel(config) ? ` - ${placeLabel(config)}` : ""}
          </p>
          {config.sidebarNote ? (
            <p className="mt-5 text-sm leading-6 text-[#5d655f]">
              {config.sidebarNote}
            </p>
          ) : null}
          <Actions albums={albums} accent={accent} />
        </aside>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
            {subtitle}
          </p>
          <h2 className="mt-4 text-4xl font-semibold leading-tight text-[#17221c] sm:text-5xl">
            {occasion.title}
          </h2>
          {config.intro ? (
            <p className="mt-5 text-xl leading-8 text-[#38423c]">{config.intro}</p>
          ) : null}
          <Story occasion={occasion} />
        </div>
      </article>
    </section>
  );
}

function PhotoFirst({ occasion, config, accent, subtitle, albums }: TemplateProps) {
  return (
    <section>
      <div className="relative min-h-[70vh] bg-[#e7ddcc]">
        <HeroImage occasion={occasion} className="absolute inset-0 h-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#17221c]/75 via-[#17221c]/20 to-transparent" />
        <div className="relative mx-auto flex min-h-[70vh] max-w-6xl items-end px-5 py-12">
          <div className="max-w-3xl text-white">
            <p className="text-sm font-semibold uppercase tracking-[0.28em]">
              {subtitle}
            </p>
            <h2 className="mt-4 text-5xl font-semibold leading-tight sm:text-7xl">
              {occasion.title}
            </h2>
            <p className="mt-4 text-sm">
              {formattedDate(occasion.event_date)}
              {placeLabel(config) ? ` - ${placeLabel(config)}` : ""}
            </p>
          </div>
        </div>
      </div>
      <section className="mx-auto grid max-w-6xl gap-6 px-5 py-10 md:grid-cols-[1fr_320px]">
        <Story occasion={occasion} />
        <div className="bg-white p-5 shadow-sm">
          {quoteLabel(config) ? (
            <p className="text-xl leading-8 text-[#38423c]">
              &quot;{quoteLabel(config)}&quot;
            </p>
          ) : (
            <p className="text-sm leading-6 text-[#5d655f]">
              {albums.length} album{albums.length === 1 ? "" : "s"} linked to this photo story.
            </p>
          )}
          <Actions albums={albums} accent={accent} />
        </div>
      </section>
    </section>
  );
}

function TimelineTemplate({ occasion, config, accent, albums }: TemplateProps) {
  const steps = [
    { title: config.chapterOne || "Opening", text: config.chapterOneText || occasion.category },
    { title: config.chapterTwo || "The Story", text: config.chapterTwoText || occasion.description },
    { title: config.chapterThree || "Where It Happened", text: config.chapterThreeText || placeLabel(config) },
    { title: "What We Saved", text: albums.length ? `${albums.length} linked album${albums.length === 1 ? "" : "s"}` : "" },
  ].filter((step) => step.text);

  return (
    <section className="mx-auto max-w-6xl px-5 py-12">
      <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
        <div className="lg:sticky lg:top-8 lg:self-start">
          <HeroImage occasion={occasion} className="min-h-[420px]" />
          <h2 className="mt-5 text-4xl font-semibold leading-tight text-[#17221c]">
            {occasion.title}
          </h2>
          <MetaLine occasion={occasion} config={config} />
        </div>
        <div className="grid gap-6 border-l pl-6" style={{ borderColor: accent }}>
          {steps.map((step, index) => (
            <article key={step.title} className="relative bg-white p-6 shadow-sm">
              <span
                className="absolute -left-[43px] top-6 flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold text-white"
                style={{ backgroundColor: accent }}
              >
                {index + 1}
              </span>
              <p className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: accent }}>
                {step.title}
              </p>
              <p className="mt-3 text-base leading-7 text-[#5d655f]">{step.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function InvitationTemplate({ occasion, config, accent, subtitle }: TemplateProps) {
  return (
    <section className="mx-auto max-w-5xl px-5 py-14 text-center">
      <div className="border-[12px] border-double bg-[#fffaf1] px-6 py-14" style={{ borderColor: accent }}>
        <p className="text-sm font-semibold uppercase tracking-[0.32em]" style={{ color: accent }}>
          {config.inviteLine || "You are invited to remember"}
        </p>
        <h2 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold leading-tight text-[#17221c] sm:text-6xl">
          {occasion.title}
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-lg leading-8 text-[#5d655f]">
          {config.hostLine || subtitle}
        </p>
        <div className="mx-auto mt-8 max-w-md border-y border-[#d5c7b3] py-5">
          <MetaLine occasion={occasion} config={config} />
        </div>
        {config.ceremonyNote || quoteLabel(config) ? (
          <p className="mx-auto mt-8 max-w-2xl text-xl leading-8 text-[#38423c]">
            &quot;{config.ceremonyNote || quoteLabel(config)}&quot;
          </p>
        ) : (
          <Story occasion={occasion} centered />
        )}
      </div>
    </section>
  );
}

function MagazineTemplate({ occasion, config, accent, subtitle }: TemplateProps) {
  return (
    <section className="mx-auto max-w-6xl px-5 py-12">
      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <article>
          <p className="border-b border-[#d5c7b3] pb-3 text-sm font-semibold uppercase tracking-[0.28em]" style={{ color: accent }}>
            {config.magazineSection || "Feature"} / {config.byline || subtitle}
          </p>
          <h2 className="mt-5 text-5xl font-semibold leading-[0.95] text-[#17221c] sm:text-7xl">
            {occasion.title}
          </h2>
          <p className="mt-5 text-sm text-[#6c6256]">
            {formattedDate(occasion.event_date)}
            {placeLabel(config) ? ` - ${placeLabel(config)}` : ""}
          </p>
          {quoteLabel(config) ? (
            <blockquote className="mt-8 max-w-3xl border-l-4 bg-white p-5 text-2xl leading-9 text-[#38423c]" style={{ borderColor: accent }}>
              {quoteLabel(config)}
            </blockquote>
          ) : null}
          {config.dek ? (
            <p className="mt-6 max-w-3xl text-xl leading-8 text-[#38423c]">{config.dek}</p>
          ) : null}
          <Story occasion={occasion} />
        </article>
        <aside className="grid gap-4">
          <HeroImage occasion={occasion} className="min-h-[460px]" />
          <div className="bg-white p-5 text-sm leading-6 text-[#5d655f] shadow-sm">
            <p className="font-semibold text-[#243029]">
              {placeLabel(config) || occasion.category}
            </p>
            <p className="mt-2">
              {formattedDate(occasion.event_date)}
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}

function ScrapbookTemplate({ occasion, config, accent, subtitle, albums }: TemplateProps) {
  return (
    <section className="mx-auto max-w-6xl px-5 py-12">
      <div className="grid gap-5 md:grid-cols-[1fr_0.8fr_1fr] md:items-start">
        <HeroImage occasion={occasion} className="min-h-[340px] border-8 border-white shadow-sm md:mt-8 md:rotate-[-2deg]" />
        <article className="bg-white p-6 shadow-sm md:rotate-[1deg]">
          <p className="text-xs font-semibold uppercase tracking-[0.2em]" style={{ color: accent }}>
            {config.scrapbookLabel || "Scrapbook"}
          </p>
          <h2 className="mt-4 text-4xl font-semibold leading-tight text-[#17221c]">
            {occasion.title}
          </h2>
          <p className="mt-3 text-sm text-[#6c6256]">{subtitle}</p>
          <MetaLine occasion={occasion} config={config} />
          <Story occasion={occasion} />
        </article>
        <div className="grid gap-4 md:mt-16">
          <div className="border border-dashed border-[#cabaa2] bg-[#fffaf1] p-5">
            <p className="text-sm font-semibold" style={{ color: accent }}>
              {albums.length} linked album{albums.length === 1 ? "" : "s"}
            </p>
            <p className="mt-2 text-sm leading-6 text-[#6c6256]">
              {config.stickyNote || "Small notes, pictures, and little details from the day."}
            </p>
          </div>
          {config.captionOne ? (
            <div className="bg-white p-5 text-sm font-semibold text-[#38423c] shadow-sm md:rotate-[1deg]">
              {config.captionOne}
            </div>
          ) : null}
          {config.closingNote ? (
            <div className="bg-white p-5 text-sm leading-6 text-[#5d655f] shadow-sm md:rotate-[-1deg]">
              {config.closingNote}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function MinimalGalleryTemplate({ occasion, config, accent, albums }: TemplateProps) {
  return (
    <section className="mx-auto max-w-6xl px-5 py-12">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
            {config.galleryLabel || "Minimal Gallery"}
          </p>
          <h2 className="mt-3 text-4xl font-semibold text-[#17221c]">
            {occasion.title}
          </h2>
        </div>
        <MetaLine occasion={occasion} config={config} />
      </div>
      <div className="grid auto-rows-[180px] gap-4 md:grid-cols-4">
        <HeroImage occasion={occasion} className="md:col-span-2 md:row-span-2" />
        {albums.slice(0, 4).map((album) => (
          <Link key={album.id} href={`/memories/albums/${album.slug}`} className="group bg-[#e7ddcc]">
            {album.cover_photo_url ? (
              <img src={album.cover_photo_url} alt="" className="h-full w-full object-cover transition group-hover:scale-[1.02]" />
            ) : null}
          </Link>
        ))}
      </div>
      <div className="mt-8 max-w-3xl">
        {config.galleryIntro ? (
          <p className="text-xl leading-8 text-[#38423c]">{config.galleryIntro}</p>
        ) : null}
        <Story occasion={occasion} />
        {config.gridCaption ? (
          <p className="mt-4 text-sm font-semibold" style={{ color: accent }}>
            {config.gridCaption}
          </p>
        ) : null}
      </div>
    </section>
  );
}

function CelebrationTemplate({ occasion, config, accent, subtitle, albums }: TemplateProps) {
  return (
    <section className="bg-[#fffaf1]">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <div className="grid gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:items-center">
          <article className="border-y-4 py-8" style={{ borderColor: accent }}>
            <p className="text-sm font-semibold uppercase tracking-[0.3em]" style={{ color: accent }}>
              {config.posterLine || "Celebration"}
            </p>
            <h2 className="mt-4 text-5xl font-semibold leading-tight text-[#17221c] sm:text-7xl">
              {occasion.title}
            </h2>
            <p className="mt-5 text-xl leading-8 text-[#5d655f]">{subtitle}</p>
            <MetaLine occasion={occasion} config={config} />
            <Actions albums={albums} accent={accent} />
          </article>
          <div className="grid gap-4 sm:grid-cols-[1fr_0.65fr]">
            <HeroImage occasion={occasion} className="min-h-[440px]" />
            <div className="grid gap-4">
              <div className="bg-white p-5 shadow-sm">
                <p className="text-sm font-semibold" style={{ color: accent }}>
                  Memory note
                </p>
                <p className="mt-3 text-sm leading-6 text-[#5d655f]">
                  {config.memoryNote || quoteLabel(config) || occasion.description}
                </p>
              </div>
              <div className="bg-[#23362c] p-5 text-white shadow-sm">
                <p className="text-3xl font-semibold">{config.bigWord || "Joy"}</p>
                <p className="mt-2 text-sm leading-6 text-white/80">
                  Preserved with photos, captions, and albums.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function TravelJournalTemplate({ occasion, config, accent }: TemplateProps) {
  return (
    <section className="mx-auto max-w-6xl px-5 py-12">
      <div className="grid gap-8 lg:grid-cols-[320px_1fr]">
        <aside className="bg-white p-6 shadow-sm lg:sticky lg:top-8 lg:self-start">
          <p className="text-sm font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
            Travel Journal
          </p>
          <h2 className="mt-4 text-3xl font-semibold text-[#17221c]">{occasion.title}</h2>
          <div className="mt-6 grid gap-3 text-sm text-[#5d655f]">
            <p>
              <span className="font-semibold text-[#243029]">Date:</span>{" "}
              {formattedDate(occasion.event_date)}
            </p>
            <p>
              <span className="font-semibold text-[#243029]">Place:</span>{" "}
              {config.place || placeLabel(config) || "Location to be added"}
            </p>
            {config.route ? (
              <p>
                <span className="font-semibold text-[#243029]">Route:</span>{" "}
                {config.route}
              </p>
            ) : null}
            {config.weatherMood ? (
              <p>
                <span className="font-semibold text-[#243029]">Mood:</span>{" "}
                {config.weatherMood}
              </p>
            ) : null}
          </div>
        </aside>
        <article>
          <HeroImage occasion={occasion} className="min-h-[480px]" />
          <div className="mt-8 grid gap-6 md:grid-cols-[1fr_260px]">
            <Story occasion={occasion} />
            <div className="border-l-4 bg-white p-5 text-sm leading-6 text-[#5d655f] shadow-sm" style={{ borderColor: accent }}>
              {config.travelNote || quoteLabel(config) || "A place, a date, and the photographs that made the trip worth keeping."}
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

function MilestoneLetterTemplate({ occasion, config, accent }: TemplateProps) {
  return (
    <section className="mx-auto max-w-4xl px-5 py-14">
      <article className="bg-[#fffdf8] px-6 py-10 shadow-sm sm:px-14">
        <p className="text-sm font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
          {config.letterTo || "A letter for later"}
        </p>
        <h2 className="mt-6 text-4xl font-semibold leading-tight text-[#17221c]">
          {occasion.title}
        </h2>
        <p className="mt-4 text-sm text-[#6c6256]">
          {formattedDate(occasion.event_date)}
          {placeLabel(config) ? ` - ${placeLabel(config)}` : ""}
        </p>
        {config.openingLine || quoteLabel(config) ? (
          <p className="mt-8 text-2xl leading-9 text-[#38423c]">
            &quot;{config.openingLine || quoteLabel(config)}&quot;
          </p>
        ) : null}
        <Story occasion={occasion} />
        {config.promise ? (
          <p className="mt-8 text-lg leading-8 text-[#38423c]">{config.promise}</p>
        ) : null}
        {config.signature ? (
          <p className="mt-8 text-sm font-semibold uppercase tracking-[0.18em]" style={{ color: accent }}>
            {config.signature}
          </p>
        ) : null}
        {config.closingNote ? (
          <p className="mt-10 border-t border-[#d5c7b3] pt-6 text-base leading-7 text-[#5d655f]">
            {config.closingNote}
          </p>
        ) : null}
      </article>
    </section>
  );
}

function HeroImage({
  occasion,
  className,
}: {
  occasion: OccasionTemplateRenderProps["occasion"];
  className: string;
}) {
  return (
    <div className={`bg-[#e7ddcc] ${className}`}>
      {occasion.cover_image_url ? (
        <img src={occasion.cover_image_url} alt="" className="h-full w-full object-cover" />
      ) : null}
    </div>
  );
}

function Kicker({
  occasion,
  accent,
}: {
  occasion: OccasionTemplateRenderProps["occasion"];
  accent: string;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <span className="border bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em]" style={{ borderColor: accent, color: accent }}>
        Dedicated Page
      </span>
      <span className="border border-[#d5c7b3] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#23362c]">
        {occasion.category}
      </span>
    </div>
  );
}

function MetaLine({
  occasion,
  config,
  centered,
}: {
  occasion: OccasionTemplateRenderProps["occasion"];
  config: OccasionTemplateRenderProps["config"];
  centered?: boolean;
}) {
  return (
    <p className={`mt-4 text-sm text-[#6c6256] ${centered ? "text-center" : ""}`}>
      {formattedDate(occasion.event_date)}
      {placeLabel(config) ? ` - ${placeLabel(config)}` : ""}
    </p>
  );
}

function Story({
  occasion,
  centered,
}: {
  occasion: OccasionTemplateRenderProps["occasion"];
  centered?: boolean;
}) {
  if (!occasion.description) return null;

  return (
    <p className={`mt-6 text-base leading-7 text-[#5d655f] ${centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}`}>
      {occasion.description}
    </p>
  );
}

function Actions({
  albums,
  accent,
}: {
  albums: OccasionTemplateRenderProps["albums"];
  accent: string;
}) {
  return (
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
          className="px-5 py-3 text-sm font-semibold text-white"
          style={{ backgroundColor: accent }}
        >
          Open Photo Album
        </Link>
      ) : null}
    </div>
  );
}

function AlbumSection({
  albums,
  title,
  accent,
}: {
  albums: OccasionTemplateRenderProps["albums"];
  title: string;
  accent: string;
}) {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-12">
      <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
            Photo albums
          </p>
          <h3 className="mt-2 text-3xl font-semibold">{title}</h3>
        </div>
        <Link href="/memories/albums" className="text-sm font-semibold" style={{ color: accent }}>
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
                <p className="text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: accent }}>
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
  );
}

function RedDotJourneyInfo({
  occasion,
}: {
  occasion: OccasionTemplateRenderProps["occasion"];
}) {
  return (
    <section className="mx-auto max-w-4xl px-5 py-14">
      <div className="rounded-lg border border-[#d5c7b3] bg-[#fffdf8] p-8 text-center shadow-sm">
        <h2 className="text-3xl font-semibold text-[#17221c]">
          {occasion.title}
        </h2>
        <p className="mt-4 text-lg text-[#6c6256]">
          {occasion.description}
        </p>
        <p className="mt-6 text-sm text-[#8f4c3a]">
          ✨ This occasion has a dedicated interactive experience
        </p>
        {occasion.dedicated_page_url ? (
          <Link
            href={occasion.dedicated_page_url}
            className="mt-6 inline-block rounded-full bg-[#8f4c3a] px-6 py-3 text-white font-semibold hover:bg-[#6f3b2a] transition"
          >
            View Full Experience
          </Link>
        ) : null}
      </div>
    </section>
  );
}
