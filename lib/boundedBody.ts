/** Enforce actual byte length even with missing or dishonest Content-Length. */
export class BodyTooLargeError extends Error {}
export async function boundedBody(request: Request, limit: number): Promise<ArrayBuffer> {
  const stated = request.headers.get("content-length");
  if (stated !== null && Number(stated) > limit) throw new BodyTooLargeError("Request too large");
  if (!request.body) return new ArrayBuffer(0);
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => undefined);
        throw new BodyTooLargeError("Request too large");
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const result = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.byteLength; }
  return result.buffer;
}
export async function boundedFormData(request: Request, limit: number): Promise<FormData> {
  const body = await boundedBody(request, limit);
  return new Response(body, { headers: { "content-type": request.headers.get("content-type") ?? "" } }).formData();
}
