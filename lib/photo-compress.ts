// Browser-side image normalization shared by listing and review uploads.
// Canvas decoding applies browser-supported EXIF orientation and strips metadata.
export type ImageVariantSpec = {
  key: string;
  maxDimension: number;
  maxBytes: number;
  minDimension?: number;
};

export class ImageProcessingError extends Error {
  constructor(public code: "type" | "size" | "decode" | "encode" | "limit") {
    super(code);
  }
}

type DecodedImage = {
  source: CanvasImageSource;
  width: number;
  height: number;
  close: () => void;
};

async function decodeImage(file: File): Promise<DecodedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      // Fall back to HTMLImageElement for browsers with partial ImageBitmap support.
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new ImageProcessingError("decode"));
      element.src = url;
    });
    return {
      source: image,
      width: image.naturalWidth,
      height: image.naturalHeight,
      close: () => undefined,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function encodeWebp(canvas: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) return reject(new ImageProcessingError("encode"));
      if (blob.type !== "image/webp") return reject(new ImageProcessingError("encode"));
      resolve(blob);
    }, "image/webp", quality);
  });
}

async function renderVariant(image: DecodedImage, spec: ImageVariantSpec): Promise<Blob> {
  const longestSide = Math.max(image.width, image.height);
  const preferredMinimum = Math.min(
    spec.minDimension ?? Math.min(480, spec.maxDimension),
    spec.maxDimension,
    longestSide
  );
  // Keep the configured minimum as the normal quality floor, but allow a
  // controlled lower-resolution fallback for unusually detailed photographs.
  // This avoids rejecting an entire record solely because a strict byte
  // target cannot be met at the preferred minimum dimensions.
  const fallbackMinimum = Math.min(preferredMinimum, Math.max(160, Math.round(preferredMinimum * 0.65)));
  let dimension = Math.min(spec.maxDimension, longestSide);
  const qualities = [0.82, 0.74, 0.66, 0.58, 0.5, 0.42, 0.34, 0.28, 0.22];

  while (dimension >= fallbackMinimum) {
    const scale = Math.min(1, dimension / longestSide);
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new ImageProcessingError("encode");
    context.drawImage(image.source, 0, 0, width, height);

    try {
      for (const quality of qualities) {
        const blob = await encodeWebp(canvas, quality);
        if (blob.size <= spec.maxBytes) return blob;
      }
    } finally {
      canvas.width = 0;
      canvas.height = 0;
    }

    if (dimension <= preferredMinimum) {
      dimension = Math.floor(dimension * 0.85);
    } else {
      dimension = Math.max(preferredMinimum, Math.floor(dimension * 0.85));
    }
  }

  throw new ImageProcessingError("limit");
}

export async function processImageVariants(
  file: File,
  specs: readonly ImageVariantSpec[],
  maxInputBytes = 20 * 1024 * 1024
): Promise<Record<string, Blob>> {
  const mime = file.type.split(";")[0].trim().toLowerCase();
  const knownImageExtension = /\.(jpe?g|png|webp|avif|gif|bmp|tiff?|heic|heif)$/i.test(file.name);
  if ((!mime.startsWith("image/") && !knownImageExtension) || mime === "image/svg+xml" || /\.svg$/i.test(file.name)) {
    throw new ImageProcessingError("type");
  }
  if (file.size > maxInputBytes) throw new ImageProcessingError("size");

  let image: DecodedImage;
  try {
    image = await decodeImage(file);
  } catch {
    throw new ImageProcessingError("decode");
  }

  try {
    if (!image.width || !image.height) throw new ImageProcessingError("decode");
    const output: Record<string, Blob> = {};
    // Process one variant at a time to limit peak memory use on mobile devices.
    for (const spec of specs) {
      output[spec.key] = await renderVariant(image, spec);
    }
    return output;
  } finally {
    image.close();
  }
}
