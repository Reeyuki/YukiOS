export const GENRES = {
  strategy: { label: "Strategy", color: 0x4488ff },
  horror: { label: "Horror", color: 0xff4444 },
  puzzle: { label: "Puzzle", color: 0xdda050 },
  action: { label: "Action", color: 0xff8800 },
  casual: { label: "Casual", color: 0x44cc88 },
  adventure: { label: "Adventure", color: 0xffcc00 },
  platformer: { label: "Platformer", color: 0xff8844 },
  simulation: { label: "Simulation", color: 0x66cccc },
  rpg: { label: "RPG", color: 0xcc8844 },
};

export const GAME_GENRES = {
  tabs: "strategy",
  plagueIncEvolved: "strategy",
  pttr: "action",
  angryBirds2: "action",
  deltaruneCh5: "rpg",
  slimeRancher: "casual",
  lobotomyCorporation: "horror",
  catGoesFishing: "casual",
  fiveNightsAtFrickbears3: "horror",
  helltaker: "puzzle",
  daddy: "simulation",
  suicideGuy: "puzzle",
  inscryption: "puzzle",
  stardew: "simulation",
  inStarsAndTime: "adventure",
  ytlifeomg: "simulation",
  slenderina: "horror",
  baldiBalds: "horror",
  baldisBasicsTeachingOnTwos: "horror",
  playtimeHellBear5van: "horror",
};

export class GameState {
  constructor() {
    this.reset();
  }

  reset() {
    this.active = false;
    this.score = 0;
    this.wrongPlacements = 0;
    this.totalGameCases = 0;
    this.shelvedCorrect = 0;
    this.shelvedWrong = 0;
    this.remaining = 0;
    this.elapsed = 0;
    this.lastTimestamp = 0;
    this.lastPlacementAt = 0;
    this.completed = false;
    this.onUpdate = null;
    this.onCompletion = null;
    this.onPlacement = null;
    this.hintActive = false;
    this.scoredGameCases = new Set();
    this.wrongAttempted = new Set();
    this.correctStreak = 0;
    this.bestStreak = 0;
  }

  start(totalGameCases) {
    const { onUpdate, onCompletion, onPlacement } = this;
    this.reset();
    this.onUpdate = onUpdate;
    this.onCompletion = onCompletion;
    this.onPlacement = onPlacement;
    this.active = true;
    this.totalGameCases = Math.max(0, Number(totalGameCases) || 0);
    this.remaining = this.totalGameCases;
    this.lastTimestamp = performance.now() / 1000;
    if (this.totalGameCases === 0) this.checkCompletion();
  }

  update(timestamp) {
    if (!this.active || this.completed) return;
    const t = Number(timestamp) / 1000;
    if (!Number.isFinite(t)) return;
    const dt = Math.min(Math.max(t - this.lastTimestamp, 0), 0.25);
    this.lastTimestamp = t;
    this.elapsed += dt;
    if (this.onUpdate) this.onUpdate(this);
  }

  getStreakMultiplier() {
    if (this.correctStreak >= 4) return 2;
    if (this.correctStreak === 3) return 1.5;
    if (this.correctStreak === 2) return 1.25;
    return 1;
  }

  placeGameCaseCorrectly(gameId) {
    if (!this.active || this.completed) return;
    if (this.scoredGameCases.has(gameId)) return;
    this.scoredGameCases.add(gameId);
    this.shelvedCorrect++;
    this.remaining = Math.max(0, this.remaining - 1);
    this.correctStreak++;
    if (this.correctStreak > this.bestStreak)
      this.bestStreak = this.correctStreak;
    const sincePrev = Math.max(0, this.elapsed - this.lastPlacementAt);
    this.lastPlacementAt = this.elapsed;
    const base = 100 + Math.max(0, Math.floor((12 - sincePrev) * 4));
    const gained = Math.round(base * this.getStreakMultiplier());
    this.score += gained;
    if (this.onPlacement)
      this.onPlacement(gameId, true, { gained, streak: this.correctStreak });
    this.checkCompletion();
  }

  placeGameCaseWrongly(gameId) {
    if (!this.active || this.completed) return;
    if (this.scoredGameCases.has(gameId) || this.wrongAttempted.has(gameId))
      return;
    this.wrongAttempted.add(gameId);
    this.shelvedWrong++;
    this.wrongPlacements++;
    this.correctStreak = 0;
    this.score = Math.max(0, this.score - 20);
    if (this.onPlacement)
      this.onPlacement(gameId, false, {
        gained: -20,
        streak: this.correctStreak,
      });
  }

  checkCompletion() {
    if (this.remaining <= 0 && !this.completed) {
      this.completed = true;
      this.active = false;
      if (this.onCompletion) this.onCompletion(this.getResults());
    }
  }

  getResults() {
    const accuracy =
      this.totalGameCases > 0
        ? Math.round((this.shelvedCorrect / this.totalGameCases) * 100)
        : 0;
    const elapsedSeconds = Math.max(0, this.elapsed);
    const minutes = Math.floor(elapsedSeconds / 60);
    const seconds = Math.floor(elapsedSeconds % 60);
    return {
      score: this.score,
      time: `${minutes}:${String(seconds).padStart(2, "0")}`,
      elapsedSeconds,
      elapsedMs: Math.round(elapsedSeconds * 1000),
      accuracy,
      correct: this.shelvedCorrect,
      wrong: this.shelvedWrong,
      total: this.totalGameCases,
      bestStreak: this.bestStreak,
      completed: this.completed,
    };
  }

  toggleHint() {
    this.hintActive = !this.hintActive;
    return this.hintActive;
  }

  setHintActive(value) {
    this.hintActive = Boolean(value);
    return this.hintActive;
  }

  isHintActive() {
    return this.hintActive;
  }

  getGenreForGame(gameId) {
    return GAME_GENRES[gameId] || "casual";
  }
}
