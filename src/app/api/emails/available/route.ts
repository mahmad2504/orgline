import { NextResponse } from "next/server";
import { getCurrentUser, getPersonForUser } from "@/lib/auth";
import { searchAvailableEmails } from "@/lib/emails";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const person = getPersonForUser(user.id);
  if (!user.isAdmin && !person?.canUpdateSubtree) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const query = new URL(request.url).searchParams.get("q") ?? "";
  return NextResponse.json({ results: searchAvailableEmails(query) });
}
