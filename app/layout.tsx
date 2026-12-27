import type { Metadata } from "next";
import { Playfair_Display, DM_Sans, Great_Vibes, Jost, Gilda_Display } from "next/font/google";
import { BottomNav } from "./components/site/BottomNav";
import { CartProvider } from "./context/CartContext";
import { VisitTracker } from "./components/VisitTracker";
import { Intro, INTRO_SCRIPT } from "./components/Intro";
import { SiteProvider } from "./components/site/SiteProvider";
import { getPublishedContent } from "@/lib/site/server";
import "./globals.css";

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin"],
});

// Fonts of the current theme are preloaded; the others stay available
// (the editor can switch back to them) but only download when used.
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  preload: false,
});

const greatVibes = Great_Vibes({
  variable: "--font-great-vibes",
  subsets: ["latin"],
  weight: "400",
  preload: false,
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin"],
});

const gildaDisplay = Gilda_Display({
  variable: "--font-gilda-display",
  subsets: ["latin"],
  weight: "400",
});

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublishedContent();
  return {
    // One official address (without www) so Google does not list the shop twice.
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://glam4lesslb.com"),
    // home page address; every other page below sets its own
    alternates: { canonical: "/" },
    title: settings.seoTitle || settings.siteName,
    description: settings.seoDescription || undefined,
    // Proves to Google Merchant Center that the shop owns this site. Keep it.
    verification: { google: "BQgFEzElU3y0eTmqCvGu1H6aPudsdxjHK0oRYDjkF54" },
  };
}

// Entrance animations hide their element until it scrolls into view; this
// class is only set when JavaScript runs, so nothing stays hidden without it.
const ANIM_SCRIPT = "document.documentElement.classList.add('g4l-anim')";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const content = await getPublishedContent();
  const intro = content.settings.intro;
  return (
    <html
      lang="en"
      className={`${playfairDisplay.variable} ${dmSans.variable} ${greatVibes.variable} ${jost.variable} ${gildaDisplay.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: ANIM_SCRIPT }} />
        {intro.enabled && <script dangerouslySetInnerHTML={{ __html: INTRO_SCRIPT }} />}
        {intro.enabled && <link rel="preload" as="image" href={intro.image} />}
      </head>
      <body className="min-h-full flex flex-col">
        <VisitTracker />
        {intro.enabled && <Intro intro={intro} />}
        <SiteProvider initialContent={content}>
          <CartProvider>
            {children}
            <BottomNav />
          </CartProvider>
        </SiteProvider>
      </body>
    </html>
  );
}
