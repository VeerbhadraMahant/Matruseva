import { requireApiUser, apiAuthResponse } from "@/lib/auth";
import { localHealth } from "@/lib/localAI";
export async function GET() {
  try { await requireApiUser(); return Response.json(await localHealth(), { headers: { "Cache-Control": "no-store" } }); }
  catch (e) { return apiAuthResponse(e) ?? Response.json({ online: false, llm: false, ocr: false }, { status: 503 }); }
}
