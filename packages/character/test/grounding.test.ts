import { describe, expect, it } from "vitest";
import { Rivi, RIVI_ACTIONS } from "../src/index";

const GROUND = 138;

describe("grounded performances", () => {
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
