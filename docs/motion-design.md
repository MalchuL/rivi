# Rivi motion direction

Research checked 2026-11-01 against first-party animation-library documentation, installed Popmotion 11.0.5 code/types, and practicing animators. Numerical timing suggestions below are starting points for Rivi, not values prescribed by the sources.

## Programming the motion

Use the installed Popmotion primitives to sample timed poses on Rivi's existing clock. Keep React as the renderer of the sampled frame. The concrete recommendation is keyed poses with explicit beat times, local clip clocks, shared transform math, reciprocal body scales, and planted contacts during grounded beats.

### What the library actually provides

- `interpolate(input, output, { ease, clamp })` produces a reusable sampling function. Input and output arrays must have the same length; an easing array needs one function per interval. Input clamping defaults to true. It can mix numeric channel objects, so complete keyed poses can share one timeline. Checked against installed `node_modules/popmotion/lib/utils/interpolate.js` and the [first-party implementation](https://github.com/Popmotion/popmotion/blob/master/packages/popmotion/src/utils/interpolate.ts).
- Popmotion keyframes use `offset` fractions from 0 to 1 and a duration in milliseconds; the generator converts those fractions to times. Its `next(t)` samples at a supplied elapsed timestamp. [Keyframe generator implementation](https://github.com/Popmotion/popmotion/blob/master/packages/popmotion/src/animations/generators/keyframes.ts), [Popmotion API: keyframes and iterators](https://github.com/Popmotion/popmotion#iterators).
- Current Motion documents the equivalent multi-keyframe concept with `times` fractions and one `ease` per segment; its `animate` duration is in seconds. This corroborates the design; it is not a reason to install Motion or copy its option names into Popmotion. [Motion animate options](https://motion.dev/docs/animate#times).
- Popmotion springs expose stiffness, damping, mass, velocity, rest thresholds, and timestamp sampling. Higher stiffness increases responsiveness; damping controls oscillation. [Popmotion spring API](https://github.com/Popmotion/popmotion#spring-options). Current [Motion spring documentation](https://motion.dev/docs/spring) also describes `next(t)` sampling in milliseconds and warns that zero damping never settles. These APIs are version-specific: Motion's current `keyframes` option differs from Popmotion 11's `from`/`to`.
- Render cadence must not determine animation speed. The browser supplies a timestamp to `requestAnimationFrame`; elapsed-time calculations avoid faster motion on high-refresh displays. [MDN requestAnimationFrame](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame).

### Concrete Rivi implementation guidance

These are project-specific engineering recommendations inferred from the APIs above and this rig's coordinate conventions:

1. Build each interpolation function once, outside the per-frame sampler. Feed it local elapsed seconds; `interpolate` has no built-in time unit, so its input times can remain in Rivi's seconds. For a 1.8-second looping phrase, sample at `localTime % 1.8`. Repeating the same pose at two different timestamps creates a hold. Make the final pose equal the initial pose for a clean loop.
2. Give an entering clip its own elapsed origin. A Happy request made several seconds after startup should begin with preparation rather than whatever phase the global clock happens to indicate. Keep global time available for independent ambient effects. Preserve sampled pose continuity when a transition is interrupted; restarting the destination's local clock must not reset the visible frame.
3. Encode anticipation, takeoff, apex, contact, recovery, and hold as actual keyed poses. Use quick intervals for release/impact and slower ones for reading the pose. Choose easing per interval: ease out approaching an apex, ease in falling toward contact, and restrained easing for the settle. Avoid a blanket spring on body, face, and contact channels: authored contacts and pose holds need exact timing. A spring is optional for an isolated hand recovery or interactive target when its overshoot is desirable and bounded.
4. Use the same transform composition for SVG rendering and geometric calculations. If rendering scales, rotates, then translates a point, calculate `world = translation + rotation * scale * local`; invert that exact transform to convert a planted world foot into a local IK target. Check both x and y when rotated. Separate approximate transforms will produce foot drift and inaccurate reach even when the animation curves are smooth.
5. For the planar torso, derive `bodyScaleX = 1 / bodyScaleY` from the final blended vertical scale where area conservation is required. Interpolating independently keyed reciprocal pairs does not preserve their product between keys; ordinary crossfades can also break it. This preserves SVG area, not a physical three-dimensional volume. Keep scale positive and judge the silhouette visually.
6. Define foot contact in character/world space for each grounded beat, then solve the local target after the current body transform. During flight, explicitly animate the foot path. In Walk, alternate stance and swing so both feet are not continuously airborne. An explicit caller-supplied foot target must retain its documented priority over default contact behavior.
7. Verify equal elapsed times using different tick partitions; verify local-time restart after a late state request; sample body-scale products and transformed foot positions through grounded intervals, not only at keys. Review loop joins and state interruptions separately from screenshot checks. These assertions test clock and geometry contracts without snapshotting every authored pose.

## Principles to apply

- **Prepare the action.** Anticipation makes the next idea readable; a crouch before a jump also communicates stored energy. Match its size and duration to the action that follows. [Chris Hurtt, Animation Mentor: Anticipation](https://www.animationmentor.com/blog/anticipation-the-12-basic-principles-of-animation/).
- **Make the emotional idea readable.** Use clear posing and space around the hands. Contrast a compact preparation with an open celebration; downward weight and slower movement convey sadness. [Dana Boadway-Masson, Animation Mentor: Exaggeration](https://www.animationmentor.com/blog/exaggeration-the-12-basic-principles-of-animation/).
- **Deform briefly and preserve perceived mass.** Squash at contact and stretch around fast movement. Recover the extreme quickly; excessive or prolonged deformation distracts and makes a character look off-model. Mathematical volume preservation still needs visual judgment. [Chris Hurtt, Animation Mentor: Squash and Stretch](https://www.animationmentor.com/blog/squash-and-stretch-the-12-basic-principles-of-animation/).
- **Design timing and spacing separately.** Contrast holds with fast transitions; closer positions near an apex and larger gaps during launch/fall convey acceleration and weight. Uniform timing loses texture. [Jason Martinsen, Animation Mentor: Timing and Spacing](https://www.animationmentor.com/blog/tutorial-animate-with-timing-and-spacing-in-mind/).
- **Track the hands along arcs.** Continuous curved paths generally feel organic; unintended changes in direction break believability. A straight path can deliberately emphasize force. [Anthony Wong, Animation Mentor: Arc](https://www.animationmentor.com/blog/arc-the-12-basic-principles-of--animation/).
- **Let extremities catch up.** Drag and follow-through make different parts start and settle at different times. Arms should respond to the body's push and landing rather than duplicate its curve exactly. [Drew Adams, Animation Mentor: Follow-through and Overlapping Action](https://www.animationmentor.com/blog/follow-through-and-overlapping-action-the-12-basic-principles-of-animation/).
- **Show contact and weight transfer.** A walk needs distinct contact, down, passing, and up poses. Refine foot translation to prevent sliding, then add arm overlap. [Jason Martinsen, Animation Mentor: Human Walk Cycle](https://www.animationmentor.com/blog/tutorial-animating-human-walk-cycle/).

## Happy: a small celebration

Replace continuous inflation and oscillation with a short phrase. A useful starting cycle is about 1.8 seconds:

| Beat | Approximate time | Performance |
| --- | --- | --- |
| Gather | 0–0.20 s | Lower the body a little, bend legs, briefly widen the torso, draw hands inward. |
| Release | 0.20–0.32 s | Push quickly upward; arms open outward and upward along arcs. |
| Celebrate | 0.32–0.60 s | Slow near the apex, with broad open arms and a readable smile. Keep the head/body shape near its normal proportions. |
| Land | 0.60–0.76 s | Fall faster, establish both foot contacts, then absorb the impact with a brief squash. |
| Settle | 0.76–1.03 s | Body recovers first; hands finish their small overshoot a little later. |
| Enjoy | 1.03–1.80 s | Hold the cheerful pose with very small breathing. This pause gives the next jump contrast. |

This phrase is Rivi-specific design judgment based on anticipation, spacing, overlap, and squash/stretch above. Joy should read from the lifted posture and open silhouette before facial detail is visible. Limit squash/stretch to the preparation, release, and landing; avoid rhythmic size changes throughout the hold. A reciprocal planar scale (`scaleX = 1 / scaleY`) is a useful SVG starting point, then judge perceived mass in the rendered character.

Use one phase to coordinate body, hands, and feet. Offset the arm response slightly rather than running unrelated sine waves. In the existing y-down coordinate system, upward movement is negative y. Check final rendered foot positions: local foot coordinates alone do not establish contact when body translation/rotation/scale also affect the chain. Keep feet on a stable ground level during the grounded beats and visibly release them during flight. These are implementation recommendations inferred from the cited mechanics, not source mandates about this rig.

## Distinct state performances

The following direction applies the same principles to Rivi's existing states; it does not require adding a state or coupling state selection to emotion selection.

| State | Primary readable idea | Motion direction |
| --- | --- | --- |
| Idle | Comfortable presence | Tiny breathing, relaxed hands, steady feet. |
| Talk | Explain an idea | Short alternating gestures separated by holds; body accents remain smaller than the hands. |
| Wave | Greet someone | Raised hand clearly outside the torso; hand-led arcs, modest torso response, pauses between wave phrases. |
| Point | Direct attention | One decisive reach, then a stable directional hold. |
| Walk | Transfer weight | Alternate planted stance and lifted swing phases; feet return to a shared ground level. |
| Shy | Withdraw but remain engaged | Inward hands, compact posture, downward/sideward glance; very little body travel. |
| Happy | Celebrate | Open arms, prepared hop, readable apex, landed settle, cheerful pause. |
| Think | Consider | One hand near chin, slight head tilt, a long still hold with occasional small glance. |
| Listen | Attend to someone | Lean toward the focus, quiet hands, a sparse small nod. |
| Surprised | React to an unexpected event | Sharp recoil/pop, hands nearer the face, then an extended alert hold. Avoid Happy's open celebratory rebound pattern. |

## Review checks

1. Watch Happy once without the state label: does it read as celebration before repeated playback?
2. Compare Happy and Surprised at thumbnail size and in silhouette. Their arm shapes and rhythm should differ.
3. Step through preparation, launch, apex, landing, and recovery. Check grounded foot positions, smooth hand paths, and brief deformation.
4. Watch at normal speed and slower speed. Normal playback checks the acting; slower playback exposes pops and sliding.
5. Interrupt the phrase during takeoff, landing, and the hold. Preserve the library's ability to blend from any state and accept explicit limb targets.

These are acceptance checks for applying the recommendations. This research note itself does not claim rendered validation.
