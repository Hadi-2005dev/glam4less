import type { Metadata } from "next";
import { Playfair_Display, DM_Sans, Great_Vibes } from "next/font/google";
import { CartProvider } from "./context/CartContext";
import { VisitTracker } from "./components/VisitTracker";
import { SiteProvider } from "./components/site/SiteProvider";
import { getPublishedContent } from "@/lib/site/server";
import "./globals.css";

const playfairDisplay = Playfair_Display({
  variable: "--font-playfair-display",
  subsets: ["latin"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

const greatVibes = Great_Vibes({
  variable: "--font-great-vibes",
  subsets: ["latin"],
  weight: "400",
});

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublishedContent();
  return {
    title: settings.seoTitle || settings.siteName,
    description: settings.seoDescription || undefined,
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
  return (
    <html
      lang="en"
      className={`${playfairDisplay.variable} ${dmSans.variable} ${greatVibes.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: ANIM_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <VisitTracker />
        <SiteProvider initialContent={content}>
          <CartProvider>{children}</CartProvider>
        </SiteProvider>
      </body>
    </html>
  );
}
