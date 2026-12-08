/**
 * De-identification for consultation transcripts before they reach the
 * summary LLM. Runs on our server only; the LLM never sees the raw text.
 *
 * Layers:
 *  1. Known identifiers from the record (patient/doctor names, address words),
 *     matched in Latin and Devanagari. A conservative consonant key also
 *     recognises some names across scripts. Latin words are
 *     compared after folding spelling variants (Suneeta / Sunita, Deshmukh /
 *     Desmuk); Devanagari words by consonant skeleton (सुनीता / सुनित).
 *  2. Patterns: phone / Aadhaar / any long digit run, email addresses.
 *
 * shortcut: names NOT in the record (a relative, a neighbour) are not caught;
 * add a multilingual NER pass before using this on real patients.
 * shortcut: phone numbers dictated as words ("nine eight seven six...", Hindi number words) are not redacted;
 * add word-to-digit normalisation before scrubbing if transcripts are stored or shared.
 */

export type Placeholder = "[PATIENT]" | "[DOCTOR]" | "[PLACE]" | "[ID]" | "[PHONE]" | "[EMAIL]";

export interface KnownTerm {
  /** Latin or Devanagari word, e.g. "Sunita" or "सुनीता". */
  word: string;
  placeholder: Placeholder;
}

const WORD = /[\p{L}\p{M}\p{N}]+/gu;
// Devanagari dependent vowel signs, virama, nukta, anusvara, chandrabindu, visarga.
const DEVANAGARI_MARKS = /[ऀ-ःऺ-ॏॕ-ॗॢॣ]/g;
// Independent Devanagari vowels carry no consonant information either.
const DEVANAGARI_VOWELS = /[ऄ-औॠॡॲ-ॷ]/g;
const DEVANAGARI_DIGITS = /[०-९]/g;
const DEVANAGARI = /[ऀ-ॿ]/;
const DEVANAGARI_CONSONANTS: Record<string, string> = {
  क: "k", ख: "k", ग: "g", घ: "g", ङ: "n", च: "c", छ: "c", ज: "j", झ: "j", ञ: "n",
  ट: "t", ठ: "t", ड: "d", ढ: "d", ण: "n", त: "t", थ: "t", द: "d", ध: "d", न: "n",
  प: "p", फ: "p", ब: "b", भ: "b", म: "m", य: "y", र: "r", ल: "l", व: "v", ळ: "l",
  श: "s", ष: "s", स: "s", ह: "h", क़: "k", ख़: "k", ग़: "g", ज़: "z", ड़: "d", ढ़: "d", फ़: "f",
};
const DEVANAGARI_VOWEL_KEY: Record<string, string> = {
  "अ": "a", "आ": "a", "ा": "a", "इ": "i", "ई": "i", "ि": "i", "ी": "i",
  "उ": "u", "ऊ": "u", "ु": "u", "ू": "u", "ए": "e", "ऐ": "e", "े": "e", "ै": "e",
  "ओ": "o", "औ": "o", "ो": "o", "ौ": "o", "ॉ": "o",
};

/**
 * Match key for a word. Devanagari: consonant skeleton (vowel signs vary in
 * speech-to-text output). Latin: spelling variants are folded (aspiration h,
 * ee/ea, oo, y, doubled letters), then every vowel after the first becomes "a"
 * and a final vowel is dropped (Patel / Patil, Sunita / Suneeta, Ram / Rama).
 * The first vowel is kept: dropping all vowels made common words collide with
 * names (sugar / Sagar, sent / Sunita).
 */
export function skeleton(word: string): string {
  const w = word.normalize("NFC").toLowerCase();
  if (DEVANAGARI.test(w)) return w.replace(DEVANAGARI_MARKS, "").replace(DEVANAGARI_VOWELS, "");
  const folded = w
    .replace(/([^aeiou])h/g, "$1")
    .replace(/ee|ea/g, "i")
    .replace(/oo/g, "u")
    .replace(/y/g, "i")
    .replace(/(.)\1+/g, "$1");
  const first = folded.search(/[aeiou]/);
  if (first < 0) return folded;
  const key = folded.slice(0, first + 1) + folded.slice(first + 1).replace(/[aeiou]+/g, "a");
  return (key.length > 3 ? key.replace(/a$/, "") : key).replace(/(.)\1+/g, "$1");
}

function crossScriptKey(word: string): string | null {
  let consonants: string;
  let firstVowel: string;
  if (DEVANAGARI.test(word)) {
    consonants = [...skeleton(word)].map((char) => DEVANAGARI_CONSONANTS[char] ?? "").join("");
    const firstSyllable = word.match(/[अ-औ]|[क-हळक़-फ़][ा-ौ]?/u)?.[0];
    firstVowel = DEVANAGARI_VOWEL_KEY[firstSyllable?.at(-1) ?? ""] ?? "a";
  } else {
    const latin = skeleton(word);
    consonants = latin.replace(/[aeiou]/g, "").replace(/w/g, "v");
    firstVowel = latin.match(/[aeiou]/)?.[0] ?? "";
  }
  return consonants.length >= 3 ? `${firstVowel}:${consonants}` : null;
}

