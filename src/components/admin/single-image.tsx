"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ImagePlus, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { uploadImage, type UploadedImage } from "@/lib/admin/upload";
import { cn } from "@/lib/utils";

/** Small "tap to change photo" control used for categories, occasions, media and testimonials. */
export function SingleImage({
  url,
  folder,
  onUploaded,
  label,
  className,
  aspect = "aspect-[4/5]",
}: {
  url: string | null;
  folder: string;
  onUploaded: (img: UploadedImage) => void;
  label: string;
  className?: string;
  aspect?: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      onClick={() => ref.current?.click()}
      disabled={busy}
      className={cn("group relative w-full overflow-hidden rounded-lg border bg-sand", aspect, className)}
      aria-label={label}
    >
      {url && <Image src={url} alt="" fill sizes="240px" className="object-cover" />}
      <span className={cn("absolute inset-0 grid place-items-center bg-ink/0 text-ivory transition group-hover:bg-ink/40", !url && "text-ink")}>
        {busy ? <Loader2 className="size-6 animate-spin" /> : <ImagePlus className={cn("size-6", url && "opacity-0 group-hover:opacity-100")} />}
      </span>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setBusy(true);
          try {
            onUploaded(await uploadImage(f, folder));
          } catch (err) {
            toast.error((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      />
    </button>
  );
}
