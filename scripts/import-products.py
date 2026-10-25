#!/usr/bin/env python3
"""
Bulk-import products from local photos into Supabase.

    python3 scripts/import-products.py path/to/manifest.json [--dry-run]

The manifest lists products and their photos (first photo = cover). Each photo is
resized/compressed to 1600/960/480px WebP — the same naming the admin uploader and
image loader use — and uploaded to the `media` bucket with the service-role key
from .env.local. Re-running is safe: products whose slug already exists are skipped.

Manifest shape:
{
  "photo_dir": "~/Downloads",
  "new_categories": [{"slug": "fancy-sarees", "name": "Fancy", "parent": "sarees", "description": "..."}],  # omit "parent" for a new top-level section
  "renames": [{"slug": "silk-saree", "name": "Silk Saree – Olive Green"}],
  "products": [{
    "slug": "...", "name": "...", "category": "<category slug>", "price": 2500,
    "description": "...", "fabric": "...", "fabric_story": "...", "care": "...",
    "styling": "...", "draping": "...", "colour": ["Red", "#c0242c"],
    "tags": ["..."], "occasions": ["festive"], "featured": true, "published": true,
    "images": [{"file": "Foo F.png", "alt": "...", "ai": false}]
  }]
}
"""
import io
import json
import os
import sys
import urllib.error
import urllib.request
import uuid

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV = dict(
    line.split("=", 1)
    for line in open(os.path.join(ROOT, ".env.local")).read().splitlines()
    if "=" in line and not line.lstrip().startswith("#")
)
URL, KEY = ENV["NEXT_PUBLIC_SUPABASE_URL"], ENV["SUPABASE_SERVICE_ROLE_KEY"]
AUTH = {"apikey": KEY, "Authorization": f"Bearer {KEY}"}
WIDTHS = [(1600, 82), (960, 80), (480, 76)]


