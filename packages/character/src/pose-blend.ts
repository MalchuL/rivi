import { clamp, easeInOut } from "popmotion";
import { createMachine, interpret, state, transition } from "robot3";
import type { SampleContext } from "./channels.js";

export interface PoseClip<T> {
  readonly id: string;
  readonly blendDuration: number;
  readonly restartOnEnter?: boolean;
  sample(ctx: SampleContext): T;
}

interface PoseMachine {
  readonly machine: { current: string };
  send(event: string): void;
}

/**
 * Any registered clip can transition to any other.
 * robot3 owns the transitions. popmotion eases the mix on the shared clock.
 */
export function createPoseBlend<T>(
  clips: readonly PoseClip<T>[],
  initialId: string,
  mixPose: (from: T, to: T, t: number) => T,
) {
  const byId = new Map(clips.map((clip) => [clip.id, clip]));
  const initial = byId.get(initialId);
  if (!initial) throw new Error(`Unknown clip "${initialId}"`);

  const ordered = [initialId, ...clips.map((clip) => clip.id).filter((id) => id !== initialId)];
  const states: Record<string, ReturnType<typeof state>> = {};
  for (const id of ordered) {
    const transitions = ordered.filter((other) => other !== id).map((other) => transition(other, other));
    states[id] = state(...transitions);
  }

  const machine = createMachine(initialId, states);
  const start = interpret as (value: unknown, onChange: () => void) => PoseMachine;
  const service = start(machine, () => undefined);

  let clock = 0;
  const sampler = (clip: PoseClip<T>, enteredAt: number) => (ctx: SampleContext): T =>
    clip.sample(clip.restartOnEnter ? { ...ctx, time: ctx.time - enteredAt } : ctx);
  let sampleTo = sampler(initial, 0);
  let sampleFrom = sampleTo;
  let toId = initialId;
  let elapsed = 0;
  let duration = initial.blendDuration;
  let blending = false;

  return {
    getId(): string {
      return service.machine.current;
    },
    set(id: string): void {
      if (!byId.has(id)) throw new Error(`Unknown clip "${id}"`);
      if (id === toId) return;
      const previousTo = sampleTo;
      if (blending) {
        const previousFrom = sampleFrom;
        const progress = easeInOut(clamp(0, 1, elapsed / duration));
        sampleFrom = (ctx) => mixPose(previousFrom(ctx), previousTo(ctx), progress);
      } else {
        sampleFrom = (ctx) => previousTo(ctx);
      }
      toId = id;
      sampleTo = sampler(byId.get(id)!, clock);
      service.send(id);
      if (service.machine.current !== id) {
        throw new Error(`State machine did not enter "${id}"`);
      }
      elapsed = 0;
      duration = byId.get(id)?.blendDuration ?? duration;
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
