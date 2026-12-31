import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { formatAllowedEmailsText, listAllAllowedEmails } from "@/lib/emails";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }
  if (!user.isAdmin) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  const text = formatAllowedEmailsText(listAllAllowedEmails());
  return new NextResponse(text, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": 'attachment; filename="approved-emails.txt"',
      "Cache-Control": "private, no-store",
    },
  });
}
