import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RIVI_ACTIONS, Rivi, RiviView } from "../src/index";
import { transformPoint } from "../src/rivi/rig/rig";

const sample = (id: string, progress: number) => {
  const action = RIVI_ACTIONS.find((item) => item.id === id)!;
  return { action, context: { time: action.duration * progress, speech: null, handDirection: { left: null, right: null } } };
};

describe("new reactions", () => {
  it("moves the whole face and eyes for side-eye", () => {
    const rivi = new Rivi();
    rivi.play("side-eye");
    rivi.tick(2.1);
    const face = rivi.getFrame().face;
    expect(face.offset!.x).toBeGreaterThan(0);
    expect(face.leftEye!.lookX).toBeGreaterThan(0);
    expect(face.rightEye!.lookX).toBeGreaterThan(0);
  });

  it("attaches offered objects to a hand and leaves the fire in the scene", () => {
    for (const [id, kind] of [["here-you-go", "parcel"], ["mic-drop", "microphone"], ["tiny-violin", "violin"], ["popcorn-spectator", "popcorn"]] as const) {
      const { action, context } = sample(id, .5);
      expect(action.visuals(context).find((visual) => visual.kind === kind)?.anchor).toMatch(/Hand$/);
    }
    const { action, context } = sample("this-is-fine", .5);
    expect(action.visuals(context).find((visual) => visual.kind === "fire")?.anchor).toBe("world");
    expect(action.visuals(context).find((visual) => visual.kind === "coffee")?.anchor).toBe("leftHand");
  });

  it("positions both hands for the violin and brings the coffee to the mouth", () => {
    const violin = new Rivi();
    violin.play("tiny-violin");
    violin.tick(2.1);
    const frame = violin.getFrame();
    const bow = frame.visuals.find((visual) => visual.kind === "bow");
    expect(bow?.anchor).toBe("rightHand");
    expect(Math.hypot(frame.leftArm.end.x - frame.rightArm.end.x, frame.leftArm.end.y - frame.rightArm.end.y)).toBeLessThan(35);

    const coffee = new Rivi();
    coffee.play("coffee-disaster");
    coffee.tick(2.75);
    const sip = coffee.getFrame();
    const mouth = transformPoint({ x: 0, y: 37 }, sip.body);
    expect(Math.hypot(sip.rightArm.end.x - mouth.x, sip.rightArm.end.y - 18 - mouth.y)).toBeLessThan(22);
  });

  it("introduces the found parcel and umbrella during their stories", () => {
    const found = sample("lost-and-found", .25);
    expect(found.action.visuals(found.context).some((visual) => visual.kind === "parcel")).toBe(false);
    const foundLater = sample("lost-and-found", .7);
    expect(foundLater.action.visuals(foundLater.context).some((visual) => visual.kind === "parcel")).toBe(true);
    const sunny = sample("weather-forecast", .2);
    expect(sunny.action.visuals(sunny.context).some((visual) => visual.kind === "umbrella")).toBe(false);
    const rain = sample("weather-forecast", .6);
    expect(rain.action.visuals(rain.context).some((visual) => visual.kind === "umbrella")).toBe(true);
  });

  it("takes Rivi offstage and brings it back in hold on", () => {
    const rivi = new Rivi();
    rivi.play("hold-on");
    rivi.tick(3.5);
    expect(rivi.getFrame().body.x).toBeLessThan(-300);
    rivi.tick(3.1);
    expect(rivi.getFrame().body.x).toBeCloseTo(0, 0);
  });

  it("renders effects and clears them when interrupted", () => {
    for (const [id, object] of [["this-is-fine", "fire"], ["loading-brain", "spinner"], ["here-you-go", "parcel"]] as const) {
      const rivi = new Rivi();
      rivi.play(id);
      rivi.tick(2);
      expect(renderToStaticMarkup(createElement(RiviView, { character: rivi }))).toContain(`data-object="${object}"`);
      rivi.play("idle");
      rivi.tick(.2);
      expect(rivi.getFrame().visuals).toEqual([]);
    }
  });
});
