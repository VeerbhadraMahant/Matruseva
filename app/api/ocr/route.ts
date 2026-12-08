import { boundedFormData, BodyTooLargeError } from "@/lib/boundedBody";
import { requireApiUser, apiAuthResponse } from "@/lib/auth";
import { readLocalImage } from "@/lib/localOcr";
import { matchesDocumentMime } from "@/lib/documentFile";
export const maxDuration = 60;
const MAX_BYTES = 4_400_000;
export async function POST(request: Request) {
  try {
    await requireApiUser();
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BYTES + 65536) return Response.json({ code: "too_large" }, { status: 413 });
    const form = await boundedFormData(request, MAX_BYTES + 65536).catch((error: unknown) => { if (error instanceof BodyTooLargeError) throw error; return null; });
    const file = form?.get("file");
    if (!(file instanceof File) || !file.size) return Response.json({ code: "bad_file" }, { status: 400 });
    if (file.size > MAX_BYTES) return Response.json({ code: "too_large" }, { status: 413 });
    if ((file.type !== "image/jpeg" && file.type !== "image/png") || !await matchesDocumentMime(file, file.type)) {
      return Response.json({ code: "bad_file" }, { status: 415 });
    }
    return Response.json({ engine: "local", text: await readLocalImage(file) });
  } catch (e) { if (e instanceof BodyTooLargeError) return Response.json({ code: "too_large" }, { status: 413 }); return apiAuthResponse(e) ?? Response.json({ code: "failed" }, { status: 503 }); }
}
