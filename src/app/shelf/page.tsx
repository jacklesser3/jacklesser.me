import type { Metadata } from "next";
import localFont from "next/font/local";
import "@/components/shelf/shelf.css";
import ShelfExperience from "@/components/shelf/ShelfExperience";

const barlow = localFont({ src: "../fonts/barlow-condensed-500.woff2", weight: "500", variable: "--font-barlow", display: "swap" });
const dm = localFont({ src: "../fonts/dm-sans.woff2", weight: "400 500", variable: "--font-dm-sans", display: "swap" });

export const metadata: Metadata = {
  title: "The Shelf",
  description:
    "Browse my podcast reflections and essays. Choose a book from the shelf to read.",
  openGraph: {
    title: "The Shelf | Timeless Practice",
    description:
      "Browse my podcast reflections and essays. Choose a book from the shelf to read.",
    url: "https://jacklesser.me/shelf",
  },
};

export default function ShelfPage() {
  return <div className={`shelf-site ${barlow.variable} ${dm.variable}`}><ShelfExperience /></div>;
}
