import type { Metadata } from "next";
import { Space_Grotesk, Inter } from "next/font/google";
import { SiteChrome } from "@/components/layout/site-chrome";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "D-Crypt — Choose what stays before you share",
  description:
    "D-Crypt scans your datasets and prompts, shows exactly what's exposed — names, numbers, keys — and lets you decide what leaves, before anything does.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`dark ${spaceGrotesk.variable} ${inter.variable}`}>
      <body className="min-h-screen bg-bg text-text-primary antialiased font-body selection:bg-[#1f2229] selection:text-text-primary flex flex-col justify-between">
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
