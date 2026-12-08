/**
 * Singlish (phonetic English letters)  ->  Sinhala Unicode.
 *
 *   mokada karanne   ->  මොකද කරන්නේ
 *
 * The converter works word by word (a word is a run of A-Z / a-z letters).
 * Everything else (digits, punctuation, Sinhala that is already typed, emoji …)
 * is passed through untouched.  Text inside { } is copied as is, so English
 * words can be mixed in:  "mama {Facebook} eken"  ->  "මම Facebook එකෙන්".
 */

const ZWJ = "\u200d";
const VIRAMA = "්";

type Tok =
  | { k: "C"; v: string }
  | { k: "V"; ind: string; sign: string; key: string }
  | { k: "M"; v: string };

const C = (v: string): Tok => ({ k: "C", v });
const V = (ind: string, sign: string, key: string): Tok => ({ k: "V", ind, sign, key });
const M = (v: string): Tok => ({ k: "M", v });

const TOKENS: Record<string, Tok[]> = {
  // ── vowels ──────────────────────────────────────────────
  aae: [V("ඈ", "ෑ", "aae")],
  AA: [V("ඈ", "ෑ", "AA")],
  Aa: [V("ඈ", "ෑ", "Aa")],
  aa: [V("ආ", "ා", "aa")],
  ae: [V("ඇ", "ැ", "ae")],
  A: [V("ඇ", "ැ", "A")],
  ai: [V("ඓ", "ෛ", "ai")],
  au: [V("ඖ", "ෞ", "au")],
  a: [V("අ", "", "a")],
  ii: [V("ඊ", "ී", "ii")],
  i: [V("ඉ", "ි", "i")],
  uu: [V("ඌ", "ූ", "uu")],
  u: [V("උ", "ු", "u")],
  Ruu: [V("ඎ", "ෲ", "Ruu")],
  Ru: [V("ඍ", "ෘ", "Ru")],
  R: [V("ඍ", "ෘ", "R")],
  ee: [V("ඒ", "ේ", "ee")],
  e: [V("එ", "ෙ", "e")],
  oo: [V("ඕ", "ෝ", "oo")],
  ou: [V("ඖ", "ෞ", "ou")],
  o: [V("ඔ", "ො", "o")],

  // ── consonants ──────────────────────────────────────────
  k: [C("ක")],
  kh: [C("ඛ")],
  K: [C("ඛ")],
  g: [C("ග")],
  gh: [C("ඝ")],
  G: [C("ඝ")],
  gn: [C("ඥ")],
  GN: [C("ඥ")],
  KN: [C("ඤ")],
  c: [C("ච")],
  ch: [C("ච")],
  chh: [C("ඡ")],
  Ch: [C("ඡ")],
  C: [C("ඡ")],
  j: [C("ජ")],
  jh: [C("ඣ")],
  J: [C("ඣ")],
  t: [C("ට")],
  T: [C("ඨ")],
  D: [C("ඩ")],
  DH: [C("ඪ")],
  th: [C("ත")],
  Th: [C("ථ")],
  thh: [C("ථ")],
  d: [C("ද")],
  dh: [C("ද")],
  Dh: [C("ධ")],
  dhh: [C("ධ")],
  n: [C("න")],
  N: [C("ණ")],
  nng: [C("ඟ")],
  zg: [C("ඟ")],
  zj: [C("ඦ")],
  zD: [C("ඬ")],
  zd: [C("ඳ")],
  zb: [C("ඹ")],
  Ng: [C("ඞ")],
  Ny: [C("ඤ")],
  p: [C("ප")],
  ph: [C("ඵ")],
  P: [C("ඵ")],
  b: [C("බ")],
  bh: [C("භ")],
  B: [C("භ")],
  m: [C("ම")],
  y: [C("ය")],
  r: [C("ර")],
  l: [C("ල")],
  L: [C("ළ")],
  w: [C("ව")],
  v: [C("ව")],
  s: [C("ස")],
  sh: [C("ශ")],
  Sh: [C("ෂ")],
  S: [C("ෂ")],
  h: [C("හ")],
  f: [C("ෆ")],

  // ── special clusters ───────────────────────────────────
  ksh: [C("ක"), C("ෂ")],
  nk: [M("ං"), C("ක")],
  nkh: [M("ං"), C("ඛ")],
  ng: [M("ං"), C("ග")],
  ngh: [M("ං"), C("ඝ")],
  nch: [M("ං"), C("ච")],
  nh: [M("ං"), C("හ")],

  // ── anusvara / visarga ──────────────────────────────────
  x: [M("ං")],
  H: [M("ඃ")],
};

const MAX_TOKEN = Math.max(...Object.keys(TOKENS).map((k) => k.length));

/**
 * A few very common words that the plain scheme cannot guess
 * (ඳ vs න්ද).  Only used when the *whole word* is typed in lower case.
 */
const WORD_FIXES: Record<string, string> = {
  honda: "හොඳ",
  hondai: "හොඳයි",
  hondata: "හොඳට",
  handa: "හඳ",
  andura: "අඳුර",
  anduru: "අඳුරු",
};

