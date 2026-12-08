import { readdirSync } from "fs";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const appsDir = join(__dirname, "../src/registry/apps");

async function loadManifests() {
  const files = readdirSync(appsDir)
    .filter((file) => file.endsWith(".js"))
    .sort();

  const manifests = [];
  for (const file of files) {
    const module = await import(pathToFileURL(join(appsDir, file)).href);
    if (module.default) manifests.push(module.default);
  }
  return manifests;
}

const manifests = await loadManifests();

const requiredFields = [
  "serviceKey",
  "type",
  "title",
  "icon",
  "launchType",
  "category",
];
let hasErrors = false;
let hasWarnings = false;

const simpleValidation =
  manifests.length > 0 &&
  manifests.every(
    (manifest) => manifest && manifest.type && manifest.title,
  );

if (!simpleValidation) {
  console.error("APP_MANIFESTS appears to be malformed");
  hasErrors = true;
}

const descriptionCount = manifests.filter((manifest) =>
  Object.prototype.hasOwnProperty.call(manifest, "description"),
).length;
const manifestCount = manifests.filter((manifest) => manifest.serviceKey).length;

if (descriptionCount < manifestCount) {
  console.error(
    `Missing descriptions: ${manifestCount - descriptionCount} apps without descriptions`,
  );
  hasErrors = true;
}

if (hasErrors) {
  console.error("\nRegistry validation failed with errors.");
  process.exit(1);
}

console.log("Registry validation passed.");
