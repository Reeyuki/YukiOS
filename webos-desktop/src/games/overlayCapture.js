import { bindEvent, createElement } from "../shared/domUtils.js";

const SCREENSHOT_PATH = ["Pictures", "Screenshots"];
const MAX_EDGE = 3840;
const FRAME_TIMEOUT = 5000;

export function canCaptureGame(media = globalThis.navigator?.mediaDevices, crop = globalThis.CropTarget) {
  return typeof media?.getDisplayMedia === "function" && typeof crop?.fromElement === "function";
}

function waitForVideoFrame(video, signal) {
  return new Promise((resolve, reject) => {
    signal.throwIfAborted();

    const listeners = new AbortController();
    let timeout;
    let frame;
    const finish = (error) => {
      listeners.abort();
      clearTimeout(timeout);
      if (frame != null) video.cancelVideoFrameCallback(frame);
      if (error) reject(error);
      else resolve();
    };

    timeout = setTimeout(() => finish(new Error("No game frame arrived.")), FRAME_TIMEOUT);
    bindEvent(signal, "abort", () => finish(signal.reason), { signal: listeners.signal });
    bindEvent(video, "error", () => finish(new Error("The game frame could not be read.")), { signal: listeners.signal });
    if (typeof video.requestVideoFrameCallback === "function") {
      frame = video.requestVideoFrameCallback(() => finish());
    } else if (video.readyState >= 2) {
      finish();
    } else {
      bindEvent(video, "loadeddata", () => finish(), { once: true, signal: listeners.signal });
    }
    Promise.resolve(video.play()).catch(finish);
  });
}

async function pngFromStream(stream, signal, makeElement) {
  const video = makeElement("video");
  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;
  try {
    await waitForVideoFrame(video, signal);
    signal.throwIfAborted();
    const { videoWidth, videoHeight } = video;
    if (!videoWidth || !videoHeight) throw new Error("The game frame is empty.");

    const scale = Math.min(1, MAX_EDGE / Math.max(videoWidth, videoHeight));
    const canvas = makeElement("canvas");
    canvas.width = Math.max(1, Math.round(videoWidth * scale));
    canvas.height = Math.max(1, Math.round(videoHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Screenshot encoding is unavailable.");
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    return await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error("The game screenshot could not be encoded."));
      }, "image/png");
    });
  } finally {
    video.pause();
    video.srcObject = null;
  }
}

export async function captureGameFrame(target, signal, {
  media = globalThis.navigator?.mediaDevices,
  crop = globalThis.CropTarget,
  makeElement = createElement,
} = {}) {
  signal.throwIfAborted();
  if (!target?.isConnected || !canCaptureGame(media, crop)) {
    throw new Error("Game screenshot capture is unavailable.");
  }

  const stream = await media.getDisplayMedia({
    audio: false,
    video: { displaySurface: "browser" },
    preferCurrentTab: true,
    selfBrowserSurface: "include",
    monitorTypeSurfaces: "exclude",
    surfaceSwitching: "exclude",
  });

  try {
    signal.throwIfAborted();
    if (!target.isConnected) throw new Error("The game window is closed.");

    const track = stream.getVideoTracks()[0];
    if (track?.getSettings().displaySurface !== "browser" || typeof track.cropTo !== "function") {
      throw new Error("Select the YukiOS tab to capture only the game.");
    }

    const cropTarget = await crop.fromElement(target);
    signal.throwIfAborted();
    try {
      await track.cropTo(cropTarget);
    } catch {
      throw new Error("Select the YukiOS tab to capture only the game.");
    }

    signal.throwIfAborted();
    if (!target.isConnected) throw new Error("The game window is closed.");
    return await pngFromStream(stream, signal, makeElement);
  } finally {
    for (const track of stream.getTracks()) track.stop();
  }
}

export async function saveGameFrame(fs, blob, signal, now = Date.now()) {
  signal.throwIfAborted();
  await fs.mkdir(SCREENSHOT_PATH);
  const name = await fs.getUniqueFileName(SCREENSHOT_PATH, `Game-${now}.png`);
  signal.throwIfAborted();
  await fs.writeBinaryFile(SCREENSHOT_PATH, name, blob, "image", "@content");
  return name;
}
