/**
 * next/image loader that works on any host (no paid image optimisation needed).
 *
 * - Unsplash placeholders: ask Unsplash's CDN for the exact width.
 * - Our uploads: the admin uploader stores every image at 3 widths, named
 *   `<name>-480.webp`, `<name>-960.webp`, `<name>-1600.webp`. We pick the
 *   smallest one that covers the requested width.
 */
export const UPLOAD_WIDTHS = [480, 960, 1600] as const;

export default function selvoraLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  if (src.startsWith("https://images.unsplash.com/")) {
    const u = new URL(src);
    u.searchParams.set("w", String(width));
    u.searchParams.set("q", String(quality ?? 72));
    u.searchParams.set("auto", "format");
    return u.toString();
  }
  const m = src.match(/^(.*)-(480|960|1600)\.(webp|avif|jpg)$/);
  if (m) {
    const best = UPLOAD_WIDTHS.find((w) => w >= width) ?? UPLOAD_WIDTHS[UPLOAD_WIDTHS.length - 1];
    return `${m[1]}-${best}.${m[3]}`;
  }
  return src;
}
