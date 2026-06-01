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
import {
  defaultTemplateKey,
  occasionTemplates,
  type OccasionTemplate,
  type OccasionTemplateKey,
} from "@/lib/occasion-templates";

type PendingPhoto = {
  file: File;
  caption: string;
  previewUrl: string;
};

type OccasionPreviewState = {
  title: string;
  category: string;
  eventDate: string;
  description: string;
  coverImageUrl: string;
  subtitle: string;
  quote: string;
  location: string;
  accentColor: string;
  sectionTitle: string;
  closingNote: string;
  templateConfig: Record<string, string>;
};

const defaultOccasionPreview: OccasionPreviewState = {
  title: "Occasion title",
  category: "Family Occasion",
  eventDate: "",
  description:
    "A short story about the people, place, and feeling of this occasion will appear here.",
  coverImageUrl: "",
  subtitle: "A meaningful family moment",
  quote: "Surrounded by love, laughter, and tiny wishes.",
  location: "",
  accentColor: "#8f4c3a",
  sectionTitle: "Albums from this occasion",
  closingNote: "",
  templateConfig: {},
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
  const [selectedTemplateKey, setSelectedTemplateKey] = useState(defaultTemplateKey);
  const [occasionPreview, setOccasionPreview] = useState(defaultOccasionPreview);

  const selectedAlbum = useMemo(
    () => albums.find((album) => album.id === selectedAlbumId),
    [albums, selectedAlbumId]
  );
  const selectedTemplate = useMemo(
    () =>
      occasionTemplates.find((template) => template.key === selectedTemplateKey) ||
      occasionTemplates[0],
    [selectedTemplateKey]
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
    const templateConfig = selectedTemplate.fields.reduce<Record<string, string>>(
      (config, field) => {
        const value = String(formData.get(`template_config.${field.key}`) || "").trim();
        if (value) config[field.key] = value;
        return config;
      },
      {}
    );
    const payload = {
      title: formData.get("title"),
      category: formData.get("category"),
      event_date: formData.get("event_date"),
      description: formData.get("description"),
      cover_image_url: formData.get("cover_image_url"),
      dedicated_page_url: formData.get("dedicated_page_url"),
      template_key: formData.get("template_key"),
      template_config: templateConfig,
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
    setSelectedTemplateKey(defaultTemplateKey);
    setOccasionPreview(defaultOccasionPreview);
    setOccasionStatus("Occasion added to the corner.");
    setCreatingOccasion(false);
  }

  function updateOccasionPreview(
    field: keyof OccasionPreviewState,
    value: string
  ) {
    setOccasionPreview((current) => ({ ...current, [field]: value }));
  }

  function updateTemplatePreview(field: string, value: string) {
    setOccasionPreview((current) => ({
      ...current,
      accentColor: field === "accentColor" ? value : current.accentColor,
      sectionTitle:
        field === "sectionTitle"
          ? value || defaultOccasionPreview.sectionTitle
          : current.sectionTitle,
      subtitle:
        field === "eyebrow" ||
        field === "heroLabel" ||
        field === "inviteLine" ||
        field === "magazineSection" ||
        field === "scrapbookLabel" ||
        field === "galleryLabel" ||
        field === "posterLine" ||
        field === "letterTo"
          ? value || current.subtitle
          : current.subtitle,
      quote:
        field === "pullQuote" ||
        field === "stickyNote" ||
        field === "memoryNote" ||
        field === "travelNote" ||
        field === "openingLine"
          ? value || current.quote
          : current.quote,
      location:
        field === "place" || field === "route" ? value : current.location,
      closingNote: field === "closingNote" ? value : current.closingNote,
      templateConfig: { ...current.templateConfig, [field]: value },
    }));
  }

  function selectTemplate(templateKey: OccasionTemplateKey) {
    const template =
      occasionTemplates.find((item) => item.key === templateKey) ||
      occasionTemplates[0];

    setSelectedTemplateKey(template.key);
    setOccasionPreview((current) => ({
      ...current,
      accentColor: template.accentColor,
      templateConfig: Object.fromEntries(
        template.fields.map((field) => [field.key, field.defaultValue || ""])
      ),
    }));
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

  async function updateOccasionVisibility(occasionId: string, visibility: string) {
    const response = await fetch(`/api/occasions/${occasionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visibility }),
    });
    const result = await response.json();

    if (response.ok) {
      setOccasions((current) =>
        current.map((occasion) =>
          occasion.id === occasionId ? result.data : occasion
        )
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
                onChange={(event) =>
                  updateOccasionPreview(
                    "title",
                    event.target.value || defaultOccasionPreview.title
                  )
                }
                className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
                placeholder="Naming Ceremony"
              />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
              Category
              <select
                name="category"
                required
                onChange={(event) =>
                  updateOccasionPreview(
                    "category",
                    event.target.value || defaultOccasionPreview.category
                  )
                }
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
                onChange={(event) =>
                  updateOccasionPreview("eventDate", event.target.value)
                }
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
                onChange={(event) =>
                  updateOccasionPreview("coverImageUrl", event.target.value)
                }
                className="border border-[#d5c7b3] px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
                placeholder="Optional image URL"
              />
          </label>
          <div className="grid gap-4 border border-[#e1d6c5] bg-[#fffaf1] p-4">
            <div>
              <h4 className="text-lg font-semibold text-[#243029]">
                Dedicated page template
              </h4>
              <p className="mt-1 text-sm leading-6 text-[#6c6256]">
                Pick a reusable layout, then tune the text and visual details for
                this occasion.
              </p>
            </div>
            <label className="grid gap-2 text-sm font-semibold text-[#38423c]">
              Template
              <select
                name="template_key"
                value={selectedTemplateKey}
                onChange={(event) =>
                  selectTemplate(event.target.value as OccasionTemplateKey)
                }
                className="border border-[#d5c7b3] bg-white px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
              >
                {occasionTemplates.map((template) => (
                  <option key={template.key} value={template.key}>
                    {template.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="border-l-4 bg-white p-4" style={{ borderColor: selectedTemplate.accentColor }}>
              <p className="text-sm font-semibold text-[#243029]">
                {selectedTemplate.name}
              </p>
              <p className="mt-1 text-sm leading-6 text-[#6c6256]">
                {selectedTemplate.description}
              </p>
              <p className="mt-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#8f4c3a]">
                Best for {selectedTemplate.bestFor}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {selectedTemplate.fields.map((field) => (
                <label
                  key={`${selectedTemplate.key}-${field.key}`}
                  className={
                    field.kind === "textarea"
                      ? "grid gap-2 text-sm font-semibold text-[#38423c] sm:col-span-2"
                      : "grid gap-2 text-sm font-semibold text-[#38423c]"
                  }
                >
                  {field.label}
                  {field.kind === "textarea" ? (
                    <textarea
                      name={`template_config.${field.key}`}
                      rows={3}
                      required={field.required}
                      defaultValue={field.defaultValue || ""}
                      onChange={(event) =>
                        updateTemplatePreview(field.key, event.target.value)
                      }
                      className="resize-none border border-[#d5c7b3] bg-white px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
                      placeholder={field.placeholder}
                    />
                  ) : (
                    <input
                      name={`template_config.${field.key}`}
                      type={field.kind}
                      required={field.required}
                      value={
                        field.kind === "color" && field.key === "accentColor"
                          ? occasionPreview.accentColor
                          : undefined
                      }
                      defaultValue={
                        field.kind === "color" && field.key === "accentColor"
                          ? undefined
                          : field.defaultValue || ""
                      }
                      onChange={(event) =>
                        updateTemplatePreview(field.key, event.target.value)
                      }
                      className={
                        field.kind === "color"
                          ? "h-12 border border-[#d5c7b3] bg-white px-2 py-2 outline-none focus:border-[#8f4c3a]"
                          : "border border-[#d5c7b3] bg-white px-4 py-3 font-normal outline-none focus:border-[#8f4c3a]"
                      }
                      placeholder={field.placeholder}
                    />
                  )}
                </label>
              ))}
            </div>
            <TemplateLivePreview
              template={selectedTemplate}
              preview={occasionPreview}
            />
          </div>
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
              onChange={(event) =>
                updateOccasionPreview(
                  "description",
                  event.target.value || defaultOccasionPreview.description
                )
              }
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

      <section className="bg-white p-6 shadow-sm lg:col-span-2">
        <h3 className="text-2xl font-semibold">Manage occasions</h3>
        <p className="mt-1 text-sm text-[#6c6256]">
          View and manage all occasions, including drafts.
        </p>
        {occasions.length > 0 ? (
          <div className="mt-4 grid gap-4">
            {occasions.map((occasion) => (
              <div
                key={occasion.id}
                className="grid gap-3 border border-[#e1d6c5] bg-[#fffaf1] p-4 sm:grid-cols-[1fr_180px_150px]"
              >
                <div>
                  <p className="font-semibold text-[#243029]">{occasion.title}</p>
                  <p className="mt-1 text-xs text-[#6c6256]">
                    {occasion.category} · {occasion.event_date ? new Date(occasion.event_date).toLocaleDateString("en", { year: "numeric", month: "short", day: "numeric" }) : "No date"}
                  </p>
                  <p className="mt-2 line-clamp-2 text-sm text-[#5d655f]">
                    {occasion.description || "No description"}
                  </p>
                </div>
                <select
                  value={occasion.visibility || "draft"}
                  onChange={(event) => updateOccasionVisibility(occasion.id, event.target.value)}
                  className="border border-[#d5c7b3] bg-white px-3 py-2 text-sm font-semibold text-[#23362c] outline-none focus:border-[#8f4c3a]"
                >
                  <option value="draft">Draft</option>
                  <option value="public">Public</option>
                  <option value="hidden">Hidden</option>
                </select>
                <Link
                  href={occasion.dedicated_page_url || `/memories/occasions`}
                  className="border border-[#d5c7b3] px-4 py-2 text-center text-sm font-semibold text-[#23362c] hover:border-[#8f4c3a]"
                >
                  View
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-[#6c6256]">
            Occasions you create will appear here.
          </p>
        )}
      </section>
    </div>
  );
}

function RedDotJourneyPreview({
  template,
  preview,
}: {
  template: OccasionTemplate;
  preview: OccasionPreviewState;
}) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#dc2626]">
            Live preview
          </p>
          <p className="mt-1 text-sm text-[#6c6256]">
            Cinematic journey experience with blessing board.
          </p>
        </div>
        <span className="w-fit border border-[#dc2626] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#dc2626]">
          {template.name}
        </span>
      </div>

      <div className="overflow-hidden border border-[#dc2626]/20 bg-black text-white shadow-sm">
        {/* Hero Section */}
        <div className="relative min-h-[320px] bg-gradient-to-b from-red-950 to-black px-6 py-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_12%,rgba(220,38,38,0.2),transparent_34%)]" />
          <div className="relative max-w-2xl">
            <div className="mb-4 h-4 w-4 rounded-full bg-red-600" />
            <p className="mb-3 text-[10px] uppercase tracking-[0.3em] text-red-200">
              RED DOT
            </p>
            <h2 className="mb-4 text-3xl font-serif leading-tight">
              {preview.title || "Before you meet our child, enter the journey."}
            </h2>
            <p className="text-sm text-zinc-300">
              {preview.description || "A cinematic memory experience. The story of a life that began as a tiny red dot."}
            </p>
          </div>
        </div>

        {/* Journey Journey Preview */}
        <div className="border-t border-red-900/30 bg-gradient-to-b from-black to-[#120303] px-6 py-8">
          <p className="mb-3 text-[10px] uppercase tracking-[0.28em] text-red-300">
            THE JOURNEY
          </p>
          <h3 className="mb-4 text-2xl font-serif">Nine Months Inside Love</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {[1, 2].map((i) => (
              <div key={i} className="flex gap-3 border-l border-red-900/40 pl-3">
                <div className="mt-1 h-6 w-6 shrink-0 rounded-full border border-red-600/50 bg-red-950/50 flex items-center justify-center text-[10px] text-red-300">
                  {i}
                </div>
                <div>
                  <p className="text-xs font-semibold text-red-200">Chapter Title</p>
                  <p className="text-xs text-zinc-400">Sample milestone description</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Blessing Board Preview */}
        <div className="border-t border-red-900/30 bg-black px-6 py-6">
          <p className="mb-2 text-[10px] uppercase tracking-[0.28em] text-red-300">
            Blessing Board
          </p>
          <div className="rounded-lg border border-red-900/30 bg-red-950/20 p-4">
            <p className="text-[10px] uppercase tracking-[0.2em] text-red-100">
              Guest Name
            </p>
            <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-zinc-200">
              Sample wish or message from a guest will appear here...
            </p>
          </div>
          <div className="mt-3 flex gap-1">
            <div className="h-2 w-6 rounded-full bg-red-400" />
            <div className="h-2 w-2 rounded-full bg-red-900/50" />
            <div className="h-2 w-2 rounded-full bg-red-900/50" />
          </div>
        </div>
      </div>
    </div>
  );
}

function ClassicStoryPreview({
  template,
  preview,
}: {
  template: OccasionTemplate;
  preview: OccasionPreviewState;
}) {
  const previewDate = preview.eventDate
    ? new Intl.DateTimeFormat("en", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(preview.eventDate))
    : "Event date";

  return (
    <div className="grid gap-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8f4c3a]">
            Live preview
          </p>
          <p className="mt-1 text-sm text-[#6c6256]">
            Balanced cover, story, date, and albums.
          </p>
        </div>
        <span className="w-fit border border-[#8f4c3a] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#8f4c3a]">
          {template.name}
        </span>
      </div>

      <div className="overflow-hidden border border-[#d5c7b3] bg-white shadow-sm">
        <div className="grid md:grid-cols-[1fr_1fr]">
          <div className="bg-[#e7ddcc] min-h-[240px]">
            {preview.coverImageUrl ? (
              <img
                src={preview.coverImageUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#8f7c63]">
                Cover image
              </div>
            )}
          </div>
          <div className="p-5 flex flex-col justify-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8f4c3a]">
              FAMILY ARCHIVE
            </p>
            <h2 className="mt-3 text-3xl font-semibold text-[#17221c]">
              {preview.title}
            </h2>
            <p className="mt-2 text-sm text-[#6c6256]">{previewDate}</p>
            <p className="mt-4 line-clamp-2 text-sm leading-6 text-[#5d655f]">
              {preview.description}
            </p>
          </div>
        </div>

        <div className="border-t border-[#eadfce] bg-[#fbf8f1] p-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8f4c3a]">
            ALBUMS FROM THIS OCCASION
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="bg-white p-2 shadow-sm">
                <div className="aspect-square bg-[#e7ddcc]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function FamilyScrapbookPreview({
  template,
  preview,
}: {
  template: OccasionTemplate;
  preview: OccasionPreviewState;
}) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#b65a46]">
            Live preview
          </p>
          <p className="mt-1 text-sm text-[#6c6256]">
            Warm collage-inspired layout.
          </p>
        </div>
        <span className="w-fit border border-[#b65a46] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#b65a46]">
          {template.name}
        </span>
      </div>

      <div className="overflow-hidden border-2 border-dashed border-[#d5c7b3] bg-[#fffaf1] shadow-sm">
        <div className="p-5">
          <div className="mb-4 -rotate-1 transform bg-yellow-100 p-4 shadow-md border-2 border-[#b65a46]/30 max-w-xs">
            <p className="text-xs font-bold text-[#6c6256]">SCRAPBOOK</p>
            <p className="mt-2 text-sm leading-relaxed text-[#5d655f]">
              {preview.description || "Warm memories from this moment..."}
            </p>
          </div>

          <h2 className="mb-2 text-4xl font-bold text-[#b65a46] rotate-2">{preview.title}</h2>
          <p className="mb-4 text-sm text-[#8f7c63]">
            {preview.category && `${preview.category} · `}A moment to remember
          </p>

          <div className="grid gap-2 sm:grid-cols-2 mt-6">
            <div className="bg-white p-3 shadow-md rotate-1 border-l-4 border-[#b65a46]">
              <div className="aspect-[4/3] bg-[#e7ddcc] mb-2" />
              <p className="text-xs text-[#6c6256]">Photo moment 1</p>
            </div>
            <div className="bg-white p-3 shadow-md -rotate-1 border-l-4 border-[#b65a46]">
              <div className="aspect-[4/3] bg-[#e7ddcc] mb-2" />
              <p className="text-xs text-[#6c6256]">Photo moment 2</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MinimalGalleryPreview({
  template,
  preview,
}: {
  template: OccasionTemplate;
  preview: OccasionPreviewState;
}) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#3c4b42]">
            Live preview
          </p>
          <p className="mt-1 text-sm text-[#6c6256]">
            Gallery-led with minimal copy.
          </p>
        </div>
        <span className="w-fit border border-[#3c4b42] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#3c4b42]">
          {template.name}
        </span>
      </div>

      <div className="overflow-hidden border border-[#e0e0e0] bg-white shadow-sm">
        <div className="border-b border-[#e0e0e0] p-6 text-center">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#3c4b42]">
            GALLERY
          </p>
          <h2 className="mt-3 text-2xl font-light text-[#17221c]">
            {preview.title}
          </h2>
        </div>

        <div className="p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className={`bg-[#e7ddcc] shadow-sm ${
                  i === 0 ? "sm:col-span-2 sm:row-span-2" : ""
                }`}
                style={{
                  aspectRatio: i === 0 ? "1" : "1",
                  minHeight: i === 0 ? "200px" : "100px",
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function CelebrationPreview({
  template,
  preview,
}: {
  template: OccasionTemplate;
  preview: OccasionPreviewState;
}) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#b3476b]">
            Live preview
          </p>
          <p className="mt-1 text-sm text-[#6c6256]">
            Bright, festive for joyful occasions.
          </p>
        </div>
        <span className="w-fit border border-[#b3476b] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#b3476b]">
          {template.name}
        </span>
      </div>

      <div className="overflow-hidden border-4 border-[#b3476b] bg-gradient-to-b from-pink-50 to-white shadow-lg">
        <div className="relative p-8 text-center">
          <div className="absolute inset-0 overflow-hidden">
            {[...Array(12)].map((_, i) => (
              <div
                key={i}
                className="absolute rounded-full"
                style={{
                  width: `${Math.random() * 20 + 10}px`,
                  height: `${Math.random() * 20 + 10}px`,
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                  opacity: 0.3,
                  background: ["#b3476b", "#ec4899", "#f472b6"][i % 3],
                }}
              />
            ))}
          </div>

          <div className="relative z-10">
            <p className="text-4xl font-bold text-[#b3476b]">
              CELEBRATION
            </p>
            <h2 className="mt-4 text-5xl font-black text-[#b3476b] tracking-wider">
              {preview.title}
            </h2>
            <p className="mt-6 text-lg text-[#5d655f]">
              {preview.description || "A moment of pure joy"}
            </p>

            <div className="mt-6 flex items-center justify-center gap-2">
              <div className="h-px flex-1 bg-[#b3476b]" />
              <span className="text-2xl text-[#b3476b]">✿</span>
              <div className="h-px flex-1 bg-[#b3476b]" />
            </div>
          </div>
        </div>

        <div className="border-t-4 border-[#b3476b] bg-white p-4">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="bg-pink-50 p-3 text-center border border-pink-200">
              <p className="text-xs font-semibold text-[#b3476b]">Photos</p>
            </div>
            <div className="bg-pink-50 p-3 text-center border border-pink-200">
              <p className="text-xs font-semibold text-[#b3476b]">Memories</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TravelJournalPreview({
  template,
  preview,
}: {
  template: OccasionTemplate;
  preview: OccasionPreviewState;
}) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#316b7d]">
            Live preview
          </p>
          <p className="mt-1 text-sm text-[#6c6256]">
            Place, date, notes, and album links.
          </p>
        </div>
        <span className="w-fit border border-[#316b7d] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#316b7d]">
          {template.name}
        </span>
      </div>

      <div className="overflow-hidden border border-[#d5c7b3] bg-gradient-to-br from-[#f0f6f9] to-white shadow-sm">
        <div className="p-6">
          <div className="grid md:grid-cols-[2fr_1fr] gap-6">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#316b7d]">
                📍 TRAVEL JOURNAL
              </p>
              <h2 className="mt-4 text-4xl font-bold text-[#316b7d]">
                {preview.title}
              </h2>
              <p className="mt-3 text-sm text-[#5d655f]">
                {preview.description || "A journey to remember"}
              </p>

              <div className="mt-6 space-y-3 border-l-4 border-[#316b7d] pl-4">
                <div>
                  <p className="text-xs font-semibold text-[#316b7d]">ROUTE</p>
                  <p className="text-sm text-[#6c6256]">Travel route details</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#316b7d]">WEATHER</p>
                  <p className="text-sm text-[#6c6256]">Clear skies, pleasant mood</p>
                </div>
              </div>
            </div>

            <div className="bg-white border-2 border-dashed border-[#316b7d]/30 p-4 rounded">
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#316b7d]">
                📅 When
              </p>
              <p className="mt-2 text-sm font-semibold text-[#17221c]">
                {preview.eventDate
                  ? new Intl.DateTimeFormat("en", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    }).format(new Date(preview.eventDate))
                  : "Date TBD"}
              </p>
              <p className="mt-3 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#316b7d]">
                📸 Photos
              </p>
              <p className="mt-2 text-sm text-[#6c6256]">Gallery coming soon</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MilestoneLetterPreview({
  template,
  preview,
}: {
  template: OccasionTemplate;
  preview: OccasionPreviewState;
}) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#87533f]">
            Live preview
          </p>
          <p className="mt-1 text-sm text-[#6c6256]">
            Letter-like format for emotional milestones.
          </p>
        </div>
        <span className="w-fit border border-[#87533f] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#87533f]">
          {template.name}
        </span>
      </div>

      <div className="overflow-hidden border-8 border-double border-[#87533f]/40 bg-[#fffcf7] shadow-md">
        <div className="p-8 font-serif">
          <p className="text-sm text-[#87533f]">Dear little one,</p>

          <p className="mt-6 leading-8 text-base text-[#5d655f]">
            {preview.description || "This is a letter written with love and hope for the future. A moment captured in time, a promise made from the heart."}
          </p>

          <div className="mt-8 border-l-4 border-[#87533f]/30 pl-4">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#87533f]">
              A promise
            </p>
            <p className="mt-3 leading-7 text-sm text-[#5d655f]">
              We promise to cherish this moment, to remember how you were before we met.
            </p>
          </div>

          <div className="mt-10">
            <p className="text-sm text-[#87533f]">With love,</p>
            <p className="mt-4 font-semibold italic text-[#87533f]">
              {preview.title}
            </p>
          </div>

          <p className="mt-6 border-t border-[#87533f]/20 pt-4 text-xs text-[#8f7c63]">
            {preview.eventDate
              ? new Intl.DateTimeFormat("en", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                }).format(new Date(preview.eventDate))
              : "Date to be filled"}
          </p>
        </div>
      </div>
    </div>
  );
}

function PhotoFirstPreview({
  template,
  preview,
}: {
  template: OccasionTemplate;
  preview: OccasionPreviewState;
}) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#2f5d50]">
            Live preview
          </p>
          <p className="mt-1 text-sm text-[#6c6256]">
            Large hero image with text overlay.
          </p>
        </div>
        <span className="w-fit border border-[#2f5d50] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#2f5d50]">
          {template.name}
        </span>
      </div>

      <div className="overflow-hidden border border-[#d5c7b3] bg-white shadow-sm">
        <div className="relative min-h-[280px] bg-[#e7ddcc]">
          {preview.coverImageUrl ? (
            <img
              src={preview.coverImageUrl}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[#8f7c63]">
              Hero image
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent" />
          <div className="absolute inset-0 flex flex-col items-end justify-end p-5">
            <div className="max-w-xs text-right text-white">
              <p className="text-xs font-semibold uppercase tracking-wide">
                Photo story
              </p>
              <h3 className="mt-3 text-2xl font-semibold">{preview.title}</h3>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MagazineFeaturePreview({
  template,
  preview,
}: {
  template: OccasionTemplate;
  preview: OccasionPreviewState;
}) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#344c77]">
            Live preview
          </p>
          <p className="mt-1 text-sm text-[#6c6256]">
            Editorial layout with feature image.
          </p>
        </div>
        <span className="w-fit border border-[#344c77] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#344c77]">
          {template.name}
        </span>
      </div>

      <div className="overflow-hidden border border-[#d5c7b3] bg-white shadow-sm">
        <div className="grid md:grid-cols-[1fr_0.8fr]">
          <div className="p-5 md:border-r md:border-[#d5c7b3]">
            <p
              className="text-xs font-semibold uppercase tracking-[0.18em]"
              style={{ color: preview.accentColor }}
            >
              Feature / {preview.category}
            </p>
            <h2 className="mt-4 text-4xl font-semibold leading-tight text-[#17221c]">
              {preview.title}
            </h2>
            {preview.quote ? (
              <blockquote
                className="mt-6 border-l-4 bg-[#fffaf1] p-3 text-lg leading-8 text-[#38423c]"
                style={{ borderColor: preview.accentColor }}
              >
                &quot;{preview.quote}&quot;
              </blockquote>
            ) : null}
          </div>
          <div className="bg-[#e7ddcc] min-h-[240px]">
            {preview.coverImageUrl ? (
              <img
                src={preview.coverImageUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#8f7c63]">
                Feature image
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function InvitationPreview({
  template,
  preview,
}: {
  template: OccasionTemplate;
  preview: OccasionPreviewState;
}) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a6a2f]">
            Live preview
          </p>
          <p className="mt-1 text-sm text-[#6c6256]">
            Formal centered ceremonial layout.
          </p>
        </div>
        <span className="w-fit border border-[#9a6a2f] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#9a6a2f]">
          {template.name}
        </span>
      </div>

      <div className="overflow-hidden border-[12px] border-double border-[#9a6a2f] bg-[#fffaf1] shadow-sm">
        <div className="p-8 text-center">
          <p
            className="text-xs font-semibold uppercase tracking-[0.32em]"
            style={{ color: preview.accentColor }}
          >
            You are invited to remember
          </p>
          <h2 className="mt-6 text-4xl font-semibold leading-tight text-[#17221c]">
            {preview.title}
          </h2>
          <p className="mx-auto mt-6 max-w-md border-y border-[#d5c7b3] py-4 text-sm text-[#6c6256]">
            {preview.category}
          </p>
          {preview.quote ? (
            <p className="mx-auto mt-6 max-w-md text-lg leading-8 text-[#38423c]">
              &quot;{preview.quote}&quot;
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function TimelinePreview({
  template,
  preview,
}: {
  template: OccasionTemplate;
  preview: OccasionPreviewState;
}) {
  return (
    <div className="grid gap-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#6b4f8a]">
            Live preview
          </p>
          <p className="mt-1 text-sm text-[#6c6256]">
            Chronological timeline with chapters.
          </p>
        </div>
        <span className="w-fit border border-[#6b4f8a] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#6b4f8a]">
          {template.name}
        </span>
      </div>

      <div className="overflow-hidden border border-[#d5c7b3] bg-white shadow-sm">
        <div className="md:grid md:grid-cols-[1fr_1fr] md:gap-6 p-5">
          <div className="bg-[#e7ddcc] min-h-[200px] md:min-h-0 md:mb-0 mb-5">
            {preview.coverImageUrl ? (
              <img
                src={preview.coverImageUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-[#8f7c63]">
                Timeline image
              </div>
            )}
          </div>
          <div>
            <h2 className="text-3xl font-semibold text-[#17221c]">
              {preview.title}
            </h2>
            <div className="mt-4 space-y-3 border-l-4 pl-4" style={{ borderColor: preview.accentColor }}>
              {[1, 2, 3].map((i) => (
                <div key={i}>
                  <p className="text-xs font-semibold uppercase" style={{ color: preview.accentColor }}>
                    Chapter {i}
                  </p>
                  <p className="text-sm text-[#5d655f]">Timeline event</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TemplateLivePreview({
  template,
  preview,
}: {
  template: OccasionTemplate;
  preview: OccasionPreviewState;
}) {
  if (template.key === "red-dot-journey") {
    return <RedDotJourneyPreview template={template} preview={preview} />;
  }

  if (template.key === "photo-first") {
    return <PhotoFirstPreview template={template} preview={preview} />;
  }

  if (template.key === "magazine-feature") {
    return <MagazineFeaturePreview template={template} preview={preview} />;
  }

  if (template.key === "invitation") {
    return <InvitationPreview template={template} preview={preview} />;
  }

  if (template.key === "timeline") {
    return <TimelinePreview template={template} preview={preview} />;
  }

  if (template.key === "classic-story") {
    return <ClassicStoryPreview template={template} preview={preview} />;
  }

  if (template.key === "family-scrapbook") {
    return <FamilyScrapbookPreview template={template} preview={preview} />;
  }

  if (template.key === "minimal-gallery") {
    return <MinimalGalleryPreview template={template} preview={preview} />;
  }

  if (template.key === "celebration") {
    return <CelebrationPreview template={template} preview={preview} />;
  }

  if (template.key === "travel-journal") {
    return <TravelJournalPreview template={template} preview={preview} />;
  }

  if (template.key === "milestone-letter") {
    return <MilestoneLetterPreview template={template} preview={preview} />;
  }

  // Default fallback
  return <GenericPreview template={template} preview={preview} />;
}

function GenericPreview({
  template,
  preview,
}: {
  template: OccasionTemplate;
  preview: OccasionPreviewState;
}) {
  const compact =
    template.key === "milestone-letter" ||
    template.key === "minimal-gallery";
  const isEditorial = template.key === "celebration";
  const previewDate = preview.eventDate
    ? new Intl.DateTimeFormat("en", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(new Date(preview.eventDate))
    : "Event date";

  return (
    <div className="grid gap-3">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#8f4c3a]">
            Live preview
          </p>
          <p className="mt-1 text-sm text-[#6c6256]">
            Approximate page feel before the occasion is created.
          </p>
        </div>
        <span className="w-fit border border-[#d5c7b3] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#23362c]">
          {template.name}
        </span>
      </div>

      <div className="overflow-hidden border border-[#d5c7b3] bg-white shadow-sm">
        <div
          className={`grid gap-0 ${
            compact ? "md:grid-cols-[0.8fr_1.2fr]" : "md:grid-cols-[1fr_1fr]"
          }`}
        >
          <div
            className={`bg-[#e7ddcc] ${
              isEditorial ? "min-h-[260px]" : "min-h-[210px]"
            }`}
          >
            {preview.coverImageUrl ? (
              <img
                src={preview.coverImageUrl}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[210px] items-center justify-center px-6 text-center text-xs font-semibold uppercase tracking-[0.18em] text-[#8f7c63]">
                Cover image preview
              </div>
            )}
          </div>

          <div className="p-5">
            <div className="flex flex-wrap gap-2">
              <span
                className="border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em]"
                style={{
                  borderColor: preview.accentColor,
                  color: preview.accentColor,
                }}
              >
                Dedicated Page
              </span>
              <span className="border border-[#d5c7b3] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#23362c]">
                {preview.category}
              </span>
            </div>

            <p
              className="mt-5 text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ color: preview.accentColor }}
            >
              {preview.subtitle}
            </p>
            <h5 className="mt-3 text-3xl font-semibold leading-tight text-[#17221c]">
              {preview.title}
            </h5>
            <p className="mt-3 text-sm text-[#6c6256]">
              {previewDate}
              {preview.location ? ` · ${preview.location}` : ""}
            </p>

            {preview.quote ? (
              <p className="mt-4 border-l-4 bg-[#fffaf1] p-3 text-sm leading-6 text-[#38423c]" style={{ borderColor: preview.accentColor }}>
                &quot;{preview.quote}&quot;
              </p>
            ) : null}

            <p className="mt-4 line-clamp-3 text-sm leading-6 text-[#5d655f]">
              {preview.description}
            </p>
          </div>
        </div>

        <div className="border-t border-[#eadfce] bg-[#fbf8f1] p-4">
          <p
            className="text-xs font-semibold uppercase tracking-[0.18em]"
            style={{ color: preview.accentColor }}
          >
            {preview.sectionTitle}
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div key={item} className="bg-white p-3 shadow-sm">
                <div className="aspect-[4/3] bg-[#e7ddcc]" />
                <p className="mt-3 text-sm font-semibold text-[#243029]">
                  Photo Album
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
