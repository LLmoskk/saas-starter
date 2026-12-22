import { dirname, resolve } from "node:path";

import { loadEnvFile, resolveEnvProfileFromProcess } from "@starter/env/load-env";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig, type Plugin } from "vite";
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
// 端口以 ADMIN_BETTER_AUTH_URL 为唯一来源，避免 OAuth 回调与 dev server 端口不一致。
const adminPort = (() => {
  const url = process.env.ADMIN_BETTER_AUTH_URL;
  return url ? Number(new URL(url).port) || 3002 : 3002;
})();
export default defineConfig(({ command, isPreview }) => ({
  server: { port: adminPort },
  resolve: { tsconfigPaths: true },
  plugins: [
    tailwindcss(),
    ...(command === "build" || isPreview || process.env.CLOUDFLARE_BUILD === "1"
      ? [
          awsSdkWorkersXmlParser(),
          cloudflare({ viteEnvironment: { name: "ssr" }, types: { includeRuntime: false } }),
        ]
      : []),
    tanstackStart(),
    viteReact({ compiler: true }),
  ],
  ...(command === "build"
    ? {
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
