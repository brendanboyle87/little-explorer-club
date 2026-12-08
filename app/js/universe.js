import { drawCosmos } from "./cosmos.js";

/** Artistic 2D illustrations. Horizon geometry is shared with the pointer rules. */
export function horizonGeometry(width, height) {
  return {
    x: width * 0.55,
    y: height * 0.47,
    r: Math.max(30, Math.min(width, height) * 0.195),
  };
}

const TAU = Math.PI * 2;
const palette = ["#f9e9cc", "#a8c5dd", "#cabce6"];
function seededStars() {
  let seed = 8317;
  const random = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: 165 }, () => ({
    x: random(),
    y: random(),
    size: random() * 1.25 + 0.4,
    phase: random() * TAU,
    color: palette[Math.floor(random() * 3)],
  }));
}

export class Universe {
  constructor(canvas, getState) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.getState = getState;
    this.stars = seededStars();
    this.motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    preference.addEventListener?.("change", (e) => {
      this.motion = !e.matches;
      this.draw();
    });
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
  }

  resize() {
    const box = this.canvas.getBoundingClientRect();
    this.width = box.width;
    this.height = box.height;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(box.width * dpr);
    this.canvas.height = Math.round(box.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw();
  }

  glow(x, y, r, color) {
    const c = this.ctx;
    const glow = c.createRadialGradient(x, y, 0, x, y, r);
    glow.addColorStop(0, color);
    glow.addColorStop(1, "transparent");
    c.fillStyle = glow;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  circle(x, y, r, fill, stroke = null, width = 1) {
    const c = this.ctx;
    c.beginPath();
    c.arc(x, y, Math.max(0.1, r), 0, TAU);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke();
    }
  }

  orbit(x, y, rx, ry, angle, color, dashed = false) {
    const c = this.ctx;
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.beginPath();
    c.ellipse(0, 0, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
    c.strokeStyle = color;
    c.lineWidth = 1;
    if (dashed) c.setLineDash([3, 7]);
    c.stroke();
    c.restore();
  }

  label(text, x, y, color = "#c0cadb", size = 12) {
    const c = this.ctx;
    c.fillStyle = color;
    c.font = `500 ${size}px "Avenir Next", "Trebuchet MS", sans-serif`;
    c.textAlign = "center";
    c.fillText(text, x, y);
  }

  star(x, y, r, time = 0) {
    const c = this.ctx;
    this.glow(x, y, r * 2.6, "#f7ae642d");
    for (let i = 0; i < 12; i++) {
      const a = (i * TAU) / 12 + time * 0.02;
      c.strokeStyle = "#f0bc7044";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2);
      c.lineTo(x + Math.cos(a) * r * 1.44, y + Math.sin(a) * r * 1.44);
      c.stroke();
    }
    const g = c.createRadialGradient(
      x - r * 0.3,
      y - r * 0.35,
      r * 0.1,
      x,
      y,
      r,
    );
    g.addColorStop(0, "#fff6c4");
    g.addColorStop(0.6, "#ffd58a");
    g.addColorStop(1, "#ec9270");
    this.circle(x, y, r, g);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.37 + time * 0.025;
      this.circle(
        x + Math.cos(a) * r * 0.6,
        y + Math.sin(a) * r * 0.6,
        r * 0.09,
        "#fff3bf33",
      );
    }
  }

  earth(x, y, r) {
    const c = this.ctx;
    this.glow(x, y, r * 1.7, "#5dcbe62a");
    const g = c.createRadialGradient(x - r * 0.4, y - r * 0.4, 1, x, y, r);
    g.addColorStop(0, "#8adfe2");
    g.addColorStop(0.5, "#329dc3");
    g.addColorStop(1, "#174273");
    this.circle(x, y, r, g);
    c.save();
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    c.clip();
    c.translate(x, y);
    c.scale(r / 70, r / 70);
    c.fillStyle = "#a6d8aa";
    const lands = [
      [-42, -39, -10, -57, 4, -38, -8, -17, -31, -12, -41, 4, -55, -14],
      [-27, 2, -4, 3, 9, 24, -4, 46, -9, 63, -20, 42, -25, 22],
      [25, -51, 41, -35, 34, -14, 57, -4, 53, 19, 27, 24, 13, 5, 18, -17],
      [32, 36, 52, 40, 57, 54, 33, 58, 25, 47],
    ];
    for (const points of lands) {
      c.beginPath();
      for (let i = 0; i < points.length; i += 2) {
        i
          ? c.lineTo(points[i], points[i + 1])
          : c.moveTo(points[i], points[i + 1]);
      }
      c.closePath();
      c.fill();
    }
    c.strokeStyle = "#f3f9e688";
    c.lineWidth = 5;
    c.lineCap = "round";
    for (const [a, b] of [
      [-32, -24],
      [14, 26],
      [-39, 22],
    ]) {
      c.beginPath();
      c.moveTo(a, b);
      c.quadraticCurveTo(a + 15, b - 9, a + 34, b - 3);
      c.stroke();
    }
    c.restore();
    this.circle(x, y, r, null, "#92d7de88", 1.2);
  }

  blackHole(x, y, r, time, boundary = true) {
    const c = this.ctx;
    this.glow(x, y, r * 2.65, "#ed996529");
    c.save();
    c.translate(x, y);
    c.rotate(-0.19);
    for (let i = 0; i < 16; i++) {
      const rx = r * (1.34 + i * 0.062),
        ry = r * (0.28 + i * 0.026);
      c.beginPath();
      c.ellipse(0, 0, rx, ry, 0, 0, TAU);
      c.strokeStyle = `rgba(243,${155 + i * 5},${103 + i * 5},${0.12 + (i % 3) * 0.09})`;
      c.lineWidth = i % 4 === 0 ? 3 : 1;
      c.stroke();
    }
    c.restore();
    this.circle(x, y, r * 0.86, "#070c17");
    this.circle(x, y, r * 0.865, null, "#ffdab0", 2.3);
    this.circle(x, y, r * 0.9, null, "#e9a98366", 4);
    c.save();
    c.translate(x, y);
    c.rotate(-0.19);
    for (let i = 0; i < 12; i++) {
      c.beginPath();
      c.ellipse(
        0,
        0,
        r * (1.35 + i * 0.069),
        r * (0.25 + i * 0.024),
        0,
        0,
        Math.PI,
      );
      c.strokeStyle = i % 3 === 0 ? "#ffe7b79f" : "#efb58266";
      c.lineWidth = i % 3 === 0 ? 2 : 1;
      c.stroke();
    }
    c.restore();
    if (boundary) {
      c.save();
      c.setLineDash([3, 7]);
      this.circle(x, y, r, null, "#f7dfb6a0", 1.4);
      c.restore();
    }
    // A few slow-moving light flecks in the disk, with no flashes.
    for (let i = 0; i < 5; i++) {
      const a = time * 0.1 + i * 1.6;
      const dx = Math.cos(a) * r * 1.65,
        dy = Math.sin(a) * r * 0.4;
      if (dy > 0 || Math.abs(dx) > r)
        this.circle(x + dx, y + dy - dx * 0.19, 1.8, "#ffe9bb");
    }
  }

  bendLight(x, y, r, time) {
    const c = this.ctx;
    for (let i = 0; i < 3; i++) {
      const startY = y - r * (1.4 + i * 0.28);
      c.beginPath();
      c.moveTo(x - r * 3.1, startY);
      c.bezierCurveTo(
        x - r * 0.7,
        startY,
        x - r * 1.8,
        y - r * 0.12,
        x + r * 0.15,
        y - r * 1.25,
      );
      c.bezierCurveTo(
        x + r * 0.8,
        y - r * 1.75,
        x + r * 1.9,
        startY - r * 0.4,
        x + r * 3.1,
        startY - r * 0.4,
      );
      c.strokeStyle = ["#eadd8a88", "#eadd8a55", "#eadd8a33"][i];
      c.lineWidth = 2;
      c.stroke();
      const t = (time * 0.06 + i * 0.23) % 1;
      this.circle(
        x - r * 3.1 + t * r * 6.2,
        startY - Math.sin(t * Math.PI) * r * 0.12,
        3,
        "#fff0b9",
      );
    }
  }

  formation(state, time) {
    const { width: w, height: h } = this;
    const x = w * 0.5,
      y = h * 0.48,
      r = Math.min(w * 0.23, h * 0.28);
    if (state.step < 2) {
      const collapse =
        state.step === 1
          ? this.motion
            ? Math.max(0.28, 1 - state.stepTime * 0.28)
            : 0.35
          : 1;
      this.star(x, y, r * collapse, time);
      if (state.step === 1) {
        for (let i = 0; i < 4; i++)
          this.orbit(
            x,
            y,
            r * (1.1 + i * 0.17),
            r * (1.1 + i * 0.17),
            0,
            "#efba7922",
          );
      }
    } else {
      const bhR = Math.min(w * 0.19, h * 0.24);
      this.blackHole(x, y, bhR, time, state.step >= 3);
      if (state.step === 3) this.bendLight(x, y, bhR, time);
      if (state.step === 4) {
        const orbitR = Math.min(w * 0.39, h * 0.42);
        this.orbit(x, y, orbitR, orbitR * 0.65, -0.15, "#8ba9c044", true);
        for (let i = 0; i < 3; i++) {
          const a = time * 0.1 + i * 2.1;
          const px = x + Math.cos(a) * orbitR,
            py = y + Math.sin(a) * orbitR * 0.65;
          if (i === 0) this.earth(px, py, Math.min(18, bhR * 0.23));
          else this.star(px, py, Math.min(10, bhR * 0.13), time);
        }
      }
    }
  }

  distance(state, time) {
    const { width: w, height: h } = this;
    const x = w * 0.5,
      y = h * 0.47;
    if (state.step === 0) {
      this.earth(x, y, Math.min(w * 0.27, h * 0.3));
      this.orbit(
        x,
        y,
        Math.min(w * 0.39, h * 0.42),
        Math.min(w * 0.33, h * 0.33),
        -0.35,
        "#8dccd34d",
        true,
      );
    }
    if (state.step === 1) {
      const max = Math.min(w * 0.4, h * 0.44);
      this.star(x, y, max * 0.18, time);
      for (let i = 0; i < 5; i++) {
        const r = max * (0.38 + i * 0.15);
        this.orbit(x, y, r, r * 0.8, -0.2, "#8798b03f");
        const a = (time * 0.05) / (i + 1) + i * 1.65;
        const px = x + Math.cos(a) * r,
          py = y + Math.sin(a) * r * 0.8;
        if (i === 2) this.earth(px, py, max * 0.065);
        else
          this.circle(
            px,
            py,
            max * (i === 4 ? 0.08 : 0.04),
            ["#cfb8a1", "#e4c593", "#8ababa", "#ce9b7a", "#d8b28c"][i],
          );
      }
    }
    if (state.step === 2) {
      const r = Math.min(w * 0.39, h * 0.4);
      this.glow(x, y, r * 1.25, "#9684cc27");
      const c = this.ctx;
      c.save();
      c.translate(x, y);
      c.scale(1, 0.72);
      c.rotate(-0.4);
      for (let arm = 0; arm < 3; arm++) {
        for (let i = 0; i < 190; i++) {
          const t = i / 190;
          const a = t * 6 + (arm * TAU) / 3;
          const d = t * r;
          const offset = Math.sin(i * 15.8) * r * 0.033;
          this.circle(
            Math.cos(a) * (d + offset),
            Math.sin(a) * (d + offset),
            1.1 + (1 - t),
            `rgba(196,183,233,${0.2 + (1 - t) * 0.35})`,
          );
        }
      }
      c.restore();
      this.glow(x, y, r * 0.25, "#ffdeb76d");
      this.circle(x + r * 0.5, y + r * 0.14, 5, "#a8e2d8");
      this.label(
        "Our neighborhood",
        x + r * 0.5,
        y + r * 0.14 + 24,
        "#b4d6d5",
        Math.min(12, w * 0.025),
      );
    }
    if (state.step === 3) {
      const compact = w < 600;
      const ex = w * 0.17,
        ey = compact ? h * 0.69 : y;
      const bx = w * 0.67,
        by = compact ? h * 0.38 : y;
      const er = Math.min(w * 0.08, h * 0.13),
        br = Math.min(w * 0.13, h * 0.22);
      this.earth(ex, ey, er);
      // Gaia BH1 is dormant: use a symbolic dark silhouette, without a glowing gas disk.
      this.glow(bx, by, br * 1.7, "#a5a2d426");
      this.orbit(bx, by, br * 1.9, br * 0.82, -0.35, "#acb4ce44", true);
      this.circle(bx, by, br * 0.86, "#070c17", "#adb9d177", 2);
      this.circle(bx, by, br * 0.92, null, "#bbc3de22", 2);
      this.star(bx + br * 1.85, by - br * 0.75, br * 0.22, time);
      const c = this.ctx;
      c.save();
      c.setLineDash([3, 8]);
      c.strokeStyle = "#b6cbb46e";
      c.beginPath();
      c.moveTo(ex + er + 15, ey);
      c.bezierCurveTo(w * 0.4, ey, w * 0.3, by, bx - br * 1.6, by);
      c.stroke();
      c.restore();
      this.label("Earth", ex, ey + er + 24, "#abd9d4", 13);
      this.label("Gaia BH1", bx, by + br + 31, "#f5c498", 16);
      this.label(
        "1,560 light-years",
        w * 0.5,
        h * 0.88,
        "#bec8dc",
        Math.min(17, w * 0.037),
      );
    }
    // A pictorial map breadcrumb follows the zoom, separate from physical sizes.
    const c = this.ctx;
    const start = w * 0.5 - 54;
    for (let i = 0; i < 4; i++) {
      this.circle(
        start + i * 36,
        h - 12,
        3,
        i <= state.step ? "#b8d6ca" : "#566178",
      );
      if (i < 3) {
        c.strokeStyle = "#566178";
        c.beginPath();
        c.moveTo(start + i * 36 + 6, h - 12);
        c.lineTo(start + i * 36 + 29, h - 12);
        c.stroke();
      }
    }
  }

  inside(state, time) {
    const { width: w, height: h } = this;
    const { x, y, r } = horizonGeometry(w, h);
    if (state.step === 0) {
      this.blackHole(w * 0.5, y, r * 1.05, time, true);
      return;
    }
    const c = this.ctx;
    if (state.step === 1) {
      this.blackHole(w * 0.5, y, Math.min(w, h) * 0.49, time, false);
      for (let i = 0; i < 3; i++)
        this.orbit(
          w * 0.5,
          y,
          Math.min(w, h) * (0.24 + i * 0.12),
          Math.min(w, h) * (0.24 + i * 0.12),
          0,
          "#d4b7e12b",
        );
    } else {
      this.glow(w * 0.5, h * 0.5, Math.max(w, h) * 0.6, "#6f4d943b");
      for (let i = 0; i < 10; i++) {
        const rr = Math.min(w, h) * 0.12 + i * Math.min(w, h) * 0.036;
        c.save();
        c.translate(w * 0.5, h * 0.5);
        c.rotate(i * 0.4 + time * 0.025);
        c.strokeStyle = i % 2 ? "#baa5f333" : "#e2b29f26";
        c.lineWidth = 1.3;
        c.beginPath();
        for (let j = 0; j <= 90; j++) {
          const a = (j / 90) * TAU;
          const d = rr * (1 + 0.09 * Math.sin(a * 5 + i));
          j
            ? c.lineTo(Math.cos(a) * d, Math.sin(a) * d * 0.8)
            : c.moveTo(Math.cos(a) * d, Math.sin(a) * d * 0.8);
        }
        c.stroke();
        c.restore();
      }
      if (state.step >= 3) {
        for (let i = 0; i < 8; i++) {
          const a = (i * TAU) / 8 + time * 0.02;
          const d = Math.min(w, h) * 0.32;
          this.label(
            i % 2 ? "✦" : "?",
            w * 0.5 + Math.cos(a) * d,
            h * 0.5 + Math.sin(a) * d * 0.85,
            i % 2 ? "#ead6ae" : "#bfb0e2",
            14 + (i % 3) * 4,
          );
        }
      }
    }
  }

  flight(state, time) {
    const { width: w, height: h } = this;
    const { x, y, r } = horizonGeometry(w, h);
    this.orbit(x, y, r * 2.9, r * 2.05, -0.15, "#7188a326", true);
    this.blackHole(x, y, r, time, true);
    if (!state.captured) {
      const px = state.toy.x * w,
        py = state.toy.y * h;
      const dx = px - x,
        dy = py - y;
      const d = Math.hypot(dx, dy);
      if (d < r * 2.6) {
        const c = this.ctx;
        c.beginPath();
        c.moveTo(px, py);
        c.quadraticCurveTo(
          px - dy * 0.2,
          py + dx * 0.2,
          x + (dx / d) * r * 1.1,
          y + (dy / d) * r * 1.1,
        );
        c.strokeStyle = "#a8cbd447";
        c.setLineDash([3, 6]);
        c.lineWidth = 2;
        c.stroke();
        c.setLineDash([]);
      }
    } else {
      this.glow(x, y, r * 1.1, "#ae91e729");
      this.orbit(x, y, r * 0.65, r * 0.65, 0, "#b8a0d844");
    }
  }

  draw() {
    const state = this.getState();
    const c = this.ctx,
      w = this.width,
      h = this.height;
    if (!w || !h) return;
    c.clearRect(0, 0, w, h);
    const time = this.motion ? state.time : 0;
    this.glow(w * 0.6, h * 0.4, Math.max(w, h) * 0.6, "#29375425");
    for (const star of this.stars) {
      let x = star.x * w,
        y = star.y * h;
      if (state.scene === "flight") {
        const g = horizonGeometry(w, h);
        const dx = x - g.x,
          dy = y - g.y,
          d = Math.hypot(dx, dy);
        if (d < g.r * 2.2 && d > g.r) {
          const angle =
            Math.atan2(dy, dx) +
            0.045 * Math.sin(time * 0.15) * ((g.r * 2.2 - d) / g.r);
          x = g.x + Math.cos(angle) * d;
          y = g.y + Math.sin(angle) * d;
        }
      }
      c.globalAlpha = this.motion
        ? 0.42 + Math.sin(time * 0.2 + star.phase) * 0.13
        : 0.5;
      this.circle(x, y, star.size, star.color);
    }
    c.globalAlpha = 1;
    if (state.scene === "formation") this.formation(state, time);
    if (state.scene === "distance") this.distance(state, time);
    if (state.scene === "inside") this.inside(state, time);
    if (state.scene === "flight") this.flight(state, time);
    drawCosmos(this, state, time);
  }
}
