import { performanceManager } from "../shared/performanceManager.js";
import { batteryService } from "../services/batteryService.js";
const BRIGHTNESS_PRESETS = {
  default: { brightness: 100, contrast: 1, temperature: 50, label: "Default" },
  reading: { brightness: 90, contrast: 1.1, temperature: 35, label: "Reading" },
  cinema: { brightness: 85, contrast: 1.2, temperature: 50, label: "Cinema" },
  nightCoding: {
    brightness: 80,
    contrast: 1.15,
    temperature: 20,
    label: "Night Coding",
  },
  softWarm: {
    brightness: 95,
    contrast: 1,
    temperature: 15,
    label: "Soft Warm",
  },
  highClarity: {
    brightness: 110,
    contrast: 1.3,
    temperature: 50,
    label: "High Clarity",
  },
};
import { Achievements } from "../achievements.js";
import {
  $,
  $$,
  setStyle,
  createElement,
  BusEvents,
  BaseApp,
  StorageKeys,
  os,
  MODES,
} from "../framework.js";
import { KeybindManager } from "../keybindManager.js";
import { isTaskbarTop } from "../utils/utils.js";
import { getTrayPosition } from "../tray/tray.js";
import { createTrayPinButton, setTrayPinState } from "../shared/trayPin.js";

class DisplayPerformanceApp extends BaseApp {
  constructor(services) {
    super(services);
    this.winId = "display-performance-window";
    this.popupId = "display-performance-tray-popup";
    this.popupVisible = false;
    this.pinned = false;

    this.powerMode = performanceManager.getMode();
    this.batteryInfo = { level: 1, charging: true };
    this.unsubscribeBattery = null;

    this.brightness =
      parseInt(os.storage.get(StorageKeys.brightness), 10) || 100;
    this.contrast = parseFloat(os.storage.get(StorageKeys.contrast)) || 1;
    this.temperature =
      parseInt(os.storage.get(StorageKeys.temperature), 10) || 50;
    this.nightModeEnabled =
      os.storage.get(StorageKeys.nightModeEnabled) === "true";

    this.unsubscribeBattery = batteryService.subscribe((snap) =>
      this.onBatterySnapshot(snap),
    );
    this.initTray();
    this.applyDisplaySettings();
    this.setupKeybinds();
  }

  onBatterySnapshot(snap) {
    this.batteryInfo = { level: snap.level, charging: snap.charging };
    this.updateTrayIcon();
    this.updateBatteryDisplay();
  }

  getBatteryIcon() {
    return batteryService.getFaIconClass();
  }

  getBatteryFillColor(level) {
    return batteryService.getFillColor();
  }

  getBatteryIconHtml() {
    return batteryService.getBoltOrFaHtml();
  }

  getBatteryStatusText() {
    return batteryService.getStatusText();
  }

  updateTrayIcon() {
    const trayEl = $(`[data-tray-id="${this.winId}"]`);
    if (trayEl) {
      const iconContainer = trayEl.querySelector(".tray-icon-btn") || trayEl;
      iconContainer.innerHTML = this.getBatteryIconHtml();
    }
  }

  updateBatteryDisplay() {
    const popup = $("#" + this.popupId);
    if (!popup) return;
    const batteryPercent = popup.querySelector(".battery-percent");
    const batteryStatus = popup.querySelector(".battery-status");
    const batteryIconContainer = popup.querySelector(".battery-icon");
    if (batteryPercent)
      batteryPercent.textContent = `${batteryService.getPercent()}%`;
    if (batteryStatus) batteryStatus.textContent = this.getBatteryStatusText();
    if (batteryIconContainer)
      batteryIconContainer.innerHTML = this.getBatteryIconHtml();
  }

  shouldSuppressNotification() {
    const position =
      os.storage.get(StorageKeys.notificationsPosition) || "bottom-right";
    return position === "bottom-right";
  }

