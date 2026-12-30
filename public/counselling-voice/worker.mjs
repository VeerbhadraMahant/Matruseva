// SPDX-License-Identifier: GPL-3.0-or-later
import { createEspeak } from "./engine/dist/browser.js";

self.onmessage = async ({ data: { text, language, rate } }) => {
  try {
    if (!["en", "hi", "mr", "gu"].includes(language) ||
      typeof text !== "string" || !text.trim() || text.length > 12_000 ||
      !Number.isFinite(rate) || rate < 0.5 || rate > 2) {
      throw new Error("Invalid speech request");
    }
    const engine = await createEspeak({
      dataUrl: new URL("./engine/data/", import.meta.url),
      languages: language === "en" ? ["en"] : ["en", language],
    });
    try {
      await engine.loadVoice(language === "en" ? "en-gb" : language);
      const result = engine.synthesize(text, { rate: Math.round(165 * rate) });
      const samples = result.samples.slice();
      self.postMessage({ samples, sampleRate: result.sampleRate }, [samples.buffer]);
    } finally {
      engine.dispose();
    }
  } catch {
    self.postMessage({ error: "Counselling audio unavailable" });
  }
};
