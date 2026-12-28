import { $, $$, bindEvent, setHTML, setText, toggleClass } from "../shared/domUtils.js";
import { bindRangeSlider, renderRangeSlider, setRangeSliderValue } from "../shared/rangeSlider.js";
import { canCaptureGame, captureGameFrame, saveGameFrame } from "./overlayCapture.js";

const SAMPLE_WINDOW_MS = 500;
const VOLUME_SLIDER_ID = "overlay-quick-volume";
const AUDIO_SELECTOR = "audio, video, ruffle-player";

export function createFrameSampler(interval = SAMPLE_WINDOW_MS) {
  let startedAt;
  let frameCount = 0;

  return (time) => {
    if (startedAt === undefined) {
      startedAt = time;
      return null;
    }

    frameCount++;
    const elapsed = time - startedAt;
    if (elapsed < interval) return null;

    const result = {
      fps: Math.round((frameCount * 1000) / elapsed),
      frameMs: (elapsed / frameCount).toFixed(1),
    };
    startedAt = time;
    frameCount = 0;
    return result;
  };
}

export function controllerStatus(source) {
  if (typeof source?.getGamepads !== "function") return "Controller detection unavailable";
  try {
    const count = Array.from(source.getGamepads()).filter((pad) => pad?.connected).length;
    if (!count) return "No controller detected";
    return count === 1 ? "1 controller connected" : `${count} controllers connected`;
  } catch {
    return "Controller detection unavailable";
  }
}

export function getOverlayChannel(mixer, gameWindow) {
  const channel = mixer.channels.get(gameWindow?.id);
  if (!channel) return null;
  if ($(AUDIO_SELECTOR, gameWindow) || $$("iframe", gameWindow).some((frame) => mixer.isSameDomain(frame))) {
    return channel;
  }
  return null;
}

export class OverlayControls {
  constructor({ os, mixer, overlay, gameWindow, onScreenshot }) {
    this.os = os;
    this.mixer = mixer;
    this.overlay = overlay;
    this.gameWindow = gameWindow;
    this.onScreenshot = onScreenshot;
    this.container = $(".overlay-quick-controls", overlay);
    this.listeners = new AbortController();
    this.sampleFrame = createFrameSampler();
    this.frameId = null;
    this.activeCapture = false;
    this.perfEnabled = false;
    this.mount();
  }

  mount() {
    const channel = getOverlayChannel(this.mixer, this.gameWindow);
    const volume = Math.round((channel?.volume ?? 0) * 100);

    setHTML(this.container, `
      <div class="overlay-quick-toolbar">
      <div class="overlay-quick-audio" role="group" aria-label="Game audio">
        <button class="overlay-quick-button" type="button" data-quick-mute aria-label="Mute game audio"></button>
        ${renderRangeSlider(VOLUME_SLIDER_ID, 0, 100, 1, volume, !channel, 'aria-label="Game volume"')}
        <span class="overlay-quick-volume-label" data-quick-volume-label></span>
      </div>
      <button class="overlay-quick-button" type="button" data-quick-capture>
        <i class="fas fa-camera" aria-hidden="true"></i> Game screenshot
      </button>
      <span class="overlay-quick-status" data-quick-controller role="status"></span>
      <span class="overlay-quick-status" data-quick-performance hidden title="Animation frame callbacks in the YukiOS tab, not the game's internal FPS"></span>
      <span class="overlay-quick-status" data-quick-result role="status"></span>
      </div>
    `);

    this.captureButton = $("[data-quick-capture]", this.container);
    this.muteButton = $("[data-quick-mute]", this.container);
    this.volumeSlider = $(`#${VOLUME_SLIDER_ID}`, this.container);
    this.volumeLabel = $("[data-quick-volume-label]", this.container);
    this.perfLabel = $("[data-quick-performance]", this.container);
    this.controllerLabel = $("[data-quick-controller]", this.container);
    this.resultLabel = $("[data-quick-result]", this.container);
    this.captureButton.disabled = !canCaptureGame() || !this.getCaptureTarget();
    this.captureButton.title = this.captureButton.disabled
      ? "Cropped game screenshots are unavailable here"
      : "Select this YukiOS tab in the browser's sharing dialog";

    bindRangeSlider($(".overlay-quick-toolbar", this.container));
    this.bind();
    this.renderAudio();
    this.renderControllers();
  }

