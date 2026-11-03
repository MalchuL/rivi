import { createPoseBlend, type PoseClip } from "./animation/pose-blend.js";
import type { SampleContext } from "./animation/channels.js";
import { Animation, Emotion, type SemanticPose } from "./animation/semantic.js";
import type { Rig } from "./rig/controls.js";

export interface ClipInfo { readonly id: string; readonly label: string; readonly category?: string; readonly duration?: number }

function register<T extends ClipInfo>(catalog: Map<string, T>, clip: T): void {
  if (!clip.id.trim()) throw new Error("Clip ID must not be empty");
  if (catalog.has(clip.id)) throw new Error(`Clip "${clip.id}" is already registered`);
  catalog.set(clip.id, clip);
}

/** A character's rest pose defines the elements and properties its rig understands. */
export abstract class Character<Frame = unknown> {
  private static readonly animations = new Map<string, Animation>();
  private static readonly emotions = new Map<string, Emotion>();
  static registerAnimation(clip: Animation): void { register(Character.animations, clip); }
  static registerEmotion(clip: Emotion): void { register(Character.emotions, clip); }

  abstract readonly id: string;
  abstract readonly name: string;
  abstract getFrame(): Frame;
  private readonly animations = new Map<string, Animation>();
  private readonly emotions = new Map<string, Emotion>();
  private readonly builtInAnimations: Map<string, Animation>;
  private readonly builtInEmotions: Map<string, Emotion>;
  private readonly listeners = new Set<() => void>();
  private readonly adapters = new WeakMap<Animation | Emotion, PoseClip<SemanticPose>>();
  private readonly animationMachine: ReturnType<typeof createPoseBlend<SemanticPose>>;
  private readonly emotionMachine: ReturnType<typeof createPoseBlend<SemanticPose>>;
  private loopId: string;
  private activeAction: Animation | null = null;
  private actionElapsed = 0;
  private readonly rest: SemanticPose;
  protected time = 0;
  protected speech: string | null = null;

  protected constructor(
    readonly rig: Rig,
    animations: readonly Animation[], emotions: readonly Emotion[],
    initialAnimation: string, initialEmotion: string,
  ) {
    this.rest = rig.rest;
    this.loopId = initialAnimation;
    this.builtInAnimations = new Map(animations.map((clip) => [clip.id, clip]));
    this.builtInEmotions = new Map(emotions.map((clip) => [clip.id, clip]));
    const animation = this.findAnimation(initialAnimation);
    const emotion = this.findEmotion(initialEmotion);
    if (!animation || !emotion) throw new Error("Initial animation or emotion is not registered");
    this.animationMachine = createPoseBlend([this.adapt(animation)], initialAnimation, this.mixPose,
      (id) => { const clip = this.findAnimation(id); return clip && this.adapt(clip); });
    this.emotionMachine = createPoseBlend([this.adapt(emotion)], initialEmotion, this.mixPose,
      (id) => { const clip = this.findEmotion(id); return clip && this.adapt(clip); });
    rig.bind(() => this.emit(), () => { this.getFrame(); });
  }

