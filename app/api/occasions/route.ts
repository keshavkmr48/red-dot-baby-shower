import { NextResponse } from "next/server";
import {
  buildTemplateConfig,
  defaultTemplateKey,
  occasionTemplates,
} from "@/lib/occasion-templates";
import {
  getSupabaseAdmin,
  listOccasions,
  normalizeDedicatedPageUrl,
  slugify,
  type Occasion,
} from "@/lib/memories";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  const occasions = await listOccasions();
  return NextResponse.json({ data: occasions });
}

export async function POST(request: Request) {
  const authError = await requireAdmin();
  if (authError) return authError;

  const body = await request.json();
  const title = String(body.title || "").trim();
  const category = String(body.category || "").trim();
  const description = String(body.description || "").trim();
  const dedicatedPageUrl = normalizeDedicatedPageUrl(
    String(body.dedicated_page_url || "")
  );
  const eventDate = body.event_date ? String(body.event_date) : null;
  const templateKey = occasionTemplates.some(
    (template) => template.key === body.template_key
  )
    ? body.template_key
    : defaultTemplateKey;
  const templateConfig = buildTemplateConfig(
    body.template_config && typeof body.template_config === "object"
      ? body.template_config
      : {
          subtitle: body.template_subtitle,
          quote: body.template_quote,
          location: body.template_location,
          accentColor: body.template_accent_color,
          sectionTitle: body.template_section_title,
          closingNote: body.template_closing_note,
        }
  );

  if (!title) {
    return NextResponse.json({ error: "Occasion title is required." }, { status: 400 });
  }

  if (!category) {
    return NextResponse.json({ error: "Occasion category is required." }, { status: 400 });
  }

  const reservedPaths = ["/", "/api", "/memories", "/red-dot-baby-shower"];
  if (
    dedicatedPageUrl &&
    reservedPaths.some(
      (path) => dedicatedPageUrl === path || dedicatedPageUrl.startsWith(`${path}/`)
    )
  ) {
    return NextResponse.json(
      {
        error:
          "Choose a custom URL outside /, /api, /memories, and /red-dot-baby-shower.",
      },
      { status: 400 }
    );
  }

  const slugBase = slugify(title);
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from("occasions")
    .insert([
      {
        title,
        slug: slugBase || `occasion-${Date.now()}`,
        category,
        event_date: eventDate,
        description: description || null,
        cover_image_url: body.cover_image_url || null,
        dedicated_page_url: dedicatedPageUrl || null,
        is_custom_page: Boolean(dedicatedPageUrl),
        template_key: templateKey,
        template_config: templateConfig,
        visibility: body.visibility || "draft",
      },
    ])
    .select("*")
    .single();

  if (error) {
    return NextResponse.json(
      {
        error: error.message,
        hint:
          "Create the occasions table and run the template migration before creating occasion links.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ data: data as Occasion }, { status: 201 });
}
