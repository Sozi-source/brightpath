import { createClient } from "@/lib/supabase/server";
import { NextResponse, type NextRequest } from "next/server";

function sanitizeIndexArray(input: unknown, maxLen = 250): number[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<number>();
  for (const val of input) {
    if (typeof val === "number" && Number.isInteger(val) && val >= 0 && val < 5000) {
      seen.add(val);
      if (seen.size >= maxLen) break;
    }
  }
  return Array.from(seen).sort((a, b) => a - b);
}

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ synced: false });
  }

  try {
    const { data, error } = await supabase
      .from("reading_progress")
      .select("last_section_index, visited_sections, bookmarked_sections")
      .eq("student_id", user.id)
      .eq("project_id", id)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ synced: false });
    }

    return NextResponse.json({
      synced: true,
      lastSectionIndex: Number(data.last_section_index || 0),
      visitedSections: sanitizeIndexArray(data.visited_sections),
      bookmarkedSections: sanitizeIndexArray(data.bookmarked_sections),
    });
  } catch {
    return NextResponse.json({ synced: false });
  }
}

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ synced: false });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      lastSectionIndex?: unknown;
      visitedSections?: unknown;
      bookmarkedSections?: unknown;
    };

    const lastSectionIndex =
      typeof body.lastSectionIndex === "number" && Number.isInteger(body.lastSectionIndex) && body.lastSectionIndex >= 0
        ? body.lastSectionIndex
        : 0;
    const visitedSections = sanitizeIndexArray(body.visitedSections);
    const bookmarkedSections = sanitizeIndexArray(body.bookmarkedSections);

    const { error } = await supabase.from("reading_progress").upsert(
      {
        student_id: user.id,
        project_id: id,
        last_section_index: lastSectionIndex,
        visited_sections: visitedSections,
        bookmarked_sections: bookmarkedSections,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "student_id,project_id" }
    );

    return NextResponse.json({ synced: !error });
  } catch {
    return NextResponse.json({ synced: false });
  }
}
