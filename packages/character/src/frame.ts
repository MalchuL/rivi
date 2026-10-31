import type { Vec2 } from "./vec";

/** One limb, drawn as a single curve through `points`. */
export interface LimbFrame {
  readonly root: Vec2;
  readonly end: Vec2;
  readonly points: readonly Vec2[];
}

export interface FaceFrame {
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

export interface BubbleFrame {
  readonly x: number;
  readonly y: number;
  readonly rotation: number;
  readonly width: number;
  readonly height: number;
  readonly radius: number;
  readonly lines: readonly string[];
  readonly fontSize: number;
  readonly textOpacity: number;
}

export interface CharacterFrame {
  readonly state: string;
  readonly emotion: string;
  readonly speech: string | null;
  readonly body: {
    readonly x: number;
    readonly y: number;
    readonly rotation: number;
    readonly scaleX: number;
    readonly scaleY: number;
  };
  readonly leftArm: LimbFrame;
  readonly rightArm: LimbFrame;
  readonly leftLeg: LimbFrame;
  readonly rightLeg: LimbFrame;
  readonly face: FaceFrame;
  readonly bubble: BubbleFrame;
}
