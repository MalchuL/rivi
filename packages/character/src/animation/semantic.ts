import { easeInOut, interpolate } from "popmotion";
import type { SampleContext, Side } from "./channels.js";
import type { Rig } from "../rig/controls.js";

/** @internal */
export type ElementPose = Readonly<Record<string, number>>;
/** @internal */
export type SemanticPose = Readonly<Record<string, ElementPose>>;

export interface PositionProperties { x: number; y: number }
export interface BodyProperties extends PositionProperties { rotation: number; scaleX: number; scaleY: number }
export interface FaceProperties extends PositionProperties { scaleX: number; scaleY: number; opacity: number }
export interface EyeProperties { open: number; scaleX: number; scaleY: number; lookX: number; lookY: number; squint: number }
export interface BrowProperties { raise: number }
export interface MouthProperties { smile: number; open: number; width: number }

/** An animation's contribution to one named control. */
export class PoseControl<Properties extends object = Record<string, number>> {
  constructor(private readonly pose: Pose, readonly name: string) {}
  /** Set properties in relative control units; dimensionless properties are unchanged. */
  set(values: Partial<Properties>): this { this.pose.write(this.name, values, true); return this; }
  move(x: number, y: number): this { this.pose.write(this.name, { x, y }, true); return this; }
}

/** An isolated, partial pose; controls absent from a character's rig are ignored. */
export class Pose {
  private readonly values: Record<string, Record<string, number>> = {};
  private readonly relative: Record<string, Record<string, boolean>> = {};
  control(name: string): PoseControl { return new PoseControl(this, name); }
  hand(side: Side): PoseControl<PositionProperties> { return new PoseControl(this, `${side}Hand`); }
  foot(side: Side): PoseControl<PositionProperties> { return new PoseControl(this, `${side}Foot`); }
  eye(side: Side): PoseControl<EyeProperties> { return new PoseControl(this, `${side}Eye`); }
  brow(side: Side): PoseControl<BrowProperties> { return new PoseControl(this, `${side}Brow`); }
  get body(): PoseControl<BodyProperties> { return new PoseControl(this, "body"); }
  get face(): PoseControl<FaceProperties> { return new PoseControl(this, "face"); }
  get mouth(): PoseControl<MouthProperties> { return new PoseControl(this, "mouth"); }
  /** @internal */ write(name: string, values: object, relative: boolean): void {
    const target = this.values[name] ??= {};
    const units = this.relative[name] ??= {};
    for (const [key, value] of Object.entries(values)) {
      if (typeof value !== "number") throw new Error(`Invalid ${name}.${key} in pose`);
      target[key] = value; units[key] = relative;
    }
  }
  /** @internal */ resolve(rig: Rig): SemanticPose {
    const result: Record<string, Record<string, number>> = {};
    for (const [name, values] of Object.entries(this.values)) {
      const control = rig.get(name);
      if (!control) continue;
      const target: Record<string, number> = {};
      for (const [key, value] of Object.entries(values)) {
        if (!(key in control.rest)) continue;
        if (!Number.isFinite(value)) throw new Error(`Invalid ${name}.${key} in pose`);
        target[key] = value * (this.relative[name]?.[key] ? control.units[key] ?? 1 : 1);
      }
      result[name] = target;
    }
    return result;
  }
}

/** @internal Adapt legacy character-specific channels in their local coordinate system. */
export function localPose(values: SemanticPose): Pose {
  const pose = new Pose();
  for (const [name, properties] of Object.entries(values)) pose.write(name, properties, false);
  return pose;
}

export interface Keyframe { readonly time: number; readonly value: number; readonly ease?: (value: number) => number }
/** A reusable, elapsed-seconds track with explicit easing and optional looping. */
export class KeyframeTrack {
  private readonly sampleValue: (time: number) => number;
  private readonly end: number;
  constructor(readonly keys: readonly Keyframe[], readonly loop = false) {
    if (keys.length < 2 || keys.some((key, i) => !Number.isFinite(key.time) || !Number.isFinite(key.value) || key.time < 0 || (i > 0 && key.time <= keys[i - 1]!.time))) {
      throw new Error("Keyframes require at least two finite values with increasing non-negative times");
    }
    this.end = keys[keys.length - 1]!.time;
    this.sampleValue = interpolate(keys.map((key) => key.time), keys.map((key) => key.value), { ease: keys.slice(0, -1).map((key) => key.ease ?? easeInOut) });
  }
  sample(time: number): number {
    if (!Number.isFinite(time)) throw new Error("Track time must be finite");
    return this.sampleValue(this.loop ? ((time % this.end) + this.end) % this.end : time);
  }
}

/** A clip changes only the named controls it writes into a pose. */
export abstract class Animation {
  abstract readonly id: string;
  abstract readonly label: string;
  readonly blendDuration: number = 0.35;
  readonly restartOnEnter: boolean = true;
  readonly duration?: number;
  readonly category?: string;
  readonly overrideEmotion: boolean = false;
  abstract sample(context: SampleContext): Pose;
}
export abstract class Emotion {
  abstract readonly id: string;
  abstract readonly label: string;
  readonly blendDuration: number = 0.25;
  readonly restartOnEnter: boolean = false;
  abstract sample(context: SampleContext): Pose;
}
