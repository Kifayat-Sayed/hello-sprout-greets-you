import { createFileRoute } from "@tanstack/react-router";

import { ExperienceShell } from "@/components/experience-shell";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Petals in the Universe — An Interactive Digital Garden" },
      {
        name: "description",
        content: "Journey through nine living worlds of light, nature, words and bloom.",
      },
      {
        property: "og:title",
        content: "Petals in the Universe — An Interactive Digital Garden",
      },
      {
        property: "og:description",
        content: "Journey through nine living worlds of light, nature, words and bloom.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ExperienceShell,
});
