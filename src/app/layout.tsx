import type { Metadata } from "next";
import { Suspense } from "react";
import Navbar from "@/components/Navbar";
import Breadcrumbs from "@/components/Breadcrumbs";
import ServiceWorkerRegistrar from "@/components/ServiceWorkerRegistrar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Sankofa Digital Edu_Labs | Computer Mastery System",
  description:
    "Computer mastery system for CAT, N5, and N6 with teacher-controlled gates, timed intervention, leak tracking, and internal assessment support.",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-slate-50">
        <a
          href="#app-main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[300] focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-900"
        >
          Skip to main content
        </a>
        <Suspense fallback={null}>
          <Navbar />
        </Suspense>
        <ServiceWorkerRegistrar />
        <Suspense fallback={null}>
          <Breadcrumbs />
        </Suspense>
        <main id="app-main-content" tabIndex={-1} className="flex-1 flex flex-col">
          {children}
        </main>
        <footer className="border-t border-gray-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 py-6 text-center text-sm text-gray-500">
          <p>Copyright 2026 Sankofa Digital Edu_Labs. Computer Mastery System for CAT, N5, and N6.</p>
        </footer>
      </body>
    </html>
  );
}
