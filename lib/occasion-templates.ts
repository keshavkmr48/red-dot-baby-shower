import type { Album, Occasion } from "./memories";

export type OccasionTemplateKey =
  | "classic-story"
  | "photo-first"
  | "timeline"
  | "invitation"
  | "magazine-feature"
  | "family-scrapbook"
  | "minimal-gallery"
  | "celebration"
  | "travel-journal"
  | "milestone-letter"
  | "red-dot-journey";

export type OccasionTemplateConfig = {
  [key: string]: string | undefined;
};

export type OccasionTemplateField = {
  key: string;
  label: string;
  kind: "text" | "textarea" | "color" | "date";
  placeholder?: string;
  defaultValue?: string;
  required?: boolean;
};

export type OccasionTemplate = {
  key: OccasionTemplateKey;
  name: string;
  description: string;
  bestFor: string;
  accentColor: string;
  fields: OccasionTemplateField[];
};

export type OccasionTemplateRenderProps = {
  occasion: Occasion;
  albums: Album[];
  config: OccasionTemplateConfig;
};

export const occasionTemplates: OccasionTemplate[] = [
  {
    key: "classic-story",
    name: "Classic Story",
    description: "Balanced cover, story, date, and albums.",
    bestFor: "Any family occasion",
    accentColor: "#8f4c3a",
    fields: [
      { key: "eyebrow", label: "Article eyebrow", kind: "text", defaultValue: "Family archive" },
      { key: "intro", label: "Intro paragraph", kind: "textarea" },
      { key: "sidebarNote", label: "Sidebar note", kind: "textarea" },
      { key: "accentColor", label: "Accent color", kind: "color", defaultValue: "#8f4c3a" },
      { key: "sectionTitle", label: "Album section title", kind: "text", defaultValue: "Albums from this occasion" },
    ],
  },
  {
    key: "photo-first",
    name: "Photo First",
    description: "Large visual opening with concise event details.",
    bestFor: "Photo-heavy moments",
    accentColor: "#2f5d50",
    fields: [
      { key: "heroLabel", label: "Hero label", kind: "text", defaultValue: "Photo story" },
      { key: "heroCaption", label: "Hero caption", kind: "textarea" },
      { key: "pullQuote", label: "Pull quote", kind: "textarea" },
      { key: "accentColor", label: "Accent color", kind: "color", defaultValue: "#2f5d50" },
      { key: "sectionTitle", label: "Gallery section title", kind: "text", defaultValue: "Photo albums" },
    ],
  },
  {
    key: "timeline",
    name: "Timeline",
    description: "A chronological memory page with chapter-like sections.",
    bestFor: "Multi-part events",
    accentColor: "#6b4f8a",
    fields: [
      { key: "chapterOne", label: "Timeline chapter 1", kind: "text", defaultValue: "The beginning" },
      { key: "chapterOneText", label: "Chapter 1 text", kind: "textarea" },
      { key: "chapterTwo", label: "Timeline chapter 2", kind: "text", defaultValue: "The gathering" },
      { key: "chapterTwoText", label: "Chapter 2 text", kind: "textarea" },
      { key: "chapterThree", label: "Timeline chapter 3", kind: "text", defaultValue: "What we remember" },
      { key: "chapterThreeText", label: "Chapter 3 text", kind: "textarea" },
      { key: "accentColor", label: "Accent color", kind: "color", defaultValue: "#6b4f8a" },
    ],
  },
  {
    key: "invitation",
    name: "Invitation Style",
    description: "Formal, centered, and ceremonial.",
    bestFor: "Ceremonies and rituals",
    accentColor: "#9a6a2f",
    fields: [
      { key: "inviteLine", label: "Invitation line", kind: "text", defaultValue: "You are invited to remember" },
      { key: "hostLine", label: "Host/family line", kind: "text" },
      { key: "ceremonyNote", label: "Ceremony note", kind: "textarea" },
      { key: "dressCode", label: "Small footer note", kind: "text" },
      { key: "accentColor", label: "Accent color", kind: "color", defaultValue: "#9a6a2f" },
    ],
  },
  {
    key: "magazine-feature",
    name: "Magazine Feature",
    description: "Editorial layout with quote and feature image.",
    bestFor: "Big milestone stories",
    accentColor: "#344c77",
    fields: [
      { key: "magazineSection", label: "Magazine section", kind: "text", defaultValue: "Feature" },
      { key: "dek", label: "Article deck", kind: "textarea" },
      { key: "pullQuote", label: "Pull quote", kind: "textarea" },
      { key: "byline", label: "Byline", kind: "text", defaultValue: "Family archive" },
      { key: "accentColor", label: "Accent color", kind: "color", defaultValue: "#344c77" },
    ],
  },
  {
    key: "family-scrapbook",
    name: "Family Scrapbook",
    description: "Warm collage-inspired layout for casual memories.",
    bestFor: "Family gatherings",
    accentColor: "#b65a46",
    fields: [
      { key: "scrapbookLabel", label: "Scrapbook label", kind: "text", defaultValue: "Scrapbook" },
      { key: "stickyNote", label: "Sticky note", kind: "textarea" },
      { key: "captionOne", label: "Photo caption note", kind: "text" },
      { key: "closingNote", label: "Closing note", kind: "textarea" },
      { key: "accentColor", label: "Accent color", kind: "color", defaultValue: "#b65a46" },
    ],
  },
  {
    key: "minimal-gallery",
    name: "Minimal Gallery",
    description: "Quiet gallery-led page with minimal copy.",
    bestFor: "Albums with many photos",
    accentColor: "#3c4b42",
    fields: [
      { key: "galleryLabel", label: "Gallery label", kind: "text", defaultValue: "Minimal gallery" },
      { key: "galleryIntro", label: "Gallery intro", kind: "textarea" },
      { key: "gridCaption", label: "Grid caption", kind: "text" },
      { key: "accentColor", label: "Accent color", kind: "color", defaultValue: "#3c4b42" },
      { key: "sectionTitle", label: "Album section title", kind: "text", defaultValue: "More from this occasion" },
    ],
  },
  {
    key: "celebration",
    name: "Celebration",
    description: "Bright, festive page for joyful occasions.",
    bestFor: "Birthdays and festivals",
    accentColor: "#b3476b",
    fields: [
      { key: "posterLine", label: "Poster line", kind: "text", defaultValue: "Celebration" },
      { key: "bigWord", label: "Big side word", kind: "text", defaultValue: "Joy" },
      { key: "memoryNote", label: "Memory note", kind: "textarea" },
      { key: "accentColor", label: "Accent color", kind: "color", defaultValue: "#b3476b" },
      { key: "sectionTitle", label: "Album section title", kind: "text", defaultValue: "Celebration albums" },
    ],
  },
  {
    key: "travel-journal",
    name: "Travel Journal",
    description: "Place, date, notes, and album links.",
    bestFor: "Trips and outings",
    accentColor: "#316b7d",
    fields: [
      { key: "place", label: "Place", kind: "text", placeholder: "Bangalore" },
      { key: "route", label: "Route / area", kind: "text" },
      { key: "travelNote", label: "Travel note", kind: "textarea" },
      { key: "weatherMood", label: "Weather / mood", kind: "text" },
      { key: "accentColor", label: "Accent color", kind: "color", defaultValue: "#316b7d" },
    ],
  },
  {
    key: "milestone-letter",
    name: "Milestone Letter",
    description: "Letter-like page for emotional milestones.",
    bestFor: "Baby moments and personal notes",
    accentColor: "#87533f",
    fields: [
      { key: "letterTo", label: "Letter to", kind: "text", defaultValue: "Dear little one" },
      { key: "openingLine", label: "Opening line", kind: "textarea" },
      { key: "promise", label: "Promise / wish", kind: "textarea" },
      { key: "signature", label: "Signature", kind: "text", defaultValue: "With love" },
      { key: "accentColor", label: "Accent color", kind: "color", defaultValue: "#87533f" },
    ],
  },
  {
    key: "red-dot-journey",
    name: "Red Dot Journey",
    description: "Cinematic milestone journey with blessing board and memory wall.",
    bestFor: "Baby milestones and personal journeys",
    accentColor: "#dc2626",
    fields: [
      { key: "heroTitle", label: "Hero title", kind: "text", defaultValue: "Before you meet our child, enter the journey." },
      { key: "heroSubtitle", label: "Hero subtitle", kind: "text", defaultValue: "The story of a life that began as a tiny red dot." },
      { key: "journeyLabel", label: "Journey section label", kind: "text", defaultValue: "THE JOURNEY" },
      { key: "journeyTitle", label: "Journey title", kind: "text", defaultValue: "Nine Months Inside Love" },
      { key: "journeyIntro", label: "Journey intro text", kind: "textarea", defaultValue: "These scans were once medical reports. Today, they are the first chapters of the story." },
      { key: "milestonesJson", label: "Milestones (JSON array)", kind: "textarea", placeholder: '[{"title":"...","subtitle":"...","description":"...","image":"/path/to/image.png"}]' },
      { key: "leaveWishLabel", label: "Leave wish label", kind: "text", defaultValue: "A MESSAGE FOR RED DOT" },
      { key: "leaveWishTitle", label: "Leave wish title", kind: "text", defaultValue: "Leave a Wish" },
      { key: "memoryWallTitle", label: "Memory wall title", kind: "text", defaultValue: "Wishes for Red Dot" },
      { key: "footerTitle", label: "Footer title", kind: "text", defaultValue: "From Red Dot to Forever" },
      { key: "footerText", label: "Footer text", kind: "textarea", defaultValue: "Thank you for being part of this journey. Your presence is now part of the story." },
      { key: "creators", label: "Creators/Family names", kind: "text", defaultValue: "Shilpi & Keshav" },
      { key: "accentColor", label: "Accent color", kind: "color", defaultValue: "#dc2626" },
    ],
  },
];

export const defaultTemplateKey: OccasionTemplateKey = "classic-story";

export function getOccasionTemplate(key?: string | null) {
  return (
    occasionTemplates.find((template) => template.key === key) ||
    occasionTemplates[0]
  );
}

export function normalizeTemplateConfig(value: unknown): OccasionTemplateConfig {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};

  const source = value as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(source)
      .map(([key, item]) => [
        key,
        key.toLowerCase().includes("color") ? readColor(item) : readText(item),
      ])
      .filter(([, item]) => Boolean(item))
  );
}

export function buildTemplateConfig(value: Record<string, unknown>) {
  const config = normalizeTemplateConfig(value);

  return Object.fromEntries(
    Object.entries(config).filter(([, item]) => Boolean(item))
  ) as OccasionTemplateConfig;
}

function readText(value: unknown) {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  return text || undefined;
}

function readColor(value: unknown) {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  return /^#[0-9a-f]{6}$/i.test(text) ? text : undefined;
}
