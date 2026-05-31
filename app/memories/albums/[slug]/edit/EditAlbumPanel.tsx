"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import type { Album, AlbumPhoto, Category } from "@/lib/memories";

export function EditAlbumPanel({
  album,
  photos,
  categories,
}: {
  album: Album;
  photos: AlbumPhoto[];
  categories: Category[];
}) {
  const router = useRouter();
  const [albumStatus, setAlbumStatus] = useState("");
  const [photoStatus, setPhotoStatus] = useState("");
  const [workingPhotoId, setWorkingPhotoId] = useState("");
  const [savingAlbum, setSavingAlbum] = useState(false);

  async function updateAlbum(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSavingAlbum(true);
    setAlbumStatus("");

    const formData = new FormData(form);
    const response = await fetch(`/api/albums/${album.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: formData.get("title"),
        category: formData.get("category"),
        event_date: formData.get("event_date"),
        description: formData.get("description"),
        cover_photo_url: formData.get("cover_photo_url"),
        visibility: formData.get("visibility"),
        contribution_enabled: formData.get("contribution_enabled") === "on",
      }),
    });
    const result = await response.json();

    if (!response.ok) {
      setAlbumStatus(result.error || "Could not update album.");
      setSavingAlbum(false);
      return;
    }

    setAlbumStatus("Album updated.");
    setSavingAlbum(false);
    router.replace(`/memories/albums/${result.data.slug}/edit`);
    router.refresh();
  }

  async function updatePhoto(event: FormEvent<HTMLFormElement>, photoId: string) {
    event.preventDefault();
    const form = event.currentTarget;
    setWorkingPhotoId(photoId);
    setPhotoStatus("");

    const formData = new FormData(form);
    const response = await fetch(`/api/photos/${photoId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        caption: formData.get("caption"),
        uploaded_by: formData.get("uploaded_by"),
        display_order: formData.get("display_order"),
        status: formData.get("status"),
      }),
    });
    const result = await response.json();

    if (!response.ok) {
      setPhotoStatus(result.error || "Could not update photo.");
      setWorkingPhotoId("");
      return;
    }

    setPhotoStatus("Photo updated.");
    setWorkingPhotoId("");
    router.refresh();
  }

  async function setAsCover(imageUrl: string) {
    setWorkingPhotoId(imageUrl);
    setPhotoStatus("");

    const response = await fetch(`/api/albums/${album.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cover_photo_url: imageUrl }),
    });
    const result = await response.json();

    if (!response.ok) {
      setPhotoStatus(result.error || "Could not set cover.");
      setWorkingPhotoId("");
      return;
    }

    setPhotoStatus("Cover photo updated.");
    setWorkingPhotoId("");
    router.refresh();
  }

  async function deletePhoto(photoId: string) {
    const confirmed = window.confirm(
      "Delete this photo from the album? This cannot be undone."
    );
    if (!confirmed) return;

    setWorkingPhotoId(photoId);
    setPhotoStatus("");

    const response = await fetch(`/api/photos/${photoId}`, { method: "DELETE" });
    const result = await response.json();

    if (!response.ok) {
      setPhotoStatus(result.error || "Could not delete photo.");
      setWorkingPhotoId("");
      return;
    }

    setPhotoStatus("Photo removed.");
    setWorkingPhotoId("");
    router.refresh();
  }

  return (
    <div className="mt-8 grid gap-6">
      <section className="bg-white p-6 shadow-sm">
        <h3 className="text-2xl font-semibold">Album details</h3>
        <form className="mt-6 grid gap-4" onSubmit={updateAlbum}>
          <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
            Title
            <input
              name="title"
              required
              defaultValue={album.title}
              className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
              Category
              <select
                name="category"
                defaultValue={album.category || ""}
                className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
              >
                <option value="">Choose category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
              Event date
              <input
                name="event_date"
                type="date"
                defaultValue={album.event_date || ""}
                className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
              />
            </label>
          </div>
          <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
            Cover photo URL
            <input
              name="cover_photo_url"
              defaultValue={album.cover_photo_url || ""}
              className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
              Visibility
              <select
                name="visibility"
                defaultValue={album.visibility || "draft"}
                className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
              >
                <option value="draft">Draft</option>
                <option value="public">Public</option>
                <option value="hidden">Hidden link only</option>
              </select>
            </label>
            <label className="flex items-center gap-3 pt-7 text-sm font-semibold text-[#38423c]">
              <input
                name="contribution_enabled"
                type="checkbox"
                defaultChecked={album.contribution_enabled ?? true}
              />
              Allow guest uploads
            </label>
          </div>
          <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
            Event story
            <textarea
              name="description"
              rows={7}
              defaultValue={album.description || ""}
              className="resize-none border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
            />
          </label>
          <button
            type="submit"
            disabled={savingAlbum}
            className="w-fit bg-[#23362c] px-5 py-3 text-sm font-semibold text-white hover:bg-[#8f4c3a] disabled:opacity-60"
          >
            {savingAlbum ? "Saving..." : "Save Album"}
          </button>
          {albumStatus ? <p className="text-sm text-[#8f4c3a]">{albumStatus}</p> : null}
        </form>
      </section>

      <section className="bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h3 className="text-2xl font-semibold">Photo captions</h3>
            <p className="mt-2 text-sm text-[#6c6256]">
              Update captions, reorder photos, or choose a new cover.
            </p>
          </div>
        </div>
        {photoStatus ? <p className="mt-4 text-sm text-[#8f4c3a]">{photoStatus}</p> : null}

        {photos.length > 0 ? (
          <div className="mt-6 grid gap-4">
            {photos.map((photo, index) => (
              <form
                key={photo.id}
                onSubmit={(event) => updatePhoto(event, photo.id)}
                className="grid gap-4 border border-[#e1d6c5] bg-[#fffaf1] p-4 lg:grid-cols-[180px_1fr]"
              >
                <img
                  src={photo.image_url}
                  alt=""
                  className="aspect-square w-full object-cover"
                />
                <div className="grid gap-3">
                  <div className="grid gap-3 sm:grid-cols-[1fr_120px_140px]">
                    <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
                      Uploaded by
                      <input
                        name="uploaded_by"
                        defaultValue={photo.uploaded_by || ""}
                        className="border border-[#d5c7b3] px-3 py-2 font-normal outline-none focus:border-[#8f4c3a]"
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
                      Order
                      <input
                        name="display_order"
                        type="number"
                        defaultValue={photo.display_order || index + 1}
                        className="border border-[#d5c7b3] px-3 py-2 font-normal outline-none focus:border-[#8f4c3a]"
                      />
                    </label>
                    <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
                      Status
                      <select
                        name="status"
                        defaultValue={photo.status || "approved"}
                        className="border border-[#d5c7b3] px-3 py-2 font-normal outline-none focus:border-[#8f4c3a]"
                      >
                        <option value="pending">Pending</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </label>
                  </div>
                  <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
                    Caption
                    <textarea
                      name="caption"
                      rows={4}
                      defaultValue={photo.caption || ""}
                      className="resize-none border border-[#d5c7b3] px-3 py-2 font-normal outline-none focus:border-[#8f4c3a]"
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={workingPhotoId === photo.id}
                      className="bg-[#23362c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8f4c3a] disabled:opacity-60"
                    >
                      Save Photo
                    </button>
                    <button
                      type="button"
                      onClick={() => setAsCover(photo.image_url)}
                      disabled={workingPhotoId === photo.image_url}
                      className="border border-[#23362c] px-4 py-2 text-sm font-semibold text-[#23362c] hover:bg-white disabled:opacity-60"
                    >
                      Set Cover
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePhoto(photo.id)}
                      disabled={workingPhotoId === photo.id}
                      className="border border-[#b85b4c] px-4 py-2 text-sm font-semibold text-[#b85b4c] hover:bg-white disabled:opacity-60"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </form>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-sm text-[#6c6256]">
            No photos yet. Upload photos from the admin page first.
          </p>
        )}
      </section>
    </div>
  );
}
