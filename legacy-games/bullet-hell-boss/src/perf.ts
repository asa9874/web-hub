export class PerformanceProbe {
  private frames = new Float64Array(600);
  private work = new Float64Array(600);
  private cursor = 0;
  private count = 0;
  record(frameMs: number, workMs: number) {
    if (!Number.isFinite(frameMs) || frameMs <= 0) return;
    const i = this.cursor++ % 600;
    this.frames[i] = frameMs;
    this.work[i] = workMs;
    this.count = Math.min(600, this.count + 1);
  }
  reset() {
    this.count = 0;
    this.cursor = 0;
  }
  stats() {
    const a = Array.from(this.frames.slice(0, this.count)).sort(
        (a, b) => a - b,
      ),
      b = Array.from(this.work.slice(0, this.count)).sort((a, b) => a - b);
    const avg = a.reduce((s, v) => s + v, 0) / (a.length || 1);
    return {
      samples: a.length,
      fps: avg ? 1000 / avg : 0,
      frameAvgMs: avg,
      frameP95Ms: a[Math.floor(a.length * 0.95)] ?? 0,
      frameP99Ms: a[Math.floor(a.length * 0.99)] ?? 0,
      frameMaxMs: a[a.length - 1] ?? 0,
      framesOver33ms: a.filter((v) => v > 33.34).length,
      framesOver50ms: a.filter((v) => v > 50).length,
      workP95Ms: b[Math.floor(b.length * 0.95)] ?? 0,
    };
  }
}
