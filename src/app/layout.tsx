import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Navbar from "@/components/Navbar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Computer Students Pressure System | Locked Intervention",
  description:
    "Locked intervention platform for Computer Practice N5, Computer Practice N6, and CAT Grade 12 with timed release, leak exposure, and internal assessment preparation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-slate-50">
        <Navbar />
        <main className="flex-1 flex flex-col">{children}</main>
        <footer className="border-t border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-6 text-center text-sm text-gray-500">
          <p>Copyright 2026 Computer Students Pressure System. Internal intervention mode.</p>
        </footer>
      </body>
    </html>
  );
}
