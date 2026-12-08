"use client";

import { useEffect, useState } from "react";

export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface Props {
  canInstall: boolean;
  installed: boolean;
  onInstall: () => void;
}

type Platform = "android" | "windows" | "ios" | "other";

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
        {n}
      </span>
      <span className="text-sm leading-6 text-ink-100/90">{children}</span>
    </li>
  );
}

function Card({ title, badge, children, active }: { title: string; badge?: string; children: React.ReactNode; active?: boolean }) {
  return (
    <section
      className={`rounded-2xl border p-5 ${active ? "border-brand-500 bg-ink-700" : "border-ink-600 bg-ink-800"}`}
    >
      <div className="mb-3 flex items-center gap-2">
        <h3 className="text-lg font-semibold">{title}</h3>
        {badge && <span className="rounded-full bg-brand-600/20 px-2 py-0.5 text-[11px] font-semibold text-brand-300">{badge}</span>}
      </div>
      {children}
    </section>
  );
}

export default function InstallPanel({ canInstall, installed, onInstall }: Props) {
  const [platform, setPlatform] = useState<Platform>("other");

  useEffect(() => {
    const ua = navigator.userAgent.toLowerCase();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlatform(/android/.test(ua) ? "android" : /iphone|ipad|ipod/.test(ua) ? "ios" : /windows/.test(ua) ? "windows" : "other");
  }, []);

  return (
    <div className="pop space-y-5 rounded-3xl border border-ink-600 bg-ink-800/80 p-5 sm:p-8">
      <div>
        <h2 className="text-2xl font-bold">Install on Windows &amp; Android</h2>
        <p className="mt-1 text-sm text-ink-300">
          Works offline after install. No account, no ads, your text never leaves your device.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-brand-500/40 bg-brand-600/10 p-4">
        {installed ? (
          <p className="text-sm font-medium text-brand-300">✓ Xyron Sinhala Keyboard is installed on this device.</p>
        ) : canInstall ? (
          <>
            <button
              type="button"
              onClick={onInstall}
              className="rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-600/30 transition hover:bg-brand-400 active:scale-95"
            >
              Install app now
            </button>
            <p className="text-sm text-ink-100/80">One tap – installs as an app on this {platform === "android" ? "phone" : "PC"}.</p>
          </>
        ) : (
          <p className="text-sm text-ink-100/80">
            Use the steps below. (The one-tap button appears automatically in Chrome / Edge when the app can be installed.)
          </p>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Android (phone / tablet)" badge="APK or PWA" active={platform === "android"}>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-400">Fastest – install from Chrome</p>
          <ol className="space-y-2">
            <Step n={1}>Open this website in <b>Chrome</b> on your phone.</Step>
            <Step n={2}>Tap the <b>⋮</b> menu → <b>Install app</b> (or <b>Add to Home screen</b>).</Step>
            <Step n={3}>Open <b>Xyron Sinhala</b> from your home screen. It works offline.</Step>
          </ol>
          <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-brand-400">Real APK file</p>
          <ol className="space-y-2">
            <Step n={1}>Get the project, then open <code className="text-brand-300">INSTALL.md → Android APK</code>.</Step>
            <Step n={2}>Push the project to GitHub – the included workflow builds <b>xyron-sinhala.apk</b> automatically (Actions → Artifacts).</Step>
            <Step n={3}>Copy the APK to your phone, allow <b>Install unknown apps</b>, tap the file to install.</Step>
          </ol>
        </Card>

        <Card title="Windows 10 / 11" badge="EXE or PWA" active={platform === "windows"}>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-400">Fastest – install from Edge / Chrome</p>
          <ol className="space-y-2">
            <Step n={1}>Open this website in <b>Edge</b> or <b>Chrome</b>.</Step>
            <Step n={2}>Click the <b>install icon</b> in the address bar (or ⋯ → <b>Apps → Install this site as an app</b>).</Step>
            <Step n={3}>Pin it to the Start menu / taskbar. It opens in its own window and works offline.</Step>
          </ol>
          <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-brand-400">Real .exe installer</p>
          <ol className="space-y-2">
            <Step n={1}>Open <code className="text-brand-300">INSTALL.md → Windows EXE</code>.</Step>
            <Step n={2}>In the <code className="text-brand-300">desktop</code> folder run <code className="text-brand-300">npm install</code> then <code className="text-brand-300">npm run build:windows</code>, or let the GitHub workflow create <b>Xyron-Sinhala-Setup.exe</b> and a portable .exe.</Step>
            <Step n={3}>Double-click the installer. A desktop shortcut is created.</Step>
          </ol>
        </Card>
      </div>

      {platform === "ios" && (
        <Card title="iPhone / iPad">
          <ol className="space-y-2">
            <Step n={1}>Open in <b>Safari</b>.</Step>
            <Step n={2}>Tap <b>Share</b> → <b>Add to Home Screen</b>.</Step>
          </ol>
        </Card>
      )}

      <Card title="Using Legacy / ISI text in other programs">
        <ol className="space-y-2">
          <Step n={1}>Install the legacy font you need (FM Abhaya, FM Derana… or an ISI font from <b>font.akasa.lk</b>) on that computer.</Step>
          <Step n={2}>Type Singlish here, open the <b>Legacy font</b> or <b>ISI font</b> tab, press <b>Copy</b>.</Step>
          <Step n={3}>Paste into Photoshop / Word / CorelDRAW and select the same font name.</Step>
        </ol>
      </Card>
    </div>
  );
}
