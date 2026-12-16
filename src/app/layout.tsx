import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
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
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://tokentrim-ten.vercel.app"
  ),
  title: "TokenTrim: Free LLM Cost Optimizer by Meterline",
  description:
    "Calculate how much your team can save on LLM APIs via model downgrades, prompt caching, batch pricing, routing, and committed-use discounts.",
  openGraph: {
    title: "TokenTrim: Free LLM Cost Optimizer by Meterline",
    description:
      "Calculate how much your team can save on LLM APIs via model downgrades, prompt caching, batch pricing, routing, and committed-use discounts.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "TokenTrim: Free LLM Cost Optimizer by Meterline",
    description:
      "Calculate how much your team can save on LLM APIs via model downgrades, prompt caching, batch pricing, routing, and committed-use discounts.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
