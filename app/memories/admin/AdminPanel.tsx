"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, useMemo, useState } from "react";
import type {
  Album,
  AlbumPhoto,
  AlbumPhotoStats,
  Category,
  MemoryDashboardStats,
  Occasion,
} from "@/lib/memories";

type PendingPhoto = {
  file: File;
  caption: string;
  previewUrl: string;
};

export function AdminPanel({
  initialAlbums,
  initialOccasions,
  initialPendingPhotos,
  initialPhotoStats,
  dashboardStats,
  initialCategories,
}: {
  initialAlbums: Album[];
  initialOccasions: Occasion[];
  initialPendingPhotos: AlbumPhoto[];
  initialPhotoStats: AlbumPhotoStats;
  dashboardStats: MemoryDashboardStats;
  initialCategories: Category[];
}) {
  const [albums, setAlbums] = useState(initialAlbums);
  const [occasions, setOccasions] = useState(initialOccasions);
  const [categories, setCategories] = useState(initialCategories);
  const [pendingPhotos, setPendingPhotos] = useState(initialPendingPhotos);
  const [albumStatus, setAlbumStatus] = useState("");
  const [occasionStatus, setOccasionStatus] = useState("");
  const [categoryStatus, setCategoryStatus] = useState("");
  const [photoStatus, setPhotoStatus] = useState("");
  const [approvalStatus, setApprovalStatus] = useState("");
  const [workingApprovalId, setWorkingApprovalId] = useState("");
  const [selectedAlbumId, setSelectedAlbumId] = useState(initialAlbums[0]?.id || "");
  const [uploadPreviews, setUploadPreviews] = useState<PendingPhoto[]>([]);
  const [coverIndex, setCoverIndex] = useState(0);
  const [creating, setCreating] = useState(false);
  const [creatingOccasion, setCreatingOccasion] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [copiedLink, setCopiedLink] = useState("");

  const selectedAlbum = useMemo(
    () => albums.find((album) => album.id === selectedAlbumId),
    [albums, selectedAlbumId]
  );

  function handlePhotoSelection(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    setUploadPreviews((current) => {
      current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
      return files.map((file) => ({
        file,
        caption: "",
        previewUrl: URL.createObjectURL(file),
      }));
    });
    setCoverIndex(0);
  }

  function updatePendingCaption(index: number, caption: string) {
    setUploadPreviews((current) =>
      current.map((photo, photoIndex) =>
        photoIndex === index ? { ...photo, caption } : photo
      )
    );
  }

  async function createOccasion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setCreatingOccasion(true);
    setOccasionStatus("");

    const formData = new FormData(form);
    const payload = {
      title: formData.get("title"),
      category: formData.get("category"),
      event_date: formData.get("event_date"),
      description: formData.get("description"),
      cover_image_url: formData.get("cover_image_url"),
      dedicated_page_url: formData.get("dedicated_page_url"),
      visibility: formData.get("visibility"),
    };

    const response = await fetch("/api/occasions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();

    if (!response.ok) {
      setOccasionStatus(result.hint ? `${result.error} ${result.hint}` : result.error);
      setCreatingOccasion(false);
      return;
    }

    setOccasions((current) => [result.data, ...current]);
    form.reset();
    setOccasionStatus("Occasion added to the corner.");
    setCreatingOccasion(false);
  }

  async function createCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setCreatingCategory(true);
    setCategoryStatus("");

    const formData = new FormData(form);
    const response = await fetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: formData.get("name") }),
    });
    const result = await response.json();

    if (!response.ok) {
      setCategoryStatus(result.hint ? `${result.error} ${result.hint}` : result.error);
      setCreatingCategory(false);
      return;
    }

    setCategories((current) =>
      [...current, result.data].sort((a, b) => a.name.localeCompare(b.name))
    );
    form.reset();
    setCategoryStatus("Category added.");
    setCreatingCategory(false);
  }

  async function createAlbum(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setCreating(true);
    setAlbumStatus("");

    const formData = new FormData(form);
    const payload = {
      title: formData.get("title"),
      category: formData.get("category"),
      event_date: formData.get("event_date"),
      description: formData.get("description"),
      cover_photo_url: formData.get("cover_photo_url"),
      occasion_id: formData.get("occasion_id"),
      visibility: formData.get("visibility"),
      contribution_enabled: formData.get("contribution_enabled") === "on",
    };

    const response = await fetch("/api/albums", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();

    if (!response.ok) {
      setAlbumStatus(result.hint ? `${result.error} ${result.hint}` : result.error);
      setCreating(false);
      return;
    }

    setAlbums((current) => [result.data, ...current]);
    setSelectedAlbumId(result.data.id);
    form.reset();
    setAlbumStatus("Album created. You can upload photos to it now.");
    setCreating(false);
  }

  async function uploadPhotos(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setUploading(true);
    setPhotoStatus("");

    const formData = new FormData(form);
    formData.delete("photos");
    uploadPreviews.forEach((photo) => formData.append("photos", photo.file));
    formData.set(
      "captions",
      JSON.stringify(uploadPreviews.map((photo) => photo.caption))
    );
    formData.set("make_cover_index", String(coverIndex));

    const response = await fetch("/api/photos", {
      method: "POST",
      body: formData,
    });
    const result = await response.json();

    if (!response.ok) {
      setPhotoStatus(result.hint ? `${result.error} ${result.hint}` : result.error);
      setUploading(false);
      return;
    }

    form.reset();
    uploadPreviews.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
    setUploadPreviews([]);
    setCoverIndex(0);
    setPhotoStatus(`Uploaded ${result.data.length} photo${result.data.length === 1 ? "" : "s"}.`);
    setUploading(false);
  }

  async function updateAlbumVisibility(albumId: string, visibility: string) {
    const response = await fetch(`/api/albums/${albumId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visibility }),
    });
    const result = await response.json();

    if (response.ok) {
      setAlbums((current) =>
        current.map((album) => (album.id === albumId ? result.data : album))
      );
    }
  }

  async function reviewPhoto(photoId: string, status: "approved" | "rejected") {
    setWorkingApprovalId(photoId);
    setApprovalStatus("");

    const response = await fetch(`/api/photos/${photoId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    const result = await response.json();

    if (!response.ok) {
      setApprovalStatus(result.error || "Could not review photo.");
      setWorkingApprovalId("");
      return;
    }

    setPendingPhotos((current) => current.filter((photo) => photo.id !== photoId));
    setApprovalStatus(status === "approved" ? "Photo approved." : "Photo rejected.");
    setWorkingApprovalId("");
  }

  async function logout() {
    await fetch("/api/admin-logout", { method: "POST" });
    window.location.href = "/memories/admin/login";
  }

  async function copyGuestLink(slug: string) {
    const path = `/memories/contribute/${slug}`;
    const url =
      typeof window === "undefined" ? path : `${window.location.origin}${path}`;
    await navigator.clipboard.writeText(url);
    setCopiedLink(slug);
    window.setTimeout(() => setCopiedLink(""), 1800);
  }

  const summaryCards = [
    { label: "Public albums", value: dashboardStats.publicAlbums },
    { label: "Draft albums", value: dashboardStats.draftAlbums },
    { label: "Hidden albums", value: dashboardStats.hiddenAlbums },
    { label: "Pending uploads", value: dashboardStats.pendingPhotos },
    { label: "Approved photos", value: dashboardStats.approvedPhotos },
    { label: "Total photos", value: dashboardStats.totalPhotos },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <section className="grid gap-4 lg:col-span-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-2xl font-semibold">Dashboard</h3>
          <button
            type="button"
            onClick={logout}
            className="w-fit border border-[#d5c7b3] bg-white px-4 py-2 text-sm font-semibold text-[#23362c] hover:border-[#8f4c3a]"
          >
            Log Out
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {summaryCards.map((card) => (
            <div key={card.label} className="bg-white p-4 shadow-sm">
              <p className="text-3xl font-semibold text-[#23362c]">{card.value}</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-[0.16em] text-[#8f4c3a]">
                {card.label}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white p-6 shadow-sm lg:col-span-2">
        <h3 className="text-2xl font-semibold">Manage categories</h3>
        <form className="mt-5 flex flex-col gap-3 sm:flex-row" onSubmit={createCategory}>
          <input
            name="name"
            required
            className="min-w-0 flex-1 border border-[#d5c7b3] px-4 py-3 text-sm outline-none focus:border-[#8f4c3a]"
            placeholder="Add category, e.g. Naming Ceremony"
          />
          <button
            type="submit"
            disabled={creatingCategory}
            className="bg-[#23362c] px-5 py-3 text-sm font-semibold text-white hover:bg-[#8f4c3a] disabled:opacity-60"
          >
            {creatingCategory ? "Adding..." : "Add Category"}
          </button>
        </form>
        {categoryStatus ? (
          <p className="mt-3 text-sm text-[#8f4c3a]">{categoryStatus}</p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          {categories.map((category) => (
            <span
              key={category.id}
              className="border border-[#d5c7b3] bg-[#fffaf1] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#8f4c3a]"
            >
              {category.name}
            </span>
          ))}
        </div>
      </section>

      <section className="bg-white p-6 shadow-sm lg:col-span-2">
        <h3 className="text-2xl font-semibold">Add occasion corner link</h3>
        <form className="mt-6 grid gap-4" onSubmit={createOccasion}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
              Occasion title
              <input
                name="title"
                required
                className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
                placeholder="Naming Ceremony"
              />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
              Category
              <select
                name="category"
                required
                className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
                defaultValue=""
              >
                <option value="" disabled>
                  Choose category
                </option>
                {categories.map((category) => (
                  <option key={category.id} value={category.name}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
              Event date
              <input
                name="event_date"
                type="date"
                className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
              />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
              Dedicated page URL
              <input
                name="dedicated_page_url"
                className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
                placeholder="/first-birthday or /family/diwali-2026"
              />
            </label>
          </div>
          <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
            Cover image URL
            <input
              name="cover_image_url"
              className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
              placeholder="Optional image URL"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
            Visibility
            <select
              name="visibility"
              defaultValue="draft"
              className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
            >
              <option value="draft">Draft</option>
              <option value="public">Public</option>
              <option value="hidden">Hidden link only</option>
            </select>
          </label>
          <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
            Occasion note
            <textarea
              name="description"
              rows={4}
              className="resize-none border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
              placeholder="Short note shown in the Occasions Corner."
            />
          </label>
          <button
            type="submit"
            disabled={creatingOccasion}
            className="bg-[#23362c] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#8f4c3a] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {creatingOccasion ? "Adding..." : "Add Occasion"}
          </button>
          {occasionStatus ? (
            <p className="text-sm text-[#8f4c3a]">{occasionStatus}</p>
          ) : null}
        </form>
      </section>

      <section className="bg-white p-6 shadow-sm">
        <h3 className="text-2xl font-semibold">Create album</h3>
        <form className="mt-6 grid gap-4" onSubmit={createAlbum}>
          <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
            Event title
            <input
              name="title"
              required
              className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
              placeholder="First Birthday"
            />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
              Category
              <select
                name="category"
                className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
                defaultValue=""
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
                className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
              />
            </label>
          </div>
          <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
            Related occasion
            <select
              name="occasion_id"
              className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
              defaultValue=""
            >
              <option value="">No related occasion</option>
              {occasions
                .filter((occasion) => occasion.id !== "red-dot-baby-shower")
                .map((occasion) => (
                  <option key={occasion.id} value={occasion.id}>
                    {occasion.title}
                  </option>
                ))}
            </select>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
              Visibility
              <select
                name="visibility"
                defaultValue="draft"
                className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
              >
                <option value="draft">Draft</option>
                <option value="public">Public</option>
                <option value="hidden">Hidden link only</option>
              </select>
            </label>
            <label className="flex items-center gap-3 pt-7 text-sm font-semibold text-[#38423c]">
              <input name="contribution_enabled" type="checkbox" defaultChecked />
              Allow guest uploads
            </label>
          </div>
          <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
            Cover photo URL
            <input
              name="cover_photo_url"
              className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
              placeholder="Optional image URL"
            />
          </label>
          <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
            Event story
            <textarea
              name="description"
              rows={6}
              className="resize-none border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
              placeholder="Write what happened, who was there, and why this event mattered."
            />
          </label>
          <button
            type="submit"
            disabled={creating}
            className="bg-[#23362c] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#8f4c3a] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {creating ? "Creating..." : "Create Album"}
          </button>
          {albumStatus ? <p className="text-sm text-[#8f4c3a]">{albumStatus}</p> : null}
        </form>
      </section>

      <section className="bg-white p-6 shadow-sm">
        <h3 className="text-2xl font-semibold">Upload photos</h3>
        <form className="mt-6 grid gap-4" onSubmit={uploadPhotos}>
          <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
            Album
            <select
              name="album_id"
              required
              value={selectedAlbumId}
              onChange={(event) => setSelectedAlbumId(event.target.value)}
              className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
            >
              <option value="">Choose album</option>
              {albums.map((album) => (
                <option key={album.id} value={album.id}>
                  {album.title}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
            Photos
            <input
              name="photos"
              type="file"
              accept="image/*"
              multiple
              required
              onChange={handlePhotoSelection}
              className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none file:mr-4 file:border-0 file:bg-[#23362c] file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white"
            />
          </label>
          {uploadPreviews.length > 0 ? (
            <div className="grid gap-3">
              {uploadPreviews.map((photo, index) => (
                <div
                  key={`${photo.file.name}-${index}`}
                  className="grid gap-3 border border-[#e1d6c5] bg-[#fffaf1] p-3 sm:grid-cols-[112px_1fr]"
                >
                  <img
                    src={photo.previewUrl}
                    alt=""
                    className="aspect-square w-full object-cover sm:w-28"
                  />
                  <div className="grid gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="break-all text-sm font-semibold text-[#38423c]">
                        {photo.file.name}
                      </p>
                      <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#8f4c3a]">
                        <input
                          type="radio"
                          name="cover_choice"
                          checked={coverIndex === index}
                          onChange={() => setCoverIndex(index)}
                        />
                        Cover
                      </label>
                    </div>
                    <textarea
                      value={photo.caption}
                      rows={3}
                      onChange={(event) =>
                        updatePendingCaption(index, event.target.value)
                      }
                      className="resize-none border border-[#d5c7b3] px-3 py-2 text-sm font-normal outline-none focus:border-[#8f4c3a]"
                      placeholder="Caption for this photo"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : null}
          <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
            Uploaded by
            <input
              name="uploaded_by"
              className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
              placeholder="Optional name"
            />
          </label>
          <button
            type="submit"
            disabled={uploading || !selectedAlbum}
            className="bg-[#23362c] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#8f4c3a] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploading ? "Uploading..." : "Upload Photos"}
          </button>
          {photoStatus ? <p className="text-sm text-[#8f4c3a]">{photoStatus}</p> : null}
        </form>
      </section>

      <section className="bg-white p-6 shadow-sm lg:col-span-2">
        <h3 className="text-2xl font-semibold">Guest uploads pending approval</h3>
        {approvalStatus ? (
          <p className="mt-3 text-sm text-[#8f4c3a]">{approvalStatus}</p>
        ) : null}
        {pendingPhotos.length > 0 ? (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {pendingPhotos.map((photo) => (
              <div key={photo.id} className="grid gap-3 border border-[#e1d6c5] p-4">
                <img
                  src={photo.image_url}
                  alt=""
                  className="aspect-[4/3] w-full object-cover"
                />
                <p className="text-sm leading-6 text-[#4f5a53]">
                  {photo.caption || "No caption provided."}
                </p>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8f4c3a]">
                  {photo.uploaded_by || "Guest"}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={workingApprovalId === photo.id}
                    onClick={() => reviewPhoto(photo.id, "approved")}
                    className="bg-[#23362c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8f4c3a] disabled:opacity-60"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={workingApprovalId === photo.id}
                    onClick={() => reviewPhoto(photo.id, "rejected")}
                    className="border border-[#b85b4c] px-4 py-2 text-sm font-semibold text-[#b85b4c] hover:bg-white disabled:opacity-60"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-[#6c6256]">No guest uploads are waiting.</p>
        )}
      </section>

      <section className="bg-white p-6 shadow-sm lg:col-span-2">
        <h3 className="text-2xl font-semibold">Manage albums</h3>
        {albums.length > 0 ? (
          <div className="mt-5 grid gap-3">
            {albums.map((album) => (
              <div
                key={album.id}
                className="flex flex-col gap-3 border border-[#e1d6c5] p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="font-semibold text-[#243029]">{album.title}</p>
                  <p className="mt-1 text-sm text-[#6c6256]">
                    {album.category || "Album"} · {album.visibility || "draft"}
                  </p>
                  <p className="mt-1 text-xs text-[#8f4c3a]">
                    Guest link: /memories/contribute/{album.slug}
                  </p>
                  <p className="mt-1 text-xs text-[#6c6256]">
                    {initialPhotoStats[album.id]?.approved || 0} approved photos ·{" "}
                    {initialPhotoStats[album.id]?.pending || 0} pending uploads
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <select
                    value={album.visibility || "draft"}
                    onChange={(event) =>
                      updateAlbumVisibility(album.id, event.target.value)
                    }
                    className="border border-[#d5c7b3] px-3 py-2 text-sm font-semibold text-[#23362c] outline-none focus:border-[#8f4c3a]"
                  >
                    <option value="draft">Draft</option>
                    <option value="public">Public</option>
                    <option value="hidden">Hidden</option>
                  </select>
                  <Link
                    href={`/memories/albums/${album.slug}`}
                    className="border border-[#d5c7b3] px-4 py-2 text-sm font-semibold text-[#23362c] hover:border-[#8f4c3a]"
                  >
                    View
                  </Link>
                  <Link
                    href={`/memories/albums/${album.slug}/edit`}
                    className="bg-[#23362c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#8f4c3a]"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => copyGuestLink(album.slug)}
                    className="border border-[#d5c7b3] px-4 py-2 text-sm font-semibold text-[#23362c] hover:border-[#8f4c3a]"
                  >
                    {copiedLink === album.slug ? "Copied" : "Copy Guest Link"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-[#6c6256]">
            Albums you create will appear here for editing.
          </p>
        )}
      </section>
    </div>
  );
}
