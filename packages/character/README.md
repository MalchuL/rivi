# rivi

<p align="center">
  <img src="../../docs/rivi.png" alt="Rivi, a rounded purple character smiling with both arms slightly out" width="220">
</p>

A TypeScript library for code-driven SVG characters. Poses blend between states, emotions change facial expressions, speech drives mouth animation, and inverse kinematics positions limbs. `Rivi` and `Pip` have different rigs and React views, but share the same character, animation, and emotion APIs.

## Source layout

Shared modules live in `src/animation/`, `src/rig/`, `src/geometry/`, and `src/react/`. Character implementations live in `src/rivi/` and `src/pip/`; Rivi groups its clips and speech in `animations/`, its geometry and attachments in `rig/`, and its SVG components in `rendering/`. The library's public exports are collected in `src/index.ts`.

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

## Speech blocks and guides

`RiviView` displays `rivi.say(text)` in an HTML speech block above the character. Text wraps without a line limit and is revealed gradually; `rivi.say(null)` clears it. The block expands into the view's available space, so size the view to leave room for both the character and its content. Long content can scroll. Set `speechBlock.placement` to `"above"`, `"below"`, `"left"`, or `"right"`, and use `className` or `style` to customize its appearance.

```tsx
rivi.say("Drag a handle to pose me.");

<RiviView
  character={rivi}
  speechBlock={{
    placement: "right",
    style: { background: "white", color: "#28213d" },
    content: <button onClick={nextStep}>Next tip</button>,
  }}
/>;
```

The optional React `content` appears after speech finishes typing, or immediately if there is no speech. Applications control guide steps and navigation. Reduced-motion preferences show speech immediately; assistive technology receives the full text rather than individual letters. The reveal and Rivi’s talking mouth share the character clock, so the mouth settles when the text is fully shown and the message remains visible. `rivi.getSpeechDuration()` and `rivi.getSpeechElapsed()` return the estimated duration and elapsed time in seconds. The estimate uses 35 ms per Unicode code point; it is not audio duration. Multiple views stay in sync. With reduced motion the text appears immediately, while the mouth follows the same estimated duration. The existing frame bubble data remains available to non-React renderers.

## Register animations and emotions

Subclass `Animation` or `Emotion` and return an isolated `Pose`. Controls absent from a character are ignored:

```ts
import { Animation, Character, Emotion, KeyframeTrack, Pip, Pose, Rivi, type SampleContext } from "rivi";

class Greeting extends Animation {
  readonly id = "greeting";
  readonly label = "Greeting";
  private readonly wave = new KeyframeTrack([
    { time: 0, value: 0 }, { time: 0.4, value: -0.4 }, { time: 0.8, value: 0 },
  ], true);
  sample({ time }: SampleContext): Pose {
    const pose = new Pose();
    pose.hand("left").set({ y: this.wave.sample(time) });
    pose.control("tail").set({ angle: Math.sin(time * 5) * 20 });
    return pose;
  }
}
class Cheerful extends Emotion {
  readonly id = "cheerful";
  readonly label = "Cheerful";
  sample(): Pose {
    const pose = new Pose();
    pose.mouth.set({ smile: 0.9 });
    pose.eye("left").set({ open: 0.7 });
    return pose;
  }
}

Character.registerAnimation(new Greeting());
Character.registerEmotion(new Cheerful());
const rivi = new Rivi();
const pip = new Pip();
rivi.play("greeting");
pip.play("greeting"); // Pip wags its tail; Rivi ignores the unsupported tail.
rivi.express("cheerful");
```

`Pose.hand(side)`, `foot(side)`, `eye(side)`, `brow(side)`, `body`, `face`, `mouth`, and `control(name)` provide animation-facing objects. `set()` writes only the named properties, and `move(x, y)` sets a position. Hand and foot x/y offsets are fractions of the corresponding rest limb length; body and face x/y use body width and height. Other properties retain their normal units. `KeyframeTrack` takes times in seconds and optional easing functions on the starting key of each segment; its optional second argument enables looping.

`character.registerAnimation(clip)` and `registerEmotion(clip)` register on one instance. Instance clips override shared clips with the same ID; shared clips override character built-ins. Duplicate IDs within one catalog and unknown IDs throw. `getAnimations()` and `getEmotions()` list the currently available IDs and labels. To switch to a newly registered override of the current clip, call `play` or `express` again.

Both clip kinds define `id`, `label`, and `sample(context)`. Override `blendDuration` in seconds to tune transitions; `Animation.restartOnEnter` defaults to true and `Emotion.restartOnEnter` to false. Changes during an unfinished blend start from the current pose. Animations and emotions are independent layers: their numeric deviations from the rest pose are added when both affect the same property.

## Rivi actions and visual effects

Rivi includes 10 looping states and 79 actions, grouped as Expressions, Conversation, Comedy, Aggressive, Props, and Weather. Use `rivi.getAnimations()` to discover IDs, labels, categories, and durations. For example:

```ts
rivi.play("idle");
rivi.play("fart");       // Plays once, then returns to idle.
rivi.play("angry-fart"); // Interrupts the current action and remains visibly distinct.
rivi.play("snow");       // Plays a weather reaction with falling snow.
rivi.play("reveal-block"); // Brings in, lifts, and puts away the block over 13 seconds.
rivi.play("this-is-fine"); // Rivi holds coffee as flames appear.
rivi.play("side-eye");     // A quiet, sideways reaction.
```

Actions restore the last selected loop when complete. Calling `play` on the same action restarts it; selecting another action interrupts it, and selecting a loop replaces the return destination. Large `tick()` calls carry remaining time into the restored loop. The caller-selected emotion remains unchanged: Rivi's actions temporarily override the facial properties they animate, then return to that emotion.

