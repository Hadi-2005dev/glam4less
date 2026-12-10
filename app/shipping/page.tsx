import type { Metadata } from "next";
import { getPublishedContent } from "@/lib/site/server";
import { PageView } from "../components/site/PageView";

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getPublishedContent()).pages.shipping;
  return { title: page?.title || "Shipping & Returns", description: page?.description || undefined, alternates: { canonical: "/shipping" } };
}

export default function ShippingPage() {
  return <PageView pageKey="shipping" />;
}
