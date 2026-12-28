import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";
import { canCaptureGame, captureGameFrame, saveGameFrame } from "../src/games/overlayCapture.js";

const frameworkStub = "data:text/javascript,export const os = {}; export const StorageKeys = {};";
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "./framework.js" && context.parentURL?.endsWith("/keybindManager.js")) {
      return { url: frameworkStub, shortCircuit: true };
    }
    return next(specifier, context);
  },
});

const { createFrameSampler, controllerStatus, getOverlayChannel } = await import("../src/games/overlayControls.js");
hooks.deregister();

const game = () => ({ isConnected: true });
const freshSignal = () => new AbortController().signal;

test("FPS uses the entire sample window for rate and mean frame time", () => {
  const sample = createFrameSampler();
  assert.equal(sample(60), null);
  for (let index = 1; index < 30; index++) assert.equal(sample(60 + index * 500 / 30), null);
  assert.deepEqual(sample(560), { fps: 60, frameMs: "16.7" });
  for (let index = 1; index < 15; index++) assert.equal(sample(560 + index * 500 / 15), null);
  assert.deepEqual(sample(1060), { fps: 30, frameMs: "33.3" });
});

test("controller indicator handles sparse, disconnected and blocked devices", () => {
  assert.equal(controllerStatus(null), "Controller detection unavailable");
  assert.equal(controllerStatus({ getGamepads: () => [null, { connected: false }] }), "No controller detected");
  assert.equal(controllerStatus({ getGamepads: () => [null, { connected: true }] }), "1 controller connected");
  assert.equal(controllerStatus({ getGamepads: () => [{ connected: true }, { connected: true }] }), "2 controllers connected");
  assert.equal(controllerStatus({ getGamepads() { throw new Error("Permission denied"); } }), "Controller detection unavailable");
});

test("mixer controls target only the selected game and reject opaque frames", () => {
  const first = { volume: 0.5, muted: false };
  const mixer = {
    channels: new Map([["first", first], ["second", { volume: 0.8 }]]),
    isSameDomain: (frame) => frame.sameOrigin,
  };
  const firstWindow = {
    id: "first",
    querySelector: () => null,
    querySelectorAll: () => [{ sameOrigin: true }],
  };
  const opaqueWindow = {
    id: "second",
    querySelector: () => null,
    querySelectorAll: () => [{ sameOrigin: false }],
  };
  assert.equal(getOverlayChannel(mixer, firstWindow), first);
  assert.equal(getOverlayChannel(mixer, opaqueWindow), null);
  assert.equal(getOverlayChannel(mixer, null), null);
  assert.equal(getOverlayChannel(mixer, { ...opaqueWindow, querySelector: () => ({}) }), mixer.channels.get("second"));
});

function captureFixture({ surface = "browser", wrongTab = false, onChoose = () => {} } = {}) {
  const calls = [];
  const track = {
    getSettings: () => ({ displaySurface: surface }),
    cropTo: async () => {
      calls.push("crop");
      if (wrongTab) throw new Error("Not current tab");
    },
    stop: () => calls.push("stop"),
  };
  const stream = {
    getTracks: () => [track],
    getVideoTracks: () => [track],
  };
  const media = {
    getDisplayMedia: async (options) => {
      assert.equal(options.audio, false);
      assert.equal(options.video.displaySurface, "browser");
      assert.equal(options.preferCurrentTab, true);
      calls.push("choose");
      onChoose();
      return stream;
    },
  };
  const crop = {
    fromElement: async (target) => {
      assert.equal(target.isConnected, true);
      calls.push("target");
      return "test crop target";
    },
  };
  const blob = new Blob(["test game frame"], { type: "image/png" });
  const makeElement = (tag) => {
    if (tag === "video") {
      const video = new EventTarget();
      video.videoWidth = 7680;
      video.videoHeight = 4320;
      video.readyState = 0;
      video.play = async () => {
        calls.push("play");
        video.readyState = 2;
        video.dispatchEvent(new Event("loadeddata"));
      };
      video.pause = () => calls.push("pause");
      return video;
    }
    return {
      getContext: () => ({
        drawImage: (video, x, y, width, height) => {
          assert.equal(video.srcObject, stream);
          assert.equal(video.muted, true);
          assert.deepEqual([x, y, width, height], [0, 0, 3840, 2160]);
          calls.push("draw");
        },
      }),
      toBlob: (callback, type) => {
        assert.equal(type, "image/png");
        calls.push("encode");
        callback(blob);
      },
    };
  };
  return { options: { media, crop, makeElement }, calls, blob };
}

