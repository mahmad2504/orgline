import fs from "fs";
import path from "path";
import { uploadsDir } from "./db";

const MAX_BYTES = 2 * 1024 * 1024;
const ALLOWED: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

export function photoPublicUrl(personId: string, photoPath: string | null) {
  if (!photoPath) return null;
  let version = photoPath;
  try {
    version = `${photoPath}-${fs.statSync(path.join(uploadsDir(), photoPath)).mtimeMs}`;
  } catch {
    // Keep the stored path if the file is missing; the photo route will 404.
  }
  return `/api/photos/${personId}?v=${encodeURIComponent(version)}`;
}

export async function savePersonPhoto(personId: string, file: File | null) {
  if (!file || file.size === 0) return null;
  if (file.size > MAX_BYTES) {
    throw new Error("Picture must be 2 MB or smaller.");
  }
  const ext = ALLOWED[file.type];
  if (!ext) {
    throw new Error("Picture must be a JPEG, PNG, or WebP file.");
  }

  const filename = `${personId}${ext}`;
  const dest = path.join(uploadsDir(), filename);
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(dest, buffer);
  return filename;
}

export function deletePhotoFile(photoPath: string | null) {
  if (!photoPath) return;
  const dest = path.join(uploadsDir(), photoPath);
  if (fs.existsSync(dest)) {
    fs.unlinkSync(dest);
  }
}

export function readPhotoFile(photoPath: string) {
  const dest = path.join(uploadsDir(), photoPath);
  if (!fs.existsSync(dest)) return null;
  const ext = path.extname(photoPath).toLowerCase();
  const type =
    ext === ".png" ? "image/png" : ext === ".webp" ? "image/webp" : "image/jpeg";
  return { buffer: fs.readFileSync(dest), type };
}
