import { NextResponse } from "next/server";
import { getPublicStorageUrl, getSupabaseAdmin, slugify } from "@/lib/memories";
import { isAdminAuthenticated } from "@/lib/admin-auth";

const PHOTO_BUCKET = "event-photos";

async function ensurePhotoBucket() {
  const supabase = getSupabaseAdmin();
  const { data: buckets } = await supabase.storage.listBuckets();
  const bucketExists = buckets?.some((bucket) => bucket.name === PHOTO_BUCKET);

  if (!bucketExists) {
    await supabase.storage.createBucket(PHOTO_BUCKET, { public: true });
  }
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const albumId = String(formData.get("album_id") || "");
  const caption = String(formData.get("caption") || "").trim();
  const captions = JSON.parse(String(formData.get("captions") || "[]")) as string[];
  const makeCoverIndex = Number(formData.get("make_cover_index"));
  const uploadedBy = String(formData.get("uploaded_by") || "").trim();
  const source = String(formData.get("source") || "admin") === "guest" ? "guest" : "admin";
  const isAdminUpload = await isAdminAuthenticated();
  const files = formData
    .getAll("photos")
    .filter((value): value is File => value instanceof File);

  if (!albumId) {
    return NextResponse.json({ error: "Album id is required." }, { status: 400 });
  }

  if (files.length === 0) {
    return NextResponse.json({ error: "At least one photo is required." }, { status: 400 });
  }

  if (source === "admin" && !isAdminUpload) {
    return NextResponse.json({ error: "Admin passcode required." }, { status: 401 });
  }

  if (source === "guest") {
    const { data: album, error: albumError } = await getSupabaseAdmin()
      .from("albums")
      .select("visibility, contribution_enabled")
      .eq("id", albumId)
      .single();

    if (albumError || !album?.contribution_enabled || album.visibility === "draft") {
      return NextResponse.json(
        { error: "This album is not accepting guest uploads." },
        { status: 403 }
      );
    }
  }

  await ensurePhotoBucket();

  const supabase = getSupabaseAdmin();
  const inserted = [];
  let coverPhotoUrl = "";

  const { count } = await supabase
    .from("photos")
    .select("*", { count: "exact", head: true })
    .eq("album_id", albumId);

  for (const [index, file] of files.entries()) {
    const extension = file.name.split(".").pop() || "jpg";
    const safeName = slugify(file.name.replace(/\.[^.]+$/, "")) || "photo";
    const path = `albums/${albumId}/${Date.now()}-${safeName}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from(PHOTO_BUCKET)
      .upload(path, file, {
        contentType: file.type || "image/jpeg",
      });

    if (uploadError) {
      return NextResponse.json({ error: uploadError.message }, { status: 500 });
    }

    const imageUrl = getPublicStorageUrl(PHOTO_BUCKET, path);
    const photoCaption = (captions[index] || caption).trim();

    const { data, error } = await supabase
      .from("photos")
      .insert([
        {
          album_id: albumId,
          image_url: imageUrl,
          caption: photoCaption || null,
          uploaded_by: uploadedBy || null,
          display_order: (count || 0) + index + 1,
          status: source === "guest" ? "pending" : "approved",
          source,
          approved_at: source === "guest" ? null : new Date().toISOString(),
        },
      ])
      .select("*")
      .single();

    if (error) {
      return NextResponse.json(
        {
          error: error.message,
          hint: "Create the photos table in Supabase before uploading album photos.",
        },
        { status: 500 }
      );
    }

    inserted.push(data);

    if (source === "admin" && index === makeCoverIndex) {
      coverPhotoUrl = imageUrl;
    }
  }

  if (source === "admin" && coverPhotoUrl) {
    await supabase
      .from("albums")
      .update({ cover_photo_url: coverPhotoUrl })
      .eq("id", albumId);
  }

  return NextResponse.json({ data: inserted }, { status: 201 });
}