def api(method, path, body=None, raw=None, headers=None):
    data = raw if raw is not None else (json.dumps(body).encode() if body is not None else None)
    h = {**AUTH, **(headers or {})}
    if raw is None and body is not None:
        h["Content-Type"] = "application/json"
        h.setdefault("Prefer", "return=representation")
    req = urllib.request.Request(URL + path, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(req) as r:
            text = r.read().decode()
            return json.loads(text) if text else None
    except urllib.error.HTTPError as e:
        sys.exit(f"✖ {method} {path} → {e.code} {e.read().decode()[:300]}")


def webp_variants(path):
    im = Image.open(path)
    if im.mode in ("RGBA", "LA", "P"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, (250, 246, 239))
        bg.paste(im, mask=im.split()[-1])
        im = bg
    else:
        im = im.convert("RGB")
    out = {}
    for w, q in WIDTHS:
        t = im.copy()
        if t.width > w:
            t = t.resize((w, round(t.height * w / t.width)), Image.LANCZOS)
        buf = io.BytesIO()
        t.save(buf, "WEBP", quality=q, method=6)
        out[w] = buf.getvalue()
    return out


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    manifest = json.load(open(sys.argv[1]))
    dry = "--dry-run" in sys.argv
    photo_dir = os.path.expanduser(manifest.get("photo_dir", "~/Downloads"))

    cats = {c["slug"]: c for c in api("GET", "/rest/v1/categories?select=id,slug,parent_id,sort")}
    occ = {o["slug"]: o["id"] for o in api("GET", "/rest/v1/occasions?select=id,slug")}
    existing = {p["slug"] for p in api("GET", "/rest/v1/products?select=slug")}

    # ---- validate everything before touching the database
    new_cat_slugs = {c["slug"] for c in manifest.get("new_categories", [])}
    errors = []
    for c in manifest.get("new_categories", []):
        if c.get("parent") and c["parent"] not in cats and c["parent"] not in new_cat_slugs:
            errors.append(f"category {c['slug']}: unknown parent {c['parent']}")
    seen_names = set()
    for p in manifest["products"]:
        if p["category"] not in cats and p["category"] not in new_cat_slugs:
            errors.append(f"{p['slug']}: unknown category {p['category']}")
        errors += [f"{p['slug']}: unknown occasion {o}" for o in p.get("occasions", []) if o not in occ]
        errors += [f"{p['slug']}: missing photo {i['file']}" for i in p["images"] if not os.path.exists(os.path.join(photo_dir, i["file"]))]
        if p["name"].lower() in seen_names:
            errors.append(f"duplicate name in manifest: {p['name']}")
        seen_names.add(p["name"].lower())
    if errors:
        sys.exit("✖ Manifest problems:\n  " + "\n  ".join(errors))
    if dry:
        print(f"✓ Manifest OK: {len(manifest['products'])} products, {sum(len(p['images']) for p in manifest['products'])} photos")
        return

    # ---- categories + renames
    for c in manifest.get("new_categories", []):
        if c["slug"] in cats:
            continue
        parent_id = cats[c["parent"]]["id"] if c.get("parent") else None  # no parent = new top-level section
        siblings = [x["sort"] for x in cats.values() if x["parent_id"] == parent_id]
        row = api("POST", "/rest/v1/categories", body={
            "slug": c["slug"], "name": c["name"], "description": c.get("description"),
            "parent_id": parent_id, "sort": max(siblings, default=0) + 1,
        })[0]
        cats[c["slug"]] = row
        print(f"✓ new category {c['name']} ({c['slug']})")
    for r in manifest.get("renames", []):
        api("PATCH", f"/rest/v1/products?slug=eq.{r['slug']}", body={"name": r["name"]})
        print(f"✓ renamed {r['slug']} → {r['name']}")

    # ---- products
    for p in manifest["products"]:
        if p["slug"] in existing:
            print(f"• skip {p['name']} (already exists)")
            continue
        pid = str(uuid.uuid4())
        images = []
        for i, img in enumerate(p["images"]):
            base = f"products/{pid}/{uuid.uuid4()}"
            urls = {}
            for w, data in webp_variants(os.path.join(photo_dir, img["file"])).items():
                api("POST", f"/storage/v1/object/media/{base}-{w}.webp", raw=data,
                    headers={"Content-Type": "image/webp", "Cache-Control": "max-age=31536000"})
                urls[w] = f"{URL}/storage/v1/object/public/media/{base}-{w}.webp"
            images.append({
                "id": str(uuid.uuid4()), "product_id": pid, "url": urls[1600], "url_md": urls[960], "url_sm": urls[480],
                "storage_path": base, "alt": img["alt"], "sort": i, "is_cover": i == 0, "is_ai": bool(img.get("ai")),
            })
        api("POST", "/rest/v1/products", body={
            "id": pid, "slug": p["slug"], "name": p["name"], "category_id": cats[p["category"]]["id"], "price": p["price"],
            "description": p.get("description"), "fabric": p.get("fabric"), "fabric_story": p.get("fabric_story"),
            "care": p.get("care"), "styling_tips": p.get("styling"), "draping_guide": p.get("draping"),
            "stock_status": "in_stock", "is_featured": bool(p.get("featured")), "is_published": p.get("published", True), "tags": p.get("tags", []),
        })
        api("POST", "/rest/v1/product_images", body=images)
        colour = p.get("colour")
        api("POST", "/rest/v1/product_variants", body=[{
            "product_id": pid, "colour": colour[0] if colour else None, "colour_hex": colour[1] if colour else None,
            "size": size, "stock_status": "in_stock",
        } for size in (p.get("sizes") or [None])])
        if p.get("occasions"):
            api("POST", "/rest/v1/product_occasions", body=[{"product_id": pid, "occasion_id": occ[o]} for o in p["occasions"]])
        print(f"✓ {p['name']} → {p['category']} (₹{p['price']:,}), {len(images)} photos{'' if p.get('published', True) else ', hidden'}")


if __name__ == "__main__":
    main()
