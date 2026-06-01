import { createClient } from "@supabase/supabase-js";
import {
  defaultTemplateKey,
  normalizeTemplateConfig,
  type OccasionTemplateConfig,
  type OccasionTemplateKey,
} from "./occasion-templates";

export { normalizeTemplateConfig };

export type Occasion = {
  id: string;
  title: string;
  slug: string;
  category: string;
  event_date: string | null;
  description: string | null;
  cover_image_url: string | null;
  dedicated_page_url: string | null;
  is_custom_page: boolean;
  template_key?: OccasionTemplateKey | string | null;
  template_config?: OccasionTemplateConfig | null;
  visibility?: "draft" | "public" | "hidden";
  created_at?: string;
};

export type Album = {
  id: string;
  occasion_id: string | null;
  title: string;
  slug: string;
  category: string | null;
  event_date: string | null;
  description: string | null;
  cover_photo_url: string | null;
  visibility?: "draft" | "public" | "hidden";
  contribution_enabled?: boolean;
  created_at?: string;
};

export type AlbumPhoto = {
  id: string;
  album_id: string;
  image_url: string;
  caption: string | null;
  uploaded_by: string | null;
  display_order: number | null;
  status?: "pending" | "approved" | "rejected";
  source?: "admin" | "guest";
  submitted_at?: string;
  approved_at?: string | null;
  created_at?: string;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  created_at?: string;
};

export type AlbumPhotoStats = Record<
  string,
  {
    total: number;
    approved: number;
    pending: number;
    guest: number;
  }
>;

export type MemoryDashboardStats = {
  publicAlbums: number;
  draftAlbums: number;
  hiddenAlbums: number;
  publicOccasions: number;
  draftOccasions: number;
  pendingPhotos: number;
  approvedPhotos: number;
  totalPhotos: number;
};

export const featuredOccasion: Occasion = {
  id: "red-dot-baby-shower",
  title: "Red Dot Baby Shower",
  slug: "red-dot-baby-shower",
  category: "Baby Shower",
  event_date: "2026-05-17",
  description:
    "A dedicated experience for the first celebration around Red Dot, preserved exactly as it was created.",
  cover_image_url: "/scans/tiny-red-dot.png",
  dedicated_page_url: "/red-dot-baby-shower",
  is_custom_page: true,
  template_key: "red-dot-journey",
  template_config: {
    heroTitle: "Before you meet our child, enter the journey.",
    heroSubtitle: "A cinematic memory experience by Shilpi & Keshav. The story of a life that began as a tiny red dot.",
    journeyLabel: "THE JOURNEY OF RED DOT",
    journeyTitle: "Nine Months Inside Love",
    journeyIntro: "These scans were once medical reports. Today, they are the first chapters of Red Dot's story.",
    milestonesJson: JSON.stringify([
      {
        title: "The Red Dot Appears",
        subtitle: "The first time Shilpi saw the red dot.",
        description: "A doctor pointed at a tiny red dot on a screen and suddenly, the future became real.",
        image: "/scans/tiny-red-dot.png",
      },
      {
        title: "Heartbeat that Shifted Something in Me",
        subtitle: "151 beats per minute.",
        description: "We didn't understand the sound. But somehow, it mattered.",
        image: "/scans/heartbeat-shifted-something.png",
      },
      {
        title: "The Level 2 Scan",
        subtitle: "The first meeting.",
        description: "This was the day Red Dot stopped feeling abstract and became someone we were waiting to meet.",
        image: "/scans/level-2-scan.jpeg",
      },
      {
        title: "The Worry",
        subtitle: "The Doppler days.",
        description: "For a brief moment, we were concerned. We were stupid. The heartbeat stayed strong and growth remained healthy.",
        image: "/scans/doppler-days.png",
      },
      {
        title: "Mom Wrote a Letter to Red Dot",
        subtitle: "When the baby became her strength.",
        description: "I read the letter and it inspired me to create this experience and share with you all. Hope the love that surrounded the baby even before birth continues to grow.",
        image: "/scans/letters.png",
      },
    ]),
    leaveWishLabel: "A MESSAGE FOR RED DOT",
    leaveWishTitle: "Leave a Wish",
    memoryWallTitle: "Wishes for Red Dot",
    footerTitle: "From Red Dot to Forever",
    footerText: "Thank you for being part of this journey. Your presence is now part of Red Dot's story.",
    creators: "Shilpi & Keshav",
    accentColor: "#dc2626",
  },
  visibility: "public",
};

export const requiredMemoryTables = [
  "occasions",
  "albums",
  "photos",
] as const;

export const defaultCategories: Category[] = [
  { id: "baby-shower", name: "Baby Shower", slug: "baby-shower" },
  { id: "birthday", name: "Birthday", slug: "birthday" },
  { id: "ceremony", name: "Ceremony", slug: "ceremony" },
  { id: "travel", name: "Travel", slug: "travel" },
  { id: "family-gathering", name: "Family Gathering", slug: "family-gathering" },
  { id: "festival", name: "Festival", slug: "festival" },
  { id: "everyday-moments", name: "Everyday Moments", slug: "everyday-moments" },
];

