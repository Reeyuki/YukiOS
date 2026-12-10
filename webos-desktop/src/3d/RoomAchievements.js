const STORAGE_KEY = "rm3d_achievements";
const BEST_TIME_KEY = "rm3d_best_time";

export class RoomAchievements {
  constructor() {
    this.achievements = this.createDefinitions();
    this.unlocked = new Map();
    this.unlockListeners = new Set();
    this.bestTimeSeconds = null;
    this.load();
  }

  createDefinitions() {
    return [
      {
        id: "game_master",
        title: "Game Master",
        desc: "Complete the sorting minigame for the first time",
        rarity: "common",
      },
      {
        id: "perfect_sort",
        title: "Perfect Sort",
        desc: "Complete the minigame with 100% accuracy",
        rarity: "rare",
      },
      {
        id: "speed_shelver",
        title: "Speed Shelver",
        desc: "Complete the minigame in under 2 minutes",
        rarity: "epic",
      },
      {
        id: "interior_designer",
        title: "Interior Designer",
        desc: "Enter the editor mode for the first time",
        rarity: "uncommon",
      },
      {
        id: "fragile_case_shatter",
        title: "Butterfingers",
        desc: "Shatter a fragile game case",
        rarity: "uncommon",
      },
      {
        id: "rainbow_ball_catch",
        title: "Gotcha",
        desc: "Catch the rainbow ball",
        rarity: "uncommon",
      },
      {
        id: "chair_sit",
        title: "Taking a Break",
        desc: "Sit on the chair",
        rarity: "common",
      },
      {
        id: "day_night_toggle",
        title: "Day and Night",
        desc: "Toggle day/night mode",
        rarity: "common",
      },
      {
        id: "full_genre_shelf",
        title: "Full Collection",
        desc: "Fill every genre shelf",
        rarity: "rare",
      },
      {
        id: "redecorate_three",
        title: "Redecorator",
        desc: "Redecorate three items",
        rarity: "uncommon",
      },
    ];
  }

  get(id) {
    return this.achievements.find((a) => a.id === id) || null;
  }

  isUnlocked(id) {
    return this.unlocked.has(id);
  }

  getStats() {
    const total = this.achievements.length;
    const unlocked = this.unlocked.size;
    return {
      total,
      unlocked,
      percentage: total > 0 ? Math.round((unlocked / total) * 100) : 0,
    };
  }

  trigger(id) {
    if (this.unlocked.has(id)) return false;
    const def = this.get(id);
    if (!def) return false;
    const unlockedAt = Date.now();
    this.unlocked.set(id, unlockedAt);
    this.save();
    const payload = { ...def, unlockedAt };
    this.emitUnlock(payload);
    return def;
  }

  onUnlock(callback) {
    if (typeof callback !== "function") return () => {};
    this.unlockListeners.add(callback);
    return () => {
      this.unlockListeners.delete(callback);
    };
  }

  subscribe(callback) {
    return this.onUnlock(callback);
  }

  emitUnlock(payload) {
    for (const listener of this.unlockListeners) {
      try {
        listener(payload);
      } catch {}
    }
  }

  getAllWithStatus() {
    return this.achievements.map((a) => ({
      ...a,
      unlocked: this.unlocked.has(a.id),
      unlockedAt: this.unlocked.get(a.id) || null,
    }));
  }

  getBestTime() {
    return this.bestTimeSeconds;
  }

  setBestTimeIfBetter(seconds) {
    const value = Number(seconds);
    if (!Number.isFinite(value) || value < 0) return false;
    if (this.bestTimeSeconds !== null && value >= this.bestTimeSeconds) {
      return false;
    }
    this.bestTimeSeconds = value;
    this.saveBestTime();
    return true;
  }

  resetBestTime() {
    this.bestTimeSeconds = null;
    this.saveBestTime();
  }

  resetAll() {
    this.unlocked.clear();
    this.bestTimeSeconds = null;
    this.save();
    this.saveBestTime();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && typeof data === "object" && !Array.isArray(data)) {
          this.unlocked = new Map(Object.entries(data));
        }
      }
    } catch {
      this.unlocked = new Map();
    }
    this.loadBestTime();
  }

  loadBestTime() {
    try {
      const raw = localStorage.getItem(BEST_TIME_KEY);
      if (raw === null) {
        this.bestTimeSeconds = null;
        return;
      }
      const value = Number(raw);
      this.bestTimeSeconds =
        Number.isFinite(value) && value >= 0 ? value : null;
    } catch {
      this.bestTimeSeconds = null;
    }
  }

  save() {
    try {
      const obj = {};
      for (const [id, ts] of this.unlocked) obj[id] = ts;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
    } catch {}
  }

  saveBestTime() {
    try {
      if (this.bestTimeSeconds === null) {
        localStorage.removeItem(BEST_TIME_KEY);
        return;
      }
      localStorage.setItem(BEST_TIME_KEY, String(this.bestTimeSeconds));
    } catch {}
  }
}
