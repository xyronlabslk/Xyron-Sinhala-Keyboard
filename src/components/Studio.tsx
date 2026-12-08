"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import GuidePanel from "./GuidePanel";
import InstallPanel, { type InstallPromptEvent } from "./InstallPanel";
import {
  ISI_FONTS,
  LEGACY_FONTS,
  UNICODE_FONTS,
  convertAll,
  cssFamily,
  isFontInstalled,
} from "@/lib/sinhala";

type OutTab = "unicode" | "fm" | "isi";
type View = "convert" | "guide" | "install";

interface Saved {
  input: string;
  singlish: boolean;
  smartEnding: boolean;
  sentenceCapitals: boolean;
  tab: OutTab;
  uni: string;
  fm: string;
  isi: string;
  size: number;
}

const STORE = "xsk:v1";
const SAMPLE = "mokada karanne? mama gedara yanawa.";
const MIN_SIZE = 14;
const MAX_SIZE = 72;

const TAB_LABEL: Record<OutTab, string> = {
  unicode: "Unicode font",
  fm: "Legacy font",
  isi: "ISI font",
};

function Toggle({
  checked,
  onChange,
  label,
  hint,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer select-none items-center gap-2" title={hint}>
      <span className="relative inline-flex h-5 w-9 shrink-0">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="absolute inset-0 rounded-full bg-ink-500 transition peer-checked:bg-brand-500 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-brand-400" />
        <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white transition peer-checked:translate-x-4" />
      </span>
      <span className="text-[13px] text-ink-100/90">{label}</span>
    </label>
  );
}

