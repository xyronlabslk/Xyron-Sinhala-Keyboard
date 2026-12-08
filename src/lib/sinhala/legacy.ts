/**
 * Sinhala Unicode  ->  legacy (8-bit "ASCII" font) converter.
 *
 * This is a *cluster based* engine (not a long chain of regex replacements):
 *   1. text is NFC-normalised,
 *   2. it is split into syllable clusters  (consonant units joined by al-lakuna),
 *   3. every cluster is composed from glyph tables (see legacy-data.ts).
 *
 * The same engine drives every legacy encoding; only the data table differs
 * (FM Abhaya family and the ISI family).
 */

export interface LegacyTable {
  /** consonant -> glyph */
  cons: Record<string, string>;
  /** independent vowels -> glyph(s) */
  ind: Record<string, string>;
  /** verified glyph overrides. key = unit + sign   (unit "" sign = the unit itself) */
  special: Record<string, string>;
  /** glyph used for a unit when it carries a kombuva (ෙ ේ ො ෝ ෞ ෛ) */
  kglyph: Record<string, string>;
  /** stand-alone glyph of simple vowel signs (ා ැ ෑ ි ී ු ූ ෘ ෲ ෟ ෙ) */
  sign: Record<string, string>;
  yansa: string;
  rakar: string;
  hal: string;
  /** ASCII punctuation remapping */
  punct: Record<string, string>;
  /** other characters (ං ඃ curly quotes, dashes …) */
  extra: Record<string, string>;
  /** opening / closing glyphs for the straight double quote */
  quotes: [string, string];
}

export const ZWJ = "\u200d";
export const ZWNJ = "\u200c";
export const VIRAMA = "\u0dca";
const RAKAR_SEQ = VIRAMA + ZWJ + "ර";
const YANSA_SEQ = VIRAMA + ZWJ + "ය";

const KOMBUVA_FAMILY = new Set(["ෙ", "ේ", "ො", "ෝ", "ෞ", "ෛ"]);
const SIMPLE_SIGNS = new Set(["ා", "ැ", "ෑ", "ි", "ී", "ු", "ූ", "ෘ", "ෲ", "ෟ"]);
const ALL_SIGNS = new Set([...KOMBUVA_FAMILY, ...SIMPLE_SIGNS]);

export function isConsonant(ch: string | undefined): boolean {
  if (!ch) return false;
  const c = ch.charCodeAt(0);
  return (
    (c >= 0x0d9a && c <= 0x0db1) ||
    (c >= 0x0db3 && c <= 0x0dbb) ||
    c === 0x0dbd ||
    (c >= 0x0dc0 && c <= 0x0dc6)
  );
}

function isVowelSign(ch: string | undefined): boolean {
  return !!ch && ALL_SIGNS.has(ch);
}

function unitGlyph(unit: string, t: LegacyTable): string {
  const sp = t.special[unit];
  if (sp !== undefined) return sp;
  if (unit.startsWith("ක්‍ෂ")) {
    // ligature missing from table -> build it from parts
    const tail = unit.slice(4);
    const base = (t.cons["ක"] ?? "ක") + t.hal + (t.cons["ෂ"] ?? "ෂ");
    return base + (tail.includes(RAKAR_SEQ) ? t.rakar : "") + (tail.includes(YANSA_SEQ) ? t.yansa : "");
  }
  const base = unit[0];
  let g = t.cons[base] ?? base;
  if (unit.includes(RAKAR_SEQ)) g += t.rakar;
  if (unit.includes(YANSA_SEQ)) g += t.yansa;
  return g;
}

function modsOf(unit: string, t: LegacyTable): string {
  return (unit.includes(RAKAR_SEQ) ? t.rakar : "") + (unit.includes(YANSA_SEQ) ? t.yansa : "");
}

