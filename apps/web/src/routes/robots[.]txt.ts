import { createFileRoute } from "@tanstack/react-router";
import { siteUrl } from "@/utils/seo";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(
          import.meta.env.MODE === "preview"
            ? "User-agent: *\nDisallow: /\n"
            : [
                "User-agent: *",
                "Content-Signal: search=yes, ai-input=yes, ai-train=no",
                "Allow: /",
                "Disallow: /api/",
                "",
                `Sitemap: ${siteUrl("/sitemap.xml", "en")}`,
                "",
              ].join("\n"),
          {
            headers: {
              "content-type": "text/plain; charset=utf-8",
              "cache-control": "public, max-age=3600",
            },
          },
        ),
    },
  },
});
