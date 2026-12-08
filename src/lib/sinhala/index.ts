import { singlishToUnicode, type SinglishOptions } from "./singlish";
import { unicodeToLegacy } from "./legacy";
import { FM_TABLE, ISI_TABLE } from "./legacy-data";

export { singlishToUnicode, unicodeToLegacy, FM_TABLE, ISI_TABLE };
export type { SinglishOptions };

export interface ConvertOptions extends SinglishOptions {
  /** treat the input as Singlish (Latin letters are converted). When false the input is taken as Unicode. */
  singlish: boolean;
}

export interface ConvertResult {
  unicode: string;
  fm: string;
  isi: string;
}

export function convertAll(input: string, opts: ConvertOptions): ConvertResult {
  const unicode = opts.singlish
    ? singlishToUnicode(input, { smartEnding: opts.smartEnding, sentenceCapitals: opts.sentenceCapitals })
    : input;
  return {
    unicode,
    fm: unicodeToLegacy(unicode, FM_TABLE),
    isi: unicodeToLegacy(unicode, ISI_TABLE),
  };
}

export interface FontChoice {
  id: string;
  label: string;
  /** CSS family names to try (first installed one wins) */
  families: string[];
}

const isi = (name: string): FontChoice => ({
  id: name.toLowerCase(),
  label: name,
  families: [name, `ISI ${name}`, `Isi ${name}`, `isi-${name.toLowerCase()}`, `${name} ISI`],
});

/** Fonts that use the ISI encoding (same list as isi.akasa.lk). */
export const ISI_FONTS: FontChoice[] = [
  "Agni",
  "Alakamanda",
  "Arundathe",
  "Davasa",
  "Dharanee",
  "Disapamok",
  "Gurulugomi",
  "Indeevaree",
  "Isiwara",
  "Abhaya",
  "Derana",
  "Gamunu",
  "Ganga",
  "Imanee",
  "Malithi",
  "Rajantha",
  "Rashmi",
  "Samantha",
  "Sandyanee",
].map(isi);

const fm = (label: string): FontChoice => ({
  id: label.toLowerCase().replace(/\s+/g, "-"),
  label,
  families: [label, label.replace(/\s+/g, ""), label.replace(/\s+/g, "-")],
});

/** Fonts that use the FM / "Wijesekara ASCII" legacy encoding. */
export const LEGACY_FONTS: FontChoice[] = [
  "FM Abhaya",
  "FM Bindumathi",
  "FM Derana",
  "FM Emanee",
  "FM Ganganee",
  "FM Malithi",
  "FM Samantha",
].map(fm);

export const UNICODE_FONTS: FontChoice[] = [
  { id: "noto", label: "Noto Sans Sinhala", families: ["Noto Sans Sinhala"] },
  { id: "iskoola", label: "Iskoola Pota", families: ["Iskoola Pota"] },
  { id: "nirmala", label: "Nirmala UI", families: ["Nirmala UI"] },
  { id: "sinhalamn", label: "Sinhala MN", families: ["Sinhala MN", "Sinhala Sangam MN"] },
  { id: "system", label: "System default", families: [] },
];

export function cssFamily(choice: FontChoice, custom?: string | null, fallback = "sans-serif"): string {
  const list = [...(custom ? [custom] : []), ...choice.families].map((f) => `"${f}"`);
  return [...list, fallback].join(", ");
}

/** Detect whether a font family is installed (canvas width test). */
export function isFontInstalled(families: string[]): boolean {
  if (typeof document === "undefined") return false;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  const sample = "abcdefghijklmnopqrstuvwxyz0123456789 !@#wWmMlLiI";
  const bases = ["monospace", "serif", "sans-serif"];
  const width = (font: string) => {
    ctx.font = `72px ${font}`;
    return ctx.measureText(sample).width;
  };
  const baseWidths = bases.map((b) => width(b));
  return families.some((fam) =>
    bases.some((b, i) => Math.abs(width(`"${fam}", ${b}`) - baseWidths[i]) > 0.01),
  );
}
