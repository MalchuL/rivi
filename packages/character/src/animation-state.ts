import type { BodyChannels, SampleContext } from "./channels.js";

/** Body pose clip. Any state may transition to any other state. */
export abstract class AnimationState {
  abstract readonly id: string;
  abstract readonly label: string;
  /** Seconds. Blends into this state ease over this duration. */
  readonly blendDuration = 0.35;
  abstract sample(ctx: SampleContext): BodyChannels;
}
