/**
 * Plays many runs with simulated players of different skill and prints how they went.
 * Usage: npm run balance [runs per skill]
 */
import { STEPS_PER_SECOND } from '../src/config.ts';
import { Autopilot, type Skill } from '../src/game/autopilot.ts';
import { createRandom } from '../src/game/random.ts';
import { World } from '../src/game/world.ts';

const SKILLS: Record<string, Skill> = {
  careless: { speed: 170, reactionSeconds: 0.34, lookaheadSeconds: 0.35, blindness: 0.4 },
  casual: { speed: 200, reactionSeconds: 0.26, lookaheadSeconds: 0.5, blindness: 0.22 },
  careful: { speed: 220, reactionSeconds: 0.2, lookaheadSeconds: 0.6, blindness: 0.1 },
  expert: { speed: 250, reactionSeconds: 0.13, lookaheadSeconds: 0.8, blindness: 0.03 },
};
const MAX_SECONDS = 600;
const runs = Number(process.argv[2] ?? 300);

function playRun(skill: Skill, seed: number) {
  const world = new World(seed);
  const pilot = new Autopilot(skill, createRandom(seed + 1));
  let steps = 0;
  while (world.phase !== 'dead' && steps < MAX_SECONDS * STEPS_PER_SECOND) {
    pilot.steer(world);
    world.step();
    steps += 1;
  }
  return { seconds: steps / STEPS_PER_SECOND, score: world.score, ghosts: world.ghostsSurvived };
}

function percentile(values: number[], share: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) * share)]!;
}

function summary(values: number[]): string {
  return [0.1, 0.5, 0.9].map((share) => percentile(values, share).toFixed(0)).join(' / ');
}

const table: Record<string, Record<string, string>> = {};
for (const [name, skill] of Object.entries(SKILLS)) {
  const results = Array.from({ length: runs }, (_, seed) => playRun(skill, seed * 7919));
  table[name] = {
    seconds: summary(results.map((r) => r.seconds)),
    score: summary(results.map((r) => r.score)),
    'ghosts survived': summary(results.map((r) => r.ghosts)),
  };
}
console.log(`${runs} runs per skill. Each cell: weak run (10%) / typical (50%) / strong run (90%)`);
console.table(table);
