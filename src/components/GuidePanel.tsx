"use client";

import { singlishToUnicode } from "@/lib/sinhala";

type Row = [string, string];

const VOWELS: Row[] = [
  ["a", "අ"], ["aa", "ආ"], ["ae / A", "ඇ"], ["aae / AA / Aa", "ඈ"],
  ["i", "ඉ"], ["ii", "ඊ"], ["u", "උ"], ["uu", "ඌ"],
  ["R / Ru", "ඍ"], ["Ruu", "ඎ"], ["e", "එ"], ["ee", "ඒ"],
  ["ai", "ඓ"], ["o", "ඔ"], ["oo", "ඕ"], ["au / ou", "ඖ"],
];

const CONSONANTS: Row[] = [
  ["k", "ක"], ["kh / K", "ඛ"], ["g", "ග"], ["gh / G", "ඝ"],
  ["c / ch", "ච"], ["chh / C", "ඡ"], ["j", "ජ"], ["jh / J", "ඣ"],
  ["t", "ට"], ["T", "ඨ"], ["D", "ඩ"], ["DH", "ඪ"],
  ["th", "ත"], ["Th / thh", "ථ"], ["d / dh", "ද"], ["Dh / dhh", "ධ"],
  ["n", "න"], ["N", "ණ"], ["p", "ප"], ["ph / P", "ඵ"],
  ["b", "බ"], ["bh / B", "භ"], ["m", "ම"], ["y", "ය"],
  ["r", "ර"], ["l", "ල"], ["L", "ළ"], ["w / v", "ව"],
  ["sh", "ශ"], ["Sh / S", "ෂ"], ["s", "ස"], ["h", "හ"], ["f", "ෆ"],
];

const SPECIAL: Row[] = [
  ["x", "ං"], ["H", "ඃ"], ["zg / nng", "ඟ"], ["zd", "ඳ"], ["zD", "ඬ"], ["zb", "ඹ"],
  ["zj", "ඦ"], ["Ng", "ඞ"], ["Ny / KN", "ඤ"], ["GN / gn", "ඥ"], ["ksh", "ක්‍ෂ"], ["Ru (after consonant)", "ෘ"],
];

const EXAMPLES: Row[] = [
  ["mokada karanne", ""], ["mama gedara yanawa", ""], ["oyaata kohomada", ""], ["aayuboowan", ""],
  ["shrii lankaa", ""], ["vidyaalaya", ""], ["prashnaya", ""], ["kriyaa", ""],
  ["dharmaya", ""], ["Dhammapada", ""], ["lakshaya", ""], ["sinhala bhaashaava", ""],
  ["ingrisi", ""], ["sandhi", ""], ["sanDhi", ""], ["kuzbura", ""],
];

function Chips({ rows, cols = "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4" }: { rows: Row[]; cols?: string }) {
  return (
    <div className={`grid gap-2 ${cols}`}>
      {rows.map(([k, v]) => (
        <div
          key={k}
          className="flex items-center justify-between gap-2 rounded-xl border border-ink-600 bg-ink-800 px-3 py-2"
        >
          <code className="truncate text-[13px] text-brand-300">{k}</code>
          <span className="sinhala text-xl leading-none text-white">{v}</span>
        </div>
      ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-brand-400">{title}</h3>
      {children}
    </section>
  );
}

export default function GuidePanel({ onTry }: { onTry: (text: string) => void }) {
  return (
    <div className="pop space-y-8 rounded-3xl border border-ink-600 bg-ink-800/80 p-5 sm:p-8">
      <div>
        <h2 className="text-2xl font-bold">Typing guide</h2>
        <p className="mt-1 text-sm text-ink-300">
          Type the way Sinhala sounds with English letters. Small and capital letters are different, so{" "}
          <code className="text-brand-300">d</code> is ද and <code className="text-brand-300">D</code> is ඩ.
        </p>
      </div>

      <Section title="Try an example (tap to use)">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {EXAMPLES.map(([k]) => (
            <button
              key={k}
              type="button"
              onClick={() => onTry(k)}
              className="rounded-xl border border-ink-600 bg-ink-700 px-3 py-2 text-left transition hover:border-brand-500 active:scale-[0.98]"
            >
              <div className="truncate text-xs text-ink-300">{k}</div>
              <div className="sinhala truncate text-lg text-white">{singlishToUnicode(k)}</div>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Vowels">
        <Chips rows={VOWELS} />
        <p className="text-xs text-ink-300">
          After a consonant the vowel becomes a sign: <code className="text-brand-300">ka kaa kae ki kii ku kuu ke kee ko koo</code> →{" "}
          <span className="sinhala text-base text-white">ක කා කැ කි කී කු කූ කෙ කේ කො කෝ</span>
        </p>
      </Section>

      <Section title="Consonants">
        <Chips rows={CONSONANTS} />
      </Section>

      <Section title="Special letters">
        <Chips rows={SPECIAL} />
      </Section>

      <Section title="Smart rules">
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-100/90">
          <li>
            A consonant without a vowel gets al-lakuna: <code className="text-brand-300">amma</code> →{" "}
            <span className="sinhala">අම්ම</span>, <code className="text-brand-300">ekak</code> → <span className="sinhala">එකක්</span>.
          </li>
          <li>
            Rakaransaya &amp; yansaya are automatic: <code className="text-brand-300">kriyaa</code> →{" "}
            <span className="sinhala">ක්‍රියා</span>, <code className="text-brand-300">vidyaa</code> → <span className="sinhala">විද්‍යා</span>.
          </li>
          <li>
            Repaya is automatic: <code className="text-brand-300">karma</code> → <span className="sinhala">කර්‍ම</span>.
          </li>
          <li>
            Word ending <code className="text-brand-300">…e</code> after two or more syllables becomes ේ:{" "}
            <code className="text-brand-300">karanne</code> → <span className="sinhala">කරන්නේ</span>,{" "}
            <code className="text-brand-300">mage</code> → <span className="sinhala">මගේ</span> (can be switched off).
          </li>
          <li>
            Verb ending <code className="text-brand-300">…nawa</code> → <span className="sinhala">…නවා</span>:{" "}
            <code className="text-brand-300">yanawa</code> → <span className="sinhala">යනවා</span>.
          </li>
          <li>
            <code className="text-brand-300">nk ng nch nh</code> before a letter give anusvaraya:{" "}
            <code className="text-brand-300">lankaa</code> → <span className="sinhala">ලංකා</span>,{" "}
            <code className="text-brand-300">sinhala</code> → <span className="sinhala">සිංහල</span>.
          </li>
          <li>
            A capitalised word at the start of a sentence is read as lower case (<code className="text-brand-300">Api</code> →{" "}
            <span className="sinhala">අපි</span>). Use <code className="text-brand-300">ae</code> for ඇ at the start of a sentence.
          </li>
          <li>
            Keep English words with braces: <code className="text-brand-300">{"mama {Facebook} eke"}</code> →{" "}
            <span className="sinhala">මම Facebook එකේ</span>.
          </li>
        </ul>
      </Section>

      <Section title="Legacy &amp; ISI fonts">
        <p className="text-sm text-ink-100/90">
          Legacy fonts (FM Abhaya, FM Derana …) and ISI fonts (Agni, Alakamanda, Gurulugomi …) are old-style fonts that store Sinhala as
          plain English letters. This app converts your Sinhala to the exact characters those fonts expect. Paste the result into Photoshop,
          Word, CorelDRAW… and choose the matching font there. The characters only look like Sinhala when the font is installed (or loaded
          with <b>Load font file</b>).
        </p>
      </Section>
    </div>
  );
}
