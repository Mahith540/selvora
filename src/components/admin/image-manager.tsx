"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowLeft, ArrowRight, GripVertical, ImagePlus, Loader2, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { uploadImage } from "@/lib/admin/upload";
import { cn } from "@/lib/utils";

export interface EditableImage {
  key: string;
  id?: string; // db id when saved
  url: string;
  urlMd: string | null;
  urlSm: string | null;
  storagePath: string | null;
  alt: string;
  isCover: boolean;
  isAi?: boolean;
}

/**
 * Drag-and-drop multi-upload with reorder (drag, or arrow buttons for keyboard/
 * older users), cover selection and alt text. Uploads start immediately.
 */
export function ImageManager({
  images,
  onChange,
  folder,
  defaultAlt,
  max = 12,
}: {
  images: EditableImage[];
  onChange: (next: EditableImage[]) => void;
  folder: string;
  defaultAlt: string;
  max?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<{ name: string; pct: number }[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const latest = useRef(images);
  useEffect(() => {
    latest.current = images;
  }, [images]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const withCover = (list: EditableImage[]) => (list.length && !list.some((i) => i.isCover) ? list.map((i, n) => ({ ...i, isCover: n === 0 })) : list);

  async function addFiles(files: FileList | File[]) {
    const list = [...files].filter((f) => f.type.startsWith("image/"));
    const room = max - latest.current.length;
    if (list.length > room) toast.warning(`Only ${room} more photo${room === 1 ? "" : "s"} allowed`);
    for (const file of list.slice(0, room)) {
      setUploading((u) => [...u, { name: file.name, pct: 0 }]);
      try {
        const up = await uploadImage(file, folder, (pct) => setUploading((u) => u.map((x) => (x.name === file.name ? { ...x, pct } : x))));
        const next = withCover([
          ...latest.current,
          { key: up.storagePath, url: up.url, urlMd: up.urlMd, urlSm: up.urlSm, storagePath: up.storagePath, alt: defaultAlt, isCover: false },
        ]);
        latest.current = next;
        onChange(next);
      } catch (e) {
        toast.error((e as Error).message);
      } finally {
        setUploading((u) => u.filter((x) => x.name !== file.name));
      }
    }
  }

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = images.findIndex((i) => i.key === e.active.id);
    const to = images.findIndex((i) => i.key === e.over!.id);
    onChange(arrayMove(images, from, to));
  };
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= images.length) return;
    onChange(arrayMove(images, i, j));
  };

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void addFiles(e.dataTransfer.files);
        }}
        className={cn("flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed bg-card p-6 text-center transition", dragOver && "border-madder bg-accent")}
      >
        <ImagePlus className="size-8 text-madder" aria-hidden />
        <p className="font-medium">Drag photos here</p>
        <p className="text-sm text-muted-foreground">JPG, PNG or HEIC from your phone · resized & compressed automatically</p>
        <button type="button" onClick={() => inputRef.current?.click()} className="mt-2 h-11 rounded-lg bg-ink px-5 font-medium text-ivory">
          Choose photos
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) void addFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {uploading.length > 0 && (
        <ul className="mt-3 space-y-2" aria-live="polite">
          {uploading.map((u) => (
            <li key={u.name} className="flex items-center gap-3 rounded-lg bg-muted px-3 py-2 text-sm">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              <span className="flex-1 truncate">{u.name}</span>
              <span>{u.pct}%</span>
            </li>
          ))}
        </ul>
      )}

      {images.length > 0 && (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={images.map((i) => i.key)} strategy={rectSortingStrategy}>
            <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {images.map((img, i) => (
                <SortableTile
                  key={img.key}
                  img={img}
                  index={i}
                  total={images.length}
                  onMove={(d) => move(i, d)}
                  onCover={() => onChange(images.map((x) => ({ ...x, isCover: x.key === img.key })))}
                  onRemove={() => onChange(withCover(images.filter((x) => x.key !== img.key)))}
                  onAlt={(alt) => onChange(images.map((x) => (x.key === img.key ? { ...x, alt } : x)))}
                  onAi={(isAi) => onChange(images.map((x) => (x.key === img.key ? { ...x, isAi } : x)))}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
    </div>
  );
}

function SortableTile({
  img,
  index,
  total,
  onMove,
  onCover,
  onRemove,
  onAlt,
  onAi,
}: {
  img: EditableImage;
  index: number;
  total: number;
  onMove: (d: number) => void;
  onCover: () => void;
  onRemove: () => void;
  onAlt: (alt: string) => void;
  onAi: (isAi: boolean) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: img.key });
  return (
    <li ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn("overflow-hidden rounded-xl border bg-card", isDragging && "z-10 shadow-xl ring-2 ring-madder")}>
      <div className="relative aspect-[3/4] bg-sand">
        <Image src={img.urlMd ?? img.url} alt={img.alt} fill sizes="200px" className="object-cover" />
        <button type="button" {...attributes} {...listeners} className="absolute left-2 top-2 grid size-10 cursor-grab touch-none place-items-center rounded-lg bg-card/90 shadow active:cursor-grabbing" aria-label={`Drag to reorder photo ${index + 1}`}>
          <GripVertical className="size-5" />
        </button>
        {img.isAi && <span className="absolute bottom-2 left-2 rounded-full bg-ink/80 px-2 py-0.5 text-xs font-semibold text-ivory">AI model</span>}
        {img.isCover ? (
          <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-madder px-2.5 py-1 text-xs font-semibold text-primary-foreground">
            <Star className="size-3.5 fill-current" aria-hidden /> Cover
          </span>
        ) : (
          <button type="button" onClick={onCover} className="absolute right-2 top-2 h-9 rounded-full bg-card/90 px-3 text-xs font-semibold shadow">
            Set as cover
          </button>
        )}
      </div>
      <div className="flex items-center gap-1 p-2">
        <button type="button" onClick={() => onMove(-1)} disabled={index === 0} className="grid size-10 place-items-center rounded-lg hover:bg-muted disabled:opacity-30" aria-label="Move earlier">
          <ArrowLeft className="size-4" />
        </button>
        <button type="button" onClick={() => onMove(1)} disabled={index === total - 1} className="grid size-10 place-items-center rounded-lg hover:bg-muted disabled:opacity-30" aria-label="Move later">
          <ArrowRight className="size-4" />
        </button>
        <button type="button" onClick={onRemove} className="ml-auto grid size-10 place-items-center rounded-lg text-destructive hover:bg-destructive/10" aria-label={`Remove photo ${index + 1}`}>
          <Trash2 className="size-4" />
        </button>
      </div>
      <label className="block px-2 pb-2">
        <span className="sr-only">Alt text for photo {index + 1}</span>
        <input value={img.alt} onChange={(e) => onAlt(e.target.value)} placeholder="Describe the photo" className="h-9 w-full rounded-md border bg-background px-2 text-sm" />
      </label>
      <label className="flex min-h-10 cursor-pointer items-center gap-2 border-t px-2 text-sm">
        <input type="checkbox" checked={Boolean(img.isAi)} onChange={(e) => onAi(e.target.checked)} className="size-4 accent-[var(--primary)]" />
        AI model photo
        <span className="text-muted-foreground">(shows a notice)</span>
      </label>
    </li>
  );
}
