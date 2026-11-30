import type { Metadata, Viewport } from "next";
import { Geist_Pixel, Poppins } from "next/font/google";
import localFont from "next/font/local";
import { SvgFilters } from "@/components/landing/svg-filters";
import "./globals.css";

// Switzer by Indian Type Foundry, via Fontshare (ITF Free Font License)
const switzer = localFont({
  src: "./fonts/Switzer-Variable.woff2",
  variable: "--font-switzer",
  weight: "100 900",
  display: "swap",
});

// Poppins is used for the wordmark only
const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["600"],
});

// Geist Pixel, for small captions that match the hero's pixel look
const pixel = Geist_Pixel({
  variable: "--font-geist-pixel",
  subsets: ["latin"],
});

const SITE = "https://f-febbo.github.io/pinpoint";
const TITLE = "pinpoint: your day, pinpointed.";
const DESCRIPTION =
  "A wearable pin that listens to your day and turns every app’s noise into what to do next.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: TITLE,
  description: DESCRIPTION,
  // the link preview shown in iMessage, Slack, LinkedIn, X and friends
  openGraph: {
    type: "website",
    url: `${SITE}/`,
    siteName: "pinpoint",
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: `${SITE}/og.png`, width: 1200, height: 630, alt: "pinpoint: your day, pinpointed." }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: [`${SITE}/og.png`],
  },
};

export const viewport: Viewport = {
  themeColor: "#05060d",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${switzer.variable} ${poppins.variable} ${pixel.variable} antialiased`}>
      <body className="min-h-full">
        <SvgFilters />
        {children}
      </body>
    </html>
  );
}
