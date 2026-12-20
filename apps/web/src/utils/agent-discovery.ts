/** RFC 8288 discovery link attached to the homepage response. */
export const AGENT_DISCOVERY_LINK_HEADER = '</llms.txt>; rel="describedby"; type="text/plain"';

/**
 * Replace the title, summary, and primary links during project initialization.
 * Kept in code rather than a static file so preview and production share the live origin.
 */
function buildSiteMarkdown(origin: string): string {
  return `# Starter App

> Replace this summary with your product description during project initialization.

## Primary pages

- [Home](${origin}/): Product overview.
- [App](${origin}/app): Main application workspace.
- [Blog](${origin}/blog): Articles and guides.
`;
}

function acceptQuality(acceptHeader: string, mediaType: string): number | null {
  for (const rawPart of acceptHeader.split(",")) {
    const [rawType, ...params] = rawPart.trim().toLowerCase().split(";");
    if (rawType?.trim() !== mediaType) continue;
    for (const param of params) {
      const [key, val] = param.trim().split("=");
      if (key === "q" && val !== undefined) {
        const parsed = Number(val);
        return Number.isFinite(parsed) ? parsed : 1;
      }
    }
    return 1;
  }
  return null;
}

/** True only when the client explicitly asks for text/markdown at >= text/html priority. */
export function prefersMarkdown(request: Request): boolean {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  const accept = request.headers.get("Accept");
  if (!accept) return false;
  const markdownQ = acceptQuality(accept, "text/markdown");
  if (markdownQ === null || markdownQ <= 0) return false;
  const htmlQ = acceptQuality(accept, "text/html");
  return htmlQ === null || markdownQ >= htmlQ;
}

/**
 * Serves /llms.txt and homepage `Accept: text/markdown` negotiation before SSR, and fast-404s
 * unknown /.well-known/* probes so they never hit TanStack Start's HTML-only 406 gate.
 */
export function handleAgentDiscoveryRequest(request: Request): Response | null {
  const url = new URL(request.url);
  if (url.pathname === "/llms.txt" && (request.method === "GET" || request.method === "HEAD")) {
    return new Response(request.method === "HEAD" ? null : buildSiteMarkdown(url.origin), {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  if (url.pathname === "/" && prefersMarkdown(request)) {
    return new Response(request.method === "HEAD" ? null : buildSiteMarkdown(url.origin), {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
        Vary: "Accept",
        Link: AGENT_DISCOVERY_LINK_HEADER,
      },
    });
  }

  if (url.pathname.startsWith("/.well-known/")) {
    return new Response(request.method === "HEAD" ? null : "Not Found", {
      status: 404,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=300",
      },
    });
  }

  return null;
}

/** Appends RFC 8288 discovery Link header and Vary: Accept to successful homepage responses. */
export function withAgentDiscoveryHeaders(request: Request, response: Response): Response {
  const pathname = new URL(request.url).pathname;
  if (pathname !== "/" || response.status >= 400) return response;
  const headers = new Headers(response.headers);
  headers.append("Link", AGENT_DISCOVERY_LINK_HEADER);
  const varyValues = (headers.get("Vary") ?? "")
    .toLowerCase()
    .split(",")
    .map((v) => v.trim());
  if (!varyValues.includes("accept")) {
    headers.append("Vary", "Accept");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
