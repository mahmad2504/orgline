import { NextResponse } from "next/server";
import { getCurrentUser, getPersonForUser } from "@/lib/auth";
import { getPerson, isInSubtree, listChartChildren } from "@/lib/org";

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const managerId = new URL(request.url).searchParams.get("managerId")?.trim() ?? "";
  if (!managerId || !getPerson(managerId)) {
    return NextResponse.json({ error: "Manager was not found." }, { status: 404 });
  }

  if (!user.isAdmin) {
    const person = getPersonForUser(user.id);
    if (!person || !isInSubtree(person.id, managerId)) {
      return NextResponse.json({ error: "Manager was not found." }, { status: 404 });
    }
  }

  return NextResponse.json({ children: listChartChildren(managerId) });
}
