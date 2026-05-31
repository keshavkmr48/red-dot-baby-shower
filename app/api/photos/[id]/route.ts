import { NextResponse } from "next/server";
import { getSupabaseAdmin, type AlbumPhoto } from "@/lib/memories";
import { requireAdmin } from "@/lib/admin-auth";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id } = await params;
  const body = await request.json();
  const updates: Partial<AlbumPhoto> = {};

  if (body.caption !== undefined) {
    const caption = String(body.caption || "").trim();
    updates.caption = caption || null;
  }

  if (body.uploaded_by !== undefined) {
    const uploadedBy = String(body.uploaded_by || "").trim();
    updates.uploaded_by = uploadedBy || null;
  }

  if (body.display_order !== undefined) {
    const displayOrder = Number(body.display_order);
    updates.display_order = Number.isFinite(displayOrder) ? displayOrder : null;
  }

  if (body.status !== undefined) {
    const status = String(body.status);
    if (!["pending", "approved", "rejected"].includes(status)) {
      return NextResponse.json({ error: "Invalid photo status." }, { status: 400 });
    }
    updates.status = status as AlbumPhoto["status"];
    updates.approved_at = status === "approved" ? new Date().toISOString() : null;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("photos")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data: data as AlbumPhoto });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id } = await params;
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("photos").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data: { id } });
}
