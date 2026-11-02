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

## Rivi actions and visual effects

Rivi includes 10 looping states and 55 short actions, grouped as Expressions, Conversation, Comedy, Aggressive, Props, and Weather. Use `rivi.getAnimations()` to discover IDs, labels, categories, and durations. For example:

```ts
rivi.play("idle");
rivi.play("fart");       // Plays once, then returns to idle.
rivi.play("angry-fart"); // Interrupts the current action and remains visibly distinct.
rivi.play("snow");       // Plays a weather reaction with falling snow.
```

Actions restore the last selected loop when complete. Calling `play` on the same action restarts it; selecting another action interrupts it, and selecting a loop replaces the return destination. Large `tick()` calls carry remaining time into the restored loop. The caller-selected emotion remains unchanged: Rivi's actions temporarily override the facial properties they animate, then return to that emotion.

Set an `Animation` subclass's `duration` to a positive number of seconds to make a custom one-shot; omit it for a loop or caller-controlled clip. `RiviAction` additionally defines `visuals(context)`, which returns typed `RiviVisual` descriptions. The `RiviView` renders these SVG visuals; hand-anchored props follow the solved hand even when an application sets an IK target. The `world` anchor keeps environmental effects fixed in character-space instead of following the body. Visuals fade out briefly on interruption and disappear when an action ends. Rivi's built-in actions may temporarily extend only the arm needed for a prop or gesture; direct hand targets keep normal reach limits. A Rivi action can include `grounding: { weight, left, right }` (0–1) in its semantic pose to control overall and individual foot contact. Omitted foot contacts default to 1; explicit foot targets still take priority.

Rivi's SVG objects are also available as React components, such as `RiviUmbrella`, `RiviBook`, `RiviGift`, `RiviBulb`, `RiviRain`, and `RiviStorm`. Render them inside an `<svg>` and position them with an SVG transform. Animated objects accept `progress` from 0 to 1; `RiviStorm` also accepts `thunder`. Held-object origins are documented on the components. The built-in `RiviView` positions them automatically.

## Semantic elements

A character's rig defines its supported elements and numeric properties. The rig ignores missing elements and properties; omitted properties use that character's rest values. This lets an animation address `tail` or `extraHand` without requiring every character to have them. Values must be finite.

Rivi and Pip both support:

- `body`: `x`, `y`, `rotation` (radians), `scaleX`, `scaleY`.
- `leftHand`, `rightHand`: `x`, `y` offsets from the character's resting hand position in local coordinates. Positive x is screen right; positive y is down.
- `leftEye`, `rightEye`: `open` (0 closed, 1 open); Rivi also supports `scaleX`, `scaleY`, `lookX`, `lookY`, and `squint`.
- `leftBrow`, `rightBrow`: `raise`; `mouth`: `smile`, `open`, `width`.

Rivi additionally supports `leftFoot` and `rightFoot` offsets, `face.x`, `face.y`, `face.scaleX`, `face.scaleY`, and `face.opacity` for moving, scaling, and fading the eyes, brows, cheeks, and mouth together, `cheeks.blush`, and `bubble.emphasis`. Face offsets are body-local, y-down, and limited to ±80 horizontally and ±12 vertically; face scales are limited to 0.7–1.2 and opacity to 0–1. Pip supports `tail.angle` in degrees. `left` and `right` describe the character's sides, not the viewer's.

## Create another character

Extend `Character<YourFrame>`. Pass a rest-pose map, built-in animation and emotion instances, and their initial IDs to `super`. Implement `getFrame()` by calling protected `samplePose()` and mapping supported semantic values into your rig. Implement the view for that frame; `useCharacterFrame(character)` shares the clock and manages subscriptions. See `src/pip/` for a complete example. `onTick` and `context` can be overridden when a rig needs extra per-frame behavior or input.

## Rivi-specific controls and migration

Use `rivi.play(id)` instead of `setState(id)`, `rivi.express(id)` instead of `setEmotion(id)`, and `getAnimation()` instead of `getState()`. The old Rivi methods remain available for existing callers. State and emotion no longer require a fixed catalog; the demo pairs matching expressions for convenience.

Rivi's `setHandTarget`, `setFootTarget`, `setElbowTarget`, `setKneeTarget`, and `setHandDirection` remain available. Targets are character-space positions, and `null` releases an override. Rivi also owns its table offset/rotation and censor controls. Its coordinate space is y-down, with origin at the body center. `say(null)` or blank text clears speech.
