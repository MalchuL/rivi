import type { BodyChannels, SampleContext } from "./channels.js";

/** Body pose clip. Any state may transition to any other state. */
export abstract class AnimationState {
  abstract readonly id: string;
  abstract readonly label: string;
  /** Seconds. Blends into this state ease over this duration. */
  readonly blendDuration: number = 0.35;
  /** Start the performance with its preparation whenever this state is entered. */
  readonly restartOnEnter = true;
  abstract sample(ctx: SampleContext): BodyChannels;
}
