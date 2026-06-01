import { NextResponse } from "next/server";
import { getSupabaseAdmin, type Occasion } from "@/lib/memories";
import { requireAdmin } from "@/lib/admin-auth";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const { id } = await params;
  const body = await request.json();
  const visibility = body.visibility ? String(body.visibility).trim() : undefined;

  if (!visibility) {
    return NextResponse.json(
      { error: "Visibility is required." },
      { status: 400 }
    );
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("occasions")
    .update({ visibility })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({ data: data as Occasion }, { status: 200 });
}
