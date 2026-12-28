import { createFileRoute } from "@tanstack/react-router";

import { MahinoorExperience } from "@/components/mahinoor/mahinoor-experience";
import "@/styles/mahinoor.css";

export const Route = createFileRoute("/mahinoor")({
  head: () => ({
    meta: [
      { title: "MAHINOOR — A Little Universe of Music" },
      {
        name: "description",
        content: "A floral-sunset music experience with the original MAHINOOR song, synchronized lyrics, and personal moments.",
      },
      { property: "og:title", content: "MAHINOOR — A Little Universe of Music" },
      {
        property: "og:description",
        content: "The original MAHINOOR music player, lyrics, artwork, and personal moments.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MahinoorExperience,
});