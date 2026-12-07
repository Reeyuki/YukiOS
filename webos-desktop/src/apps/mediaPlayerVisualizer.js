export class MediaVisualizer {
  constructor(canvas) {
    this.canvas = canvas;
    this.analyser = null;
    this.frame = 0;
    this.drawFrame = this.drawFrame.bind(this);
  }

  setAnalyser(analyser) {
    this.analyser = analyser;
  }

  start() {
    if (!this.analyser || !this.canvas || this.frame) return;
    this.frame = requestAnimationFrame(this.drawFrame);
  }

  stop() {
    if (this.frame) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
    }
    const context = this.canvas && this.canvas.getContext("2d");
    if (context) {
      context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  drawFrame() {
    if (!this.canvas || !this.analyser) {
      this.frame = 0;
      return;
    }
    this.draw();
    this.frame = requestAnimationFrame(this.drawFrame);
  }

  draw() {
    const canvas = this.canvas;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const width = Math.floor(rect.width);
    const height = Math.floor(rect.height);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return;
    const data = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(data);
    context.clearRect(0, 0, width, height);
    const style = getComputedStyle(canvas);
    const color =
      style.getPropertyValue("--wmp-visualizer").trim() || style.color;
    const color2 = style.getPropertyValue("--wmp-visualizer-2").trim() || color;
    const gradient = context.createLinearGradient(0, height, 0, 0);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color2);
    context.fillStyle = gradient;
    const bars = Math.min(64, Math.max(16, Math.floor(width / 10)));
    const step = width / bars;
    const gap = Math.max(1, step * 0.28);
    for (let index = 0; index < bars; index += 1) {
      const value = data[Math.floor((index / bars) * data.length)] / 255;
      const barHeight = Math.max(2, value * height);
      context.fillRect(index * step, height - barHeight, step - gap, barHeight);
    }
  }
}
