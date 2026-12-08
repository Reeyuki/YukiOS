import { readFileSync, readdirSync } from "fs";
import { join, dirname, resolve } from "path";
import { fileURLToPath } from "url";

const appsDir = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../src/registry/apps",
);

// Rebuilds the legacy `APP_MANIFESTS = [ {...}, ... ]` source text from the
// per-app files so regex-based scripts keep working unchanged.
export function readManifestText() {
  const parts = readdirSync(appsDir)
    .filter((f) => f.endsWith(".js"))
    .sort()
    .map((f) => {
      const src = readFileSync(join(appsDir, f), "utf-8");
      const i = src.indexOf("export default");
      return src
        .slice(i + "export default".length)
        .trim()
        .replace(/;\s*$/, "");
    });
  return `export const APP_MANIFESTS = [\n${parts.join(",\n")}\n];\n`;
}