export function getSupabaseAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error(
      "Missing Supabase server config. Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
    );
  }

  return createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: { persistSession: false },
  });
}

export function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export function normalizeDedicatedPageUrl(value: string) {
  const normalized = value.trim().replace(/^https?:\/\/[^/]+/i, "");
  if (!normalized) return "";

  const withoutHash = normalized.split("#")[0];
  const withoutQuery = withoutHash.split("?")[0];
  const withLeadingSlash = withoutQuery.startsWith("/")
    ? withoutQuery
    : `/${withoutQuery}`;

  return withLeadingSlash.replace(/\/{2,}/g, "/").replace(/\/+$/g, "") || "/";
}

export function getPublicStorageUrl(bucket: string, path: string) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (!supabaseUrl) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL.");
  }

  return `${supabaseUrl}/storage/v1/object/public/${bucket}/${path}`;
}

function pickRandom<T>(items: T[]) {
  if (items.length === 0) return null;
  return items[Math.floor(Math.random() * items.length)];
}

function normalizeOccasionRecord(occasion: Occasion): Occasion {
  const dedicatedPageUrl = occasion.dedicated_page_url
    ? normalizeDedicatedPageUrl(occasion.dedicated_page_url)
    : null;

  if (
    occasion.slug === featuredOccasion.slug &&
    (!dedicatedPageUrl || dedicatedPageUrl === "/")
  ) {
    return {
      ...occasion,
      dedicated_page_url: featuredOccasion.dedicated_page_url,
      is_custom_page: true,
      template_key: occasion.template_key || featuredOccasion.template_key,
      template_config: normalizeTemplateConfig(
        occasion.template_config || featuredOccasion.template_config
      ),
    };
  }

  return {
    ...occasion,
    dedicated_page_url: dedicatedPageUrl,
    is_custom_page: Boolean(dedicatedPageUrl),
    template_key: occasion.template_key || defaultTemplateKey,
    template_config: normalizeTemplateConfig(occasion.template_config),
  };
}

async function getApprovedPhotoUrlsByAlbum() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("photos")
      .select("album_id,image_url,status")
      .eq("status", "approved");

    if (error) return {};

    return (data as Pick<AlbumPhoto, "album_id" | "image_url" | "status">[]).reduce(
      (groups, photo) => {
        groups[photo.album_id] = groups[photo.album_id] || [];
        groups[photo.album_id].push(photo.image_url);
        return groups;
      },
      {} as Record<string, string[]>
    );
  } catch {
    return {};
  }
}

async function addAlbumCoverFallbacks(albums: Album[]) {
  const photosByAlbum = await getApprovedPhotoUrlsByAlbum();

  return albums.map((album) => {
    if (album.cover_photo_url) return album;

    const fallbackPhoto = pickRandom(photosByAlbum[album.id] || []);
    return fallbackPhoto ? { ...album, cover_photo_url: fallbackPhoto } : album;
  });
}

async function addOccasionCoverFallbacks(occasions: Occasion[]) {
  try {
    const supabase = getSupabaseAdmin();
    const { data: albums, error } = await supabase
      .from("albums")
      .select("id,occasion_id,cover_photo_url,visibility")
      .neq("visibility", "draft");

    if (error) return occasions;

    const photosByAlbum = await getApprovedPhotoUrlsByAlbum();
    const albumsByOccasion = (albums as Pick<
      Album,
      "id" | "occasion_id" | "cover_photo_url" | "visibility"
    >[]).reduce((groups, album) => {
      if (!album.occasion_id) return groups;
      const albumPreview = album.cover_photo_url || pickRandom(photosByAlbum[album.id] || []);
      if (!albumPreview) return groups;
      groups[album.occasion_id] = groups[album.occasion_id] || [];
      groups[album.occasion_id].push(albumPreview);
      return groups;
    }, {} as Record<string, string[]>);

    return occasions.map((occasion) => {
      if (occasion.cover_image_url) return occasion;

      const fallbackPhoto = pickRandom(albumsByOccasion[occasion.id] || []);
      return fallbackPhoto ? { ...occasion, cover_image_url: fallbackPhoto } : occasion;
    });
  } catch {
    return occasions;
  }
}

export async function listOccasions(options: { includeDrafts?: boolean } = {}): Promise<Occasion[]> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("occasions")
      .select("*")
      .order("event_date", { ascending: false, nullsFirst: false });

    if (error) return [featuredOccasion];

    const occasions = (data as Occasion[])
      .map(normalizeOccasionRecord)
      .filter(
        (occasion) => options.includeDrafts || occasion.visibility === "public"
      );
    const hasFeatured = occasions.some(
      (occasion) => occasion.slug === featuredOccasion.slug
    );

    const visibleOccasions = hasFeatured ? occasions : [featuredOccasion, ...occasions];
    return addOccasionCoverFallbacks(visibleOccasions);
  } catch {
    return [featuredOccasion];
  }
}