Set an `Animation` subclass's `duration` to a positive number of seconds to make a custom one-shot; omit it for a loop or caller-controlled clip. `RiviAction` additionally defines `visuals(context)`, which returns typed `RiviVisual` descriptions. The `RiviView` renders these SVG visuals; hand-anchored props follow the solved hand even when an application sets an IK target. The `world` anchor keeps environmental effects fixed in character-space instead of following the body. Visuals fade out briefly on interruption and disappear when an action ends. Rivi's built-in actions may temporarily extend only the arm needed for a prop or gesture; direct hand targets keep normal reach limits. A Rivi action can call `pose.control("grounding").set({ weight, left, right })` (0–1) to control overall and individual foot contact. Omitted foot contacts default to 1; explicit foot targets still take priority.

Rivi's SVG objects are also available as React components, such as `RiviBlock`, `RiviUmbrella`, `RiviBook`, `RiviGift`, `RiviBulb`, `RiviRain`, and `RiviStorm`. Render them inside an `<svg>` and position them with an SVG transform. Animated objects accept `progress` from 0 to 1; `RiviStorm` also accepts `thunder`. Held-object origins are documented on the components. The built-in `RiviView` positions them automatically.

## Rig controls

A character owns a `rig` of named control objects. Retrieve one with `rig.get(name)`, `rig.limb(name)`, `rig.hand(side)`, `rig.foot(side)`, `rig.eye(side)`, `rig.brow(side)`, `rig.body`, `rig.face`, or `rig.mouth`. `control.set(values)` temporarily overrides animated properties using the same relative units as `Pose`; `control.clear()` releases those overrides. `control.getValue()` samples the current values in local character units. For interactive targets use `hand.setTarget(point)` or `foot.setTarget(point)`, `setPole(point)`, and, for hands, `setDirection(vector)`. Targets and poles are character-space points; `null` releases them. Rivi limits hand targets to the ground plane, including interactive targets. `getPosition()` returns the solved endpoint. Targets ease in and out and take priority over animation.

A rig ignores missing controls and properties in animation poses; omitted properties use the character's rest values. Values must be finite. An explicit live `control.set()` rejects unknown properties.

Rivi and Pip both support:

- `body`: `x`, `y`, `rotation` (radians), `scaleX`, `scaleY`.
- `leftHand`, `rightHand`: `x`, `y` offsets from the character's resting hand position in local coordinates. Positive x is screen right; positive y is down. Rivi's resting hands hang below its original arm attachments.
- `leftEye`, `rightEye`: `open` (0 closed, 1 open); Rivi also supports `scaleX`, `scaleY`, `lookX`, `lookY`, and `squint`.
- `leftBrow`, `rightBrow`: `raise`; `mouth`: `smile`, `open`, `width`.

Rivi additionally supports `leftFoot` and `rightFoot` offsets, `face.x`, `face.y`, `face.scaleX`, `face.scaleY`, and `face.opacity` for moving, scaling, and fading the eyes, brows, cheeks, and mouth together, `cheeks.blush`, and `bubble.emphasis`. Face offsets are body-local and y-down; their rendered limits are ±80 horizontally and ±12 vertically in Rivi units. Face scales are limited to 0.7–1.2 and opacity to 0–1. Pip supports `tail.angle` in degrees. `left` and `right` describe the character's sides, not the viewer's.

Rivi's `leftArm` and `rightArm` controls also accept `bend` (0 for the relaxed elbow direction, 1 for the opposite direction) and `straight` (0–1). Straightening extends the authored hand target toward the arm's full reach. Explicit hand targets and elbow poles retain priority.

## Create another character

Extend `Character<YourFrame>` and pass a `Rig` made from controls, along with animations, emotions, and their initial IDs, to `super`. Construct all controls before attaching the rig to the character. Each `Control` has a `name`, neutral `rest` properties, and optional per-property `units` for converting relative pose values. Use `HandControl`, `FootControl`, `BodyControl`, `FaceControl`, `EyeControl`, `BrowControl`, `MouthControl`, or `ScalarControl` as appropriate; set `layer: "face"` on custom facial controls so action expressions blend correctly.

Implement `getFrame()` by calling protected `samplePose()` and mapping the resulting local values to the character's geometry. Render the frame in a character-specific view; `useCharacterFrame(character)` shares the clock and manages subscriptions. See `src/pip/` and `test/controls.test.ts` for examples. `onTick` and `context` can be overridden for additional behavior or input.

For an IK limb, `LimbControl.solve({ root, target, lengths, bend })` returns a solved `LimbFrame` and applies the control's live target and pole. All points are in character space; `lengths` must contain at least two positive bone lengths. Optional `bendSign` keeps the limb bending on one side of a moving target, and `directionReach` sets the reach used for a direction override.

## Rivi-specific controls and migration

This control API replaces pose-map clip results and the old `setHandTarget`, `setFootTarget`, `setElbowTarget`, `setKneeTarget`, and `setHandDirection` methods. Use rig controls instead:

```ts
const hand = rivi.rig.hand("left")!;
hand.setTarget({ x: 100, y: 60 });
hand.setPole({ x: 120, y: 100 });
hand.setTarget(null); // Release back to the animation.
rivi.rig.face!.set({ x: -0.1 });
rivi.rig.face!.clear();
```

The `reveal-block` action shows the censor only while the block is raised, and removes it on interruption. The former table and censor setters are no longer available. Character space is y-down, with the origin at the body center. `say(null)` or blank text clears speech.
