const NOISE_LENGTH = 0.5;

export class SceneAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.reverbMix = null;
    this.cameraGetter = null;
    this.lastHoverId = null;
    this.footstepTimer = 0;
    this.prevMoving = false;
    this.lastWalkPhase = 0;
    this.uiEnabled = true;
    this.footstepEnabled = true;
    this.ambientEnabled = true;
    this.masterVolume = 0.4;
    this.musicVolume = 0.6;
    this.effectsVolume = 1;
    this.musicDuckTarget = 1;
    this.lastHoloHover = 0;
    this.noiseBuffer = null;
    this.activeVoices = 0;
    this.maxVoices = 32;
    this.bufferCache = new Map();
    this.musicSource = null;
    this.musicSourceGain = null;
  }

  ensure() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.masterVolume;
    this.masterGain.connect(this.ctx.destination);
    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.effectsVolume;
    this.sfxGain.connect(this.masterGain);
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicVolume * this.musicDuckTarget;
    this.musicGain.connect(this.masterGain);
    this.createReverb();
  }

  createReverb() {
    const sr = this.ctx.sampleRate;
    const len = sr * 0.08;
    const buffer = this.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = buffer.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.015));
      }
    }
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = buffer;
    this.reverbMix = this.ctx.createGain();
    this.reverbMix.gain.value = 0.25;
    this.reverbNode.connect(this.reverbMix);
    this.reverbMix.connect(this.sfxGain);
  }

  createGain(vol) {
    const g = this.ctx.createGain();
    g.gain.value = vol;
    return g;
  }

  createOsc(type, freq) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    return o;
  }

  getNoiseBuffer() {
    if (this.noiseBuffer) return this.noiseBuffer;
    const sr = this.ctx.sampleRate;
    const len = sr * NOISE_LENGTH;
    const buffer = this.ctx.createBuffer(1, len, sr);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  canPlayVoice() {
    return this.activeVoices < this.maxVoices;
  }

  trackVoiceStart() {
    this.activeVoices++;
  }

  trackVoiceEnd() {
    this.activeVoices = Math.max(0, this.activeVoices - 1);
  }

  setMaxVoices(n) {
    this.maxVoices = Math.max(4, n | 0);
  }

  syncListener() {
    if (!this.ctx || !this.cameraGetter) return;
    const cam = this.cameraGetter();
    if (cam) this.updateListener(cam);
  }

  updateListener(camera) {
    this.ensure();
    if (!camera || !this.ctx || !this.ctx.listener) return;
    const listener = this.ctx.listener;
    const p = camera.position;
    const px = p.x || 0;
    const py = p.y || 0;
    const pz = p.z || 0;
    if (listener.positionX) {
      const now = this.ctx.currentTime;
      listener.positionX.setValueAtTime(px, now);
      listener.positionY.setValueAtTime(py, now);
      listener.positionZ.setValueAtTime(pz, now);
    } else if (listener.setPosition) {
      listener.setPosition(px, py, pz);
    }
    let fx = 0;
    let fy = 0;
    let fz = -1;
    let ux = 0;
    let uy = 1;
    let uz = 0;
    const m = camera.matrixWorld && camera.matrixWorld.elements;
    if (m) {
      fx = -m[8];
      fy = -m[9];
      fz = -m[10];
      ux = m[4];
      uy = m[5];
      uz = m[6];
    } else if (camera.getWorldDirection) {
      const dir = this.listenerDir || {
        x: 0,
        y: 0,
        z: -1,
        set(x, y, z) {
          this.x = x;
          this.y = y;
          this.z = z;
        },
      };
      this.listenerDir = dir;
      camera.getWorldDirection(dir);
      fx = dir.x;
      fy = dir.y;
      fz = dir.z;
      if (camera.up) {
        ux = camera.up.x;
        uy = camera.up.y;
        uz = camera.up.z;
      }
    }
    if (listener.forwardX) {
      const now = this.ctx.currentTime;
      listener.forwardX.setValueAtTime(fx, now);
      listener.forwardY.setValueAtTime(fy, now);
      listener.forwardZ.setValueAtTime(fz, now);
      listener.upX.setValueAtTime(ux, now);
      listener.upY.setValueAtTime(uy, now);
      listener.upZ.setValueAtTime(uz, now);
    } else if (listener.setOrientation) {
      listener.setOrientation(fx, fy, fz, ux, uy, uz);
    }
  }

  createPanner(pos) {
    if (!this.ctx || !pos) return null;
    const panner = this.ctx.createPanner();
    panner.panningModel = "HRTF";
    panner.distanceModel = "inverse";
    panner.refDistance = 1;
    panner.maxDistance = 12;
    panner.rolloffFactor = 1.1;
    const x = pos.x || 0;
    const y = pos.y || 0;
    const z = pos.z || 0;
    if (panner.positionX) {
      const now = this.ctx.currentTime;
      panner.positionX.setValueAtTime(x, now);
      panner.positionY.setValueAtTime(y, now);
      panner.positionZ.setValueAtTime(z, now);
    } else if (panner.setPosition) {
      panner.setPosition(x, y, z);
    }
    return panner;
  }

  loadBuffer(url) {
    this.ensure();
    if (this.bufferCache.has(url)) return this.bufferCache.get(url);
    const p = fetch(url)
      .then((res) => res.arrayBuffer())
      .then((data) => this.ctx.decodeAudioData(data.slice(0)));
    this.bufferCache.set(url, p);
    return p;
  }

  playTone(freq, duration, opts = {}) {
    this.ensure();
    if (!this.canPlayVoice()) return;
    const {
      type = "sine",
      volume = 0.1,
      sweep = 0,
      delay = 0,
      filter = 0,
      pan = 0,
      pos = null,
    } = opts;
    if (pos) this.syncListener();
    const now = this.ctx.currentTime + delay;
    const osc = this.createOsc(type, freq);
    const gain = this.createGain(0);
    let output = gain;
    if (pos) {
      const panner = this.createPanner(pos);
      if (panner) {
        gain.connect(panner);
        panner.connect(this.sfxGain);
        output = panner;
      } else {
        gain.connect(this.sfxGain);
      }
    } else if (pan) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = pan;
      gain.connect(panner);
      panner.connect(this.sfxGain);
      output = panner;
    } else {
      gain.connect(this.sfxGain);
    }
    if (filter) {
      const bp = this.ctx.createBiquadFilter();
      bp.type = "lowpass";
      bp.frequency.value = filter;
      osc.connect(bp);
      bp.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.005);
    if (sweep)
      osc.frequency.linearRampToValueAtTime(freq + sweep, now + duration);
    gain.gain.setValueAtTime(volume, now + duration * 0.7);
    gain.gain.linearRampToValueAtTime(0, now + duration);
    this.trackVoiceStart();
    osc.start(now);
    osc.stop(now + duration + 0.02);
    osc.onended = () => {
      this.trackVoiceEnd();
      osc.disconnect();
      gain.disconnect();
      if (output !== gain) output.disconnect();
    };
  }

  playNoise(duration, opts = {}) {
    this.ensure();
    if (!this.canPlayVoice()) return;
    const { volume = 0.05, filter = 0, delay = 0, pan = 0, pos = null } = opts;
    if (pos) this.syncListener();
    const now = this.ctx.currentTime + delay;
    const buffer = this.getNoiseBuffer();
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const gain = this.createGain(0);
    let output = gain;
    if (filter) {
      const bp = this.ctx.createBiquadFilter();
      bp.type = "lowpass";
      bp.frequency.value = filter;
      src.connect(bp);
      bp.connect(gain);
    } else {
      src.connect(gain);
    }
    if (pos) {
      const panner = this.createPanner(pos);
      if (panner) {
        gain.connect(panner);
        panner.connect(this.sfxGain);
        output = panner;
      } else {
        gain.connect(this.sfxGain);
      }
    } else if (pan) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = pan;
      gain.connect(panner);
      panner.connect(this.sfxGain);
      output = panner;
    } else {
      gain.connect(this.sfxGain);
    }
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.setValueAtTime(volume, now + duration * 0.7);
    gain.gain.linearRampToValueAtTime(0, now + duration);
    this.trackVoiceStart();
    src.start(now);
    src.stop(now + duration + 0.02);
    src.onended = () => {
      this.trackVoiceEnd();
      src.disconnect();
      gain.disconnect();
      if (output !== gain) output.disconnect();
    };
  }

  playSweep(from, to, duration, opts = {}) {
    this.ensure();
    if (!this.canPlayVoice()) return;
    const {
      type = "sine",
      volume = 0.1,
      delay = 0,
      filter = 0,
      pos = null,
    } = opts;
    if (pos) this.syncListener();
    const now = this.ctx.currentTime + delay;
    const osc = this.createOsc(type, from);
    const gain = this.createGain(0);
    let output = gain;
    if (filter) {
      const bp = this.ctx.createBiquadFilter();
      bp.type = "lowpass";
      bp.frequency.value = filter;
      osc.connect(bp);
      bp.connect(gain);
    } else {
      osc.connect(gain);
    }
    if (pos) {
      const panner = this.createPanner(pos);
      if (panner) {
        gain.connect(panner);
        panner.connect(this.sfxGain);
        output = panner;
      } else {
        gain.connect(this.sfxGain);
      }
    } else {
      gain.connect(this.sfxGain);
    }
    osc.frequency.linearRampToValueAtTime(to, now + duration);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.005);
    gain.gain.setValueAtTime(volume, now + duration * 0.7);
    gain.gain.linearRampToValueAtTime(0, now + duration);
    this.trackVoiceStart();
    osc.start(now);
    osc.stop(now + duration + 0.02);
    osc.onended = () => {
      this.trackVoiceEnd();
      osc.disconnect();
      gain.disconnect();
      if (output !== gain) output.disconnect();
    };
  }

  playSweepTone(from, to, duration, opts = {}) {
    return this.playSweep(from, to, duration, opts);
  }

  playChord(freqs, duration, opts = {}) {
    for (const f of freqs) {
      this.playTone(f, duration, opts);
    }
  }

  playReverbTone(freq, duration, opts = {}) {
    this.ensure();
    if (!this.canPlayVoice()) return;
    const { type = "sine", volume = 0.1, delay = 0, pos = null } = opts;
    if (pos) this.syncListener();
    const now = this.ctx.currentTime + delay;
    const osc = this.createOsc(type, freq);
    const gain = this.createGain(0);
    let output = gain;
    osc.connect(gain);
    if (pos) {
      const panner = this.createPanner(pos);
      if (panner) {
        gain.connect(panner);
        panner.connect(this.reverbNode);
        output = panner;
      } else {
        gain.connect(this.reverbNode);
      }
    } else {
      gain.connect(this.reverbNode);
    }
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.setValueAtTime(volume, now + duration * 0.5);
    gain.gain.linearRampToValueAtTime(0, now + duration);
    this.trackVoiceStart();
    osc.start(now);
    osc.stop(now + duration + 0.05);
    osc.onended = () => {
      this.trackVoiceEnd();
      osc.disconnect();
      gain.disconnect();
      if (output !== gain) output.disconnect();
    };
  }

  spatialGain(pos) {
    if (!this.cameraGetter || !pos) return null;
    const cam = this.cameraGetter();
    if (!cam) return null;
    const dx = cam.position.x - pos.x;
    const dz = cam.position.z - (pos.z || 0);
    const dist = Math.sqrt(dx * dx + dz * dz);
    const vol = Math.max(0.1, Math.min(1, 1 - dist / 8));
    const g = this.ctx.createGain();
    g.gain.value = vol;
    return g;
  }

  playImpact(strength = 1, pos = null) {
    if (!this.ambientEnabled) return;
    this.ensure();
    this.syncListener();
    const s = Math.max(0.2, Math.min(6, strength));
    const vol = Math.min(0.22, 0.03 + s * 0.025);
    const dur = Math.min(0.18, 0.04 + s * 0.015);
    const freq = Math.max(60, 180 - s * 12);
    this.playNoise(dur, { volume: vol, filter: 180 + s * 40, pos });
    this.playTone(freq, dur * 0.8, { type: "sine", volume: vol * 0.8, pos });
    if (s > 2.5) {
      this.playTone(900 + s * 60, 0.03, {
        type: "triangle",
        volume: Math.min(0.05, s * 0.008),
        filter: 2600,
        pos,
      });
    }
  }

  updateFootsteps(state = {}) {
    const isMoving = !!state.isMoving;
    const sprint = !!state.sprint;
    const crouch = !!state.crouch;
    const walkPhase = Number.isFinite(state.walkPhase) ? state.walkPhase : null;
    const speed = Number.isFinite(state.speed) ? state.speed : sprint ? 4 : 2.5;
    if (!this.footstepEnabled || !isMoving) {
      this.prevMoving = false;
      if (walkPhase !== null) this.lastWalkPhase = walkPhase;
      return false;
    }
    const now = performance.now();
    const interval = sprint ? 320 : 460;
    let trigger = false;
    if (walkPhase !== null) {
      const prev = Number.isFinite(this.lastWalkPhase)
        ? this.lastWalkPhase
        : walkPhase;
      trigger = this.prevMoving && prev > walkPhase + 0.2;
      if (!trigger && !this.prevMoving) trigger = true;
    } else {
      trigger = now - (this.footstepTimer || 0) > interval;
    }
    if (trigger && now - (this.footstepTimer || 0) > 120) {
      const intensity = Math.max(0.35, Math.min(1.2, speed / 4));
      this.playFootstep(sprint, intensity, crouch);
      this.footstepTimer = now;
      this.prevMoving = true;
      this.lastWalkPhase = walkPhase;
      return true;
    }
    this.prevMoving = true;
    this.lastWalkPhase = walkPhase;
    return false;
  }

  playHover() {
    if (!this.uiEnabled) return;
    this.playTone(800, 0.03, { type: "triangle", volume: 0.05, filter: 2000 });
  }

  playClick() {
    if (!this.uiEnabled) return;
    this.playTone(600, 0.015, { type: "sine", volume: 0.1 });
    this.playNoise(0.015, { volume: 0.04, filter: 3000 });
  }

  playToggleOn() {
    if (!this.uiEnabled) return;
    this.playSweepTone(400, 800, 0.06, { type: "sine", volume: 0.08 });
  }

  playToggleOff() {
    if (!this.uiEnabled) return;
    this.playNoise(0.04, { volume: 0.04, filter: 200 });
  }

  playEKey() {
    if (!this.uiEnabled) return;
    this.playTone(440, 0.05, { type: "triangle", volume: 0.08 });
    this.playTone(660, 0.05, { type: "triangle", volume: 0.05, delay: 0.015 });
  }

  playBookGrab(pos) {
    if (!this.ambientEnabled) return;
    const vol = 0.07;
    this.playNoise(0.1, { volume: 0.04, filter: 500 });
    this.playTone(300, 0.08, { type: "sine", volume: vol });
  }

  playBookThrow() {
    if (!this.ambientEnabled) return;
    this.playSweepTone(200, 2000, 0.15, {
      type: "sine",
      volume: 0.05,
      filter: 1000,
    });
  }

  playBookShelve() {
    if (!this.ambientEnabled) return;
    this.playTone(800, 0.04, { type: "sine", volume: 0.12 });
    this.playTone(400, 0.03, { type: "sine", volume: 0.08, delay: 0.02 });
    this.playTone(80, 0.03, { type: "sine", volume: 0.06 });
  }

  playFurnitureGrab() {
    if (!this.ambientEnabled) return;
    this.playTone(150, 0.08, { type: "sawtooth", volume: 0.05, filter: 300 });
    this.playNoise(0.08, { volume: 0.04, filter: 200 });
  }

  playFurnitureRelease() {
    if (!this.ambientEnabled) return;
    this.playTone(60, 0.1, { type: "sine", volume: 0.1 });
    this.playNoise(0.1, { volume: 0.04, filter: 100 });
  }

  playSit() {
    if (!this.ambientEnabled) return;
    this.playSweepTone(250, 200, 0.06, { type: "triangle", volume: 0.07 });
    this.playNoise(0.04, { volume: 0.03, filter: 300 });
  }

  playStand() {
    if (!this.ambientEnabled) return;
    this.playSweepTone(200, 280, 0.08, { type: "triangle", volume: 0.06 });
  }

  playBallGrab() {
    if (!this.ambientEnabled) return;
    this.playTone(600, 0.03, { type: "sine", volume: 0.08 });
  }

  playBallThrow() {
    if (!this.ambientEnabled) return;
    this.playSweepTone(1200, 800, 0.2, {
      type: "sine",
      volume: 0.05,
      filter: 2000,
    });
  }

  playBallBounce() {
    if (!this.ambientEnabled) return;
    this.playTone(400, 0.1, { type: "sine", volume: 0.07 });
    const playBounce = (f, d, vol) => {
      this.playTone(f, d * 0.8, { type: "sine", volume: vol, delay: d });
    };
    playBounce(350, 0.1, 0.05);
    playBounce(300, 0.2, 0.04);
    playBounce(260, 0.35, 0.03);
  }

  playBookGrabPOV() {
    if (!this.ambientEnabled) return;
    this.playNoise(0.06, { volume: 0.03, filter: 600 });
    this.playTone(350, 0.06, { type: "sine", volume: 0.06 });
  }

  playReleasePOV() {
    if (!this.ambientEnabled) return;
    this.playSweepTone(300, 200, 0.1, {
      type: "sine",
      volume: 0.06,
      filter: 400,
    });
  }

  playHoloHover(opts = {}) {
    if (!this.uiEnabled) return;
    this.ensure();
    const now = this.ctx.currentTime;
    if (now - this.lastHoloHover < 0.055) return;
    this.lastHoloHover = now;
    let pan = 0;
    let pitch = 0;
    let bright = false;
    let pos = null;
    if (opts && typeof opts === "object") {
      pan = Math.max(-0.6, Math.min(0.6, opts.pan || 0));
      pitch = opts.pitch || 0;
      bright = !!opts.bright;
      pos = opts.pos || null;
    } else if (typeof opts === "number") {
      pan = opts;
    }
    let hash = 0;
    if (opts && typeof opts.id === "string") {
      for (let i = 0; i < opts.id.length; i++)
        hash = (hash * 31 + opts.id.charCodeAt(i)) >>> 0;
      pitch = hash % 7;
      bright =
        opts.id.includes("main_play") ||
        opts.id.includes("board_endless") ||
        opts.id.includes("sort");
    }
    const base = 720 + pitch * 42 + (bright ? 110 : 0);
    const jitter = (Math.random() - 0.5) * 14;
    const f1 = base + jitter;
    const f2 = f1 * 1.498;
    const f3 = f1 * 2.01;
    this.playTone(f1, 0.07, {
      type: "triangle",
      volume: bright ? 0.058 : 0.042,
      filter: 3400,
      pan,
      sweep: 55,
      pos,
    });
    this.playTone(f2, 0.085, {
      type: "sine",
      volume: bright ? 0.028 : 0.019,
      delay: 0.018,
      filter: 4200,
      pan: pan * 0.5,
      pos,
    });
    this.playNoise(0.018, { volume: 0.016, filter: 5200, pan: pan * 0.3, pos });
    this.playReverbTone(f3, 0.16, {
      type: "sine",
      volume: bright ? 0.022 : 0.014,
      delay: 0.022,
      pos,
    });
    if (bright)
      this.playTone(f1 * 0.5, 0.09, {
        type: "sine",
        volume: 0.02,
        delay: 0.01,
        filter: 1800,
        pan: pan * 0.2,
        pos,
      });
  }

  playHoloClick(pos = null) {
    if (!this.uiEnabled) return;
    this.playTone(800, 0.06, { type: "sine", volume: 0.1, pos });
    this.playTone(1200, 0.06, { type: "sine", volume: 0.06, delay: 0.02, pos });
  }

  playHoloPage(pos = null) {
    if (!this.uiEnabled) return;
    this.playNoise(0.04, { volume: 0.03, filter: 1000, pos });
    this.playTone(600, 0.06, { type: "sine", volume: 0.07, delay: 0.03, pos });
  }

  playHoloDot(pos = null) {
    if (!this.uiEnabled) return;
    this.playTone(1000, 0.03, { type: "sine", volume: 0.05, pos });
  }

  playTabSwitch() {
    if (!this.uiEnabled) return;
    this.playSweepTone(500, 700, 0.05, { type: "triangle", volume: 0.06 });
  }

  playCardHover() {
    if (!this.uiEnabled) return;
    this.playTone(900, 0.02, { type: "sine", volume: 0.03, filter: 2000 });
  }

  playSpawnFromCatalog() {
    if (!this.uiEnabled) return;
    this.playSweepTone(400, 800, 0.06, { type: "sine", volume: 0.08 });
    this.playNoise(0.08, { volume: 0.04, filter: 1000, delay: 0.04 });
  }

  playRecover() {
    if (!this.uiEnabled) return;
    this.playSweepTone(800, 400, 0.12, { type: "sine", volume: 0.07 });
    this.playNoise(0.1, { volume: 0.03, filter: 800, delay: 0.05 });
  }

  playCloseCatalog() {
    if (!this.uiEnabled) return;
    this.playSweepTone(800, 200, 0.12, {
      type: "sine",
      volume: 0.06,
      filter: 600,
    });
    this.playNoise(0.12, { volume: 0.04, filter: 200 });
  }

  playFootstep(sprint, intensity = 1, crouch = false) {
    if (!this.footstepEnabled) return;
    const rnd = 0.85 + Math.random() * 0.3;
    const dur = (sprint ? 0.04 : 0.06) * rnd;
    let vol = (sprint ? 0.15 : 0.1) * (0.6 + 0.4 * intensity);
    const filterVal = sprint ? 500 : 400;
    if (crouch) vol *= 0.45;
    this.playNoise(dur, {
      volume: vol,
      filter: crouch ? filterVal * 0.6 : filterVal,
    });
    this.playTone((sprint ? 100 : 80) * rnd, dur, {
      type: "sine",
      volume: vol * 0.5,
      filter: crouch ? 200 : 0,
    });
  }

  playJump() {
    if (!this.ambientEnabled) return;
    this.playSweepTone(200, 600, 0.08, {
      type: "sine",
      volume: 0.05,
      filter: 800,
    });
  }

  playLand(impact = 2) {
    if (!this.ambientEnabled) return;
    const vol = Math.min(0.18, 0.06 + impact * 0.02);
    this.playTone(80, 0.06, { type: "sine", volume: vol });
    this.playNoise(0.06, { volume: vol * 0.5, filter: 100 });
  }

  playGameStart() {
    if (!this.ambientEnabled) return;
    this.playTone(400, 0.08, { type: "triangle", volume: 0.1 });
    this.playTone(500, 0.08, { type: "triangle", volume: 0.08, delay: 0.08 });
    this.playTone(600, 0.08, { type: "triangle", volume: 0.07, delay: 0.16 });
    this.playTone(800, 0.15, { type: "triangle", volume: 0.09, delay: 0.24 });
  }

  playCorrect() {
    if (!this.ambientEnabled) return;
    this.playReverbTone(880, 0.15, { type: "sine", volume: 0.15 });
    this.playTone(1320, 0.2, { type: "sine", volume: 0.1, delay: 0.04 });
  }

  playWrong() {
    if (!this.ambientEnabled) return;
    this.playTone(150, 0.12, { type: "sawtooth", volume: 0.08, filter: 300 });
  }

  playGameComplete() {
    if (!this.ambientEnabled) return;
    const notes = [293, 369, 440, 554];
    notes.forEach((f, i) => {
      this.playReverbTone(f, 0.3, {
        type: "sine",
        volume: 0.12,
        delay: i * 0.1,
      });
    });
  }

  completionScales(accuracy) {
    const grade =
      accuracy >= 90
        ? "S"
        : accuracy >= 75
          ? "A"
          : accuracy >= 60
            ? "B"
            : accuracy >= 40
              ? "C"
              : "D";
    const scales = {
      S: [523, 659, 784, 1047, 1319, 1568],
      A: [440, 554, 659, 880, 1109],
      B: [392, 494, 587, 784],
      C: [349, 440, 523, 698],
      D: [311, 392, 466, 587],
    };
    return { grade, notes: scales[grade] };
  }

  playCompletionFanfare(accuracy) {
    if (!this.ambientEnabled) return;
    const { notes } = this.completionScales(accuracy);
    notes.forEach((f, i) => {
      this.playReverbTone(f, 0.35, {
        type: "sine",
        volume: 0.11,
        delay: i * 0.12,
      });
    });
    const top = notes[notes.length - 1];
    const t = notes.length * 0.12;
    this.playTone(top * 2, 0.25, {
      type: "sine",
      volume: 0.06,
      delay: t + 0.05,
      filter: 4000,
    });
    this.playTone(top * 3, 0.35, {
      type: "sine",
      volume: 0.05,
      delay: t + 0.17,
      filter: 5000,
    });
  }

  playCompletionRow(index, total, accuracy) {
    if (!this.ambientEnabled) return;
    const pct = Math.max(0, Math.min(1, accuracy / 100));
    const base = 420 + pct * 380;
    const span = 1 + pct * 2.2;
    const f = base * Math.pow(2, (index / Math.max(1, total)) * span);
    this.playTone(f, 0.12, { type: "sine", volume: 0.08, filter: 2400 });
  }

  playGradeReveal(grade) {
    if (!this.ambientEnabled) return;
    const roots = { S: 523, A: 440, B: 392, C: 349, D: 311 };
    const root = roots[grade] || 392;
    this.playReverbTone(root, 0.6, { type: "sine", volume: 0.14 });
    this.playReverbTone(root * 1.25, 0.6, {
      type: "sine",
      volume: 0.1,
      delay: 0.03,
    });
    this.playReverbTone(root * 1.5, 0.7, {
      type: "sine",
      volume: 0.09,
      delay: 0.06,
    });
  }

  playSparkle() {
    if (!this.ambientEnabled) return;
    this.playTone(1500, 0.07, { type: "sine", volume: 0.06, filter: 4000 });
    this.playTone(2200, 0.1, { type: "sine", volume: 0.04, delay: 0.03 });
  }

  playChime() {
    if (!this.ambientEnabled) return;
    this.playReverbTone(523, 0.25, { type: "sine", volume: 0.12 });
    this.playReverbTone(784, 0.3, { type: "sine", volume: 0.1, delay: 0.08 });
  }

  playCashDing() {
    if (!this.ambientEnabled) return;
    this.playTone(1200, 0.08, { type: "sine", volume: 0.12 });
    this.playTone(1800, 0.2, { type: "sine", volume: 0.08, delay: 0.04 });
  }

  playCatWindup() {
    if (!this.ambientEnabled) return;
    this.playSweepTone(180, 900, 0.5, {
      type: "sawtooth",
      volume: 0.09,
      filter: 900,
    });
    this.playSweepTone(300, 1400, 0.45, {
      type: "sine",
      volume: 0.05,
      filter: 1600,
      delay: 0.06,
    });
    this.playTone(1800, 0.3, {
      type: "sine",
      volume: 0.03,
      filter: 2400,
      delay: 0.12,
    });
    this.playNoise(0.4, { volume: 0.05, filter: 1100 });
  }

  playCatKnock() {
    if (!this.ambientEnabled) return;
    this.playNoise(0.18, { volume: 0.1, filter: 350 });
    this.playTone(110, 0.16, { type: "sine", volume: 0.16 });
    this.playSweepTone(220, 90, 0.2, {
      type: "triangle",
      volume: 0.08,
      filter: 500,
    });
  }

  playCatStun() {
    if (!this.ambientEnabled) return;
    this.playSweepTone(600, 150, 0.4, { type: "triangle", volume: 0.14 });
    this.playNoise(0.3, { volume: 0.06, filter: 500 });
  }

  playMeow() {
    if (!this.ambientEnabled) return;
    this.playSweepTone(600, 900, 0.15, { type: "sine", volume: 0.2 });
    this.playSweepTone(900, 600, 0.2, {
      type: "sine",
      volume: 0.18,
      delay: 0.15,
    });
  }

  playPurr() {
    if (!this.ambientEnabled) return;
    this.playNoise(1.2, { volume: 0.06, filter: 250 });
    this.playTone(120, 1.2, { type: "sine", volume: 0.05 });
    this.playTone(90, 1.2, { type: "sine", volume: 0.04, delay: 0.1 });
  }

  playContractStart() {
    if (!this.ambientEnabled) return;
    this.playTone(392, 0.12, { type: "triangle", volume: 0.1 });
    this.playTone(494, 0.12, { type: "triangle", volume: 0.09, delay: 0.1 });
    this.playTone(587, 0.2, { type: "triangle", volume: 0.08, delay: 0.2 });
  }

  playPayday() {
    if (!this.ambientEnabled) return;
    this.playReverbTone(523, 0.3, { type: "sine", volume: 0.12 });
    this.playReverbTone(659, 0.3, { type: "sine", volume: 0.1, delay: 0.12 });
    this.playReverbTone(784, 0.4, { type: "sine", volume: 0.1, delay: 0.24 });
  }

  playTimerTick() {
    if (!this.ambientEnabled) return;
    this.playTone(600, 0.02, { type: "sine", volume: 0.05 });
  }

  playEditorEnter() {
    if (!this.uiEnabled) return;
    this.playSweepTone(300, 900, 0.2, {
      type: "triangle",
      volume: 0.08,
      filter: 1000,
    });
    this.playTone(450, 0.1, { type: "triangle", volume: 0.06, delay: 0.1 });
    this.playTone(600, 0.1, { type: "triangle", volume: 0.05, delay: 0.15 });
  }

  playEditorExit() {
    if (!this.uiEnabled) return;
    this.playSweepTone(900, 300, 0.15, { type: "triangle", volume: 0.07 });
  }

  playEquip() {
    if (!this.uiEnabled) return;
    this.playTone(800, 0.06, { type: "sine", volume: 0.08 });
    this.playTone(120, 0.06, { type: "sine", volume: 0.06, delay: 0.015 });
  }

  playPlaceValid() {
    if (!this.uiEnabled) return;
    this.playTone(100, 0.06, { type: "sine", volume: 0.12 });
    this.playNoise(0.06, { volume: 0.05, filter: 150 });
  }

  playPlaceInvalid() {
    if (!this.uiEnabled) return;
    this.playTone(100, 0.1, { type: "sawtooth", volume: 0.06, filter: 200 });
  }

  playSelect() {
    if (!this.uiEnabled) return;
    this.playSweepTone(1000, 800, 0.05, { type: "sine", volume: 0.08 });
  }

  playDeselect() {
    if (!this.uiEnabled) return;
    this.playSweepTone(600, 400, 0.04, { type: "triangle", volume: 0.06 });
  }

  playUndo() {
    if (!this.uiEnabled) return;
    this.playTone(800, 0.03, { type: "sine", volume: 0.07 });
    this.playTone(600, 0.03, { type: "sine", volume: 0.06, delay: 0.03 });
    this.playTone(400, 0.03, { type: "sine", volume: 0.05, delay: 0.06 });
  }

  playRedo() {
    if (!this.uiEnabled) return;
    this.playTone(400, 0.03, { type: "sine", volume: 0.07 });
    this.playTone(600, 0.03, { type: "sine", volume: 0.06, delay: 0.03 });
    this.playTone(800, 0.03, { type: "sine", volume: 0.05, delay: 0.06 });
  }

  playSnap(on) {
    if (!this.uiEnabled) return;
    if (on) {
      this.playTone(1000, 0.03, { type: "sine", volume: 0.08 });
    } else {
      this.playTone(400, 0.02, { type: "triangle", volume: 0.05 });
    }
  }

  playLobThrow() {
    if (!this.ambientEnabled) return;
    this.playSweepTone(600, 200, 0.16, {
      type: "sine",
      volume: 0.05,
      filter: 900,
    });
    this.playNoise(0.14, { volume: 0.03, filter: 700, delay: 0.02 });
  }

  playLobSnap() {
    if (!this.ambientEnabled) return;
    this.playTone(1200, 0.04, { type: "sine", volume: 0.1, filter: 3000 });
    this.playTone(1600, 0.05, {
      type: "sine",
      volume: 0.07,
      delay: 0.02,
      filter: 3500,
    });
    this.playTone(80, 0.05, { type: "sine", volume: 0.07 });
  }

  playStreak(level) {
    if (!this.ambientEnabled) return;
    const root = 523 * Math.pow(2, (Math.min(Math.max(level, 1), 8) * 2) / 12);
    this.playTone(root, 0.09, { type: "sine", volume: 0.1, filter: 2400 });
    this.playTone(root * 1.5, 0.11, {
      type: "sine",
      volume: 0.08,
      delay: 0.07,
      filter: 2600,
    });
  }

  playDayNight() {
    if (!this.uiEnabled) return;
    this.playNoise(0.5, { volume: 0.03, filter: 400 });
    this.playSweepTone(300, 500, 0.4, { type: "triangle", volume: 0.04 });
  }

  playPC(pos = null) {
    if (!this.ambientEnabled) return;
    this.playTone(120, 0.08, {
      type: "sawtooth",
      volume: 0.02,
      filter: 500,
      pos,
    });
    this.playNoise(0.06, { volume: 0.01, filter: 900, pos });
  }

  playRadio(pos = null) {
    if (!this.ambientEnabled) return;
    this.playTone(220, 0.12, {
      type: "triangle",
      volume: 0.03,
      filter: 1200,
      pos,
    });
    this.playTone(330, 0.12, { type: "sine", volume: 0.02, delay: 0.03, pos });
  }

  playLamp(pos = null) {
    if (!this.ambientEnabled) return;
    this.playTone(1800, 0.04, {
      type: "sine",
      volume: 0.015,
      filter: 3000,
      pos,
    });
    this.playNoise(0.03, { volume: 0.008, filter: 2200, pos });
  }

  playScreenshot() {
    if (!this.uiEnabled) return;
    this.playNoise(0.03, { volume: 0.06, filter: 3000 });
    this.playTone(1200, 0.02, { type: "sine", volume: 0.06 });
  }

  playAutoSave() {
    if (!this.uiEnabled) return;
    this.playTone(600, 0.03, { type: "sine", volume: 0.04 });
    this.playTone(600, 0.03, { type: "sine", volume: 0.04, delay: 0.03 });
  }

  playShatter() {
    if (!this.ambientEnabled) return;
    this.playNoise(0.25, { volume: 0.08, filter: 2000 });
    this.playSweepTone(400, 80, 0.25, {
      type: "sawtooth",
      volume: 0.06,
      filter: 600,
    });
  }

  playThief() {
    if (!this.ambientEnabled) return;
    this.playSweepTone(800, 200, 0.3, { type: "triangle", volume: 0.07 });
  }

  playCushion() {
    if (!this.ambientEnabled) return;
    this.playSweepTone(300, 900, 0.25, {
      type: "sawtooth",
      volume: 0.09,
      filter: 1000,
    });
    this.playNoise(0.12, { volume: 0.07, filter: 800 });
  }

  playShuffle() {
    if (!this.ambientEnabled) return;
    this.playTone(660, 0.05, { type: "sine", volume: 0.1 });
    this.playTone(440, 0.05, { type: "sine", volume: 0.09, delay: 0.06 });
    this.playNoise(0.1, { volume: 0.06, filter: 700, delay: 0.05 });
  }

  playShake() {
    if (!this.ambientEnabled) return;
    this.playSweepTone(120, 180, 0.3, { type: "sine", volume: 0.09 });
    this.playNoise(0.2, { volume: 0.06, filter: 300 });
  }

  playCatnip() {
    if (!this.ambientEnabled) return;
    this.playTone(1800, 0.06, { type: "sine", volume: 0.05, filter: 4000 });
    this.playTone(2400, 0.1, {
      type: "sine",
      volume: 0.04,
      delay: 0.06,
      filter: 4000,
    });
  }

  playBuy() {
    if (!this.uiEnabled) return;
    this.playReverbTone(880, 0.15, { type: "sine", volume: 0.1 });
    this.playReverbTone(1320, 0.2, { type: "sine", volume: 0.08, delay: 0.06 });
  }

  playError() {
    if (!this.uiEnabled) return;
    this.playTone(160, 0.18, { type: "square", volume: 0.08 });
  }

  checkHover(targetId) {
    if (targetId !== this.lastHoverId) {
      this.lastHoverId = targetId;
      if (targetId) this.playHover();
    }
  }

  resetHover() {
    this.lastHoverId = null;
  }

  startMusic(url) {
    this.ensure();
    this.loadBuffer(url)
      .then((buffer) => {
        if (!this.ctx) return;
        if (this.musicSource) {
          try {
            this.musicSource.stop();
          } catch {}
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const gain = this.createGain(0.25);
        src.connect(gain);
        gain.connect(this.musicGain);
        src.start();
        this.musicSource = src;
        this.musicSourceGain = gain;
      })
      .catch(() => {});
  }

  setMusicDucked(ducked) {
    this.musicDuckTarget = ducked ? 0.25 : 1;
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const target = this.musicVolume * this.musicDuckTarget;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setValueAtTime(this.musicGain.gain.value, now);
    this.musicGain.gain.linearRampToValueAtTime(target, now + 0.15);
  }

  setMasterVolume(v) {
    this.masterVolume = v;
    if (this.masterGain) this.masterGain.gain.value = v;
  }

  setMusicVolume(v) {
    this.musicVolume = v;
    if (this.musicGain) this.musicGain.gain.value = v * this.musicDuckTarget;
  }

  setEffectsVolume(v) {
    this.effectsVolume = v;
    if (this.sfxGain) this.sfxGain.gain.value = v;
  }

  setUIEnabled(enabled) {
    this.uiEnabled = enabled;
  }

  setFootstepEnabled(enabled) {
    this.footstepEnabled = enabled;
  }

  setAmbientEnabled(enabled) {
    this.ambientEnabled = enabled;
  }

  setCameraGetter(fn) {
    this.cameraGetter = fn;
  }

  dispose() {
    if (this.musicSource) {
      try {
        this.musicSource.stop();
      } catch {}
    }
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.reverbMix = null;
    this.reverbNode = null;
    this.noiseBuffer = null;
    this.musicSource = null;
    this.musicSourceGain = null;
    this.bufferCache.clear();
    this.activeVoices = 0;
  }
}
