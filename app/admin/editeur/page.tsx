import type { Metadata } from "next";
import Editor from "./Editor";

export const metadata: Metadata = {
  title: "Éditeur du site — Glam4Less",
  robots: { index: false, follow: false },
};

export default function EditorPage() {
  return <Editor />;
}
