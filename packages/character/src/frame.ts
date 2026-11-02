import type { RiviVisual } from "./rivi/actions.js";
import type { Vec2 } from "./vec.js";

/** One limb, drawn as a single curve through `points`. */
export interface LimbFrame {
  readonly root: Vec2;
  readonly end: Vec2;
  readonly points: readonly Vec2[];
}

export interface EyeFrame {
  readonly open: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly lookX: number;
  readonly lookY: number;
  readonly squint: number;
}

export interface FaceFrame {
  /** Face translation in body-local coordinates. */
  readonly offset?: Vec2;
  readonly scale?: Vec2;
  readonly opacity?: number;
  readonly leftEye?: EyeFrame;
  readonly rightEye?: EyeFrame;
  readonly leftBrow?: number;
  readonly rightBrow?: number;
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

/** Belly plate shift from its rest center, in character space. */
export interface TableFrame {
  readonly offset: Vec2;
  /** Extra rotation in radians. Zero keeps the current orientation. */
  readonly rotation: number;
}

/** Pixel mosaic. `attach` is the grid center in character space. */
export interface CensorFrame {
  readonly visible: boolean;
  readonly attach: Vec2;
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
  readonly visuals: readonly RiviVisual[];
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
  readonly table: TableFrame;
  readonly censor: CensorFrame;
  readonly leftArm: LimbFrame;
  readonly rightArm: LimbFrame;
  readonly leftLeg: LimbFrame;
  readonly rightLeg: LimbFrame;
  readonly face: FaceFrame;
  readonly bubble: BubbleFrame;
}
