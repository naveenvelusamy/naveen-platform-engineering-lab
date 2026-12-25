import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: "Naveen Velusamy",
  description:
    "Senior Platform Engineer and SRE focused on cloud platforms, reliability, infrastructure automation, CI/CD, and observability.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`h-full antialiased ${geistSans.variable} ${geistMono.variable}`}
      data-theme="dark"
      data-palette="graphite-sapphire"
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