export async function getOccasionByDedicatedPath(
  path: string,
  options: { includeDrafts?: boolean } = {}
) {
  const dedicatedPath = normalizeDedicatedPageUrl(path);
  if (!dedicatedPath || dedicatedPath === "/") return null;

  if (dedicatedPath === featuredOccasion.dedicated_page_url) {
    return featuredOccasion;
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("occasions")
      .select("*")
      .eq("dedicated_page_url", dedicatedPath)
      .single();

    if (error || !data) return null;

    const occasion = normalizeOccasionRecord(data as Occasion);
    if (!options.includeDrafts && occasion.visibility !== "public") return null;

    const [occasionWithCover] = await addOccasionCoverFallbacks([occasion]);
    return occasionWithCover || occasion;
  } catch {
    return null;
  }
}

export async function listAlbums(options: { includeDrafts?: boolean } = {}): Promise<Album[]> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("albums")
      .select("*")
      .order("event_date", { ascending: false, nullsFirst: false });

    if (error) return [];
    const albums = (data as Album[]).filter(
      (album) => options.includeDrafts || album.visibility === "public"
    );
    return addAlbumCoverFallbacks(albums);
  } catch {
    return [];
  }
}

export async function listCategories(): Promise<Category[]> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("name", { ascending: true });

    if (error) return defaultCategories;
    return data && data.length > 0 ? (data as Category[]) : defaultCategories;
  } catch {
    return defaultCategories;
  }
}

export async function getAlbumWithPhotos(
  slug: string,
  options: { includeDrafts?: boolean; includePending?: boolean } = {}
) {
  try {
    const supabase = getSupabaseAdmin();
    const { data: album, error: albumError } = await supabase
      .from("albums")
      .select("*")
      .eq("slug", slug)
      .single();

    if (albumError || !album) return null;
    const typedAlbum = album as Album;

    if (!options.includeDrafts && typedAlbum.visibility === "draft") {
      return null;
    }

    let photoQuery = supabase
      .from("photos")
      .select("*")
      .eq("album_id", album.id)
      .order("display_order", { ascending: true, nullsFirst: false })
      .order("created_at", { ascending: true });

    if (!options.includePending) {
      photoQuery = photoQuery.eq("status", "approved");
    }

    const { data: photos, error: photoError } = await photoQuery;

    if (photoError) {
      return { album: typedAlbum, photos: [] as AlbumPhoto[] };
    }

    const typedPhotos = photos as AlbumPhoto[];
    const albumWithFallbackCover =
      typedAlbum.cover_photo_url || typedPhotos.length === 0
        ? typedAlbum
        : {
            ...typedAlbum,
            cover_photo_url:
              pickRandom(typedPhotos.map((photo) => photo.image_url)) ||
              typedAlbum.cover_photo_url,
          };

    return { album: albumWithFallbackCover, photos: typedPhotos };
  } catch {
    return null;
  }
}

export async function listPendingPhotos(): Promise<AlbumPhoto[]> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("photos")
      .select("*")
      .eq("status", "pending")
      .order("submitted_at", { ascending: true });

    if (error) return [];
    return data as AlbumPhoto[];
  } catch {
    return [];
  }
}

export async function getAlbumPhotoStats(): Promise<AlbumPhotoStats> {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("photos")
      .select("album_id,status,source");

    if (error) return {};

    return (data as Pick<AlbumPhoto, "album_id" | "status" | "source">[]).reduce(
      (stats, photo) => {
        stats[photo.album_id] = stats[photo.album_id] || {
          total: 0,
          approved: 0,
          pending: 0,
          guest: 0,
        };
        stats[photo.album_id].total += 1;
        if (photo.status === "approved") stats[photo.album_id].approved += 1;
        if (photo.status === "pending") stats[photo.album_id].pending += 1;
        if (photo.source === "guest") stats[photo.album_id].guest += 1;
        return stats;
      },
      {} as AlbumPhotoStats
    );
  } catch {
    return {};
  }
}

export async function getMemoryDashboardStats(
  albums: Album[],
  occasions: Occasion[]
): Promise<MemoryDashboardStats> {
  const photoStats = await getAlbumPhotoStats();
  const photoTotals = Object.values(photoStats).reduce(
    (totals, album) => ({
      totalPhotos: totals.totalPhotos + album.total,
      approvedPhotos: totals.approvedPhotos + album.approved,
      pendingPhotos: totals.pendingPhotos + album.pending,
    }),
    { totalPhotos: 0, approvedPhotos: 0, pendingPhotos: 0 }
  );

  return {
    publicAlbums: albums.filter((album) => album.visibility === "public").length,
    draftAlbums: albums.filter((album) => (album.visibility || "draft") === "draft").length,
    hiddenAlbums: albums.filter((album) => album.visibility === "hidden").length,
    publicOccasions: occasions.filter(
      (occasion) => occasion.visibility === "public"
    ).length,
    draftOccasions: occasions.filter(
      (occasion) => (occasion.visibility || "draft") === "draft"
    ).length,
    ...photoTotals,
  };
}
