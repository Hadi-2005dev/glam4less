import type { Metadata } from "next";
import { FavoritesView } from "../components/site/FavoritesView";

// Each customer sees their own list: nothing for Google here
export const metadata: Metadata = { title: "My favorites — Glam4Less", alternates: { canonical: "/favorites" }, robots: { index: false } };

export default function FavoritesPage() {
  return <FavoritesView />;
}