function toAsciiDigits(text: string): string {
  return text.replace(DEVANAGARI_DIGITS, (d) => String(d.charCodeAt(0) - 0x0966));
}

// 10+ digits, optionally separated by spaces, dashes or dictation punctuation.
// A dot only blocks the match when it is a decimal point ("9.8"), not sentence punctuation.
// shortcut: space-separated readings ("FHR 146 148 150 144") also match and are scrubbed; fine for privacy, loses that series.
const LONG_NUMBER = /(?<!\d)(?<!\d\.)\d(?:[\s,،\p{Pd}]{0,3}\d){9,}(?!\d)(?!\.\d)/gu;
// A recognizer can drop a digit. Mask shorter digit runs only where the
// speaker explicitly introduces a phone or contact number.
const LABELED_PHONE = /((?:\b(?:phone|mobile|contact)(?:\s+(?:number|no))?\b|\b(?:my|your|her|his)\s+number\b|(?:फोन|फ़ोन|मोबाइल|संपर्क)(?:\s+(?:नंबर|नम्बर|क्रमांक))?|(?:मेरा|माझा|तुमचा|तुम्हारा|उसका|तिचा)\s+(?:नंबर|नम्बर|क्रमांक|number))[\s:：,.\p{Pd}]*(?:is\s+)?)\+?\d(?:[\s,،\p{Pd}]{0,3}\d){6,}(?!\d)(?!\.\d)/giu;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;

function buildMatcher(terms: KnownTerm[]) {
  const fuzzy = new Map<string, Placeholder>();
  const exact = new Map<string, Placeholder>();
  const latinAliases = new Map<string, Placeholder>();
  for (const { word, placeholder } of terms) {
    for (const part of word.match(WORD) ?? []) {
      const sk = skeleton(part);
      if (!DEVANAGARI.test(part)) {
        const alias = crossScriptKey(part);
        if (alias) latinAliases.set(alias, placeholder);
      }
      // Very short keys ("Om", a one-consonant Devanagari name) would match ordinary words, so they must match exactly.
      if (sk.length >= (DEVANAGARI.test(part) ? 2 : 3)) fuzzy.set(sk, placeholder);
      else if (part.length >= 2) exact.set(part.normalize("NFC").toLowerCase(), placeholder);
    }
  }
  const lookup = (token: string) => {
    const direct = exact.get(token.normalize("NFC").toLowerCase()) ?? fuzzy.get(skeleton(token));
    if (direct || !DEVANAGARI.test(token)) return direct;
    const alias = crossScriptKey(token);
    return alias ? latinAliases.get(alias) : undefined;
  };
  // Honorifics glued to names: "Sunitaji", "सुनीताजी", "Kavitatai".
  return (token: string): Placeholder | undefined => {
    const bare = token.replace(/(?:ji|jee|tai|bai|जी|ताई|बाई)$/iu, "");
    return lookup(token) ?? (bare !== token && bare.length >= 3 ? lookup(bare) : undefined);
  };
}

/** Replaces identifiers with placeholders. Clinical numbers (BP 140/92, Hb 9.8) are kept. */
export function deidentify(text: string, terms: KnownTerm[]): string {
  const match = buildMatcher(terms);
  return toAsciiDigits(text)
    .replace(EMAIL, "[EMAIL]")
    .replace(LABELED_PHONE, "$1[PHONE]")
    .replace(LONG_NUMBER, "[PHONE]")
    .replace(WORD, (token) => match(token) ?? token);
}

/** Check the remaining text for known tokens, distinctive substrings and contact patterns. */
export function findLeaks(scrubbed: string, terms: KnownTerm[]): string[] {
  const haystack = toAsciiDigits(scrubbed).normalize("NFC").toLowerCase()
    .replace(/\[(?:patient|doctor|place|id|phone|email)\]/g, " ");
  const leaks = [
    ...(haystack.match(LABELED_PHONE) ?? []),
    ...(haystack.match(LONG_NUMBER) ?? []),
    ...(haystack.match(EMAIL) ?? []),
  ];
  const match = buildMatcher(terms);
  for (const token of haystack.match(WORD) ?? []) {
    if (match(token)) leaks.push(token);
  }
  for (const { word } of terms) {
    for (const part of word.match(WORD) ?? []) {
      const p = part.normalize("NFC").toLowerCase();
      if (p.length >= 4 && haystack.includes(p)) leaks.push(part);
    }
  }
  return leaks;
}
