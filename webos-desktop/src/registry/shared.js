// Shared constants/helpers for the self-registering app registry.
// App manifests (./apps/*.js) are plain modules that may import from here.
// Add an app by adding a file to ./apps/; no shared file needs editing.

export const CDN_BASE = "https://gcore.jsdelivr.net/gh/NaoTomori1/yukios@main";

export {
  OFFICE_EXTS,
  TEXT_EXTS,
  CODE_EXTS,
  HTML_EXTS,
  MARKDOWN_EXTS,
  FONT_EXTS,
  SWF_EXTS,
  EXE_EXTS,
  DISK_EXTS,
  AUDIO_EXTS,
  VIDEO_EXTS,
} from "../shared/fileKindDetector.js";

export { ROM_EXTS } from "../shared/coreMap.js";
