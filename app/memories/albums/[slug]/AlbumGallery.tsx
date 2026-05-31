"use client";

import { useEffect, useState } from "react";
import type { AlbumPhoto } from "@/lib/memories";

export function AlbumGallery({
  photos,
  albumTitle,
}: {
  photos: AlbumPhoto[];
  albumTitle: string;
}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const activePhoto = activeIndex === null ? null : photos[activeIndex];

  useEffect(() => {
    if (activeIndex === null) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setActiveIndex(null);
      if (event.key === "ArrowRight") {
        setActiveIndex((index) =>
          index === null ? index : (index + 1) % photos.length
        );
      }
      if (event.key === "ArrowLeft") {
        setActiveIndex((index) =>
          index === null ? index : (index - 1 + photos.length) % photos.length
        );
      }
    }

    window.addEventListener("keydown", onKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = "";
    };
  }, [activeIndex, photos.length]);

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {photos.map((photo, index) => (
          <figure key={photo.id} className="overflow-hidden bg-white shadow-sm">
            <button
              type="button"
              onClick={() => setActiveIndex(index)}
              className="block aspect-[4/3] w-full bg-[#e7ddcc] text-left"
            >
              <img
                src={photo.image_url}
                alt={photo.caption || albumTitle}
                className="h-full w-full object-cover transition hover:scale-[1.02]"
              />
            </button>
            <figcaption className="p-4">
              <p className="text-sm leading-6 text-[#4f5a53]">
                {photo.caption || "No caption yet."}
              </p>
              {photo.uploaded_by ? (
                <p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#8f4c3a]">
                  {photo.uploaded_by}
                </p>
              ) : null}
            </figcaption>
          </figure>
        ))}
      </div>

      {activePhoto ? (
        <div
          className="fixed inset-0 z-50 grid bg-black/85 p-4 text-white"
          role="dialog"
          aria-modal="true"
        >
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold">
                {activeIndex! + 1} / {photos.length}
              </p>
              <button
                type="button"
                onClick={() => setActiveIndex(null)}
                className="border border-white/40 px-4 py-2 text-sm font-semibold hover:bg-white hover:text-black"
              >
                Close
              </button>
            </div>
            <div className="grid min-h-0 flex-1 place-items-center">
              <img
                src={activePhoto.image_url}
                alt={activePhoto.caption || albumTitle}
                className="max-h-[72vh] max-w-full object-contain"
              />
            </div>
            <div className="grid gap-3 bg-black/40 p-4 sm:grid-cols-[auto_1fr_auto] sm:items-center">
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((activeIndex! - 1 + photos.length) % photos.length)
                }
                className="border border-white/40 px-4 py-2 text-sm font-semibold hover:bg-white hover:text-black"
              >
                Previous
              </button>
              <div>
                <p className="text-sm leading-6">
                  {activePhoto.caption || "No caption yet."}
                </p>
                {activePhoto.uploaded_by ? (
                  <p className="mt-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
                    {activePhoto.uploaded_by}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => setActiveIndex((activeIndex! + 1) % photos.length)}
                className="border border-white/40 px-4 py-2 text-sm font-semibold hover:bg-white hover:text-black"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
