import { NextResponse } from "next/server";
import { getCurrentUser, getPersonForUser } from "@/lib/auth";
import { getPersonPhotoPath, isInSubtree } from "@/lib/org";
import { readPhotoFile } from "@/lib/photos";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ personId: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { personId } = await params;
  if (!user.isAdmin) {
    const person = getPersonForUser(user.id);
    if (!person || !isInSubtree(person.id, personId)) {
      return new NextResponse("Not found", { status: 404 });
    }
  }

  const photoPath = getPersonPhotoPath(personId);
  if (!photoPath) {
    return new NextResponse("Not found", { status: 404 });
  }

  const file = readPhotoFile(photoPath);
  if (!file) {
    return new NextResponse("Not found", { status: 404 });
  }

  return new NextResponse(file.buffer, {
    headers: {
      "Content-Type": file.type,
      "Cache-Control": "private, no-cache",
    },
  });
}
