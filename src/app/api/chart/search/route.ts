import { NextResponse } from "next/server";
import { getCurrentUser, getPersonForUser } from "@/lib/auth";
import { searchChartPeople } from "@/lib/org";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const query = new URL(request.url).searchParams.get("q") ?? "";
  if (user.isAdmin) {
    return NextResponse.json({ results: searchChartPeople(query) });
  }

  const person = getPersonForUser(user.id);
  if (!person) {
    return NextResponse.json({ results: [] });
  }

  return NextResponse.json({ results: searchChartPeople(query, person.id) });
}
