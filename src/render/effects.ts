import { ARENA_RADIUS } from '../config.ts';
import type { Point } from '../game/math.ts';

/** `life` counts up in seconds until it reaches `duration`. */
interface Timed {
  life: number;
  duration: number;
}

interface Particle extends Point, Timed {
  vx: number;
  vy: number;
  size: number;
  colour: string;
}

interface Ripple extends Point, Timed {
  colour: string;
  reach: number;
}

interface Beam extends Timed {
  from: Point;
  to: Point;
  colour: string;
}

const MAX_PARTICLES = 260;
/** Share of its speed a particle keeps after one second. */
const PARTICLE_DRAG = 0.04;
const SHAKE_FADE = 7;
const MAX_SHAKE = 12;
const RIPPLE_LINES = 3;

function isAlive(effect: Timed): boolean {
  return effect.life < effect.duration;
}

/** Short-lived decoration. Nothing in here can influence the game itself. */
export class Effects {
  reducedMotion = false;
  shakeX = 0;
  shakeY = 0;
  /** Jumps to 1 when a loop closes and fades back to 0. Makes the rim flash. */
  rimFlash = 0;

  private particles: Particle[] = [];
  private ripples: Ripple[] = [];
  private beams: Beam[] = [];
  private shakeAmount = 0;

  clear(): void {
    this.particles = [];
    this.ripples = [];
    this.beams = [];
    this.shakeAmount = 0;
    this.rimFlash = 0;
  }

  burst(at: Point, colour: string, count: number, speed: number): void {
    const amount = this.reducedMotion ? Math.ceil(count / 3) : count;
    for (let i = 0; i < amount && this.particles.length < MAX_PARTICLES; i++) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = speed * (0.3 + Math.random() * 0.7);
      this.particles.push({
        x: at.x,
        y: at.y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        size: 1.2 + Math.random() * 2,
        colour,
        life: 0,
        duration: 0.35 + Math.random() * 0.4,
      });
    }
  }

  ripple(at: Point, colour: string, reach: number, duration = 0.6): void {
    this.ripples.push({ x: at.x, y: at.y, colour, reach, life: 0, duration });
  }

  beam(from: Point, to: Point, colour: string): void {
    this.beams.push({ from: { ...from }, to: { ...to }, colour, life: 0, duration: 0.35 });
  }

  shake(amount: number): void {
    if (this.reducedMotion) return;
    this.shakeAmount = Math.min(MAX_SHAKE, this.shakeAmount + amount);
  }

  update(seconds: number): void {
    const drag = Math.pow(PARTICLE_DRAG, seconds);
    for (const particle of this.particles) {
      particle.x += particle.vx * seconds;
      particle.y += particle.vy * seconds;
      particle.vx *= drag;
      particle.vy *= drag;
    }
    for (const list of [this.particles, this.ripples, this.beams]) {
      for (const effect of list) effect.life += seconds;
    }
    this.particles = this.particles.filter(isAlive);
    this.ripples = this.ripples.filter(isAlive);
    this.beams = this.beams.filter(isAlive);

    this.rimFlash = Math.max(0, this.rimFlash - seconds * 1.8);
    this.shakeAmount *= Math.exp(-SHAKE_FADE * seconds);
    const angle = Math.random() * Math.PI * 2;
    this.shakeX = Math.cos(angle) * this.shakeAmount;
    this.shakeY = Math.sin(angle) * this.shakeAmount;
  }

  /** Drawn under the game objects and kept inside the record, like waves in its surface. */
  drawRipples(context: CanvasRenderingContext2D): void {
    if (this.ripples.length === 0) return;
    context.save();
    context.beginPath();
    context.arc(0, 0, ARENA_RADIUS, 0, Math.PI * 2);
    context.clip();
    for (const ripple of this.ripples) {
      const progress = ripple.life / ripple.duration;
      const radius = ripple.reach * (1 - (1 - progress) ** 3);
      context.strokeStyle = ripple.colour;
      for (let line = 0; line < RIPPLE_LINES; line++) {
        const lineRadius = radius - line * 5;
        if (lineRadius <= 0) continue;
        context.globalAlpha = (1 - progress) * (0.5 - line * 0.14);
        context.lineWidth = 2 - line * 0.5;
        context.beginPath();
        context.arc(ripple.x, ripple.y, lineRadius, 0, Math.PI * 2);
        context.stroke();
      }
    }
    context.restore();
  }

  drawParticles(context: CanvasRenderingContext2D): void {
    context.lineCap = 'round';
    for (const beam of this.beams) {
      const left = 1 - beam.life / beam.duration;
      context.globalAlpha = left;
      context.strokeStyle = beam.colour;
      context.lineWidth = 5 * left;
      context.beginPath();
      context.moveTo(beam.from.x, beam.from.y);
      context.lineTo(beam.to.x, beam.to.y);
      context.stroke();
    }
    for (const particle of this.particles) {
      const left = 1 - particle.life / particle.duration;
      context.globalAlpha = left;
      context.fillStyle = particle.colour;
      context.beginPath();
      context.arc(particle.x, particle.y, particle.size * (0.4 + 0.6 * left), 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }
}
