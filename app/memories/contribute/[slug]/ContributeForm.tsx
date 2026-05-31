"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import Link from "next/link";

type PendingPhoto = {
  file: File;
  caption: string;
  previewUrl: string;
};

export function ContributeForm({
  albumId,
  albumSlug,
}: {
  albumId: string;
  albumSlug: string;
}) {
  const [pendingPhotos, setPendingPhotos] = useState<PendingPhoto[]>([]);
  const [status, setStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedCount, setSubmittedCount] = useState(0);

  function handleSelection(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    setPendingPhotos((current) => {
      current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
      return files.map((file) => ({
        file,
        caption: "",
        previewUrl: URL.createObjectURL(file),
      }));
    });
  }

  function updateCaption(index: number, caption: string) {
    setPendingPhotos((current) =>
      current.map((photo, photoIndex) =>
        photoIndex === index ? { ...photo, caption } : photo
      )
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSubmitting(true);
    setStatus("");

    const formData = new FormData(form);
    formData.set("album_id", albumId);
    formData.set("source", "guest");
    formData.delete("photos");
    pendingPhotos.forEach((photo) => formData.append("photos", photo.file));
    formData.set(
      "captions",
      JSON.stringify(pendingPhotos.map((photo) => photo.caption))
    );

    const response = await fetch("/api/photos", {
      method: "POST",
      body: formData,
    });
    const result = await response.json();

    if (!response.ok) {
      setStatus(result.error || "Could not submit photos.");
      setSubmitting(false);
      return;
    }

    form.reset();
    pendingPhotos.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
    setPendingPhotos([]);
    setSubmittedCount(result.data.length);
    setSubmitting(false);
  }

  if (submittedCount > 0) {
    return (
      <div className="mt-7 border border-[#d5c7b3] bg-[#fffaf1] p-6">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#8f4c3a]">
          Submitted
        </p>
        <h3 className="mt-3 text-2xl font-semibold text-[#243029]">
          Thank you. Your photos are waiting for approval.
        </h3>
        <p className="mt-3 text-sm leading-6 text-[#6c6256]">
          {submittedCount} photo{submittedCount === 1 ? "" : "s"} submitted.
          They will appear in the album after review.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link
            href={`/memories/albums/${albumSlug}`}
            className="bg-[#23362c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8f4c3a]"
          >
            Back To Album
          </Link>
          <button
            type="button"
            onClick={() => setSubmittedCount(0)}
            className="border border-[#d5c7b3] bg-white px-4 py-2 text-sm font-semibold text-[#23362c] hover:border-[#8f4c3a]"
          >
            Submit More
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="mt-7 grid gap-4" onSubmit={submit}>
      <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
        Your name
        <input
          name="uploaded_by"
          className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
          placeholder="Optional"
        />
      </label>
      <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
        Photos
        <input
          name="photos"
          type="file"
          accept="image/*"
          multiple
          required
          onChange={handleSelection}
          className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none file:mr-4 file:border-0 file:bg-[#23362c] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
        />
      </label>
      {pendingPhotos.length > 0 ? (
        <div className="grid gap-3">
          {pendingPhotos.map((photo, index) => (
            <div
              key={`${photo.file.name}-${index}`}
              className="grid gap-3 border border-[#e1d6c5] bg-[#fffaf1] p-3 sm:grid-cols-[112px_1fr]"
            >
              <img
                src={photo.previewUrl}
                alt=""
                className="aspect-square w-full object-cover sm:w-28"
              />
              <textarea
                value={photo.caption}
                rows={4}
                onChange={(event) => updateCaption(index, event.target.value)}
                className="resize-none border border-[#d5c7b3] px-3 py-2 text-sm font-normal outline-none focus:border-[#8f4c3a]"
                placeholder="Caption for this photo"
              />
            </div>
          ))}
        </div>
      ) : null}
      <button
        type="submit"
        disabled={submitting || pendingPhotos.length === 0}
        className="bg-[#23362c] px-5 py-3 text-sm font-semibold text-white hover:bg-[#8f4c3a] disabled:opacity-60"
      >
        {submitting ? "Submitting..." : "Submit For Review"}
      </button>
      {status ? <p className="text-sm text-[#8f4c3a]">{status}</p> : null}
    </form>
  );
}
