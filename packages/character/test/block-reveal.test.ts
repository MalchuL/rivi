import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Rivi, RiviBlock, RiviView } from "../src/index";
import { transformPoint } from "../src/rivi/rig/rig";

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

describe("block reveal", () => {
  it("brings the block in, holds it, reveals the censor, and reverses", () => {
    const rivi = new Rivi();
    rivi.play("idle");
    expect(rivi.getFrame().visuals.some((visual) => visual.kind === "block")).toBe(false);
    expect(renderToStaticMarkup(createElement(RiviBlock))).toContain('data-object="block"');
    rivi.play("reveal-block");
    rivi.tick(0.7);
    expect(rivi.getFrame().visuals.find((visual) => visual.kind === "block")?.x).toBe(-110);
    expect(rivi.getFrame().censor.visible).toBe(false);
    rivi.tick(2.3);
    let frame = rivi.getFrame();
    let block = frame.visuals.find((visual) => visual.kind === "block")!;
    expect(block.x).toBeCloseTo(0);
    expect(block.y).toBeCloseTo(102);
    expect(frame.censor.visible).toBe(false);
    for (const [limb, x] of [[frame.leftArm, 50], [frame.rightArm, -50]] as const) {
      expect(distance(limb.end, transformPoint({ x, y: 102 }, frame.body))).toBeLessThan(2);
    }
    rivi.tick(1.9);
    expect(rivi.getFrame().censor.visible).toBe(true);
    rivi.tick(1.6);
    frame = rivi.getFrame();
    block = frame.visuals.find((visual) => visual.kind === "block")!;
    expect(block.y).toBeCloseTo(44);
    expect(frame.censor.visible).toBe(true);
    for (const [limb, x] of [[frame.leftArm, 50], [frame.rightArm, -50]] as const) {
      expect(distance(limb.end, transformPoint({ x, y: 44 }, frame.body))).toBeLessThan(2);
    }
    const markup = renderToStaticMarkup(createElement(RiviView, { character: rivi }));
    expect(markup).toContain('data-part="censor"');
    expect(markup.indexOf('data-part="censor"')).toBeLessThan(markup.indexOf('data-effect="block"'));
    rivi.tick(3.4);
    expect(rivi.getFrame().censor.visible).toBe(false);
    expect(rivi.getFrame().visuals.find((visual) => visual.kind === "block")?.y).toBeCloseTo(102);
    rivi.tick(2);
    expect(rivi.getFrame().visuals.find((visual) => visual.kind === "block")!.x).toBeLessThan(0);
    rivi.tick(1.2);
    expect(rivi.getAnimation()).toBe("idle");
    expect(rivi.getFrame().visuals).toEqual([]);
    expect(rivi.getFrame().censor.visible).toBe(false);
  });

  it("removes the censor immediately when the action is interrupted", () => {
    const rivi = new Rivi();
    rivi.play("reveal-block");
    rivi.tick(7);
    expect(rivi.getFrame().censor.visible).toBe(true);
    rivi.play("idle");
    expect(rivi.getFrame().censor.visible).toBe(false);
  });
});
