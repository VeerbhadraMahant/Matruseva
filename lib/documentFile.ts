export const MAX_DOCUMENT_BYTES = 50 * 1024 * 1024;

const HEADERS = {
  "image/jpeg": [0xff, 0xd8, 0xff],
  "image/png": [137, 80, 78, 71, 13, 10, 26, 10],
  "application/pdf": [37, 80, 68, 70, 45],
};

export type DocumentMime = keyof typeof HEADERS;

export async function matchesDocumentMime(file: Blob, mime: DocumentMime): Promise<boolean> {
  const header = HEADERS[mime];
  const bytes = new Uint8Array(await file.slice(0, header.length).arrayBuffer());
  return header.every((byte, index) => bytes[index] === byte);
}
