import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Animation, RIVI_ACTIONS, RIVI_STATES, Rivi, RiviGift, RiviSnow, RiviStorm, RiviUmbrella, RiviView, Pose, type SampleContext } from "../src/index";

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe("Rivi action catalog", () => {
  it("exposes reusable SVG objects with their own animation state", () => {
    expect(renderToStaticMarkup(createElement(RiviUmbrella))).toContain('data-object="umbrella"');
    const closed = renderToStaticMarkup(createElement(RiviGift, { progress: 0 }));
    const open = renderToStaticMarkup(createElement(RiviGift, { progress: 0.7 }));
    expect(closed).not.toEqual(open);
    expect(renderToStaticMarkup(createElement(RiviSnow, { progress: 0.2 }))).toContain('data-object="snow"');
    const rain = renderToStaticMarkup(createElement(RiviStorm, { progress: 0.4 }));
    const thunder = renderToStaticMarkup(createElement(RiviStorm, { progress: 0.4, thunder: true }));
    expect(rain).toContain('data-object="rainstorm"');
    expect(thunder).toContain('data-object="thunderstorm"');
    expect(thunder).toContain("#ffe47c");
  });

  it("exposes the full catalog of distinct motions and every action produces finite poses and visuals", () => {
    const rivi = new Rivi();
    const catalog = rivi.getAnimations();
    expect(RIVI_STATES).toHaveLength(10);
    expect(RIVI_ACTIONS).toHaveLength(79);
    expect(new Set(catalog.map(({ id }) => id)).size).toBe(89);
    expect(catalog.filter((clip) => clip.duration !== undefined)).toHaveLength(79);
    for (const action of RIVI_ACTIONS) {
      rivi.play(action.id);
      for (let step = 0; step < 24; step += 1) {
        rivi.tick(action.duration / 24);
        const frame = rivi.getFrame();
        for (const limb of [frame.leftArm, frame.rightArm, frame.leftLeg, frame.rightLeg]) {
          expect(limb.points.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)), action.id).toBe(true);
        }
        for (const visual of frame.visuals) {
          expect([visual.x, visual.y, visual.scale, visual.opacity, visual.progress].every(Number.isFinite), action.id).toBe(true);
        }
      }
      // Account for floating-point rounding at the endpoint.
      rivi.tick(0.001);
      expect(rivi.getAnimation(), action.id).toBe("shy");
      expect(rivi.getFrame().visuals, action.id).toEqual([]);
    }
  });

  it("gives every action its own sequence of poses and visual effects", () => {
    const signatures = RIVI_ACTIONS.map((action) => JSON.stringify([0.28, 0.43, 0.57, 0.72].map((phase) => {
      const context = { time: action.duration * phase, speech: null, handDirection: { left: null, right: null } };
      return { pose: action.sample(context), visuals: action.visuals(context) };
    })));
    expect(new Set(signatures).size).toBe(79);
  });

  it("returns to the last loop, preserves emotion and handles interruptions, replay and oversized ticks", () => {
    const rivi = new Rivi();
    rivi.play("walk"); rivi.express("sad"); rivi.tick(0.5);
    rivi.play("fart"); rivi.tick(1);
    expect(rivi.getFrame().visuals[0]?.kind).toBe("gas");
    rivi.play("angry-fart"); rivi.tick(1);
    expect(rivi.getFrame().visuals[0]?.kind).toBe("angryGas");
    const before = rivi.getFrame().body;
    rivi.play("angry-fart");
    expect(rivi.getFrame().body).toEqual(before);
    expect(rivi.getFrame().visuals.some((visual) => visual.kind === "angryGas")).toBe(true);
    rivi.tick(10);
    expect(rivi.getAnimation()).toBe("walk");
    expect(rivi.getEmotion()).toBe("sad");
    expect(rivi.getFrame().visuals).toEqual([]);
    rivi.play("fart"); rivi.tick(0.5); rivi.play("idle"); rivi.tick(5);
    expect(rivi.getAnimation()).toBe("idle");
  });

  it("keeps action joints continuous throughout playback and extends only the reaching arm", () => {
    for (const action of RIVI_ACTIONS) {
      const rivi = new Rivi();
      rivi.play(action.id);
      let previous = rivi.getFrame();
      for (let time = 0; time < action.duration; time += 1 / 120) {
        rivi.tick(1 / 120);
        const next = rivi.getFrame();
        for (const limb of ["leftArm", "rightArm", "leftLeg", "rightLeg"] as const) {
          for (let joint = 0; joint < next[limb].points.length; joint += 1) {
            expect(distance(previous[limb].points[joint]!, next[limb].points[joint]!), `${action.id} at ${time.toFixed(3)}: ${limb} joint ${joint}`).toBeLessThan(5);
          }
        }
        previous = next;
      }
    }
    const rivi = new Rivi();
    rivi.play("facepalm"); rivi.tick(0.8);
    const { leftArm, rightArm } = rivi.getFrame();
    const length = (points: typeof leftArm.points) => points.slice(1).reduce((sum, point, index) => sum + distance(points[index]!, point), 0);
    expect(length(rightArm.points)).toBeGreaterThan(65);
    expect(length(leftArm.points)).toBeLessThan(44);
  }, 15000);

  it("uses straight arms for love-struck, stretch, and rage", () => {
    for (const id of ["love-struck", "stretch", "rage"]) {
      const rivi = new Rivi();
      const action = RIVI_ACTIONS.find((clip) => clip.id === id)!;
      rivi.play(id); rivi.tick(action.duration * 0.55);
      const frame = rivi.getFrame();
      for (const arm of [frame.leftArm, frame.rightArm]) {
        const length = arm.points.slice(1).reduce((sum, point, index) => sum + distance(arm.points[index]!, point), 0);
        expect(distance(arm.root, arm.end) / length, id).toBeGreaterThan(0.98);
      }
    }
  });

  it("raises both hands beside the face when scared", () => {
    const rivi = new Rivi();
    const action = RIVI_ACTIONS.find((clip) => clip.id === "scared")!;
    rivi.play(action.id); rivi.tick(action.duration * 0.6);
    const frame = rivi.getFrame();
    expect(frame.leftArm.end.y - frame.body.y).toBeLessThan(40);
    expect(frame.rightArm.end.y - frame.body.y).toBeLessThan(40);
    expect(frame.leftArm.end.x - frame.body.x).toBeGreaterThan(0);
    expect(frame.rightArm.end.x - frame.body.x).toBeLessThan(0);
  });

  it("uses the opposite elbow direction for the requested moving hands", () => {
    const styles: Readonly<Record<string, readonly ("left" | "right")[]>> = {
      cheer: ["left", "right"], salute: ["right"], beckon: ["left"], "thumbs-up": ["left"],
      "knock-screen": ["right"], yawn: ["left"], stumble: ["left", "right"], "middle-finger": ["right"],
      "evil-laugh": ["left", "right"], "drink-coffee": ["left"], idea: ["left"],
      "celebrate-confetti": ["left", "right"], "magic-wand": ["left"], frozen: ["left", "right"],
      snow: ["left", "right"], windy: ["left", "right"], thunderstorm: ["left", "right"], scared: ["left", "right"],
    };
    for (const [id, sides] of Object.entries(styles)) {
      const rivi = new Rivi();
      const action = RIVI_ACTIONS.find((clip) => clip.id === id)!;
      rivi.play(id); rivi.tick(action.duration * 0.55);
      for (const side of sides) expect(rivi.rig.get(`${side}Arm`)!.getValue().bend, `${id} ${side}`).toBeGreaterThan(0.5);
    }
  });

  it("preserves the visible limb pose when an action is interrupted", () => {
    for (const action of RIVI_ACTIONS) {
      for (const phase of [0.2, 0.5, 0.8]) {
        const rivi = new Rivi(); rivi.play(action.id); rivi.tick(action.duration * phase);
        const before = rivi.getFrame(); rivi.play("idle"); const after = rivi.getFrame();
        for (const limb of ["leftArm", "rightArm", "leftLeg", "rightLeg"] as const) {
          for (let index = 0; index < before[limb].points.length; index += 1) {
            expect(distance(before[limb].points[index]!, after[limb].points[index]!), `${action.id} ${phase} ${limb}`).toBeLessThan(0.05);
          }
        }
      }
    }
  });

  it("fades interrupted props without leaving them behind", () => {
    const rivi = new Rivi();
    rivi.play("drink-coffee"); rivi.tick(1);
    const original = rivi.getFrame().visuals.find((item) => item.kind === "coffee")!;
    expect(() => rivi.play("unknown-action")).toThrow(/Unknown clip/);
    expect(rivi.getAnimation()).toBe("drink-coffee");
    expect(rivi.getFrame().visuals.find((item) => item.kind === "coffee")?.opacity).toBeCloseTo(original.opacity);
    rivi.play("idle");
    expect(rivi.getFrame().visuals.find((item) => item.kind === "coffee")?.opacity).toBeCloseTo(original.opacity);
    rivi.tick(0.08);
    expect(rivi.getFrame().visuals.find((item) => item.kind === "coffee")!.opacity).toBeLessThan(original.opacity);
    rivi.tick(0.09);
    expect(rivi.getFrame().visuals).toEqual([]);
  });

  it("coordinates impact effects and prop movement with their acting beats", () => {
    const fart = RIVI_ACTIONS.find((clip) => clip.id === "fart")!;
    const coffee = RIVI_ACTIONS.find((clip) => clip.id === "drink-coffee")!;
    const context = (time: number): SampleContext => ({ time, speech: null, handDirection: { left: null, right: null } });
    expect(fart.visuals(context(fart.duration * 0.25))).toEqual([]);
    expect(fart.visuals(context(fart.duration * 0.5))[0]?.kind).toBe("gas");
    const before = coffee.visuals(context(coffee.duration * 0.3)).find((item) => item.kind === "coffee")!;
    const sip = coffee.visuals(context(coffee.duration * 0.56)).find((item) => item.kind === "coffee")!;
    expect(before.rotation).toBeCloseTo(0);
    expect(sip.rotation).toBeLessThan(-15);
  });

  it("plays the new gestures and weather effects, then cleans up when interrupted", () => {
    const effects = {
      "middle-finger": "middleFinger", "butt-clap": "butt", "knock-screen": "knock",
      raspberry: "tongue", heat: "heat", frozen: "frost", rainy: "rainstorm",
      snow: "snow", windy: "wind", thunderstorm: "thunder",
    } as const;
    for (const [id, kind] of Object.entries(effects)) {
      const rivi = new Rivi();
      const action = RIVI_ACTIONS.find((clip) => clip.id === id)!;
      rivi.play(id);
      rivi.tick(action.duration * 0.5);
      expect(rivi.getFrame().visuals.some((visual) => visual.kind === kind), id).toBe(true);
      rivi.play("idle");
      rivi.tick(0.2);
      expect(rivi.getFrame().visuals, id).toEqual([]);
    }
    expect(["yes", "no", "dont-know", "rage", "evil-laugh"].every((id) =>
      RIVI_ACTIONS.some((action) => action.id === id))).toBe(true);
  });

  it("moves the whole face vertically for yes and horizontally for no", () => {
    for (const [id, axis] of [["yes", "y"], ["no", "x"]] as const) {
      const rivi = new Rivi();
      const action = RIVI_ACTIONS.find((clip) => clip.id === id)!;
      rivi.play(id);
      const values: number[] = [];
      for (let i = 0; i < 80; i += 1) {
        rivi.tick(action.duration / 100);
        values.push(rivi.getFrame().face.offset![axis]);
      }
      expect(Math.min(...values), id).toBeLessThan(-2);
      expect(Math.max(...values), id).toBeGreaterThan(2);
      const before = rivi.getFrame().face.offset;
      rivi.play("idle");
      expect(rivi.getFrame().face.offset).toEqual(before);
    }
  });

  it("shows knock impacts only at the hand's three contact beats", () => {
    const action = RIVI_ACTIONS.find((clip) => clip.id === "knock-screen")!;
    const impactAt = (phase: number) => {
      const rivi = new Rivi();
      rivi.play(action.id); rivi.tick(action.duration * phase);
      const html = renderToStaticMarkup(createElement(RiviView, { character: rivi }));
      return Number(html.match(/data-part="knock-impact" opacity="([^"]+)"/)?.[1]);
    };
    for (const phase of [0.12, 0.25, 0.46, 0.60, 0.76]) expect(impactAt(phase)).toBe(0);
    for (const phase of [0.39, 0.53, 0.67]) expect(impactAt(phase)).toBeGreaterThan(0.99);
  });

  it("turns the face left for the butt clap and returns it afterward", () => {
    const rivi = new Rivi();
    rivi.play("butt-clap"); rivi.tick(2.8 * 0.18);
    expect(rivi.getFrame().face.scale!.x).toBeLessThan(0.9);
    expect(rivi.getFrame().face.opacity).toBeGreaterThan(0);
    rivi.tick(2.8 * 0.09);
    expect(rivi.getFrame().face.opacity).toBeCloseTo(0);
    const html = renderToStaticMarkup(createElement(RiviView, { character: rivi }));
    const buttX = Number(html.match(/data-part="butt-art" transform="translate\(([^ ]+)/)?.[1]);
    expect(buttX).toBeGreaterThan(0);
    rivi.tick(1.4 - 2.8 * 0.27);
    expect(rivi.getFrame().face.offset!.x).toBeLessThan(-50);
    expect(rivi.getFrame().face.opacity).toBeCloseTo(0);
    expect(rivi.getFrame().face.scale!.x).toBeLessThan(0.8);
    expect(rivi.getFrame().face.scale!.y).toBeGreaterThan(1);
    rivi.tick(2.8 * 0.40);
    expect(rivi.getFrame().face.opacity).toBeLessThan(1);
    rivi.tick(2.8 * 0.06);
    expect(rivi.getFrame().face.opacity).toBeGreaterThan(0.2);
    expect(rivi.getFrame().face.opacity).toBeLessThan(0.9);
    rivi.tick(1);
    expect(rivi.getFrame().face.offset!.x).toBeCloseTo(0);
    expect(rivi.getFrame().face.opacity).toBeCloseTo(1);
    expect(rivi.getFrame().face.scale!.x).toBeCloseTo(1);
  });

  it("moves the butt into position before the claps and away during recovery", () => {
    const action = RIVI_ACTIONS.find((clip) => clip.id === "butt-clap")!;
    const positionAt = (phase: number) => {
      const rivi = new Rivi(); rivi.play(action.id); rivi.tick(action.duration * phase);
      const html = renderToStaticMarkup(createElement(RiviView, { character: rivi }));
      const match = html.match(/data-part="butt-art" transform="translate\(([^ ]+) ([^)]+)\)/);
      expect(match).not.toBeNull();
      return Number(match![1]);
    };
    expect(positionAt(0.2)).toBeGreaterThan(20);
    expect(positionAt(0.5)).toBeCloseTo(0);
    expect(positionAt(0.9)).toBeGreaterThan(20);
  });

  it("draws the butt over the body and under both arms", () => {
    const rivi = new Rivi(); rivi.play("butt-clap"); rivi.tick(1.4);
    const html = renderToStaticMarkup(createElement(RiviView, { character: rivi }));
    const butt = html.indexOf('data-effect="butt"');
    expect(butt).toBeGreaterThan(html.indexOf('data-part="torso"'));
    expect(butt).toBeLessThan(html.indexOf('data-part="left-arm"'));
    expect(butt).toBeLessThan(html.indexOf('data-part="right-arm"'));
  });

  it("plants feet for grounded action poses while preserving explicit foot targets", () => {
    const rivi = new Rivi();
    rivi.play("angry"); rivi.tick(0.8);
    const frame = rivi.getFrame();
    expect(frame.leftLeg.end.y).toBeCloseTo(138, 1);
    expect(frame.rightLeg.end.y).toBeCloseTo(138, 1);
    const target = { x: frame.leftLeg.root.x + 8, y: frame.leftLeg.root.y + 20 };
    rivi.rig.foot("left")!.setTarget(target);
    for (let i = 0; i < 30; i += 1) rivi.tick(1 / 60);
    expect(distance(rivi.getFrame().leftLeg.end, target)).toBeLessThan(1.25);
  });

  it("temporarily performs an action's expression and restores the selected emotion", () => {
    const rivi = new Rivi();
    rivi.express("sad"); rivi.tick(1);
    const sad = rivi.getFrame().face.mouthSmile;
    rivi.play("fart"); rivi.tick(1);
    expect(rivi.getFrame().face.mouthSmile).toBeGreaterThan(sad + 0.3);
    rivi.tick(2);
    expect(rivi.getEmotion()).toBe("sad");
    expect(rivi.getFrame().face.mouthSmile).toBeCloseTo(sad, 4);
  });

  it("is time-partition independent and keeps held props attached to the solved hand", () => {
    const frames = [30, 60, 120].map((fps) => {
      const rivi = new Rivi();
      rivi.play("drink-coffee");
      for (let i = 0; i < fps; i += 1) rivi.tick(1 / fps);
      return rivi.getFrame();
    });
    for (const frame of frames.slice(1)) {
      expect(frame.body.y).toBeCloseTo(frames[0]!.body.y, 6);
      expect(distance(frame.leftArm.end, frames[0]!.leftArm.end)).toBeLessThan(0.001);
    }
    expect(frames[0]!.visuals.find((visual) => visual.kind === "coffee")?.anchor).toBe("leftHand");
    const driven = new Rivi();
    driven.play("drink-coffee");
    driven.rig.hand("left")!.setTarget({ x: 100, y: 90 });
    for (let i = 0; i < 30; i += 1) driven.tick(1 / 60);
    const frame = driven.getFrame();
    expect(frame.visuals.find((visual) => visual.kind === "coffee")?.anchor).toBe("leftHand");
    expect(distance(frame.leftArm.root, frame.leftArm.end)).toBeLessThanOrEqual(43);
  });

  it("attaches the book and gift to the holding hand, including while writing", () => {
    for (const [id, kind, offset] of [["read-book", "book", -20], ["open-gift", "gift", -16], ["write-notes", "book", -20]] as const) {
      const rivi = new Rivi(); rivi.play(id); rivi.rig.hand("left")!.setTarget({ x: 105, y: 65 }); rivi.tick(1);
      const frame = rivi.getFrame();
      const prop = frame.visuals.find((visual) => visual.kind === kind)!;
      expect(prop.anchor, id).toBe("leftHand");
      expect(prop.x, id).toBe(offset);
      const html = renderToStaticMarkup(createElement(RiviView, { character: rivi }));
      expect(html).toContain(`data-effect="${kind}" transform="translate(${frame.leftArm.end.x} ${frame.leftArm.end.y})"`);
      if (id === "write-notes") expect(frame.visuals.find((visual) => visual.kind === "pencil")?.anchor).toBe("rightHand");
    }
  });

  it("renders the umbrella above the character and keeps weather independent of body motion", () => {
    for (const [id, kind] of [["umbrella-rain", "rain"], ["rainy", "rainstorm"], ["snow", "snow"], ["windy", "wind"], ["thunderstorm", "thunder"], ["heat", "heat"]] as const) {
      const rivi = new Rivi(); rivi.play(id); rivi.tick(1.2);
      const frame = rivi.getFrame();
      expect(frame.visuals.find((visual) => visual.kind === kind)?.anchor, id).toBe("world");
      const html = renderToStaticMarkup(createElement(RiviView, { character: rivi }));
      expect(html, id).toContain(`data-effect="${kind}" transform=""`);
      if (id === "umbrella-rain") {
        expect(html.indexOf('data-effect="umbrella"')).toBeGreaterThan(html.indexOf('data-part="left-arm"'));
        expect(frame.visuals.find((visual) => visual.kind === "umbrella")?.anchor).toBe("leftHand");
      }
    }
  });

  it("allows applications to register one-shot clips and rejects invalid durations", () => {
    class Custom extends Animation {
      readonly id: string; readonly label = "Custom"; readonly duration: number;
      override readonly restartOnEnter = false;
      constructor(id: string, duration: number) { super(); this.id = id; this.duration = duration; }
      sample(ctx: SampleContext): Pose { const pose = new Pose(); pose.hand("left").set({ y: (-4 - ctx.time) / 42 }); return pose; }
    }
    const rivi = new Rivi();
    rivi.registerAnimation(new Custom("custom-action", 0.5));
    rivi.registerAnimation(new Custom("bad-action", 0));
    expect(() => rivi.play("bad-action")).toThrow(/duration/);
    expect(rivi.getAnimation()).toBe("shy");
    rivi.tick(10);
    rivi.play("custom-action"); rivi.tick(0.4);
    expect(rivi.getFrame().leftArm.end.y).toBeGreaterThan(80);
    rivi.tick(0.1);
    expect(rivi.getAnimation()).toBe("shy");
  });
});