export interface SinglishOptions {
  /** word-final single "e" after a consonant becomes ේ  (karanne -> කරන්නේ) */
  smartEnding?: boolean;
  /** "Api", "Sinhala" at the start of a sentence are read as lower case */
  sentenceCapitals?: boolean;
}

const DEFAULTS: Required<SinglishOptions> = {
  smartEnding: true,
  sentenceCapitals: true,
};

function tokenize(chars: string[]): (Tok[] | string)[] {
  const res: (Tok[] | string)[] = [];
  let i = 0;
  while (i < chars.length) {
    let matched = false;
    const maxLen = Math.min(MAX_TOKEN, chars.length - i);
    for (let len = maxLen; len >= 1; len--) {
      const key = chars.slice(i, i + len).join("");
      const tok = TOKENS[key];
      if (tok) {
        res.push(tok);
        i += len;
        matched = true;
        break;
      }
    }
    if (matched) continue;
    const lower = chars[i].toLowerCase();
    if (lower !== chars[i]) {
      chars[i] = lower; // unknown capital -> retry as lower case
      continue;
    }
    res.push(chars[i]); // unknown letter (q, z …) is kept
    i++;
  }
  return res;
}

function convertWord(word: string, opts: Required<SinglishOptions>, sentenceStart: boolean): string {
  let w = word;
  if (opts.sentenceCapitals && sentenceStart && /^[A-Z][a-z]+$/.test(w)) {
    w = w[0].toLowerCase() + w.slice(1);
  }
  if (w === w.toLowerCase() && WORD_FIXES[w]) return WORD_FIXES[w];
  // verb ending  yanawa / karanawa / enawa  ->  යනවා / කරනවා / එනවා
  if (opts.smartEnding && w.length > 4 && w.endsWith("nawa")) w += "a";

  const toks = tokenize(w.split(""));

  const out: string[] = [];
  let halOpen = false; // last char of `out` is a tentative al-lakuna
  let lastCons: string | null = null;
  let vowelCount = 0;
  let lastVowelKey: string | null = null;
  let lastVowelAfterConsonant = false;
  let lastVowelOutIndex = -1;

  const closeHal = () => {
    if (halOpen) {
      out.pop();
      halOpen = false;
    }
  };

  const addConsonant = (v: string) => {
    if (halOpen) {
      if (lastCons === "ර" && v !== "ර") out.push(ZWJ);
      else if (v === "ර" && lastCons !== "ර") out.push(ZWJ);
      else if (v === "ය" && lastCons !== "ය") out.push(ZWJ);
      else if (v === "ෂ" && lastCons === "ක") out.push(ZWJ);
    }
    out.push(v, VIRAMA);
    halOpen = true;
    lastCons = v;
    lastVowelKey = null;
  };

  const addVowel = (t: Extract<Tok, { k: "V" }>) => {
    vowelCount++;
    lastVowelKey = t.key;
    lastVowelAfterConsonant = halOpen;
    if (halOpen) {
      out.pop();
      halOpen = false;
      if (t.sign) {
        out.push(t.sign);
        lastVowelOutIndex = out.length - 1;
      } else {
        lastVowelOutIndex = -1;
      }
    } else {
      out.push(t.ind);
      lastVowelOutIndex = -1;
    }
    lastCons = null;
  };

  for (const item of toks) {
    if (typeof item === "string") {
      closeHal();
      out.push(item);
      lastCons = null;
      lastVowelKey = null;
      continue;
    }
    for (const t of item) {
      if (t.k === "C") addConsonant(t.v);
      else if (t.k === "V") addVowel(t);
      else {
        closeHal();
        out.push(t.v);
        lastCons = null;
        lastVowelKey = null;
      }
    }
  }

  if (
    opts.smartEnding &&
    lastVowelKey === "e" &&
    lastVowelAfterConsonant &&
    lastVowelOutIndex === out.length - 1 &&
    vowelCount >= 2 &&
    out[lastVowelOutIndex] === "ෙ"
  ) {
    out[lastVowelOutIndex] = "ේ";
  }

  return out.join("");
}

const LETTER = /[A-Za-z]/;

/** Convert a whole text. */
export function singlishToUnicode(input: string, options: SinglishOptions = {}): string {
  const opts = { ...DEFAULTS, ...options };
  let out = "";
  let i = 0;
  const n = input.length;
  let sentenceStart = true;

  while (i < n) {
    const ch = input[i];

    if (ch === "{") {
      const end = input.indexOf("}", i + 1);
      if (end !== -1) {
        out += input.slice(i + 1, end);
        i = end + 1;
        sentenceStart = false;
        continue;
      }
    }

    if (LETTER.test(ch)) {
      let j = i;
      while (j < n && LETTER.test(input[j])) j++;
      out += convertWord(input.slice(i, j), opts, sentenceStart);
      sentenceStart = false;
      i = j;
      continue;
    }

    out += ch;
    i++;
    if (ch === "." || ch === "!" || ch === "?" || ch === "\n" || ch === "\r") sentenceStart = true;
    else if (!/\s/.test(ch) && !/["'“”‘’(\[]/.test(ch)) sentenceStart = false;
  }
  return out;
}

/** True when the text contains at least one Latin letter that would be converted. */
export function hasLatin(text: string): boolean {
  return /[A-Za-z]/.test(text);
}