  initTray() {
    if (os.modes.isActive(MODES.MAC)) return;
    this.registerTray(
      this.winId,
      this.getBatteryIcon(),
      "Display & Performance",
      {
        resident: true,
        showInTray: true,
        onClick: () => {
          this.togglePopup();
        },
        contextMenuItems: [
          {
            label: "Quality",
            icon: "fa-gem",
            action: () => this.setPowerMode("high"),
          },
          {
            label: "Balanced",
            icon: "fa-balance-scale",
            action: () => this.setPowerMode("balanced"),
          },
          {
            label: "Potato",
            icon: "fa-seedling",
            action: () => this.setPowerMode("potato"),
          },
          {
            label: "Performance",
            icon: "fa-bolt",
            action: () => this.setPowerMode("performance"),
          },
          { type: "divider" },
          {
            label: "Default Display",
            icon: "fa-circle",
            action: () => this.applyPreset("default"),
          },
          {
            label: "Reading",
            icon: "fa-book",
            action: () => this.applyPreset("reading"),
          },
          {
            label: "Cinema",
            icon: "fa-film",
            action: () => this.applyPreset("cinema"),
          },
          {
            label: "Night Coding",
            icon: "fa-moon",
            action: () => this.applyPreset("nightCoding"),
          },
        ],
      },
    );
    setTimeout(() => this.updateTrayIcon(), 0);
  }

  saveSettings() {
    os.storage.set(StorageKeys.brightness, this.brightness.toString());
    os.storage.set(StorageKeys.contrast, this.contrast.toString());
    os.storage.set(StorageKeys.temperature, this.temperature.toString());
    os.storage.set(
      StorageKeys.nightModeEnabled,
      this.nightModeEnabled.toString(),
    );
  }

  applyDisplaySettings() {
    const t = this.temperature;
    let brightness = this.brightness / 100;
    let contrast = this.contrast;
    let saturate = 1;
    let sepia = 0;

    if (t < 50) {
      const warm = (50 - t) / 50;
      sepia = warm * 0.9;
      saturate = 1 - warm * 0.2;
    } else {
      const cool = (t - 50) / 50;
      saturate = 1 - cool * 0.1;
      sepia = 0;
    }

    document.documentElement.style.filter = `brightness(${brightness}) contrast(${contrast}) saturate(${saturate}) sepia(${sepia})`;
  }

  setupKeybinds() {
    this.keydownHandler = (e) => {
      if (KeybindManager.matches(e, "global.brightness.up")) {
        e.preventDefault();
        this.adjustBrightness(5);
      } else if (KeybindManager.matches(e, "global.brightness.down")) {
        e.preventDefault();
        this.adjustBrightness(-5);
      } else if (KeybindManager.matches(e, "global.temperature.cooler")) {
        e.preventDefault();
        this.adjustTemperature(-5);
      } else if (KeybindManager.matches(e, "global.temperature.warmer")) {
        e.preventDefault();
        this.adjustTemperature(5);
      }
    };
    document.addEventListener("keydown", this.keydownHandler);
  }

  cleanupKeybinds() {
    if (this.keydownHandler) {
      document.removeEventListener("keydown", this.keydownHandler);
      this.keydownHandler = null;
    }
  }

  adjustBrightness(delta) {
    this.brightness = Math.max(20, Math.min(100, this.brightness + delta));
    this.applyDisplaySettings();
    this.saveSettings();
    this.updatePopupSliders();
  }

  adjustTemperature(delta) {
    this.temperature = Math.max(0, Math.min(100, this.temperature + delta));
    this.applyDisplaySettings();
    this.saveSettings();
    this.updatePopupSliders();
  }

  getTemperatureLabel(value) {
    if (value < 33) return "Warm";
    if (value > 66) return "Cool";
    return "Neutral";
  }

  applyPreset(presetName) {
    const preset = BRIGHTNESS_PRESETS[presetName];
    if (!preset) return;

    this.brightness = preset.brightness;
    this.contrast = preset.contrast;
    this.temperature = preset.temperature;

    this.applyDisplaySettings();
    this.saveSettings();
    this.updatePopupSliders();
    if (!this.shouldSuppressNotification()) {
      os.notify.send(
        "Preset Applied",
        presetName.charAt(0).toUpperCase() + presetName.slice(1),
        {
          type: "success",
          duration: 1500,
          icon: "fa-check",
        },
      );
    }
  }

  setPowerMode(mode) {
    this.powerMode = mode;
    performanceManager.setMode(mode);

    this.os.app.incrementPowerProfileChange();

    const modeNames = {
      performance: "Performance",
      balanced: "Balanced",
      high: "Quality",
      potato: "Potato",
    };

    if (!this.shouldSuppressNotification()) {
      os.notify.send("Power Mode", `Switched to ${modeNames[mode]} mode`, {
        type: "info",
        duration: 2000,
        icon: "fa-bolt",
      });
    }

    this.updatePowerModeButtons();
  }

