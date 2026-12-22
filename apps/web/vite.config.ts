import { dirname, resolve } from "node:path";

import { loadEnvFile, resolveEnvProfileFromProcess } from "@starter/env/load-env";
import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { sentryVitePlugin } from "@sentry/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig, type Plugin } from "vite";
import { buildVersion, buildVersionPlugin } from "./build-version";
loadEnvFile(resolveEnvProfileFromProcess(), import.meta.dirname);

// Workers builds enable `browser` mainFields so `@aws-sdk/client-s3` picks FetchHttpHandler,
// which also remaps `@aws-sdk/xml-builder`'s `./xml-parser` to `xml-parser.browser.js`
// (`new DOMParser()`). `workerd` has no `DOMParser`, so keep the pure-JS `AwsXmlParser`.
function awsSdkWorkersXmlParser(): Plugin {
  return {
    name: "aws-sdk-workers-xml-parser",
    enforce: "pre",
    resolveId(source, importer) {
      if (
        this.environment.name === "ssr" &&
        source === "./xml-parser" &&
        importer?.replaceAll("\\", "/").includes("/@aws-sdk/xml-builder/")
      ) {
        return resolve(dirname(importer), "xml-parser.js");
      }
      return null;
    },
  };
}
export default defineConfig(({ command, isPreview }) => ({
  server: { port: 3001 },
  resolve: { tsconfigPaths: true },
  define: {
    "import.meta.env.VITE_BUILD_VERSION": JSON.stringify(buildVersion),
    "import.meta.env.VITE_SITE_URL": JSON.stringify(
      new URL(process.env.VITE_SITE_URL ?? process.env.BETTER_AUTH_URL ?? "http://localhost:3001")
        .origin,
    ),
  },
  plugins: [
    buildVersionPlugin(buildVersion),
    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./src/paraglide",
      emitTsDeclarations: true,
      strategy: ["url", "cookie", "baseLocale"],
    }),
    tailwindcss(),
    ...(command === "build" || isPreview || process.env.CLOUDFLARE_BUILD === "1"
      ? [
          awsSdkWorkersXmlParser(),
          cloudflare({ viteEnvironment: { name: "ssr" }, types: { includeRuntime: false } }),
        ]
      : []),
    tanstackStart(),
    ...(process.env.SENTRY_AUTH_TOKEN
      ? [
          sentryVitePlugin({
            errorHandler: (error) => console.warn("[sentry]", error),
            sourcemaps: {
              assets: ["./.cloudflare/output/v0/**/*.map"],
              filesToDeleteAfterUpload: ["./.cloudflare/output/v0/workers/default/bundle/**/*.map"],
            },
          }),
        ]
      : []),
    viteReact({ compiler: true }),
  ],
  ...(command === "build"
    ? {
        build: { sourcemap: process.env.SENTRY_AUTH_TOKEN ? "hidden" : false },
        environments: {
          ssr: { build: { sourcemap: process.env.SENTRY_AUTH_TOKEN ? "hidden" : false } },
        },
        ssr: {
          noExternal: true,
          resolve: {
            conditions: ["workerd", "worker", "browser"],
            mainFields: ["browser", "module", "main"],
          },
        },
      }
    : {}),
}));
