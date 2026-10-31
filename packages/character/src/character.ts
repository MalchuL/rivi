import type { CharacterFrame } from "./frame.js";
import type { Vec2 } from "./vec.js";

export type { Vec2 } from "./vec.js";

/**
 * A code-driven character.
 * Call `tick` from a frame loop, then read `getFrame` for the pose to draw.
 * Setters notify subscribers immediately so a view can stay in sync.
 */
export interface Character {
  readonly id: string;
  readonly name: string;
  getState(): string;
  getEmotion(): string;
  setState(id: string): void;
  setEmotion(id: string): void;
  say(text: string | null): void;
  getSpeech(): string | null;
  setHandDirection(side: "left" | "right", direction: Vec2 | null): void;
  setHandTarget(side: "left" | "right", target: Vec2 | null): void;
  /** World pole the elbow bends toward. Null restores the default outward bend. */
  setElbowTarget(side: "left" | "right", target: Vec2 | null): void;
  setFootTarget(side: "left" | "right", target: Vec2 | null): void;
  /** World pole the knee bends toward. Null restores the default outward bend. */
  setKneeTarget(side: "left" | "right", target: Vec2 | null): void;
  /** Character-space shift from the table's rest center. `(0, 0)` is the rest pose. */
  setTableOffset(offset: Vec2): void;
  /** Extra table rotation in radians. `0` keeps the current orientation. */
  setTableRotation(radians: number): void;
  /** Censor mosaic. Hidden until this is set true. */
  setCensorVisible(visible: boolean): void;
  /** Censor anchor in character space. Defaults between the legs, on the table. */
  setCensorAttach(point: Vec2): void;
  tick(dtSeconds: number): void;
  getFrame(): CharacterFrame;
  subscribe(listener: () => void): () => void;
}
