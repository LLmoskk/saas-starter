import { auth } from "@starter/auth";
import { createCustomerPortalUrl } from "@starter/auth/payments";
import { createFileRoute } from "@tanstack/react-router";

async function redirectToPortal(request: Request) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }
  const portalUrl = await createCustomerPortalUrl(session.user.id);
  return new Response(null, {
    status: 302,
    headers: {
      Location: portalUrl,
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}

export const Route = createFileRoute("/api/billing/portal")({
  server: {
    handlers: {
      GET: ({ request }) => redirectToPortal(request),
    },
  },
});
