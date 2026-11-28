import "../globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,500;9..144,600&family=IBM+Plex+Sans+Arabic:wght@400;500&family=Noto+Nastaliq+Urdu&display=swap" />
        <style>{`.admin{font-family:Inter,system-ui,sans-serif}.admin .font-serif{font-family:Fraunces,Georgia,serif}.admin [lang=ar]{font-family:"IBM Plex Sans Arabic",sans-serif}.admin [lang=ur]{font-family:"Noto Nastaliq Urdu",serif}`}</style>
      </head>
      <body className="admin min-h-dvh bg-stone-100 text-stone-900 antialiased">{children}</body>
    </html>
  );
}