  updatePowerModeButtons() {
    const popup = $("#" + this.popupId);
    if (!popup) return;

    const modeBtns = popup.querySelectorAll(".power-mode-btn");
    modeBtns.forEach((btn) => {
      btn.classList.remove("active");
      if (btn.dataset.mode === this.powerMode) {
        btn.classList.add("active");
      }
    });
  }

  updatePopupSliders() {
    const popup = $("#" + this.popupId);
    if (!popup) return;

    const brightnessSlider = popup.querySelector("#brightness-slider");
    const contrastSlider = popup.querySelector("#contrast-slider");
    const temperatureSlider = popup.querySelector("#temperature-slider");

    if (brightnessSlider) brightnessSlider.value = this.brightness;
    if (contrastSlider) contrastSlider.value = this.contrast;
    if (temperatureSlider) temperatureSlider.value = this.temperature;

    const valueDisplays = popup.querySelectorAll(".brightness-value");
    if (valueDisplays[0])
      valueDisplays[0].textContent = `${Math.round(this.brightness)}%`;
    if (valueDisplays[1])
      valueDisplays[1].textContent = this.contrast.toFixed(2);
    if (valueDisplays[2])
      valueDisplays[2].textContent = this.getTemperatureLabel(this.temperature);
  }

  togglePopup() {
    if (this.popupVisible) {
      this.closePopup();
    } else {
      this.openPopup();
    }
  }

