import type { FaceChannels, SampleContext } from "./channels.js";

/** Face clip. Any emotion may transition to any other emotion. */
export abstract class Emotion {
  abstract readonly id: string;
  abstract readonly label: string;
  /** Seconds. Blends into this emotion ease over this duration. */
  readonly blendDuration = 0.25;
  abstract sample(ctx: SampleContext): FaceChannels;
}
