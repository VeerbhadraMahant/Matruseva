import { copyFile, mkdir, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const packageRoot = dirname(require.resolve("@spelling-creator/spellophone/package.json"));
const target = fileURLToPath(new URL("../public/counselling-voice/engine/", import.meta.url));
const coreModules = (await readdir(join(packageRoot, "dist"))).filter((name) => /^core-.+\.js$/.test(name));
if (coreModules.length !== 1) throw new Error("Unexpected counselling voice engine layout");

const files = [
  ["LICENSE", "LICENSE.txt"],
  ["dist/browser.js", "dist/browser.js"],
  [`dist/${coreModules[0]}`, `dist/${coreModules[0]}`],
  ["wasm/espeak-ng.js", "wasm/espeak-ng.js"],
  ["wasm/espeak-ng.wasm", "wasm/espeak-ng.wasm"],
  ...["manifest.json", "core.bin.gz", "en_dict.gz", "hi_dict.gz", "mr_dict.gz", "gu_dict.gz"]
    .map((name) => [`espeak-ng-data/${name}`, `data/${name}`]),
];

await Promise.all(files.map(async ([from, to]) => {
  const destination = join(target, to);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(join(packageRoot, from), destination);
}));
