import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION } from "@/lib/seo";
import { CartProvider } from "@/components/cart/CartProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — Kenya TVET Project Studio & Academic Repository`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "TVET business plan",
    "Kenya TVET projects",
    "TVET Hub",
    "TVET craft certificate business plan",
    "Nutrition and Dietetics business plan",
    "TVET past papers Kenya",
    "TVET lecture notes",
  ],
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: [
      { url: "/logo/brightpath-mark.svg?v=2", type: "image/svg+xml" },
      { url: "/logo/brightpath-icon-32.png?v=2", sizes: "32x32", type: "image/png" },
      { url: "/logo/brightpath-icon-192.png?v=2", sizes: "192x192", type: "image/png" },
    ],
    apple: "/logo/brightpath-icon-192.png?v=2",
  },
  openGraph: {
    type: "website",
    locale: "en_KE",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Kenya TVET Project Studio & Academic Repository`,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Kenya TVET Project Studio & Academic Repository`,
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${plusJakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans antialiased text-slate-800 bg-[#f4f7fb]">
        <CartProvider>
          <Suspense fallback={<div className="min-h-screen bg-[#f4f7fb]" aria-label="Loading" />}>
            {children}
          </Suspense>
        </CartProvider>
      </body>
    </html>
  );
}
