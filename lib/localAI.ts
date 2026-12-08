import "server-only";
import { z } from "zod";

/** Local-only network boundary. No credentials, cloud fallback, or redirects. */
export function loopbackUrl(raw: string): URL {
  const url = new URL(raw);
  if (url.protocol !== "http:" || !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) || url.username || url.password || url.search || url.hash || url.pathname !== "/") throw new Error("Local service must use a loopback HTTP origin");
  return url;
}
function localModelName(name: string): string {
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*(?::[A-Za-z0-9._-]+)?$/.test(name) || /cloud/i.test(name)) throw new Error("A local model tag is required");
  return name;
}
export const localModel = () => localModelName(process.env.LOCAL_LLM_MODEL || "qwen2.5:7b");
export const localOcrModel = () => localModelName(process.env.LOCAL_OCR_MODEL || "glm-ocr");
export const localLlmUrl = () => loopbackUrl(process.env.LOCAL_LLM_URL || "http://localhost:11434");
let active = 0;
export async function localGenerate<T>(schema: z.ZodType<T>, format: object, prompt: string, options: { model?: string; images?: string[] } = {}): Promise<T> {
  if (active >= 2) throw new Error("Local inference busy");
  active++;
  try {
    const response = await fetch(new URL("/api/generate", localLlmUrl()), { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model: localModelName(options.model || localModel()), prompt, images: options.images, stream: false, format, options: { temperature: 0, num_ctx: 8192, num_predict: 2048 }, keep_alive: "2m" }), cache: "no-store", redirect: "error", signal: AbortSignal.timeout(45_000) });
    if (!response.ok) throw new Error("Local inference unavailable");
    const body = z.object({ response: z.string(), done: z.literal(true), done_reason: z.string().optional() }).parse(await response.json());
    if (body.done_reason && body.done_reason !== "stop") throw new Error("Local inference incomplete");
    return schema.parse(JSON.parse(body.response));
  } finally { active--; }
}
export async function localHealth() {
  try {
    const response = await fetch(new URL("/api/tags", localLlmUrl()), { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(2500) });
    if (!response.ok) throw new Error("offline");
    const { models } = z.object({ models: z.array(z.object({ name: z.string() })) }).parse(await response.json());
    return { online: true, llm: models.some(m => m.name === localModel() || m.name === `${localModel()}:latest`), ocr: models.some(m => m.name === localOcrModel() || m.name === `${localOcrModel()}:latest`) };
  } catch { return { online: false, llm: false, ocr: false }; }
}
