import Clarity from "@microsoft/clarity";
import * as Sentry from "@sentry/tanstackstart-react";
import { env } from "@starter/env/web";
if (import.meta.env.PROD && typeof window !== "undefined") {
  if (env.VITE_SENTRY_DSN) {
    Sentry.init({
      dsn: env.VITE_SENTRY_DSN,
      tracesSampleRate: 0.1,
      ignoreErrors: [
        /AbortError: signal is aborted/,
        /Failed to execute '(removeChild|insertBefore)' on 'Node'/,
        /^Load failed$/,
      ],
    });
  }
  if (env.VITE_CLARITY_PROJECT_ID) {
    Clarity.init(env.VITE_CLARITY_PROJECT_ID);
  }
}