function IconButton({
  children,
  onClick,
  title,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  title: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-9 min-w-9 items-center justify-center rounded-lg border border-ink-500 bg-ink-700 px-2.5 text-sm text-ink-100 transition hover:border-brand-500 hover:text-white active:scale-95 disabled:opacity-40"
    >
      {children}
    </button>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy copy */
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export default function Studio() {
  const [view, setView] = useState<View>("convert");
  const [input, setInput] = useState("");
  const [singlish, setSinglish] = useState(true);
  const [smartEnding, setSmartEnding] = useState(true);
  const [sentenceCapitals, setSentenceCapitals] = useState(true);
  const [tab, setTab] = useState<OutTab>("unicode");
  const [uniFont, setUniFont] = useState("noto");
  const [fmFont, setFmFont] = useState(LEGACY_FONTS[0].id);
  const [isiFont, setIsiFont] = useState(ISI_FONTS[0].id);
  const [size, setSize] = useState(24);
  const [custom, setCustom] = useState<{ fm?: { name: string; label: string }; isi?: { name: string; label: string } }>({});
  const [installedFont, setInstalledFont] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  const inputRef = useRef<HTMLTextAreaElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 1800);
  }, []);

  /* ── load / save settings ─────────────────────────────── */
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) {
        const s = JSON.parse(raw) as Partial<Saved>;
        if (typeof s.input === "string") setInput(s.input);
        if (typeof s.singlish === "boolean") setSinglish(s.singlish);
        if (typeof s.smartEnding === "boolean") setSmartEnding(s.smartEnding);
        if (typeof s.sentenceCapitals === "boolean") setSentenceCapitals(s.sentenceCapitals);
        if (s.tab === "unicode" || s.tab === "fm" || s.tab === "isi") setTab(s.tab);
        if (s.uni && UNICODE_FONTS.some((f) => f.id === s.uni)) setUniFont(s.uni);
        if (s.fm && LEGACY_FONTS.some((f) => f.id === s.fm)) setFmFont(s.fm);
        if (s.isi && ISI_FONTS.some((f) => f.id === s.isi)) setIsiFont(s.isi);
        if (typeof s.size === "number") setSize(Math.min(MAX_SIZE, Math.max(MIN_SIZE, s.size)));
      }
    } catch {
      /* ignore corrupt storage */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const data: Saved = { input, singlish, smartEnding, sentenceCapitals, tab, uni: uniFont, fm: fmFont, isi: isiFont, size };
    try {
      localStorage.setItem(STORE, JSON.stringify(data));
    } catch {
      /* storage full / blocked */
    }
  }, [loaded, input, singlish, smartEnding, sentenceCapitals, tab, uniFont, fmFont, isiFont, size]);

  /* ── PWA: service worker + install prompt ─────────────── */
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production" && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(!!standalone);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as InstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setInstallEvent(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const doInstall = useCallback(async () => {
    if (!installEvent) return;
    try {
      await installEvent.prompt();
      await installEvent.userChoice;
    } finally {
      setInstallEvent(null);
    }
  }, [installEvent]);

  /* ── conversion ───────────────────────────────────────── */
  const result = useMemo(
    () => convertAll(input, { singlish, smartEnding, sentenceCapitals }),
    [input, singlish, smartEnding, sentenceCapitals],
  );
  const output = result[tab];

  const legacyChoice = tab === "fm" ? LEGACY_FONTS.find((f) => f.id === fmFont) ?? LEGACY_FONTS[0] : ISI_FONTS.find((f) => f.id === isiFont) ?? ISI_FONTS[0];
  const uniChoice = UNICODE_FONTS.find((f) => f.id === uniFont) ?? UNICODE_FONTS[0];
  const customForTab = tab === "fm" ? custom.fm : tab === "isi" ? custom.isi : undefined;

  const outFamily =
    tab === "unicode"
      ? cssFamily(uniChoice, null, '"Noto Sans Sinhala", "Nirmala UI", "Iskoola Pota", sans-serif')
      : cssFamily(legacyChoice, customForTab?.name, "monospace");

  useEffect(() => {
    if (tab === "unicode") return;
    if (customForTab) {
      setInstalledFont(true);
      return;
    }
    let cancelled = false;
    const check = () => {
      if (!cancelled) setInstalledFont(isFontInstalled(legacyChoice.families));
    };
    check();
    const t = setTimeout(check, 600);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [tab, legacyChoice, customForTab]);

  /* ── actions ──────────────────────────────────────────── */
  const copyOutput = useCallback(async () => {
    if (!output) {
      showToast("Nothing to copy yet");
      return;
    }
    const ok = await copyText(output);
    showToast(ok ? `${TAB_LABEL[tab]} text copied` : "Copy failed – select the text and copy manually");
  }, [output, showToast, tab]);

  const pasteInput = useCallback(async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t) {
        setInput((cur) => cur + t);
        showToast("Pasted");
      }
    } catch {
      showToast("Allow clipboard access, or press Ctrl+V in the box");
      inputRef.current?.focus();
    }
  }, [showToast]);

  const clearAll = useCallback(() => {
    setInput("");
    inputRef.current?.focus();
  }, []);

  const loadFontFile = useCallback(
    async (file: File | undefined) => {
      if (!file || tab === "unicode") return;
      try {
        const buf = await file.arrayBuffer();
        const name = `XSK-${tab}-${Date.now()}`;
        const face = new FontFace(name, buf);
        await face.load();
        document.fonts.add(face);
        setCustom((c) => ({ ...c, [tab]: { name, label: file.name } }));
        showToast(`Font loaded: ${file.name}`);
      } catch {
        showToast("Could not read that font file");
      }
    },
    [tab, showToast],
  );

  const stats = useMemo(() => {
    const words = result.unicode.trim() ? result.unicode.trim().split(/\s+/).length : 0;
    return `${[...result.unicode].length} chars · ${words} words`;
  }, [result.unicode]);

  const tryExample = (t: string) => {
    setInput(t);
    setSinglish(true);
    setView("convert");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const showFontNotice = tab !== "unicode" && !installedFont && !!output;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-3 pb-6 pt-4 sm:px-6">
      {/* ── header ───────────────────────────────────────── */}
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={44} height={44} className="rounded-xl shadow-lg shadow-brand-600/30" />
          <div className="leading-tight">
            <h1 className="text-lg font-bold tracking-tight sm:text-xl">
              Xyron <span className="text-brand-400">Sinhala</span> Keyboard
            </h1>
            <p className="sinhala text-xs text-ink-300">සිංග්ලිෂ් → යුනිකෝඩ් · ලෙගසි · ඉසි</p>
          </div>
        </div>

        <nav className="flex items-center gap-1 rounded-xl border border-ink-600 bg-ink-800 p-1" aria-label="Sections">
          {(
            [
              ["convert", "Convert"],
              ["guide", "Guide"],
              ["install", "Install"],
            ] as [View, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              aria-current={view === id ? "page" : undefined}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                view === id ? "bg-brand-500 text-white shadow shadow-brand-600/40" : "text-ink-300 hover:text-white"
              }`}
            >
              {label}
            </button>
          ))}
          {installEvent && !isInstalled && (
            <button
              type="button"
              onClick={doInstall}
              className="ml-1 rounded-lg border border-brand-500 px-3 py-1.5 text-sm font-semibold text-brand-300 transition hover:bg-brand-500 hover:text-white"
            >
              ⤓ Get app
            </button>
          )}
        </nav>
      </header>

      {/* ── views ────────────────────────────────────────── */}
      <main className="flex-1">
        {view === "guide" && <GuidePanel onTry={tryExample} />}
        {view === "install" && <InstallPanel canInstall={!!installEvent} installed={isInstalled} onInstall={doInstall} />}

        {view === "convert" && (
          <div className="pop grid gap-4 lg:grid-cols-2">
            {/* input card */}
            <section className="flex flex-col rounded-3xl border border-ink-600 bg-ink-800/80 p-4 sm:p-5" aria-label="Input">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-brand-400">
                  {singlish ? "Type Singlish" : "Paste Sinhala Unicode"}
                </h2>
                <div className="flex gap-1.5">
                  <IconButton title="Insert example" onClick={() => setInput((c) => (c ? c + "\n" : "") + SAMPLE)}>
                    Example
                  </IconButton>
                  <IconButton title="Paste from clipboard" onClick={pasteInput}>
                    Paste
                  </IconButton>
                  <IconButton title="Clear" onClick={clearAll} disabled={!input}>
                    Clear
                  </IconButton>
                </div>
              </div>

              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                autoFocus
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                lang={singlish ? "en" : "si"}
                placeholder={singlish ? "mokada karanne …" : "සිංහල යුනිකෝඩ් පෙළ මෙතැනට …"}
                aria-label="Input text"
                className="sinhala min-h-56 w-full flex-1 resize-y rounded-2xl border border-ink-500 bg-ink-900 p-4 text-lg leading-relaxed text-white placeholder:text-ink-300/60 focus:border-brand-500 sm:min-h-72"
              />

              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                <Toggle checked={singlish} onChange={setSinglish} label="Singlish typing" hint="Convert English letters to Sinhala" />
                <Toggle
                  checked={smartEnding}
                  onChange={setSmartEnding}
                  label="Smart endings"
                  hint="karanne → කරන්නේ, yanawa → යනවා"
                />
                <Toggle
                  checked={sentenceCapitals}
                  onChange={setSentenceCapitals}
                  label="Ignore first capital"
                  hint="Api → අපි at the start of a sentence"
                />
              </div>
              <p className="mt-2 text-xs text-ink-300">
                Tip: <code className="text-brand-300">d</code>=ද <code className="text-brand-300">D</code>=ඩ{" "}
                <code className="text-brand-300">t</code>=ට <code className="text-brand-300">th</code>=ත · English words in{" "}
                <code className="text-brand-300">{"{braces}"}</code>. See the Guide.
              </p>
            </section>

            {/* output card */}
            <section className="flex flex-col rounded-3xl border border-ink-600 bg-ink-800/80 p-4 sm:p-5" aria-label="Output">
              <div role="tablist" aria-label="Output type" className="mb-3 flex gap-1 rounded-xl bg-ink-900 p-1">
                {(Object.keys(TAB_LABEL) as OutTab[]).map((id) => (
                  <button
                    key={id}
                    role="tab"
                    type="button"
                    aria-selected={tab === id}
                    onClick={() => setTab(id)}
                    className={`flex-1 rounded-lg px-2 py-2 text-[12px] font-semibold uppercase tracking-wide transition sm:text-[13px] ${
                      tab === id ? "bg-brand-500 text-white shadow shadow-brand-600/40" : "text-ink-300 hover:text-white"
                    }`}
                  >
                    {TAB_LABEL[id]}
                  </button>
                ))}
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-2">
                {tab === "unicode" && (
                  <select
                    aria-label="Unicode font"
                    value={uniFont}
                    onChange={(e) => setUniFont(e.target.value)}
                    className="h-9 rounded-lg border border-ink-500 bg-ink-700 px-2 text-sm"
                  >
                    {UNICODE_FONTS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                )}
                {tab === "fm" && (
                  <select
                    aria-label="Legacy font"
                    value={fmFont}
                    onChange={(e) => setFmFont(e.target.value)}
                    className="h-9 rounded-lg border border-ink-500 bg-ink-700 px-2 text-sm"
                  >
                    {LEGACY_FONTS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                )}
                {tab === "isi" && (
                  <select
                    aria-label="ISI font"
                    value={isiFont}
                    onChange={(e) => setIsiFont(e.target.value)}
                    className="h-9 rounded-lg border border-ink-500 bg-ink-700 px-2 text-sm"
                  >
                    {ISI_FONTS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                )}

                <div className="ml-auto flex items-center gap-1.5">
                  <span className="hidden text-xs text-ink-300 sm:inline">Size {size}</span>
                  <IconButton title="Zoom out" onClick={() => setSize((s) => Math.max(MIN_SIZE, s - 2))} disabled={size <= MIN_SIZE}>
                    A−
                  </IconButton>
                  <IconButton title="Zoom in" onClick={() => setSize((s) => Math.min(MAX_SIZE, s + 2))} disabled={size >= MAX_SIZE}>
                    A+
                  </IconButton>
                </div>
              </div>

              {tab !== "unicode" && (
                <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`rounded-full px-2.5 py-1 font-semibold ${
                      installedFont ? "bg-emerald-500/15 text-emerald-300" : "bg-brand-600/20 text-brand-300"
                    }`}
                  >
                    {customForTab ? `Loaded: ${customForTab.label}` : installedFont ? `${legacyChoice.label} detected` : `${legacyChoice.label} not installed`}
                  </span>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="rounded-full border border-ink-500 px-2.5 py-1 text-ink-100 transition hover:border-brand-500"
                  >
                    Load font file…
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".ttf,.otf,.woff,.woff2"
                    className="hidden"
                    onChange={(e) => {
                      void loadFontFile(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </div>
              )}

              <textarea
                readOnly
                value={output}
                aria-label={`${TAB_LABEL[tab]} output`}
                placeholder={tab === "unicode" ? "මොකද කරන්නේ …" : "converted text appears here …"}
                style={{ fontFamily: outFamily, fontSize: size }}
                className="min-h-56 w-full flex-1 resize-y rounded-2xl border border-ink-500 bg-ink-900 p-4 leading-relaxed text-white placeholder:text-ink-300/50 sm:min-h-72"
              />

              {showFontNotice && (
                <p className="mt-2 rounded-xl border border-brand-500/30 bg-brand-600/10 p-3 text-xs leading-5 text-ink-100/90">
                  This text is stored as English-looking characters and shows as Sinhala only with the <b>{legacyChoice.label}</b> font. Copy it
                  and paste into your design / office program, or install the font (or use <b>Load font file…</b>) to preview it here.
                </p>
              )}

              {tab !== "unicode" && output && (
                <div className="mt-3 rounded-xl border border-ink-600 bg-ink-900 p-3">
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-300">Preview (Unicode)</p>
                  <p className="sinhala whitespace-pre-wrap break-words text-lg leading-relaxed text-white">{result.unicode}</p>
                </div>
              )}

              <div className="mt-3 flex items-center justify-between gap-3">
                <span className="text-xs text-ink-300">{stats}</span>
                <button
                  type="button"
                  onClick={copyOutput}
                  className="rounded-xl bg-brand-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/30 transition hover:bg-brand-400 active:scale-95"
                >
                  Copy {tab === "unicode" ? "Unicode" : tab === "fm" ? "Legacy" : "ISI"} text
                </button>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* ── footer ───────────────────────────────────────── */}
      <footer className="mt-8 border-t border-ink-600 pt-4 text-center text-xs text-ink-300">
        Developed by <span className="font-semibold text-brand-400">Xyron Labs</span> by Inuka Sanjula · Works offline · Your text stays on your device
      </footer>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pop fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full border border-brand-500/50 bg-ink-900/95 px-5 py-2.5 text-sm font-medium text-white shadow-xl shadow-black/50"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
