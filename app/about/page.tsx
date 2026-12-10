import type { Metadata } from "next";
import { getPublishedContent } from "@/lib/site/server";
import { PageView } from "../components/site/PageView";

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getPublishedContent()).pages.about;
  return { title: page?.title || "About Us", description: page?.description || undefined, alternates: { canonical: "/about" } };
}

export default function AboutPage() {
  return <PageView pageKey="about" />;
}
