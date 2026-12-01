export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

/** Shrinks a photo or screenshot in the browser before it ever hits the network. */
async function draw(
  file: File,
  maxDimension: number,
  quality: number,
): Promise<File | null> {
  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return null;

  const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const toBlob = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

  // WebP keeps receipt text sharper at the same size; JPEG is the fallback.
  const blob = (await toBlob("image/webp")) ?? (await toBlob("image/jpeg"));
  if (!blob) return null;

  const extension = blob.type === "image/webp" ? "webp" : "jpg";
  const name = `${file.name.replace(/\.[^.]+$/, "") || "receipt"}.${extension}`;
  return new File([blob], name, { type: blob.type, lastModified: Date.now() });
}

/**
 * Phone screenshots are routinely 8–15 MB. Anything over ~900 KB is downscaled to
 * 2200px and re-encoded, retrying smaller if the result is still heavy.
 */
async function compress(file: File, aggressive = false): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 900 * 1024) return file;

  let maxDimension = aggressive ? 1400 : 2200;
  let quality = aggressive ? 0.68 : 0.86;
  let best: File | null = null;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const result = await draw(file, maxDimension, quality);
    if (!result) return best ?? file;
    best = result;
    if (result.size <= 2.5 * 1024 * 1024) return result;
    maxDimension = Math.max(1100, Math.round(maxDimension * 0.75));
    quality = Math.max(0.55, quality - 0.1);
  }

  return best ?? file;
}

export async function uploadReceipt(file: File): Promise<UploadResult> {
  const send = async (candidate: File) => {
    const body = new FormData();
    body.append("file", candidate);
    const response = await fetch("/api/upload", { method: "POST", body });
    const payload = (await response.json().catch(() => ({}))) as { url?: string; error?: string };
    return { response, payload };
  };

  try {
    const prepared = await compress(file);
    let { response, payload } = await send(prepared);

    if (response.status === 413) {
      const smaller = await compress(file, true);
      ({ response, payload } = await send(smaller));
    }

    if (!response.ok || !payload.url) {
      return { ok: false, error: payload.error ?? "Upload failed. Try a smaller file." };
    }
    return { ok: true, url: payload.url };
  } catch {
    return { ok: false, error: "Upload failed. Check your connection and try again." };
  }
}
