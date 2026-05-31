import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  getSupabaseAdmin,
  listCategories,
  slugify,
  type Category,
} from "@/lib/memories";

export async function GET() {
  const categories = await listCategories();
  return NextResponse.json({ data: categories });
}

export async function POST(request: Request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const body = await request.json();
  const name = String(body.name || "").trim();

  if (!name) {
    return NextResponse.json({ error: "Category name is required." }, { status: 400 });
  }

  const slug = slugify(name);
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("categories")
    .insert([{ name, slug }])
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      {
        error: error.message,
        hint: "Run the categories migration before creating managed categories.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ data: data as Category }, { status: 201 });
}
