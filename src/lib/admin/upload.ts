"use client";

import imageCompression from "browser-image-compression";
import { UPLOAD_WIDTHS } from "@/lib/image-loader";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { MEDIA_BUCKET } from "@/lib/supabase/env";

export interface UploadedImage {
  url: string; // 1600w
  urlMd: string; // 960w
  urlSm: string; // 480w
  storagePath: string; // base path, without -<w>.webp
}

const MAX_INPUT_MB = 25;

/**
 * Resizes + compresses one photo into 3 WebP widths in the browser, then uploads
 * them. A typical 6 MB phone photo becomes ~40 KB / ~110 KB / ~250 KB.
 */
export async function uploadImage(file: File, folder: string, onProgress?: (pct: number) => void): Promise<UploadedImage> {
  const sb = getBrowserSupabase();
  if (!sb) throw new Error("Supabase is not configured");
  if (!file.type.startsWith("image/")) throw new Error(`${file.name} isn't an image`);
  if (file.size > MAX_INPUT_MB * 1024 * 1024) throw new Error(`${file.name} is larger than ${MAX_INPUT_MB} MB`);

  const id = crypto.randomUUID();
  const base = `${folder}/${id}`;
  const urls: string[] = [];

  for (const [i, w] of [...UPLOAD_WIDTHS].reverse().entries()) {
    const blob = await imageCompression(file, {
      maxWidthOrHeight: w === 1600 ? 2000 : Math.round(w * 1.34), // portrait 3:4 → long side
      maxSizeMB: w === 1600 ? 0.45 : w === 960 ? 0.18 : 0.07,
      fileType: "image/webp",
      initialQuality: 0.82,
      useWebWorker: true,
    });
    const path = `${base}-${w}.webp`;
    const { error } = await sb.storage.from(MEDIA_BUCKET).upload(path, blob, {
      contentType: "image/webp",
      cacheControl: "31536000",
      upsert: false,
    });
    if (error) throw new Error(`Upload failed: ${error.message}`);
    urls.push(sb.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl);
    onProgress?.(Math.round(((i + 1) / UPLOAD_WIDTHS.length) * 100));
  }

  const [lg, md, sm] = urls;
  return { url: lg, urlMd: md, urlSm: sm, storagePath: base };
}

/** Removes all size variants of an uploaded image. No-op for external (seed) URLs. */
export async function deleteImage(storagePath: string | null | undefined) {
  if (!storagePath) return;
  const sb = getBrowserSupabase();
  if (!sb) return;
  await sb.storage.from(MEDIA_BUCKET).remove(UPLOAD_WIDTHS.map((w) => `${storagePath}-${w}.webp`));
}
