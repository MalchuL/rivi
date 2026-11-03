import { useEffect, useState } from "react";
import type { Character } from "../character.js";

interface Clock { users: number; frame: number; last: number }
const clocks = new WeakMap<Character<unknown>, Clock>();

/** Views share one animation clock per character and release it on unmount. */
export function useCharacterFrame<Frame>(character: Character<Frame>): Frame {
  const [frame, setFrame] = useState(() => character.getFrame());
  useEffect(() => {
    setFrame(character.getFrame());
    const unsubscribe = character.subscribe(() => setFrame(character.getFrame()));
    let clock = clocks.get(character);
    if (!clock) {
      clock = { users: 0, frame: 0, last: performance.now() };
      const current = clock;
      const loop = (now: number) => {
        character.tick(Math.max(0, Math.min(0.05, (now - current.last) / 1000)));
        current.last = now;
        if (clocks.get(character) === current) current.frame = requestAnimationFrame(loop);
      };
      clock.frame = requestAnimationFrame(loop);
      clocks.set(character, clock);
    }
    clock.users += 1;
    return () => {
      unsubscribe();
      clock.users -= 1;
      if (clock.users === 0) {
        cancelAnimationFrame(clock.frame);
        clocks.delete(character);
      }
    };
  }, [character]);
  return frame;
}
