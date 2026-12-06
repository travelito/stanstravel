// Browser-only: turns any photo the browser can decode into WebP files for a
// review. Makes a "full" file (<= 100 KB) and a small "thumb" (~400 px).
// Drawing onto a canvas applies the EXIF rotation and drops all metadata.
import { MAX_REVIEW_PHOTO_BYTES } from "@/lib/reviews";

export class ReviewPhotoError extends Error {
  constructor(public code: "read" | "heic" | "webp" | "size") {
    super(code);
  }
}

type Decoded = { source: CanvasImageSource; width: number; height: number; close: () => void };

async function decode(file: File): Promise<Decoded> {
  // createImageBitmap honours the EXIF orientation by default.
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      /* fall through to <img> */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode"));
      el.src = url;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => {} };
  } catch {
    const heic = /heic|heif/i.test(file.type) || /\.(heic|heif)$/i.test(file.name);
    throw new ReviewPhotoError(heic ? "heic" : "read");
  } finally {
    URL.revokeObjectURL(url);
  }
}

function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/webp", quality));
}

async function renderWebp(
  img: Decoded,
  maxSide: number,
  qualities: number[],
  maxBytes: number
): Promise<Blob | null> {
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(img.source, 0, 0, canvas.width, canvas.height);
  for (const q of qualities) {
    const blob = await encode(canvas, q);
    if (!blob) return null;
    if (blob.type !== "image/webp") throw new ReviewPhotoError("webp"); // old Safari answers PNG
    if (blob.size <= maxBytes) return blob;
  }
  return null;
}

export async function processReviewPhoto(file: File): Promise<{ full: Blob; thumb: Blob }> {
  const img = await decode(file);
  try {
    if (!img.width || !img.height) throw new ReviewPhotoError("read");

    // Try big and good first, then lower quality, then smaller size.
    let full: Blob | null = null;
    for (const side of [1600, 1280, 1024, 800, 640]) {
      full = await renderWebp(img, side, [0.8, 0.68, 0.56, 0.45], MAX_REVIEW_PHOTO_BYTES);
      if (full) break;
    }
    if (!full) throw new ReviewPhotoError("size");

    const thumb = await renderWebp(img, 400, [0.7, 0.5, 0.35], 40 * 1024);
    if (!thumb) throw new ReviewPhotoError("size");
    return { full, thumb };
  } finally {
    img.close();
  }
}
