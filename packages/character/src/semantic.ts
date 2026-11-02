import type { SampleContext } from "./channels.js";

/** Element properties are numeric and expressed in the character's local coordinates. */
export type ElementPose = Readonly<Record<string, number>>;
export type SemanticPose = Readonly<Record<string, ElementPose>>;

/** A clip changes only the named elements and properties it returns. */
export abstract class Animation {
  abstract readonly id: string;
  abstract readonly label: string;
  readonly blendDuration: number = 0.35;
  readonly restartOnEnter: boolean = true;
  /** Seconds; omitted for looping or caller-controlled clips. */
  readonly duration?: number;
  readonly category?: string;
  readonly overrideEmotion: boolean = false;
  abstract sample(context: SampleContext): SemanticPose;
}

export abstract class Emotion {
  abstract readonly id: string;
  abstract readonly label: string;
  readonly blendDuration: number = 0.25;
  readonly restartOnEnter: boolean = false;
  abstract sample(context: SampleContext): SemanticPose;
}
