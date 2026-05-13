import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sankofa Digital Edu_Labs - Computer Mastery",
    short_name: "Sankofa Mastery",
    description:
      "Lecturer-controlled CAT/N5/N6 mastery application with gate progression, recovery, and intervention tracking.",
    start_url: "/?subject=n6",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#f59e0b",
    orientation: "portrait",
    icons: [
      {
        src: "/icons/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
      },
      {
        src: "/icons/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
      },
    ],
  };
}
