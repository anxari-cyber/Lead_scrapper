import type { Metadata } from "next";
import Link from "next/link";
import { Bot } from "lucide-react";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Lead Pipeline Agent",
  description: "Add leads; an AI agent researches, scores and drafts outreach.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen" suppressHydrationWarning>
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
              <Bot className="h-5 w-5 text-indigo-600" aria-hidden />
              AI Lead Pipeline Agent
            </Link>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
      </body>
    </html>
  );
}
