import { mix } from "popmotion";
import type { Vec2 } from "../geometry/vec.js";

export type Side = "left" | "right";

/**
 * Shared clock and inputs an animation clip may read.
 * `time` keeps advancing across blends so cycles do not freeze.
 */
export interface SampleContext {
  readonly time: number;
  readonly speech: string | null;
  readonly handDirection: Readonly<Record<Side, Vec2 | null>>;
}

/**
 * Skeleton goals and body transform owned by an animation state.
 * Hand and foot values are the curve end in body space.
 */
export interface BodyChannels {
  readonly bodyX: number;
  readonly bodyY: number;
  readonly bodyRotation: number;
  readonly bodyScaleX: number;
  readonly bodyScaleY: number;
  readonly leftHandX: number;
  readonly leftHandY: number;
  readonly rightHandX: number;
  readonly rightHandY: number;
  readonly leftFootX: number;
  readonly leftFootY: number;
  readonly rightFootX: number;
  readonly rightFootY: number;
  /** Extra speech-bubble presence from the body state. 0 is rest. */
  readonly bubbleEmphasis: number;
}

/** Eyes, brows, cheeks, and the base mouth. Speech visemes are applied later. */
export interface FaceChannels {
  readonly eyeOpen: number;
  readonly eyeScaleX: number;
  readonly eyeScaleY: number;
  readonly lookX: number;
  readonly lookY: number;
  readonly squint: number;
  readonly browRaise: number;
  readonly mouthSmile: number;
  readonly mouthOpen: number;
  readonly mouthWidth: number;
  readonly blush: number;
}

export function mixBody(a: BodyChannels, b: BodyChannels, t: number): BodyChannels {
  return {
    bodyX: mix(a.bodyX, b.bodyX, t),
    bodyY: mix(a.bodyY, b.bodyY, t),
    bodyRotation: mix(a.bodyRotation, b.bodyRotation, t),
    bodyScaleX: mix(a.bodyScaleX, b.bodyScaleX, t),
    bodyScaleY: mix(a.bodyScaleY, b.bodyScaleY, t),
    leftHandX: mix(a.leftHandX, b.leftHandX, t),
    leftHandY: mix(a.leftHandY, b.leftHandY, t),
    rightHandX: mix(a.rightHandX, b.rightHandX, t),
    rightHandY: mix(a.rightHandY, b.rightHandY, t),
    leftFootX: mix(a.leftFootX, b.leftFootX, t),
    leftFootY: mix(a.leftFootY, b.leftFootY, t),
    rightFootX: mix(a.rightFootX, b.rightFootX, t),
    rightFootY: mix(a.rightFootY, b.rightFootY, t),
    bubbleEmphasis: mix(a.bubbleEmphasis, b.bubbleEmphasis, t),
  };
}

export function mixFace(a: FaceChannels, b: FaceChannels, t: number): FaceChannels {
  return {
    eyeOpen: mix(a.eyeOpen, b.eyeOpen, t),
    eyeScaleX: mix(a.eyeScaleX, b.eyeScaleX, t),
    eyeScaleY: mix(a.eyeScaleY, b.eyeScaleY, t),
    lookX: mix(a.lookX, b.lookX, t),
    lookY: mix(a.lookY, b.lookY, t),
    squint: mix(a.squint, b.squint, t),
    browRaise: mix(a.browRaise, b.browRaise, t),
    mouthSmile: mix(a.mouthSmile, b.mouthSmile, t),
    mouthOpen: mix(a.mouthOpen, b.mouthOpen, t),
    mouthWidth: mix(a.mouthWidth, b.mouthWidth, t),
    blush: mix(a.blush, b.blush, t),
  };
}
