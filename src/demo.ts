import { STEPS_PER_SECOND } from './config.ts';
import { Autopilot, type Skill } from './game/autopilot.ts';
import { World } from './game/world.ts';

const SKILL: Skill = { speed: 200, reactionSeconds: 0.14, lookaheadSeconds: 0.8, blindness: 0 };
/** The demo starts with a few ghosts already in place, so the idea is visible at first sight. */
const HEAD_START_STEPS = 27 * STEPS_PER_SECOND;
const PAUSE_AFTER_HIT_STEPS = 1.3 * STEPS_PER_SECOND;
const MAX_ATTEMPTS = 20;

/** The game playing itself behind the menu. It shows new players what to expect. */
export class Demo {
  world: World;
  private readonly pilot = new Autopilot(SKILL, Math.random);
  private stepsSinceHit = 0;

  constructor() {
    this.world = this.createRunningWorld();
  }

  /** Returns true when it has started over with a new world. */
  step(): boolean {
    if (this.world.phase !== 'dead') {
      this.pilot.steer(this.world);
      this.world.step();
      return false;
    }
    this.stepsSinceHit += 1;
    if (this.stepsSinceHit < PAUSE_AFTER_HIT_STEPS) return false;
    this.stepsSinceHit = 0;
    this.world = this.createRunningWorld();
    return true;
  }

  private createRunningWorld(): World {
    let world = new World(0);
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
      world = new World(Math.random() * 2 ** 32);
      for (let i = 0; i < HEAD_START_STEPS && world.phase !== 'dead'; i++) {
        this.pilot.steer(world);
        world.step();
      }
      if (world.phase !== 'dead') break;
    }
    world.takeEvents();
    return world;
  }
}
