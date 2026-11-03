import { clamp, easeInOut, mix } from "popmotion";
import type { Vec2 } from "../geometry/vec.js";
import type { Side } from "../animation/channels.js";
import type { ElementPose, SemanticPose } from "../animation/semantic.js";
import { solveChain } from "../geometry/chain.js";
import type { LimbFrame } from "./frame.js";

/** Describes a named part's neutral values and relative motion units. */
export interface ControlOptions {
  readonly name: string;
  readonly rest: ElementPose;
  readonly units?: Readonly<Record<string, number>>;
  readonly layer?: "face";
}

/** A named animator control; its rig owns the neutral values and motion units. */
export class Control {
  readonly name: string;
  readonly rest: ElementPose;
  readonly units: Readonly<Record<string, number>>;
  readonly layer: "face" | undefined;
  private overrideValues: Record<string, number> = {};
  private sampled: ElementPose;
  private notify: () => void = () => {};
  private refresh: () => void = () => {};
  private owner: Rig | undefined;
  constructor(options: ControlOptions) {
    if (!options.name.trim()) throw new Error("Control name must not be empty");
    this.name = options.name;
    this.rest = { ...options.rest };
    this.units = { ...options.units };
    this.layer = options.layer;
    this.sampled = this.rest;
    for (const value of Object.values(this.rest)) if (!Number.isFinite(value)) throw new Error(`Invalid rest value for "${this.name}"`);
    for (const value of Object.values(this.units)) if (!Number.isFinite(value) || value <= 0) throw new Error(`Invalid motion unit for "${this.name}"`);
  }
  /** Override selected properties using relative control units. */
  set(values: ElementPose): void {
    for (const [key, value] of Object.entries(values)) {
      if (!(key in this.rest) || !Number.isFinite(value)) throw new Error(`Invalid ${this.name}.${key}`);
    }
    for (const [key, value] of Object.entries(values)) this.overrideValues[key] = value * (this.units[key] ?? 1);
    this.notify();
  }
  /** Release live overrides and return the control to animation. */
  clear(): void { this.overrideValues = {}; this.notify(); }
  /** Return the current values in local character units. */
  getValue(): ElementPose { this.refresh(); return { ...this.sampled }; }
  /** @internal */ bind(notify: () => void, refresh: () => void): void { this.notify = notify; this.refresh = refresh; }
  protected changed(): void { this.notify(); }
  protected update(): void { this.refresh(); }
  /** @internal */ claim(rig: Rig): void {
    if (this.owner && this.owner !== rig) throw new Error(`Control "${this.name}" already belongs to a rig`);
    this.owner = rig;
  }
  /** @internal */ apply(values: Record<string, number>): void { Object.assign(values, this.overrideValues); this.sampled = { ...values }; }
}
export class BodyControl extends Control {}
class FacialControl extends Control {
  constructor(options: ControlOptions) { super({ ...options, layer: "face" }); }
}
export class FaceControl extends FacialControl {}
export class EyeControl extends FacialControl {}
export class BrowControl extends FacialControl {}
export class MouthControl extends FacialControl {}
export class ScalarControl extends Control {}

export interface LimbSolveOptions {
  readonly root: Vec2;
  readonly target: Vec2;
  readonly lengths: readonly number[];
  readonly bend: Vec2;
  /** When supplied, keep the bend on this side of the moving target. */
  readonly bendSign?: 1 | -1;
  readonly directionReach?: number;
  /** Optional character-space lower limit for the resolved target. */
  readonly maxTargetY?: number;
}