  openPopup() {
    if (this.popupVisible) return;
    this.powerMode = performanceManager.getMode();
    const existingPopup = $("#" + this.popupId);
    if (existingPopup) {
      existingPopup.remove();
    }

    const popup = createElement("div");
    popup.id = this.popupId;
    popup.className = "display-performance-tray-popup";
    const batteryPercent = batteryService.getPercent();
    const batteryStatus = this.getBatteryStatusText();
    const batteryFillColor = this.getBatteryFillColor(batteryPercent);
    popup.innerHTML = `
      <div class="display-performance-popup-content">
        <div class="display-performance-section battery-section">
          <div class="battery-icon">
            <div class="battery">
              <div class="battery-fill" style="width:${batteryPercent}%;background:${batteryFillColor}"></div>
            </div>
          </div>
          <div class="battery-info">
            <div class="battery-percent">${batteryPercent}%</div>
            <div class="battery-status">${batteryStatus}</div>
          </div>
        </div>
        <div class="display-performance-divider"></div>
        <div class="display-performance-section">
          <div class="display-performance-section-title">
            <i class="fas fa-bolt"></i>
            <span>Power Mode</span>
          </div>
          <div class="power-mode-options">
            <button class="power-mode-btn ${this.powerMode === "high" ? "active" : ""}" data-mode="high">
              <i class="fas fa-gem"></i>
              <span>Quality</span>
            </button>
            <button class="power-mode-btn ${this.powerMode === "balanced" ? "active" : ""}" data-mode="balanced">
              <i class="fas fa-balance-scale"></i>
              <span>Balanced</span>
            </button>
            <button class="power-mode-btn ${this.powerMode === "potato" ? "active" : ""}" data-mode="potato">
              <i class="fas fa-seedling"></i>
              <span>Potato</span>
            </button>
            <button class="power-mode-btn ${this.powerMode === "performance" ? "active" : ""}" data-mode="performance">
              <i class="fas fa-bolt"></i>
              <span>Performance</span>
            </button>
          </div>
        </div>

        <div class="display-performance-divider"></div>

        <div class="display-performance-section">
          <div class="display-performance-section-title">
            <i class="fas fa-sun"></i>
            <span>Display</span>
          </div>
          <div class="brightness-quick-controls">
            <div class="brightness-quick-item">
              <i class="fas fa-sun"></i>
              <input type="range" id="brightness-slider" class="brightness-quick-slider" min="20" max="150" value="${this.brightness}" />
              <span class="brightness-value">${Math.round(this.brightness)}%</span>
            </div>
            <div class="brightness-quick-item">
              <i class="fas fa-temperature-half"></i>
              <input type="range" id="temperature-slider" class="brightness-quick-slider brightness-temp-slider" min="0" max="100" value="${this.temperature}" />
              <span class="brightness-value">${this.getTemperatureLabel(this.temperature)}</span>
            </div>
          </div>
        </div>

        <div class="display-performance-divider"></div>

        <div class="display-performance-section">
          <div class="display-performance-advanced-toggle display-performance-advanced-toggle--compact" id="display-performance-advanced-toggle">
            <span>Advanced ▾</span>
          </div>
          <div class="display-performance-advanced-section" id="display-performance-advanced-section" style="display: none;">
            <div class="brightness-advanced-row">
              <div class="brightness-advanced-item">
                <span>Contrast</span>
                <input type="range" id="contrast-slider" class="brightness-advanced-slider" min="0.5" max="2" step="0.05" value="${this.contrast}" />
                <span class="brightness-value">${this.contrast.toFixed(2)}</span>
              </div>
            </div>
            <div class="brightness-presets-row">
              <button class="brightness-preset-btn" data-preset="default" title="Default"><i class="fas fa-circle"></i></button>
              <button class="brightness-preset-btn" data-preset="reading" title="Reading"><i class="fas fa-book"></i></button>
              <button class="brightness-preset-btn" data-preset="cinema" title="Cinema"><i class="fas fa-film"></i></button>
              <button class="brightness-preset-btn" data-preset="nightCoding" title="Night Coding"><i class="fas fa-moon"></i></button>
              <button class="brightness-preset-btn" data-preset="softWarm" title="Soft Warm"><i class="fas fa-sun"></i></button>
              <button class="brightness-preset-btn" data-preset="highClarity" title="High Clarity"><i class="fas fa-eye"></i></button>
            </div>
            <div class="brightness-night-mode-row">
              <span>Night Mode</span>
              <label class="brightness-toggle">
                <input type="checkbox" id="night-mode-toggle" ${this.nightModeEnabled ? "checked" : ""}/>
                <span class="brightness-toggle-track"><span class="brightness-toggle-thumb"></span></span>
              </label>
            </div>
            <button id="reset-display-performance" class="brightness-reset-btn-small">
              <i class="fas fa-undo"></i>
              <span>Reset</span>
            </button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(popup);
    const popupContent = $(".display-performance-popup-content", popup);
    const header = createElement("div", {
      className: "display-performance-header",
      html: `<span class="display-performance-header-title"><i class="fas fa-bolt"></i> Power</span><span class="display-performance-header-actions"></span>`,
    });
    const headerActions = $(".display-performance-header-actions", header);
    const pinBtn = createTrayPinButton();
    pinBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.pinned = !this.pinned;
      setTrayPinState(popup, pinBtn, this.pinned);
    });
    const closeBtn = createElement("button", {
      className: "display-performance-close-btn",
      attributes: { title: "Close" },
      html: `<i class="fas fa-times"></i>`,
    });
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      this.closePopup();
    });
    headerActions.appendChild(pinBtn);
    headerActions.appendChild(closeBtn);
    popupContent.prepend(header);
    setTrayPinState(popup, pinBtn, this.pinned);
    popup.style.display = "block";
    popup.style.visibility = "hidden";
    const btn =
      document.querySelector('[data-win-id="display-performance-window"]') ||
      $("#app-tray");
    const pos = getTrayPosition(btn, popup);
    popup.style.left = pos.left;
    popup.style.right = pos.right;
    popup.style.top = pos.top;
    popup.style.bottom = pos.bottom;
    popup.style.visibility = "";

    this.popupVisible = true;
    this.bindEvents(popup);

    document.addEventListener("click", this.handleOutsideClick);
  }

  closePopup() {
    const popup = $("#" + this.popupId);
    if (popup) {
      popup.classList.add("closing");
      popup.addEventListener(
        "animationend",
        () => {
          popup.remove();
        },
        { once: true },
      );
    }
    this.popupVisible = false;
    document.removeEventListener("click", this.handleOutsideClick);
  }

  handleOutsideClick = (e) => {
    if (this.pinned) return;
    const popup = $("#" + this.popupId);
    const trayEl = $("#app-tray");
    if (
      popup &&
      !e.target.closest("#display-performance-tray-popup") &&
      !e.target.closest("#app-tray")
    ) {
      this.closePopup();
    }
  };

  open(options = {}) {
    this.togglePopup();
  }

  bindEvents(popup) {
    const modeBtns = popup.querySelectorAll(".power-mode-btn");
    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.dataset.mode;
        this.setPowerMode(mode);
      });
    });

    const brightnessSlider = popup.querySelector("#brightness-slider");
    const contrastSlider = popup.querySelector("#contrast-slider");
    const temperatureSlider = popup.querySelector("#temperature-slider");
    const resetBtn = popup.querySelector("#reset-display-performance");
    const nightModeToggle = popup.querySelector("#night-mode-toggle");
    const presetBtns = popup.querySelectorAll(".brightness-preset-btn");
    const advancedToggle = popup.querySelector(
      "#display-performance-advanced-toggle",
    );
    const advancedSection = popup.querySelector(
      "#display-performance-advanced-section",
    );

    if (brightnessSlider) {
      brightnessSlider.addEventListener("input", (e) => {
        this.brightness = parseFloat(e.target.value);
        const valueDisplay = popup.querySelector(
          ".brightness-quick-item:nth-child(1) .brightness-value",
        );
        if (valueDisplay)
          valueDisplay.textContent = `${Math.round(this.brightness)}%`;
        this.applyDisplaySettings();
        this.saveSettings();
      });
    }

    if (contrastSlider) {
      contrastSlider.addEventListener("input", (e) => {
        this.contrast = parseFloat(e.target.value);
        const valueDisplay = popup.querySelector(
          ".brightness-advanced-item:nth-child(1) .brightness-value",
        );
        if (valueDisplay) valueDisplay.textContent = this.contrast.toFixed(2);
        this.applyDisplaySettings();
        this.saveSettings();
      });
    }

    if (temperatureSlider) {
      temperatureSlider.addEventListener("input", (e) => {
        this.temperature = parseFloat(e.target.value);
        const valueDisplay = popup.querySelector(
          ".brightness-quick-item:nth-child(2) .brightness-value",
        );
        if (valueDisplay)
          valueDisplay.textContent = this.getTemperatureLabel(this.temperature);
        this.applyDisplaySettings();
        this.saveSettings();
      });
    }

    if (advancedToggle && advancedSection) {
      advancedToggle.addEventListener("click", () => {
        const isHidden = advancedSection.style.display === "none";
        advancedSection.style.display = isHidden ? "flex" : "none";
        advancedToggle.querySelector("span").textContent = isHidden
          ? "Advanced ▴"
          : "Advanced ▾";
      });
    }

    presetBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = btn.dataset.preset;
        this.applyPreset(preset);
      });
    });

    if (nightModeToggle) {
      nightModeToggle.addEventListener("change", (e) => {
        this.nightModeEnabled = e.target.checked;
        this.saveSettings();
        if (this.nightModeEnabled) {
          os.events.emit(BusEvents.ACHIEVEMENT_TRIGGER, {
            achievementId: Achievements.NightPerson,
          });
          if (!this.shouldSuppressNotification()) {
            os.notify.send("Night Mode", "Scheduled night mode enabled", {
              type: "info",
              duration: 2000,
              icon: "fa-moon",
            });
          }
        } else {
          if (!this.shouldSuppressNotification()) {
            os.notify.send("Night Mode", "Scheduled night mode disabled", {
              type: "info",
              duration: 2000,
              icon: "fa-sun",
            });
          }
        }
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        this.brightness = 100;
        this.contrast = 1;
        this.temperature = 50;

        if (brightnessSlider) brightnessSlider.value = 100;
        if (contrastSlider) contrastSlider.value = 1;
        if (temperatureSlider) temperatureSlider.value = 50;

        const brightnessValue = popup.querySelector(
          ".brightness-quick-item:nth-child(1) .brightness-value",
        );
        if (brightnessValue) brightnessValue.textContent = "100%";
        const tempValue = popup.querySelector(
          ".brightness-quick-item:nth-child(2) .brightness-value",
        );
        if (tempValue) tempValue.textContent = this.getTemperatureLabel(50);
        const contrastValue = popup.querySelector(
          ".brightness-advanced-item:nth-child(1) .brightness-value",
        );
        if (contrastValue) contrastValue.textContent = "1.00";

        this.applyDisplaySettings();
        this.saveSettings();

        if (!this.shouldSuppressNotification()) {
          os.notify.send("Reset", "Display settings reset to default", {
            type: "info",
            duration: 2000,
            icon: "fa-undo",
          });
        }
      });
    }
  }

  onClose(winId) {
    if (this.unsubscribeBattery) {
      this.unsubscribeBattery();
      this.unsubscribeBattery = null;
    }
    this.closePopup();
    this.cleanupKeybinds();
  }
}

export { DisplayPerformanceApp };
