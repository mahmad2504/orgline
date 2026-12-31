import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getChartFocus } from "@/lib/org";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const personId = new URL(request.url).searchParams.get("personId")?.trim() ?? "";
  const focus = personId ? getChartFocus(personId) : null;
  if (!focus) {
    return NextResponse.json({ error: "Person was not found." }, { status: 404 });
  }

  return NextResponse.json(focus);
}
