import { NextResponse } from "next/server";
import {
  getSupabaseAdmin,
  listAlbums,
  slugify,
  type Album,
} from "@/lib/memories";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  const albums = await listAlbums();
  return NextResponse.json({ data: albums });
}

export async function POST(request: Request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const body = await request.json();
  const title = String(body.title || "").trim();
  const description = String(body.description || "").trim();
  const category = String(body.category || "").trim();
  const eventDate = body.event_date ? String(body.event_date) : null;

  if (!title) {
    return NextResponse.json({ error: "Album title is required." }, { status: 400 });
  }

  const slugBase = slugify(title);
  const slug = slugBase || `album-${Date.now()}`;
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("albums")
    .insert([
      {
        title,
        slug,
        category: category || null,
        event_date: eventDate,
        description: description || null,
        cover_photo_url: body.cover_photo_url || null,
        occasion_id: body.occasion_id || null,
        visibility: body.visibility || "draft",
        contribution_enabled: body.contribution_enabled ?? true,
      },
    ])
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      {
        error: error.message,
        hint: "Create the albums table in Supabase before using album creation.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ data: data as Album }, { status: 201 });
}