test("game capture checks both media picker and crop support", () => {
  assert.equal(canCaptureGame({}, {}), false);
  assert.equal(canCaptureGame({ getDisplayMedia() {} }, {}), false);
  assert.equal(canCaptureGame({}, { fromElement() {} }), false);
  const { media, crop } = captureFixture().options;
  assert.equal(canCaptureGame(media, crop), true);
});

test("game capture encodes only after crop succeeds and stops the stream", async () => {
  const { options, calls, blob } = captureFixture();
  assert.equal(await captureGameFrame(game(), freshSignal(), options), blob);
  assert.deepEqual(calls, ["choose", "target", "crop", "play", "draw", "encode", "pause", "stop"]);
});

test("monitor selection is stopped without reading any pixels", async () => {
  const { options, calls } = captureFixture({ surface: "monitor" });
  await assert.rejects(captureGameFrame(game(), freshSignal(), options), /Select the YukiOS tab/);
  assert.deepEqual(calls, ["choose", "stop"]);
});

test("other-tab crop rejection is stopped without creating a video or PNG", async () => {
  const { options, calls } = captureFixture({ wrongTab: true });
  await assert.rejects(captureGameFrame(game(), freshSignal(), options), /Select the YukiOS tab/);
  assert.deepEqual(calls, ["choose", "target", "crop", "stop"]);
});

test("a game closed or overlay aborted during picker never encodes", async () => {
  const closingGame = game();
  const closed = captureFixture({ onChoose: () => { closingGame.isConnected = false; } });
  await assert.rejects(captureGameFrame(closingGame, freshSignal(), closed.options), /window is closed/);
  assert.deepEqual(closed.calls, ["choose", "stop"]);

  const controller = new AbortController();
  const aborted = captureFixture({ onChoose: () => controller.abort() });
  await assert.rejects(captureGameFrame(game(), controller.signal, aborted.options), { name: "AbortError" });
  assert.deepEqual(aborted.calls, ["choose", "stop"]);
});

test("screenshots save locally under a unique PNG filename", async () => {
  const path = ["Pictures", "Screenshots"];
  const calls = [];
  const blob = new Blob(["test PNG"], { type: "image/png" });
  const fs = {
    mkdir: async (...args) => calls.push(["mkdir", ...args]),
    getUniqueFileName: async (...args) => {
      calls.push(["unique", ...args]);
      return "Game-42 (2).png";
    },
    writeBinaryFile: async (...args) => calls.push(["write", ...args]),
  };
  const name = await saveGameFrame(fs, blob, freshSignal(), 42);
  assert.equal(name, "Game-42 (2).png");
  assert.deepEqual(calls, [
    ["mkdir", path],
    ["unique", path, "Game-42.png"],
    ["write", path, name, blob, "image", "@content"],
  ]);
});

test("aborting before a screenshot write saves nothing", async () => {
  const controller = new AbortController();
  const fs = {
    mkdir: async () => controller.abort(),
    getUniqueFileName: async () => "Game-42.png",
    writeBinaryFile: async () => assert.fail("An aborted capture cannot be saved"),
  };
  await assert.rejects(saveGameFrame(fs, new Blob(), controller.signal, 42), { name: "AbortError" });
});
