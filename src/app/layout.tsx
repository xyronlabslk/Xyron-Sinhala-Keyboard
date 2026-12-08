import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Xyron Sinhala Keyboard – Singlish to Unicode, Legacy & ISI fonts",
  description:
    "Type Singlish (mokada karanne) and get Sinhala Unicode (මොකද කරන්නේ), FM Abhaya legacy font text and ISI font text instantly. Works offline. By Xyron Labs.",
  applicationName: "Xyron Sinhala Keyboard",
  manifest: "/manifest.webmanifest",
  authors: [{ name: "Inuka Sanjula", url: "https://github.com/xyronlabs" }],
  creator: "Xyron Labs by Inuka Sanjula",
  keywords: ["Sinhala", "Singlish", "Unicode", "FM Abhaya", "ISI font", "Helakuru", "Sinhala typing"],
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  appleWebApp: { capable: true, title: "Xyron Sinhala", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0b0b0f",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