/** Compose one (unit, vowel sign) pair into legacy glyphs. */
export function composeSyllable(unit: string, sign: string, t: LegacyTable): string {
  const direct = t.special[unit + sign];
  if (direct !== undefined && sign !== "") return direct;

  const g = unitGlyph(unit, t);
  if (sign === "") return g;
  if (sign === VIRAMA) return g + t.hal;

  if (KOMBUVA_FAMILY.has(sign)) {
    const kg = t.kglyph[unit] ?? g;
    const P = t.sign["ෙ"] ?? "";
    switch (sign) {
      case "ෙ":
        return P + kg;
      case "ේ": {
        const mods = modsOf(unit, t);
        if (mods && kg.endsWith(mods) && kg.length > mods.length) {
          return P + kg.slice(0, kg.length - mods.length) + t.hal + mods;
        }
        return P + kg + t.hal;
      }
      case "ො":
        return P + kg + (t.sign["ා"] ?? "");
      case "ෝ":
        return P + kg + (t.sign["ා"] ?? "") + t.hal;
      case "ෞ":
        return P + kg + (t.sign["ෟ"] ?? "");
      default: // ෛ
        return P + P + kg;
    }
  }
  return g + (t.sign[sign] ?? sign);
}

function glyphFor(ch: string, t: LegacyTable): string {
  if (t.ind[ch] !== undefined) return t.ind[ch];
  if (t.extra[ch] !== undefined) return t.extra[ch];
  return ch;
}

/** Convert Sinhala Unicode (mixed with anything else) to a legacy encoding. */
export function unicodeToLegacy(input: string, t: LegacyTable): string {
  const text = input.normalize("NFC");
  let out = "";
  let i = 0;
  const n = text.length;

  while (i < n) {
    const ch = text[i];

    if (isConsonant(ch)) {
      const units: string[] = [];
      let sign = "";

      for (;;) {
        let unit = text[i];
        const base = unit;
        i++;

        // ක්‍ෂ ligature (with or without ZWJ) – only if the font has a ligature glyph
        if (base === "ක" && text[i] === VIRAMA && t.special["ක්‍ෂ"] !== undefined) {
          if (text[i + 1] === ZWJ && text[i + 2] === "ෂ") {
            unit = "ක්‍ෂ";
            i += 3;
          } else if (text[i + 1] === "ෂ") {
            unit = "ක්‍ෂ";
            i += 2;
          }
        }

        // rakaransaya / yansaya
        let hasR = false;
        let hasY = false;
        while (text[i] === VIRAMA && text[i + 1] === ZWJ) {
          const m = text[i + 2];
          if (m === "ර" && !hasR && !hasY && base !== "ර") {
            unit += RAKAR_SEQ;
            hasR = true;
            i += 3;
          } else if (m === "ය" && !hasY && base !== "ර" && base !== "ය") {
            unit += YANSA_SEQ;
            hasY = true;
            i += 3;
          } else break;
        }

        // al-lakuna : conjunct / repaya / word final hal
        if (text[i] === VIRAMA) {
          let j = i + 1;
          if (text[j] === ZWJ || text[j] === ZWNJ) j++;
          if (isConsonant(text[j])) {
            units.push(unit + VIRAMA);
            i = j;
            continue;
          }
          units.push(unit);
          sign = VIRAMA;
          i++;
          break;
        }

        units.push(unit);
        if (isVowelSign(text[i])) {
          sign = text[i];
          i++;
        }
        break;
      }

      for (let k = 0; k < units.length; k++) {
        const u = units[k];
        const isLast = k === units.length - 1;
        if (isLast) out += composeSyllable(u, sign, t);
        else out += composeSyllable(u.slice(0, -1), VIRAMA, t);
      }
      continue;
    }

    i++;

    if (ch === ZWJ || ch === ZWNJ) continue; // stray joiners have no legacy glyph

    if (ch === '"') {
      const prev = out.length ? text[i - 2] : undefined;
      const opening = prev === undefined || /[\s([{\-–—]/.test(prev);
      out += opening ? t.quotes[0] : t.quotes[1];
      continue;
    }
    if (SIMPLE_SIGNS.has(ch) || ch === "ෙ") {
      out += t.sign[ch] ?? ch;
      continue;
    }
    if (ch === VIRAMA) {
      out += t.hal;
      continue;
    }
    if (t.ind[ch] !== undefined || t.extra[ch] !== undefined) {
      out += glyphFor(ch, t);
      continue;
    }
    const p = t.punct[ch];
    out += p !== undefined ? p : ch;
  }
  return out;
}
