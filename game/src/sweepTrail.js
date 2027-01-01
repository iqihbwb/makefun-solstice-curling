/**
 * Solstice Rink — Persistent Glaze Trail left by sweeping across the ice.
 * Polished tracks reduce friction for subsequent stones passing over the same line.
 */

export class SweepTrail {
  constructor() {
    /** @type {Array<{x: number, y: number, ux: number, uy: number, intensity: number, age: number, strokeId: number, team: string}>} */
    this.marks = [];
    this.maxMarks = 680;
    this.lastX = null;
    this.lastY = null;
    this.strokeId = 0;
  }

  addMark(x, y, ux = 0, uy = -1, team = 'player') {
    if (this.lastX !== null && this.lastY !== null) {
      const dist = Math.hypot(x - this.lastX, y - this.lastY);
      if (dist < 6) return;
    } else {
      this.strokeId += 1;
    }
    this.lastX = x;
    this.lastY = y;

    this.marks.push({
      x,
      y,
      ux,
      uy,
      intensity: 1.0,
      age: 0,
      strokeId: this.strokeId,
      team,
    });

    if (this.marks.length > this.maxMarks) {
      this.marks.shift();
    }
  }

  resetStroke() {
    this.lastX = null;
    this.lastY = null;
  }

  getGlazeAt(x, y) {
    if (this.marks.length === 0) return 0;
    const radiusSq = 22 * 22;
    let best = 0;

    for (let i = this.marks.length - 1; i >= 0; i--) {
      const m = this.marks[i];
      const dx = x - m.x;
      const dy = y - m.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < radiusSq) {
        const falloff = 1 - Math.sqrt(dSq) / 22;
        const val = m.intensity * falloff;
        if (val > best) best = val;
        if (best >= 0.95) break;
      }
    }
    return best;
  }

  fadeAfterEnd(factor = 0.55) {
    for (let i = this.marks.length - 1; i >= 0; i--) {
      this.marks[i].intensity *= factor;
      this.marks[i].age += 1;
      if (this.marks[i].intensity < 0.12) {
        this.marks.splice(i, 1);
      }
    }
    this.resetStroke();
  }

  clear() {
    this.marks.length = 0;
    this.strokeId = 0;
    this.resetStroke();
  }
}
