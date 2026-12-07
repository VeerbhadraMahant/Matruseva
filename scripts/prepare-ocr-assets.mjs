import { createHash } from "node:crypto";
import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const output = new URL("public/ocr-assets/", root);
const core = new URL("node_modules/tesseract.js-core/", root);
const source = "https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/65727574dfcd264acbb0c3e07860e4e9e9b22185/";
const checksums = {
  eng: "7d4322bd2a7749724879683fc3912cb542f19906c83bcc1a52132556427170b2",
  hin: "4c73ffc59d497c186b19d1e90f5d721d678ea6b2e277b719bee4e2af12271825",
  mar: "0ba3f2d116972e72fe9e176bc84c38e81dfb6670f4ed1f7f6c8e16a27da7cb61",
};

await mkdir(new URL("lang/", output), { recursive: true });
await mkdir(new URL("core/", output), { recursive: true });
await copyFile(new URL("node_modules/tesseract.js/dist/worker.min.js", root), new URL("worker.min.js", output));

for (const file of await readdir(core)) {
  if (/^tesseract-core(?:-[a-z]+)*\.(?:wasm(?:\.js)?|js)$/.test(file)) {
    await copyFile(new URL(file, core), new URL("core/" + file, output));
  }
}

const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
for (const [language, expected] of Object.entries(checksums)) {
  const name = language + ".traineddata";
  const target = new URL("lang/" + name, output);
  const existing = await readFile(target).catch((error) => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
  if (existing && digest(existing) === expected) continue;

  const response = await fetch(new URL(name, source), { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error("Tesseract asset download failed for " + name + " (" + response.status + ")");
  const bytes = Buffer.from(await response.arrayBuffer());
  if (digest(bytes) !== expected) throw new Error("Unexpected checksum for " + name);
  await writeFile(target, bytes);
}

console.log("Verified local OCR assets in " + fileURLToPath(output));
