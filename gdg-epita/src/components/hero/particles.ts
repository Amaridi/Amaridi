/**
 * Gravitational particle field for the hero (Canvas 2D, no dependency).
 * Phase 1 "converge": particles spawn beyond the viewport edges and spiral into
 *   an orbital disc around the focal point (angular momentum + radial decay).
 * Phase 2 "orbit": slow Keplerian drift, faint network links between neighbours,
 *   soft repulsion around the pointer, and a shockwave on demand.
 */
const COLORS = ["#4285F4", "#EA4335", "#FBBC04", "#34A853", "#e8eaed", "#e8eaed", "#e8eaed"];

type P = { a: number; r: number; rest: number; w: number; size: number; color: string; delay: number; ox: number; oy: number; vx: number; vy: number };

export class ParticleField {
  private ctx: CanvasRenderingContext2D;
  private ps: P[] = [];
  private w = 0;
  private h = 0;
  private cx = 0;
  private cy = 0;
  private dpr = 1;
  private t0 = 0;
  private frame = 0;
  private running = false;
  private pointer = { x: -9999, y: -9999 };
  private shock = -1;
  private links: boolean;

  constructor(private canvas: HTMLCanvasElement, private opts: { count: number; links: boolean; focusY?: number }) {
    this.ctx = canvas.getContext("2d")!;
    this.links = opts.links;
    this.resize();
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = r.width;
    this.h = r.height;
    this.canvas.width = r.width * this.dpr;
    this.canvas.height = r.height * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (!this.cx) {
      this.cx = this.w / 2;
      this.cy = this.h * 0.4;
    }
    if (!this.ps.length) this.seed();
  }

  private seed() {
    const far = Math.hypot(this.w, this.h) * 0.75;
    const minDim = Math.min(this.w, this.h);
    this.ps = Array.from({ length: this.opts.count }, (_, i) => {
      // rest radius biased toward a ring, some scattered across the screen
      const ring = Math.random() < 0.7;
      const rest = ring ? minDim * (0.28 + Math.random() * 0.5) : Math.hypot(this.w, this.h) * (0.3 + Math.random() * 0.4);
      return {
        a: Math.random() * Math.PI * 2,
        r: far + Math.random() * far * 0.5,
        rest,
        w: (0.00004 + Math.random() * 0.00012) * (Math.random() < 0.5 ? 1 : 1.1) * (300 / rest),
        size: Math.random() < 0.08 ? 1.8 + Math.random() * 1.2 : 0.6 + Math.random() * 1,
        color: COLORS[i % COLORS.length],
        delay: Math.random() * 900,
        ox: 0, oy: 0, vx: 0, vy: 0,
      };
    });
  }

  /** Moves the gravitational center (e.g. onto the identity mark). */
  setFocus(x: number, y: number) {
    this.cx = x;
    this.cy = y;
  }

  setPointer(x: number, y: number) {
    this.pointer.x = x;
    this.pointer.y = y;
  }

  pulse() {
    this.shock = performance.now();
  }

  start() {
    if (this.running) return;
    this.running = true;
    if (!this.t0) this.t0 = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      this.draw(now);
      this.frame = requestAnimationFrame(loop);
    };
    this.frame = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.frame);
  }

  /** Static final frame for reduced motion. */
  still() {
    for (const p of this.ps) p.r = p.rest;
    this.draw(this.t0 + 99999, true);
  }

  private draw(now: number, still = false) {
    const { ctx } = this;
    const t = now - this.t0;
    ctx.clearRect(0, 0, this.w, this.h);
    const pts: { x: number; y: number; p: P; alpha: number }[] = [];
    const shockR = this.shock > 0 ? (now - this.shock) * 1.1 : -1;
    if (shockR > Math.hypot(this.w, this.h)) this.shock = -1;

    for (const p of this.ps) {
      const local = Math.max(0, t - p.delay);
      // radial decay toward rest radius; angular speed grows as the particle falls in (conservation-ish)
      if (!still) {
        if (local > 0) p.r += (p.rest - p.r) * 0.028;
        p.a += p.w * 16 * (1 + Math.max(0, (p.r - p.rest) / p.rest) * 6);
      }
      let x = this.cx + Math.cos(p.a) * p.r;
      let y = this.cy + Math.sin(p.a) * p.r * 0.62; // flattened disc = perspective tilt

      // pointer repulsion (spring back via velocity damping)
      const dx = x + p.ox - this.pointer.x;
      const dy = y + p.oy - this.pointer.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 140 * 140) {
        const f = (1 - Math.sqrt(d2) / 140) * 1.6;
        p.vx += (dx / (Math.sqrt(d2) + 0.01)) * f;
        p.vy += (dy / (Math.sqrt(d2) + 0.01)) * f;
      }
      if (shockR > 0) {
        const dist = Math.hypot(x - this.cx, y - this.cy);
        const band = Math.abs(dist - shockR);
        if (band < 40) {
          const f = (1 - band / 40) * 3;
          p.vx += ((x - this.cx) / (dist + 0.01)) * f;
          p.vy += ((y - this.cy) / (dist + 0.01)) * f;
        }
      }
      p.vx += -p.ox * 0.02;
      p.vy += -p.oy * 0.02;
      p.vx *= 0.9;
      p.vy *= 0.9;
      p.ox += p.vx;
      p.oy += p.vy;
      x += p.ox;
      y += p.oy;

      const alpha = Math.min(1, local / 600) * (p.color === "#e8eaed" ? 0.55 : 0.9);
      if (x < -20 || x > this.w + 20 || y < -20 || y > this.h + 20) continue;
      pts.push({ x, y, p, alpha });
    }

    if (this.links) {
      ctx.lineWidth = 0.5;
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[i].x - pts[j].x;
          const dy = pts[i].y - pts[j].y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 90 * 90) {
            ctx.strokeStyle = `rgba(232,234,237,${(1 - Math.sqrt(d2) / 90) * 0.12 * Math.min(pts[i].alpha, pts[j].alpha)})`;
            ctx.beginPath();
            ctx.moveTo(pts[i].x, pts[i].y);
            ctx.lineTo(pts[j].x, pts[j].y);
            ctx.stroke();
          }
        }
      }
    }
    for (const { x, y, p, alpha } of pts) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(x, y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}
