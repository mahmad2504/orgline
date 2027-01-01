import { NextResponse } from "next/server";
import { getCurrentUser, getPersonForUser } from "@/lib/auth";
import { getChartFocus } from "@/lib/org";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const personId = new URL(request.url).searchParams.get("personId")?.trim() ?? "";
  if (!personId) {
    return NextResponse.json({ error: "Person was not found." }, { status: 404 });
  }

  let rootPersonId: string | null = null;
  if (!user.isAdmin) {
    const person = getPersonForUser(user.id);
    if (!person) {
      return NextResponse.json({ error: "Person was not found." }, { status: 404 });
    }
    rootPersonId = person.id;
  }

  const focus = getChartFocus(personId, rootPersonId);
  if (!focus) {
    return NextResponse.json({ error: "Person was not found." }, { status: 404 });
  }

  return NextResponse.json(focus);
}