  registerAnimation(clip: Animation): void { register(this.animations, clip); this.emit(); }
  registerEmotion(clip: Emotion): void { register(this.emotions, clip); this.emit(); }
  getAnimations(): readonly ClipInfo[] { return this.list(this.builtInAnimations, Character.animations, this.animations); }
  getEmotions(): readonly ClipInfo[] { return this.list(this.builtInEmotions, Character.emotions, this.emotions); }
  play(id: string): void {
    const clip = this.findAnimation(id);
    if (!clip) throw new Error(`Unknown clip "${id}"`);
    if (clip.duration !== undefined && (!Number.isFinite(clip.duration) || clip.duration <= 0)) {
      throw new Error(`Invalid duration for clip "${id}"`);
    }
    this.animationMachine.set(id, clip.duration !== undefined);
    this.activeAction = clip.duration === undefined ? null : clip;
    this.actionElapsed = 0;
    if (!this.activeAction) this.loopId = id;
    this.emit();
  }
  express(id: string): void { this.emotionMachine.set(id); this.emit(); }
  getAnimation(): string { return this.animationMachine.getId(); }
  getEmotion(): string { return this.emotionMachine.getId(); }
  say(text: string | null): void { this.speech = text?.trim() ? text : null; this.emit(); }
  getSpeech(): string | null { return this.speech; }
  subscribe(listener: () => void): () => void { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; }
  tick(seconds: number): void {
    if (!Number.isFinite(seconds) || seconds < 0) throw new Error("Tick duration must be finite and non-negative");
    const remaining = this.activeAction ? this.activeAction.duration! - this.actionElapsed : Infinity;
    const first = Math.min(seconds, remaining);
    this.advance(first);
    if (this.activeAction) this.actionElapsed += first;
    if (this.activeAction && this.actionElapsed >= this.activeAction.duration!) {
      this.activeAction = null;
      this.actionElapsed = 0;
      this.animationMachine.set(this.loopId);
      this.advance(seconds - first);
    }
    this.emit();
  }
  private advance(seconds: number): void {
    this.time += seconds;
    this.animationMachine.tick(seconds);
    this.emotionMachine.tick(seconds);
    this.rig.tick(seconds);
    this.onTick(seconds);
  }
  protected getAction(): Animation | null { return this.activeAction; }
  protected getActionTime(): number { return this.actionElapsed; }
  protected onTick(_seconds: number): void {}
  protected context(): SampleContext { return { time: this.time, speech: this.speech, handDirection: { left: null, right: null } }; }
  protected emit(): void { for (const listener of [...this.listeners]) listener(); }
  protected samplePose(): SemanticPose {
    const ctx = this.context();
    const animation = this.animationMachine.sample(ctx);
    const emotion = this.emotionMachine.sample(ctx);
    const action = this.activeAction;
    const actionContext = action ? { ...ctx, time: this.actionElapsed } : ctx;
    const overrides = action?.overrideEmotion ? action.sample(actionContext).resolve(this.rig) : undefined;
    const edge = action?.duration ? Math.min(1, this.actionElapsed / 0.16, (action.duration - this.actionElapsed) / 0.2) : 0;
    const weight = Math.max(0, edge) ** 2 * (3 - 2 * Math.max(0, edge));
    const result: Record<string, Record<string, number>> = {};
    for (const [name, defaults] of Object.entries(this.rest)) {
      const element: Record<string, number> = {};
      for (const [key, value] of Object.entries(defaults)) {
        const facial = this.rig.get(name)!.layer === "face";
        const emotionWeight = facial && overrides?.[name]?.[key] !== undefined ? 1 - weight : 1;
        element[key] = animation[name]![key]! + (emotion[name]![key]! - value) * emotionWeight;
      }
      this.rig.get(name)!.apply(element);
      result[name] = element;
    }
    return result;
  }
  private findAnimation(id: string): Animation | undefined { return this.animations.get(id) ?? Character.animations.get(id) ?? this.builtInAnimations.get(id); }
  private findEmotion(id: string): Emotion | undefined { return this.emotions.get(id) ?? Character.emotions.get(id) ?? this.builtInEmotions.get(id); }
  private list<T extends ClipInfo>(...catalogs: Map<string, T>[]): ClipInfo[] {
    return [...new Map(catalogs.flatMap((catalog) => [...catalog.entries()])).values()].map(({ id, label, category, duration }) => ({ id, label, category, duration }));
  }
  private adapt(clip: Animation | Emotion): PoseClip<SemanticPose> {
    const cached = this.adapters.get(clip);
    if (cached) return cached;
    const adapted: PoseClip<SemanticPose> = {
      id: clip.id, blendDuration: clip.blendDuration,
      restartOnEnter: ("duration" in clip && clip.duration !== undefined) || clip.restartOnEnter,
      sample: (ctx) => {
        const patch = clip.sample(ctx).resolve(this.rig);
        const result: Record<string, Record<string, number>> = {};
        for (const [name, defaults] of Object.entries(this.rest)) {
          const element: Record<string, number> = {};
          for (const [key, value] of Object.entries(defaults)) {
            const next = patch[name]?.[key] ?? value;
            if (!Number.isFinite(next)) throw new Error(`Invalid ${name}.${key} in clip "${clip.id}"`);
            element[key] = next;
          }
          result[name] = element;
        }
        return result;
      },
    };
    this.adapters.set(clip, adapted);
    return adapted;
  }
  private mixPose = (from: SemanticPose, to: SemanticPose, amount: number): SemanticPose => {
    const result: Record<string, Record<string, number>> = {};
    for (const [name, defaults] of Object.entries(this.rest)) {
      const element: Record<string, number> = {};
      for (const key of Object.keys(defaults)) element[key] = from[name]![key]! + (to[name]![key]! - from[name]![key]!) * amount;
      result[name] = element;
    }
    return result;
  };
}
