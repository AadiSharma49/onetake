import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { draftProject } from "@/lib/ai/draft-project";

// Backs the "Draft with AI" button on the new-project form. Takes a short
// freeform description and returns a starting title/time limit/points/script
// the person can edit before creating the project.
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const prompt = String(body.prompt ?? "");

  try {
    const draft = await draftProject(prompt);
    return NextResponse.json(draft);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Draft failed" },
      { status: 502 },
    );
  }
}
