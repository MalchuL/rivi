# rivi

A TypeScript library for code-driven SVG characters. `Rivi` and `Pip` have different rigs and React views, but share the same character, animation, and emotion APIs.

## Use a character

```tsx
import { Rivi, RiviView } from "rivi";

const rivi = new Rivi();
rivi.play("wave");
rivi.express("happy");
rivi.say("Hello!");

<RiviView character={rivi} />;
```

The view subscribes and drives the character's clock; multiple mounted views of the same character share one clock. Outside React, call `character.tick(seconds)` and render `character.getFrame()` yourself. Do not drive `tick` separately while a view is mounted. `subscribe` returns an unsubscribe function.

## Register animations and emotions

Subclass `Animation` or `Emotion` and return only the elements you want to change:

```ts
import { Animation, Character, Emotion, Pip, Rivi, type SampleContext, type SemanticPose } from "rivi";

class Greeting extends Animation {
  readonly id = "greeting";
  readonly label = "Greeting";
  sample({ time }: SampleContext): SemanticPose {
    return {
      leftHand: { y: -10 - Math.sin(time * 5) * 6 },
      tail: { angle: Math.sin(time * 5) * 20 },
    };
  }
}
class Cheerful extends Emotion {
  readonly id = "cheerful";
  readonly label = "Cheerful";
  sample(): SemanticPose { return { mouth: { smile: 0.9 }, leftEye: { open: 0.7 } }; }
}

// Shared clips are available to existing and future characters.
Character.registerAnimation(new Greeting());
Character.registerEmotion(new Cheerful());
const rivi = new Rivi();
const pip = new Pip();
rivi.play("greeting");
pip.play("greeting"); // Pip wags its tail; Rivi ignores the unsupported tail.
rivi.express("cheerful");
```

`character.registerAnimation(clip)` and `registerEmotion(clip)` register on one instance. Instance clips override shared clips with the same ID; shared clips override character built-ins. Duplicate IDs within one catalog and unknown IDs throw. `getAnimations()` and `getEmotions()` list the currently available IDs and labels. To switch to a newly registered override of the current clip, call `play` or `express` again.

Both clip kinds define `id`, `label`, and `sample(context)`. Override `blendDuration` in seconds to tune transitions; `Animation.restartOnEnter` defaults to true and `Emotion.restartOnEnter` to false. Changes during an unfinished blend start from the current pose. Animations and emotions are independent layers: their numeric deviations from the rest pose are added when both affect the same property.

## Semantic elements

A character's rig defines its supported elements and numeric properties. The rig ignores missing elements and properties; omitted properties use that character's rest values. This lets an animation address `tail` or `extraHand` without requiring every character to have them. Values must be finite.

Rivi and Pip both support:

- `body`: `x`, `y`, `rotation` (radians), `scaleX`, `scaleY`.
- `leftHand`, `rightHand`: `x`, `y` offsets from the character's resting hand position in local coordinates. Positive x is screen right; positive y is down.
- `leftEye`, `rightEye`: `open` (0 closed, 1 open); Rivi also supports `scaleX`, `scaleY`, `lookX`, `lookY`, and `squint`.
- `leftBrow`, `rightBrow`: `raise`; `mouth`: `smile`, `open`, `width`.

Rivi additionally supports `leftFoot` and `rightFoot` offsets, `cheeks.blush`, and `bubble.emphasis`. Pip supports `tail.angle` in degrees. `left` and `right` describe the character's sides, not the viewer's.

## Create another character

Extend `Character<YourFrame>`. Pass a rest-pose map, built-in animation and emotion instances, and their initial IDs to `super`. Implement `getFrame()` by calling protected `samplePose()` and mapping supported semantic values into your rig. Implement the view for that frame; `useCharacterFrame(character)` shares the clock and manages subscriptions. See `src/pip/` for a complete example. `onTick` and `context` can be overridden when a rig needs extra per-frame behavior or input.

## Rivi-specific controls and migration

Use `rivi.play(id)` instead of `setState(id)`, `rivi.express(id)` instead of `setEmotion(id)`, and `getAnimation()` instead of `getState()`. The old Rivi methods remain available for existing callers. State and emotion no longer require a fixed catalog; the demo pairs matching expressions for convenience.

Rivi's `setHandTarget`, `setFootTarget`, `setElbowTarget`, `setKneeTarget`, and `setHandDirection` remain available. Targets are character-space positions, and `null` releases an override. Rivi also owns its table offset/rotation and censor controls. Its coordinate space is y-down, with origin at the body center. `say(null)` or blank text clears speech.
