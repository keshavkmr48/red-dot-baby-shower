import { NextResponse } from "next/server";
import { getSupabaseAdmin, slugify, type Album } from "@/lib/memories";
import { requireAdmin } from "@/lib/admin-auth";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id } = await params;
  const body = await request.json();
  const title = body.title === undefined ? undefined : String(body.title).trim();

  const updates: Partial<Album> = {};

  if (title !== undefined) {
    if (!title) {
      return NextResponse.json({ error: "Album title is required." }, { status: 400 });
    }

    updates.title = title;
    updates.slug = slugify(title) || `album-${Date.now()}`;
  }

  if (body.category !== undefined) {
    const category = String(body.category || "").trim();
    updates.category = category || null;
  }

  if (body.event_date !== undefined) {
    updates.event_date = body.event_date ? String(body.event_date) : null;
  }

  if (body.description !== undefined) {
    const description = String(body.description || "").trim();
    updates.description = description || null;
  }

  if (body.cover_photo_url !== undefined) {
    const coverPhotoUrl = String(body.cover_photo_url || "").trim();
    updates.cover_photo_url = coverPhotoUrl || null;
  }

  if (body.visibility !== undefined) {
    const visibility = String(body.visibility || "draft");
    if (!["draft", "public", "hidden"].includes(visibility)) {
      return NextResponse.json({ error: "Invalid visibility." }, { status: 400 });
    }
    updates.visibility = visibility as Album["visibility"];
  }

  if (body.contribution_enabled !== undefined) {
    updates.contribution_enabled = Boolean(body.contribution_enabled);
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("albums")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data: data as Album });
}
