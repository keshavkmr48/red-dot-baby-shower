"use client";

import { motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { featuredOccasion, normalizeTemplateConfig } from "@/lib/memories";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const supabase = createClient(supabaseUrl, supabaseAnonKey);

type MemoryType = "text" | "image" | "video" | "voice" | "pdf";

interface Memory {
  id: number;
  type: MemoryType;
  name: string;
  content: string;
  preview: string;
  created_at?: string;
}

interface Milestone {
  title: string;
  subtitle: string;
  description: string;
  image: string;
}

const BUCKETS: Record<Exclude<MemoryType, "text">, string> = {
  image: "images",
  video: "videos",
  voice: "voices",
  pdf: "pdfs",
};

const MEMORY_TYPE_LABELS: Record<MemoryType, string> = {
  text: "Read Full Wish",
  image: "Image Wish",
  video: "Video Wish",
  voice: "Voice Wish",
  pdf: "PDF Wish",
};

const looksLikeFileName = (value: string) => /\.[a-z0-9]{2,5}$/i.test(value.trim());

// Default milestones (fallback)
const DEFAULT_MILESTONES: Milestone[] = [
  {
    title: "The Red Dot Appears",
    subtitle: "The first time Shilpi saw the red dot.",
    description:
      "A doctor pointed at a tiny red dot on a screen and suddenly, the future became real.",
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
    description:
      "This was the day Red Dot stopped feeling abstract and became someone we were waiting to meet.",
    image: "/scans/level-2-scan.jpeg",
  },
  {
    title: "The Worry",
    subtitle: "The Doppler days.",
    description:
      "For a brief moment, we were concerned. We were stupid. The heartbeat stayed strong and growth remained healthy.",
    image: "/scans/doppler-days.png",
  },
  {
    title: "Mom Wrote a Letter to Red Dot",
    subtitle: "When the baby became her strength.",
    description:
      "I read the letter and it inspired me to create this experience and share with you all. Hope the love that surrounded the baby even before birth continues to grow.",
    image: "/scans/letters.png",
  },
];

interface PageConfig {
  heroTitle: string;
  heroSubtitle: string;
  journeyLabel: string;
  journeyTitle: string;
  journeyIntro: string;
  milestones: Milestone[];
  leaveWishLabel: string;
  leaveWishTitle: string;
  memoryWallTitle: string;
  footerTitle: string;
  footerText: string;
  creators: string;
  accentColor: string;
}

function getPageConfig(): PageConfig {
  const config = normalizeTemplateConfig(featuredOccasion.template_config);
  
  let milestones = DEFAULT_MILESTONES;
  if (config.milestonesJson) {
    try {
      milestones = JSON.parse(config.milestonesJson);
    } catch (e) {
      console.warn("Failed to parse milestones JSON, using defaults", e);
    }
  }
  
  return {
    heroTitle: config.heroTitle || "Before you meet our child, enter the journey.",
    heroSubtitle: config.heroSubtitle || "The story of a life that began as a tiny red dot.",
    journeyLabel: config.journeyLabel || "THE JOURNEY OF RED DOT",
    journeyTitle: config.journeyTitle || "Nine Months Inside Love",
    journeyIntro: config.journeyIntro || "These scans were once medical reports. Today, they are the first chapters of Red Dot's story.",
    milestones,
    leaveWishLabel: config.leaveWishLabel || "A MESSAGE FOR RED DOT",
    leaveWishTitle: config.leaveWishTitle || "Leave a Wish",
    memoryWallTitle: config.memoryWallTitle || "Wishes for Red Dot",
    footerTitle: config.footerTitle || "From Red Dot to Forever",
    footerText: config.footerText || "Thank you for being part of this journey. Your presence is now part of Red Dot's story.",
    creators: config.creators || "Shilpi & Keshav",
    accentColor: config.accentColor || "#dc2626",
  };
}

export default function RedDotExperience() {
  const pageConfig = getPageConfig();
  const [guestName, setGuestName] = useState("");
  const [guestMessage, setGuestMessage] = useState("");
  const [memoryWall, setMemoryWall] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [featuredWishIndex, setFeaturedWishIndex] = useState(0);

  const imageRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLInputElement | null>(null);
  const voiceRef = useRef<HTMLInputElement | null>(null);
  const pdfRef = useRef<HTMLInputElement | null>(null);

  const [playingJourney, setPlayingJourney] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);
  const blessingBoardMemories = useMemo(
    () =>
      memoryWall.filter(
        (memory) =>
          (memory.type === "text" && memory.content.trim().length > 0) ||
          (memory.type !== "text" &&
            memory.preview.trim().length > 200 &&
            !looksLikeFileName(memory.preview))
      ),
    [memoryWall]
  );
  const featuredWish =
    blessingBoardMemories.length > 0
      ? blessingBoardMemories[featuredWishIndex % blessingBoardMemories.length]
      : null;
  const featuredWishText = featuredWish
    ? featuredWish.type === "text"
      ? featuredWish.content
      : featuredWish.preview
    : "";

  useEffect(() => {
    if (!playingJourney) return;
    const t = setInterval(() => {
      setCurrentSlide((s) => (s + 1) % pageConfig.milestones.length);
    }, 3500);
    return () => clearInterval(t);
  }, [playingJourney, pageConfig.milestones.length]);

  useEffect(() => {
    if (blessingBoardMemories.length < 2) return;
    const t = window.setInterval(() => {
      setFeaturedWishIndex((index) => (index + 1) % blessingBoardMemories.length);
    }, 6500);
    return () => window.clearInterval(t);
  }, [blessingBoardMemories.length]);

  const nextSlide = useCallback(
    () => setCurrentSlide((s) => (s + 1) % pageConfig.milestones.length),
    [pageConfig.milestones.length]
  );
  const prevSlide = useCallback(
    () => setCurrentSlide((s) => (s - 1 + pageConfig.milestones.length) % pageConfig.milestones.length),
    [pageConfig.milestones.length]
  );

  useEffect(() => {
    if (!playingJourney) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") nextSlide();
      if (e.key === "ArrowLeft") prevSlide();
      if (e.key === "Escape") setPlayingJourney(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [playingJourney, nextSlide, prevSlide]);

  const fetchMemories = useCallback(async () => {
    try {
      const response = await fetch("/api/memories");
      const result = await response.json();

      if (!response.ok || result.error) {
        throw new Error(result.error || "Could not load memories.");
      }

      setMemoryWall(result.data as Memory[]);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not load memories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const memoryLoadTimer = window.setTimeout(() => {
      fetchMemories();
    }, 0);

    const channel = supabase
      .channel("memory-wall")
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "memories",
        },
        (payload) => {
          setMemoryWall((prev) => [...prev, payload.new as Memory]);
        }
      )
      .subscribe();

    return () => {
      window.clearTimeout(memoryLoadTimer);
      supabase.removeChannel(channel);
    };
  }, [fetchMemories]);

  const addMemory = async (
    type: MemoryType,
    content: string,
    preview: string
  ) => {
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/memories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          name: guestName?.trim() || "Anonymous",
          content,
          preview,
        }),
      });

      const data = await response.json();
      if (!response.ok || data.error) {
        throw new Error(data.error || "Could not save memory.");
      }

      if (data.data && Array.isArray(data.data) && data.data[0]) {
        setMemoryWall((prev) => [...prev, data.data[0] as Memory]);
      }

      setSuccess("Memory successfully added to the wall.");
      return true;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Could not save memory.";
      setError(message);
      return false;
    }
  };

  const uploadMedia = async (
    file: File,
    type: Exclude<MemoryType, "text">
  ) => {
    try {
      setUploading(true);

      const extension = file.name.split(".").pop();
      const fileName = `${Date.now()}-${Math.random()}.${extension}`;
      const bucket = BUCKETS[type];

      const { error } = await supabase.storage
        .from(bucket)
        .upload(fileName, file, { contentType: file.type });
      if (error) throw error;

      const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
      const caption = guestMessage.trim();
      const saved = await addMemory(type, data.publicUrl, caption);

      if (saved) {
        setGuestName("");
        setGuestMessage("");
      }
    } catch (err) {
      console.error(err);
      setError("Upload failed. Please try again.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-black text-white">
      <section className="relative flex min-h-screen flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_12%,rgba(185,28,28,0.28),transparent_34%),linear-gradient(to_bottom,#050000,#160202_46%,#050000)]" />

        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-7 md:grid-cols-2 md:gap-12">
          <div className="text-center md:text-left">
            <div className="mx-auto mb-6 h-7 w-7 rounded-full bg-red-600 shadow-[0_0_52px_rgba(220,38,38,0.85)] animate-pulse md:mx-0 md:mb-10 md:h-8 md:w-8" />

            <p className="mb-4 text-[10px] uppercase tracking-[0.34em] text-red-200 sm:text-xs md:mb-6 md:tracking-[0.5em]">
              RED DOT
            </p>

            <h1 className="mx-auto mb-5 max-w-[11ch] text-[clamp(2.55rem,13vw,4.25rem)] font-serif leading-[0.98] sm:max-w-none md:mx-0 md:mb-8 md:text-7xl">
              {pageConfig.heroTitle}
            </h1>

            <p className="mx-auto mb-7 max-w-sm text-base leading-relaxed text-zinc-300 md:mx-0 md:mb-12 md:max-w-xl md:text-xl">
              {pageConfig.heroSubtitle}
            </p>

            <a
              href="#journey"
              onClick={(e) => {
                e.preventDefault();
                const el = document.getElementById("journey");
                el?.scrollIntoView({ behavior: "smooth" });
                setCurrentSlide(0);
                setPlayingJourney(true);
              }}
              className="inline-flex w-full items-center justify-center rounded-full bg-red-700 px-7 py-3.5 text-base shadow-2xl transition-all duration-300 hover:bg-red-600 sm:w-auto sm:px-8 sm:py-4 sm:text-lg"
            >
              Begin Journey
            </a>
          </div>

          <div
            id="leave-memory"
            data-section="leave-memory"
            className="rounded-2xl border border-red-900/35 bg-white/[0.055] p-4 shadow-2xl shadow-black/30 backdrop-blur-xl sm:p-6 md:rounded-3xl md:p-8"
          >
            <div className="mb-5 flex flex-col gap-4 sm:mb-6 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="mb-3 text-[10px] uppercase tracking-[0.28em] text-red-300 sm:text-xs sm:tracking-[0.4em] md:mb-4">
                  {pageConfig.leaveWishLabel}
                </p>
                <h2 className="text-3xl font-serif leading-tight md:text-4xl">
                  {pageConfig.leaveWishTitle}
                </h2>
              </div>
              <a
                href="#memory-wall"
                onClick={(e) => {
                  e.preventDefault();
                  const el = document.getElementById("memory-wall");
                  el?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex items-center justify-center rounded-full bg-red-900/45 px-4 py-2 text-[11px] uppercase tracking-wider text-red-200 transition-all hover:bg-red-900/60 sm:ml-4 sm:whitespace-nowrap"
              >
                See Wishes from Others
              </a>
            </div>

            <div className="space-y-3.5 sm:space-y-4">
              {error ? (
                <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-100 sm:rounded-2xl">
                  {error}
                </div>
              ) : null}

              {success ? (
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-100 sm:rounded-2xl">
                  {success}
                </div>
              ) : null}

              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Your name"
                className="w-full rounded-xl border border-red-900/40 bg-black/45 px-4 py-3 text-base outline-none transition focus:border-red-500 sm:rounded-2xl sm:px-5 sm:text-sm"
              />

              <textarea
                rows={4}
                value={guestMessage}
                onChange={(e) => setGuestMessage(e.target.value)}
                placeholder="Write a wish, or add a caption before uploading..."
                className="w-full resize-none rounded-xl border border-red-900/40 bg-black/45 px-4 py-3 text-base outline-none transition focus:border-red-500 sm:rounded-2xl sm:px-5 sm:text-sm"
              />

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => imageRef.current?.click()}
                  disabled={uploading}
                  className="min-h-20 rounded-xl border border-red-900/40 bg-black/45 px-3 py-3 text-left transition hover:border-red-500 hover:bg-red-950/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="block text-sm font-medium text-zinc-100">
                    Image
                  </span>
                  <span className="mt-1 block text-[11px] leading-snug text-zinc-400">
                    You can share a selfie, a drawing, or a Image note.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => videoRef.current?.click()}
                  disabled={uploading}
                  className="min-h-20 rounded-xl border border-red-900/40 bg-black/45 px-3 py-3 text-left transition hover:border-red-500 hover:bg-red-950/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="block text-sm font-medium text-zinc-100">
                    Video
                  </span>
                  <span className="mt-1 block text-[11px] leading-snug text-zinc-400">
                    You can share a video message or a recorded film.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => voiceRef.current?.click()}
                  disabled={uploading}
                  className="min-h-20 rounded-xl border border-red-900/40 bg-black/45 px-3 py-3 text-left transition hover:border-red-500 hover:bg-red-950/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="block text-sm font-medium text-zinc-100">
                    Voice
                  </span>
                  <span className="mt-1 block text-[11px] leading-snug text-zinc-400">
                    You can share an audio message.
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => pdfRef.current?.click()}
                  disabled={uploading}
                  className="min-h-20 rounded-xl border border-red-900/40 bg-black/45 px-3 py-3 text-left transition hover:border-red-500 hover:bg-red-950/20 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span className="block text-sm font-medium text-zinc-100">
                    PDF
                  </span>
                  <span className="mt-1 block text-[11px] leading-snug text-zinc-400">
                    You can share a scanned handwritten note.
                  </span>
                </button>
              </div>

              <input
                type="file"
                accept="image/*"
                capture="environment"
                ref={imageRef}
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  await uploadMedia(file, "image");
                }}
              />

              <input
                type="file"
                accept="video/*"
                capture="environment"
                ref={videoRef}
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  await uploadMedia(file, "video");
                }}
              />

              <input
                type="file"
                accept="audio/*"
                capture
                ref={voiceRef}
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  await uploadMedia(file, "voice");
                }}
              />

              <input
                type="file"
                accept="application/pdf,.pdf"
                ref={pdfRef}
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  await uploadMedia(file, "pdf");
                }}
              />

              <button
                type="button"
                onClick={async () => {
                  if (!guestMessage.trim()) return;
                  setUploading(true);
                  const saved = await addMemory(
                    "text",
                    guestMessage,
                    guestMessage.slice(0, 80)
                  );
                  if (saved) {
                    setGuestName("");
                    setGuestMessage("");
                  }
                  setUploading(false);
                }}
                disabled={uploading}
                className="w-full rounded-xl bg-red-700 py-3.5 text-base font-medium transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploading ? "Uploading..." : "Send Your Wish"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section
        id="journey"
        className="relative bg-gradient-to-b from-black to-[#120303] px-4 py-20 sm:px-6 md:py-32"
      >
        <div className="mx-auto max-w-6xl">
          <div className="mb-14 text-center md:mb-24">
            <p className="mb-4 text-[10px] uppercase tracking-[0.28em] text-red-300 sm:text-xs sm:tracking-[0.4em] md:mb-6">
              {pageConfig.journeyLabel}
            </p>

            <h2 className="mb-5 text-4xl font-serif leading-tight md:mb-8 md:text-6xl">
              {pageConfig.journeyTitle}
            </h2>

            <p className="mx-auto max-w-3xl text-base leading-relaxed text-zinc-400 md:text-lg">
              {pageConfig.journeyIntro}
            </p>
          </div>

          <div className="space-y-20 md:space-y-32">
            {pageConfig.milestones.map((item, index) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 80 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: index * 0.08 }}
                viewport={{ once: true }}
                className={`grid items-center gap-7 md:grid-cols-2 md:gap-12 ${
                  index % 2 === 1 ? "md:[&>*:first-child]:order-2" : ""
                }`}
              >
                <div className="group relative">
                  <div className="absolute inset-0 rounded-2xl bg-red-700/20 opacity-60 blur-3xl transition duration-700 group-hover:opacity-100 md:rounded-3xl" />

                  <img
                    src={item.image}
                    alt={item.title}
                    className="relative max-h-[72vh] w-full rounded-2xl border border-red-900/40 object-contain shadow-2xl md:max-h-[650px] md:rounded-3xl"
                    style={{ backgroundColor: "#040404" }}
                  />
                </div>

                <div>
                  <p className="mb-3 text-[10px] uppercase tracking-[0.3em] text-red-300 sm:text-xs sm:tracking-[0.4em] md:mb-5">
                    CHAPTER {index + 1}
                  </p>

                  <h3 className="mb-3 text-3xl font-serif leading-tight md:mb-4 md:text-5xl">
                    {item.title}
                  </h3>

                  <p className="mb-4 text-lg italic text-red-200 md:mb-6 md:text-xl">
                    {item.subtitle}
                  </p>

                  <p className="text-base leading-relaxed text-zinc-300 md:mb-8 md:text-lg">
                    {item.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>

          {playingJourney && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/[0.92] px-3 py-3 sm:px-4 sm:py-4">
              <div className="relative mx-0 max-h-[calc(100vh-2rem)] w-full max-w-4xl overflow-auto md:mx-6 md:max-h-[calc(100vh-6rem)]">
                <motion.div
                  key={currentSlide}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.9 }}
                  className="max-h-[calc(100vh-6rem)] overflow-hidden rounded-2xl border border-red-900/30 bg-black/85 shadow-2xl md:max-h-none md:rounded-3xl"
                >
                  <div className="md:flex md:items-center">
                    <div className="flex w-full items-center justify-center bg-black p-3 md:w-1/2 md:p-6">
                      <img
                        src={pageConfig.milestones[currentSlide].image}
                        alt={pageConfig.milestones[currentSlide].title}
                        className="max-h-[34vh] w-full object-contain md:max-h-[60vh]"
                        style={{ backgroundColor: "#040404" }}
                      />
                    </div>

                    <div className="w-full p-4 md:w-1/2 md:p-6">
                      <p className="mb-3 text-[10px] uppercase tracking-[0.28em] text-red-300 md:text-xs md:tracking-[0.4em]">
                        CHAPTER {currentSlide + 1}
                      </p>

                      <h3 className="mb-3 text-2xl font-serif leading-tight md:text-4xl">
                        {pageConfig.milestones[currentSlide].title}
                      </h3>

                      <p className="mb-3 text-sm italic text-red-200 md:text-base">
                        {pageConfig.milestones[currentSlide].subtitle}
                      </p>

                      <p className="text-sm leading-relaxed text-zinc-300 md:text-base">
                        {pageConfig.milestones[currentSlide].description}
                      </p>
                    </div>
                  </div>
                </motion.div>

                <div className="mt-3 grid grid-cols-3 gap-2 px-1 sm:flex sm:flex-wrap sm:justify-end sm:gap-3 sm:px-4 md:px-0">
                  <button
                    onClick={() => prevSlide()}
                    className="rounded-full bg-white/10 px-4 py-2.5 text-sm text-white hover:bg-white/15 sm:min-w-[84px] sm:rounded-md sm:py-2"
                  >
                    Back
                  </button>

                  <button
                    onClick={() => setPlayingJourney(false)}
                    className="rounded-full bg-red-700 px-4 py-2.5 text-sm text-white hover:bg-red-600 sm:min-w-[84px] sm:rounded-md sm:py-2"
                  >
                    Close
                  </button>

                  <button
                    onClick={() => nextSlide()}
                    className="rounded-full bg-white/10 px-4 py-2.5 text-sm text-white hover:bg-white/15 sm:min-w-[84px] sm:rounded-md sm:py-2"
                  >
                    Next
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      <section
        id="memory-wall"
        className="bg-gradient-to-b from-[#120303] to-black px-4 py-20 sm:px-6 md:py-32"
      >
        <div className="mx-auto max-w-7xl">
          <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center">
              <h3 className="text-4xl font-serif leading-tight">
                {pageConfig.memoryWallTitle}
              </h3>
            </div>

            <div className="flex flex-col items-start gap-3 lg:items-end">
              <a
                href="#leave-memory"
                onClick={(e) => {
                  e.preventDefault();
                  const el = document.getElementById("leave-memory");
                  el?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex items-center justify-center rounded-full bg-red-900/45 px-4 py-2 text-[11px] uppercase tracking-wider text-red-200 transition-all hover:bg-red-900/60 sm:whitespace-nowrap"
              >
                Share Your Wishes
              </a>

              <div className="text-xs uppercase tracking-[0.26em] text-red-300 sm:text-sm sm:tracking-[0.3em]">
                {memoryWall.length} Wishes
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-6 rounded-2xl border border-red-500/20 bg-red-500/10 px-5 py-4 text-red-200">
              {error}
            </div>
          )}

          {loading ? (
            <div className="text-lg text-zinc-400">Loading memories...</div>
          ) : (
            <>
              {featuredWish && (
                <div className="mb-8 overflow-hidden rounded-3xl border border-red-900/35 bg-[radial-gradient(circle_at_20%_0%,rgba(220,38,38,0.18),transparent_34%),rgba(255,255,255,0.055)] shadow-2xl shadow-black/25 backdrop-blur-xl">
                  <motion.div
                    key={featuredWish.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.75, ease: "easeOut" }}
                    className="grid gap-5 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end"
                  >
                    <div>
                      <div className="mb-4 flex flex-wrap items-center gap-3">
                        <p className="text-[10px] uppercase tracking-[0.32em] text-red-300 sm:text-xs">
                          Blessing Board
                        </p>
                        <span className="h-px w-10 bg-red-400/40" />
                        <p className="text-[10px] uppercase tracking-[0.24em] text-red-100/70 sm:text-xs">
                          {featuredWishIndex % blessingBoardMemories.length + 1} of{" "}
                          {blessingBoardMemories.length}
                        </p>
                      </div>

                      <p className="mb-4 break-words text-sm uppercase tracking-[0.28em] text-red-100 sm:text-base">
                        {featuredWish.name}
                      </p>

                      <p className="max-h-[42vh] overflow-auto whitespace-pre-wrap break-words pr-1 text-xl leading-relaxed text-zinc-100 sm:text-2xl sm:leading-relaxed lg:max-h-72">
                        {featuredWishText}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 lg:justify-end">
                      {blessingBoardMemories.slice(0, 15).map((memory, index) => (
                        <button
                          key={memory.id}
                          type="button"
                          onClick={() => setFeaturedWishIndex(index)}
                          className={`h-2.5 rounded-full transition-all ${
                            index === featuredWishIndex % blessingBoardMemories.length
                              ? "w-8 bg-red-400"
                              : "w-2.5 bg-red-900/70 hover:bg-red-700"
                          }`}
                          aria-label={`Show wish ${index + 1}`}
                        />
                      ))}
                    </div>
                  </motion.div>
                </div>
              )}

              <div className="grid items-start gap-4 md:grid-cols-2 md:gap-6">
              {memoryWall.map((memory) => {
                const hasWrittenMessage =
                  memory.type !== "text" &&
                  memory.preview.trim().length > 0 &&
                  !looksLikeFileName(memory.preview);

                return (
                <details
                  key={memory.id}
                  className="group self-start overflow-hidden rounded-2xl border border-red-900/30 bg-white/[0.055] backdrop-blur-xl md:rounded-3xl"
                >
                  <summary className="cursor-pointer list-none p-4 transition hover:bg-white/5 sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="mb-3 break-words text-xs uppercase tracking-[0.24em] text-red-200 sm:text-sm sm:tracking-[0.3em]">
                          {memory.name}
                        </p>
                      </div>

                      <div className="shrink-0 rounded-full border border-red-900/40 px-2.5 py-1 text-[10px] uppercase tracking-wider text-red-200">
                        {MEMORY_TYPE_LABELS[memory.type]}
                      </div>
                    </div>
                  </summary>

                  <div className="border-t border-red-900/20 px-4 pb-4 pt-4 sm:px-6 sm:pb-6 sm:pt-6">
                    {memory.type === "text" && (
                      <p className="whitespace-pre-wrap break-words text-base leading-relaxed text-zinc-200 sm:text-lg">
                        {memory.content}
                      </p>
                    )}

                    {memory.type === "image" && (
                      <img
                        src={memory.content}
                        alt="Memory"
                        className="max-h-[70vh] w-full rounded-xl object-contain sm:max-h-[400px] sm:rounded-2xl"
                        style={{ backgroundColor: "#040404" }}
                      />
                    )}

                    {memory.type === "video" && (
                      <video
                        controls
                        className="w-full rounded-xl sm:rounded-2xl"
                        src={memory.content}
                      />
                    )}

                    {memory.type === "voice" && memory.content && (
                      <audio controls className="w-full" src={memory.content} />
                    )}

                    {memory.type === "pdf" && (
                      <div className="rounded-2xl border border-red-900/30 bg-black/35 p-4 sm:p-5">
                        <a
                          href={memory.content}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex w-full items-center justify-center rounded-full bg-red-700 px-5 py-3 text-sm font-medium text-white transition hover:bg-red-600 sm:w-auto"
                        >
                          Open PDF
                        </a>
                      </div>
                    )}

                    {hasWrittenMessage && (
                      <details className="mt-4 rounded-2xl border border-red-900/25 bg-black/25">
                        <summary className="cursor-pointer list-none p-4">
                          <span className="inline-flex w-full items-center justify-center rounded-full border border-red-900/40 px-4 py-2 text-[11px] uppercase tracking-wider text-red-200 transition hover:border-red-500 sm:w-auto">
                            See Text Message
                          </span>
                        </summary>

                        <div className="border-t border-red-900/20 px-4 pb-4 pt-4">
                          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-zinc-300 sm:text-base">
                            {memory.preview}
                          </p>
                        </div>
                      </details>
                    )}
                  </div>
                </details>
                );
              })}
              </div>
            </>
          )}
        </div>
      </section>

      <footer className="border-t border-red-950 bg-black px-4 py-16 text-center sm:px-6 md:py-20">
        <div className="mx-auto mb-6 h-5 w-5 rounded-full bg-red-600 animate-pulse md:mb-8" />

        <h3 className="mb-5 text-3xl font-serif leading-tight md:mb-6 md:text-5xl">
          {pageConfig.footerTitle}
        </h3>

        <p className="mx-auto mb-8 max-w-2xl text-base leading-relaxed text-zinc-400 md:mb-10 md:text-lg">
          {pageConfig.footerText}
        </p>

        <div className="text-[10px] uppercase tracking-[0.28em] text-zinc-600 sm:text-xs sm:tracking-[0.4em]">
          {pageConfig.creators} | EDD : 22nd June 2026
        </div>
      </footer>
    </div>
  );
}
