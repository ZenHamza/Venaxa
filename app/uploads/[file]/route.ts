import { readFile } from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// `next start` only serves files that were in public/ at build time, so receipts,
// task proofs and avatars uploaded afterwards 404. This serves them from disk.
// Names are the random UUIDs /api/upload generates, so nothing else can be read.
const NAME = /^[A-Za-z0-9-]+\.(png|jpe?g|webp|pdf)$/;

const TYPE: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  pdf: "application/pdf",
};

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!NAME.test(file)) return new Response("Not found", { status: 404 });

  try {
    const bytes = await readFile(path.join(process.cwd(), "public", "uploads", file));
    const extension = file.slice(file.lastIndexOf(".") + 1).toLowerCase();
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": TYPE[extension],
        "Content-Length": String(bytes.length),
        "Cache-Control": "private, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
