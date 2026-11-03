import { clamp, easeInOut } from "popmotion";
import type { SampleContext } from "./channels.js";

export interface PoseClip<T> {
  readonly id: string;
  readonly blendDuration: number;
  readonly restartOnEnter?: boolean;
  sample(ctx: SampleContext): T;
}

export function createPoseBlend<T>(
  clips: readonly PoseClip<T>[],
  initialId: string,
  mixPose: (from: T, to: T, t: number) => T,
  resolve?: (id: string) => PoseClip<T> | undefined,
) {
  const byId = new Map(clips.map((clip) => [clip.id, clip]));
  const initial = byId.get(initialId);
  if (!initial) throw new Error(`Unknown clip "${initialId}"`);

  let clock = 0;
  const sampler = (clip: PoseClip<T>, enteredAt: number) => (ctx: SampleContext): T =>
    clip.sample(clip.restartOnEnter ? { ...ctx, time: ctx.time - enteredAt } : ctx);
  let sampleTo = sampler(initial, 0);
  let sampleFrom = sampleTo;
  let toId = initialId;
  let currentClip = initial;
  let elapsed = 0;
  let duration = initial.blendDuration;
  let blending = false;

  return {
    getId(): string {
      return toId;
    },
    set(id: string, restart = false): void {
      const next = resolve ? resolve(id) : byId.get(id);
      if (!next) throw new Error(`Unknown clip "${id}"`);
      if (!restart && id === toId && next === currentClip) return;
      const previousTo = sampleTo;
      if (blending) {
        const previousFrom = sampleFrom;
        const progress = easeInOut(clamp(0, 1, elapsed / duration));
        sampleFrom = (ctx) => mixPose(previousFrom(ctx), previousTo(ctx), progress);
      } else {
        sampleFrom = (ctx) => previousTo(ctx);
      }
      toId = id;
      currentClip = next;
      sampleTo = sampler(next, clock);
      elapsed = 0;
      duration = next.blendDuration;
      blending = duration > 0;
    },
    tick(dt: number): void {
      clock += dt;
      if (!blending) return;
      elapsed += dt;
      if (elapsed >= duration) {
        elapsed = duration;
        blending = false;
        sampleFrom = sampleTo;
      }
    },
    sample(ctx: SampleContext): T {
      const to = sampleTo(ctx);
      if (!blending) return to;
      const from = sampleFrom(ctx);
      const progress = duration <= 0 ? 1 : easeInOut(clamp(0, 1, elapsed / duration));
      return mixPose(from, to, progress);
    },
  };
}