  bind() {
    const options = { signal: this.listeners.signal };
    bindEvent(this.muteButton, "click", () => {
      if (!getOverlayChannel(this.mixer, this.gameWindow)) return;
      this.mixer.toggleChannelMute(this.gameWindow.id);
      this.renderAudio();
    }, options);
    bindEvent(this.volumeSlider, "input", () => {
      if (!getOverlayChannel(this.mixer, this.gameWindow)) return;
      const value = Number(this.volumeSlider.dataset.value);
      if (!Number.isFinite(value)) return;
      this.mixer.setChannel(this.gameWindow.id, Math.max(0, Math.min(100, value)) / 100);
      this.renderAudio();
    }, options);
    bindEvent(this.captureButton, "click", (event) => {
      if (event.isTrusted) this.capture();
    }, options);
    bindEvent(window, "gamepadconnected", () => this.renderControllers(), options);
    bindEvent(window, "gamepaddisconnected", () => this.renderControllers(), options);
    bindEvent(document, "visibilitychange", () => {
      this.stopFrameSampling();
      if (!document.hidden) {
        this.startFrameSampling();
        this.renderControllers();
      }
    }, options);
    for (const frame of $$("iframe", this.gameWindow)) {
      bindEvent(frame, "load", () => this.renderAudio(), options);
    }
  }

  renderAudio() {
    const channel = getOverlayChannel(this.mixer, this.gameWindow);
    this.muteButton.disabled = !channel;
    toggleClass(this.volumeSlider, "range-slider--disabled", !channel);
    this.volumeSlider.tabIndex = channel ? 0 : -1;
    this.volumeSlider.setAttribute("aria-disabled", String(!channel));

    if (!channel) {
      setText(this.muteButton, "Mute");
      setText(this.volumeLabel, "Game audio unavailable");
      this.muteButton.title = "Use the game's own audio controls";
      this.muteButton.setAttribute("aria-label", "Mute game audio");
      this.muteButton.setAttribute("aria-pressed", "false");
      return;
    }

    const pct = Math.round(channel.volume * 100);
    const muted = !!channel.muted;
    setRangeSliderValue(VOLUME_SLIDER_ID, pct, this.container);
    setText(this.muteButton, muted ? "Unmute" : "Mute");
    const label = muted ? "Unmute game audio" : "Mute game audio";
    this.muteButton.title = label;
    this.muteButton.setAttribute("aria-label", label);
    this.muteButton.setAttribute("aria-pressed", String(muted));
    setText(this.volumeLabel, muted ? `Muted (${pct}%)` : `${pct}%`);
  }

  renderControllers() {
    setText(this.controllerLabel, controllerStatus(navigator));
  }

  setPerformanceEnabled(enabled) {
    this.perfEnabled = !!enabled;
    this.perfLabel.hidden = !this.perfEnabled;
    this.stopFrameSampling();
    this.startFrameSampling();
  }

  startFrameSampling() {
    if (!this.perfEnabled || document.hidden || this.frameId != null) return;
    setText(this.perfLabel, "YukiOS FPS: …");
    const loop = (time) => {
      const sample = this.sampleFrame(time);
      if (sample) {
        setText(this.perfLabel, `YukiOS FPS: ${sample.fps} (${sample.frameMs} ms/frame)`);
      }
      this.frameId = requestAnimationFrame(loop);
    };
    this.frameId = requestAnimationFrame(loop);
  }

  stopFrameSampling() {
    if (this.frameId != null) cancelAnimationFrame(this.frameId);
    this.frameId = null;
    this.sampleFrame = createFrameSampler();
  }

  getCaptureTarget() {
    return $(".window-content", this.gameWindow);
  }

  async capture() {
    const target = this.getCaptureTarget();
    const signal = this.listeners.signal;
    if (this.activeCapture || !target || !canCaptureGame() || signal.aborted) return;

    this.activeCapture = true;
    this.captureButton.disabled = true;
    setText(this.resultLabel, "Choose this YukiOS tab");
    toggleClass(this.overlay, "steam-overlay--capturing", true);

    try {
      const blob = await captureGameFrame(target, signal);
      signal.throwIfAborted();
      if (!target.isConnected) return;
      const name = await saveGameFrame(this.os.fs, blob, signal);
      if (!signal.aborted) {
        setText(this.resultLabel, "Saved to Pictures/Screenshots");
        this.os.notify.send("Game screenshot saved", name);
        this.onScreenshot();
      }
    } catch (error) {
      if (!signal.aborted) {
        setText(this.resultLabel, error.name === "NotAllowedError" ? "Screenshot not taken" : error.message);
      }
    } finally {
      this.activeCapture = false;
      if (!signal.aborted) {
        toggleClass(this.overlay, "steam-overlay--capturing", false);
        this.captureButton.disabled = false;
        this.captureButton.focus();
      }
    }
  }

  dispose() {
    this.listeners.abort();
    this.stopFrameSampling();
    toggleClass(this.overlay, "steam-overlay--capturing", false);
  }
}
