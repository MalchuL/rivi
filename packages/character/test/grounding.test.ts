import { describe, expect, it } from "vitest";
import { Rivi, RIVI_ACTIONS, RIVI_STATES } from "../src/index";

const GROUND = 138;

describe("grounded performances", () => {
  it("keeps hands above the floor throughout built-in animations and live targets", () => {
    for (const clip of [...RIVI_STATES, ...RIVI_ACTIONS]) {
      const rivi = new Rivi();
      rivi.play(clip.id);
      const duration = "duration" in clip ? clip.duration : 5;
      for (let time = 0; time < duration; time += 1 / 60) {
        rivi.tick(1 / 60);
        const { leftArm, rightArm } = rivi.getFrame();
        for (const arm of [leftArm, rightArm]) {
          expect(arm.end.y, `${clip.id} at ${time.toFixed(2)}`).toBeLessThanOrEqual(GROUND - 6 + 0.1);
        }
      }
    }
    const rivi = new Rivi();
    rivi.rig.hand("left")!.setTarget({ x: 80, y: 200 });
    rivi.tick(1);
    expect(rivi.getFrame().leftArm.end.y).toBeLessThanOrEqual(GROUND - 6 + 0.1);
  });

  it("keeps ordinary loops and grounded actions on the floor", () => {
    for (const id of ["idle", "talk", "wave", "think", "listen", "shy", "angry", "fart", "drink-coffee", "read-book", "phone-call"]) {
      const rivi = new Rivi(); rivi.play(id);
      for (let frame = 0; frame < 90; frame += 1) {
        rivi.tick(1 / 60);
        if (frame < 24) continue;
        const pose = rivi.getFrame();
        const action = RIVI_ACTIONS.find((clip) => clip.id === id);
        if (action && frame / 60 > action.duration - 0.35) break;
        expect(Math.abs(pose.leftLeg.end.y - GROUND), `${id} left frame ${frame}`).toBeLessThan(0.7);
        expect(Math.abs(pose.rightLeg.end.y - GROUND), `${id} right frame ${frame}`).toBeLessThan(0.7);
      }
    }
  });

  it("keeps a supporting foot while walking and jiggling to music", () => {
    for (const id of ["walk", "dance", "listen-music"]) {
      const rivi = new Rivi(); rivi.play(id); let highestStep = 0;
      for (let frame = 0; frame < 150; frame += 1) {
        rivi.tick(1 / 60);
        if (frame < 24) continue;
        const pose = rivi.getFrame();
        const lowest = Math.max(pose.leftLeg.end.y, pose.rightLeg.end.y);
        expect(Math.abs(lowest - GROUND), `${id} frame ${frame}`).toBeLessThan(1);
        highestStep = Math.max(highestStep, GROUND - Math.min(pose.leftLeg.end.y, pose.rightLeg.end.y));
      }
      expect(highestStep, id).toBeGreaterThan(2);
    }
  });

  it("prepares, jumps, and lands for celebrations", () => {
    for (const id of ["happy", "cheer", "celebrate-confetti"]) {
      const rivi = new Rivi(); rivi.play(id); let jump = 0; let contactBefore = false; let contactAfter = false; let leftGround = false;
      for (let frame = 0; frame < 170; frame += 1) {
        rivi.tick(1 / 60);
        const pose = rivi.getFrame();
        const lift = GROUND - Math.max(pose.leftLeg.end.y, pose.rightLeg.end.y);
        if (Math.abs(lift) < 0.7 && !leftGround) contactBefore = true;
        if (lift > 4) leftGround = true;
        if (Math.abs(lift) < 0.7 && leftGround) contactAfter = true;
        jump = Math.max(jump, lift);
      }
      expect(contactBefore, `${id} preparation`).toBe(true);
      expect(jump, `${id} jump`).toBeGreaterThan(6);
      expect(contactAfter, `${id} landing`).toBe(true);
    }
  });
});