/** An IK effector. Targets and poles use character-space coordinates. */
export class LimbControl extends Control {
  explicit: Vec2 | null = null;
  direction: Vec2 | null = null;
  pole: Vec2 | null = null;
  held: Vec2 | null = null;
  readonly ease = { value: 0, from: 0, to: 0, elapsed: 0.28, duration: 0.28 };
  private solved: Vec2 | null = null;
  /** @internal */ setSolved(value: Vec2): void { this.solved = { ...value }; }
  getPosition(): Vec2 | null { this.update(); return this.solved && { ...this.solved }; }
  setTarget(target: Vec2 | null): void { this.explicit = this.copy(target); this.changed(); }
  setPole(target: Vec2 | null): void { this.pole = this.copy(target); this.changed(); }
  setDirection(direction: Vec2 | null): void { this.direction = this.copy(direction); this.changed(); }
  /** Resolve live targets and solve a pinned chain in character space. */
  solve(options: LimbSolveOptions): LimbFrame {
    const { root, target, lengths } = options;
    if (![root.x, root.y, target.x, target.y, options.bend.x, options.bend.y].every(Number.isFinite)
      || lengths.length < 2 || lengths.some((length) => !Number.isFinite(length) || length <= 0)
      || (options.directionReach !== undefined && (!Number.isFinite(options.directionReach) || options.directionReach < 0))
      || (options.maxTargetY !== undefined && !Number.isFinite(options.maxTargetY))) {
      throw new Error("Invalid limb solve geometry");
    }
    const direction = this.direction;
    const magnitude = direction ? Math.hypot(direction.x, direction.y) : 0;
    const reach = options.directionReach ?? lengths.reduce((sum, length) => sum + length, 0) * 0.74;
    const active = this.explicit ?? (direction ? { x: root.x + (magnitude > 1e-6 ? direction.x / magnitude : 1) * reach,
      y: root.y + (magnitude > 1e-6 ? direction.y / magnitude : 0) * reach } : null);
    if (active) this.held = active;
    const controlTarget = active ?? this.held;
    const weight = this.ease.value;
    if (weight <= 0) this.held = null;
    const blended = controlTarget && weight > 0 ? { x: mix(target.x, controlTarget.x, weight), y: mix(target.y, controlTarget.y, weight) } : target;
    const goal = options.maxTargetY === undefined ? blended : { ...blended, y: Math.min(blended.y, options.maxTargetY) };
    let bend = this.pole ?? options.bend;
    if (!this.pole && options.bendSign) {
      const dx = goal.x - root.x; const dy = goal.y - root.y;
      if (Math.hypot(dx, dy) > 1e-4) bend = { x: root.x - options.bendSign * dy, y: root.y + options.bendSign * dx };
    }
    const points = solveChain({ root, target: goal, lengths, bend });
    const frame = { root: points[0]!, end: points[points.length - 1]!, points };
    this.setSolved(frame.end);
    return frame;
  }
  /** @internal */ tick(seconds: number): void {
    const goal = this.explicit || this.direction ? 1 : 0;
    const ease = this.ease;
    if (goal !== ease.to) { ease.from = ease.value; ease.to = goal; ease.elapsed = 0; }
    ease.elapsed = Math.min(ease.duration, ease.elapsed + seconds);
    ease.value = mix(ease.from, ease.to, easeInOut(clamp(0, 1, ease.elapsed / ease.duration)));
  }
  private copy(value: Vec2 | null): Vec2 | null {
    if (!value) return null;
    if (!Number.isFinite(value.x) || !Number.isFinite(value.y)) throw new Error("Control target must be finite");
    return { x: value.x, y: value.y };
  }
}
export class HandControl extends LimbControl {}
export class FootControl extends LimbControl {}

/** Owns a character's controls; unsupported names are absent. */
export class Rig {
  private readonly controls = new Map<string, Control>();
  private bound = false;
  constructor(controls: readonly Control[] = []) { for (const control of controls) this.add(control); }
  add(control: Control): this {
    if (this.bound) throw new Error("Cannot add controls after a rig is attached to a character");
    if (this.controls.has(control.name)) throw new Error(`Control "${control.name}" already exists`);
    control.claim(this);
    this.controls.set(control.name, control);
    return this;
  }
  get(name: string): Control | undefined { return this.controls.get(name); }
  limb(name: string): LimbControl | undefined { const control = this.get(name); return control instanceof LimbControl ? control : undefined; }
  hand(side: Side): HandControl | undefined { const control = this.get(`${side}Hand`); return control instanceof HandControl ? control : undefined; }
  foot(side: Side): FootControl | undefined { const control = this.get(`${side}Foot`); return control instanceof FootControl ? control : undefined; }
  eye(side: Side): EyeControl | undefined { const control = this.get(`${side}Eye`); return control instanceof EyeControl ? control : undefined; }
  brow(side: Side): BrowControl | undefined { const control = this.get(`${side}Brow`); return control instanceof BrowControl ? control : undefined; }
  get body(): BodyControl | undefined { const control = this.get("body"); return control instanceof BodyControl ? control : undefined; }
  get face(): FaceControl | undefined { const control = this.get("face"); return control instanceof FaceControl ? control : undefined; }
  get mouth(): MouthControl | undefined { const control = this.get("mouth"); return control instanceof MouthControl ? control : undefined; }
  get rest(): SemanticPose { return Object.fromEntries([...this.controls].map(([name, control]) => [name, control.rest])); }
  /** @internal */ bind(notify: () => void, refresh: () => void): void {
    if (this.bound) throw new Error("Rig is already attached to a character");
    this.bound = true;
    for (const control of this.controls.values()) control.bind(notify, refresh);
  }
  /** @internal */ tick(seconds: number): void { for (const control of this.controls.values()) if (control instanceof LimbControl) control.tick(seconds); }
}

/** Convert a character's existing neutral definition into composable controls. */
export function createRig(rest: SemanticPose, bodySize: Vec2, armLength: number, legLength: number): Rig {
  const rig = new Rig();
  for (const [name, value] of Object.entries(rest)) {
    const options: ControlOptions = { name, rest: value, ...(name === "cheeks" ? { layer: "face" as const } : {}),
      units: name.endsWith("Hand") ? { x: armLength, y: armLength }
        : name.endsWith("Foot") ? { x: legLength, y: legLength }
        : name === "body" || name === "face" ? { x: bodySize.x, y: bodySize.y } : {} };
    const control = name.endsWith("Hand") ? new HandControl(options)
      : name.endsWith("Foot") ? new FootControl(options)
      : name === "body" ? new BodyControl(options) : name === "face" ? new FaceControl(options)
      : name.endsWith("Eye") ? new EyeControl(options) : name.endsWith("Brow") ? new BrowControl(options)
      : name === "mouth" ? new MouthControl(options) : new ScalarControl(options);
    rig.add(control);
  }
  return rig;
}
