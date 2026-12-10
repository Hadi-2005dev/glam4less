import type { Metadata } from "next";
import { getPublishedContent } from "@/lib/site/server";
import { Footer } from "../components/Footer";
import { MyOrders } from "../components/MyOrders";
import { SimpleHeader } from "../components/SiteHeader";

export async function generateMetadata(): Promise<Metadata> {
  const { texts, settings } = await getPublishedContent();
  return { title: `${texts["orders.pageTitle"] || "My orders"} — ${settings.siteName}`, robots: { index: false }, alternates: { canonical: null } };
}

/** Orders placed from this device (person icon of the header). */
export default function MyOrdersPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <SimpleHeader />
      <main className="flex-1 px-4 md:px-6 lg:px-10 py-10 md:py-16">
        <MyOrders />
      </main>
      <Footer />
    </div>
  );
}
