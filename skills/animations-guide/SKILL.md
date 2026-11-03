---
name: animations-guide
description: Design, implement, or review code-driven character animation in the Rivi repository, including semantic clips, timing, IK, and rendered motion.
---

# Rivi animation guide

Use this guide when adding or changing character animations, emotions, rigs, or their playback. Read [the character package guide](../../packages/character/README.md) for the current public API and supported semantic elements. For timing choices, contacts, squash and stretch, or acting direction, read [motion design](../../docs/motion-design.md), which includes the programming references and source links.

## Author clips

- Express reusable motion as an `Animation` or `Emotion` returning a `Pose`. Set named controls with `pose.hand(side)`, `pose.eye(side)`, or `pose.control(name)`; omit untouched properties. Rigs ignore unsupported controls, so a clip may target an optional `tail` or additional hands.
- Keep shared clips independent of Rivi's geometry. Hand and foot pose offsets are relative to limb length; body and face offsets are relative to body size, in local, y-down space. Live IK targets use character-space points. Character-specific behavior belongs in its rig or local clip. Check a rig's supported properties before assuming an action will render.
- Register shared clips with `Character.registerAnimation` or `Character.registerEmotion`; register instance-specific clips on the character. Local IDs override shared IDs, which override built-ins. Duplicate IDs within a catalog throw; after overriding the currently playing ID, select it again.
- Animations and emotions are independent layers whose deviations from rest are added. Preserve explicit limb targets and poles as higher-priority user controls, subject to the character's physical limits. Keep the original body attachment points unless the request changes them.

## Face turns and expressions

- Move the whole face for head gestures: `pose.face.set({ x, y, scaleX, scaleY, opacity })` moves eyes, brows, and mouth together. Face x/y are fractions of body width/height; positive x is screen right and positive y is down. For “yes”, key face y up and down; for “no”, key face x left and right. Eye `lookX`/`lookY` alone changes gaze, not head direction. Body `rotation` tilts the entire character; the face has no independent rotation channel.
- To suggest a turn away, move the face toward the departing side, narrow it horizontally and fade it out; reveal the opposite-side artwork underneath. In `butt-clap`, the face moves screen left and vanishes faster than the butt enters from screen right. Start its return late enough that it reappears near the middle as the butt disappears, and finish both recoveries together. Keep the butt below the arms. Check the keyed timing and SVG layer order in `actions.ts` and `Visuals.tsx` before changing this choreography.

## Arms, elbows, and props

- Keep Rivi’s authored shoulder roots fixed and let relaxed arms hang by the body, with elbows curving outward instead of a permanent T-pose. The left side is the character’s left (screen right). Arm and leg chains should render as smooth curves; position a hand and then choose its elbow bend to support the gesture.
- For Rivi-specific poses use `pose.control("leftArm").set({ bend: 1 })` or the right equivalent to select the opposite bend; use `straight: 1` for a straight gesture. Blend these values smoothly, and allow an explicit `rig.hand(side).setPole(point)` to take priority. See `armStyles` in `actions.ts` and the state choices in `semantic.ts` for the current per-hand conventions; do not force both arms into the same bend.
- Preserve straight pointing, both arms straight for love-struck, stretch, and rage, and the authored opposite bends for gestures such as talk, wave, think, listen, cheer, and the weather reactions. Scared brings both hands toward the face with the existing expressive motion. When authoring new poses, check that elbows do not flip, cross awkwardly, or make a relaxed pose look as if Rivi is holding something.
- Keep hands above the ground in every pose, including body leans and interactive targets. Rivi applies `maxTargetY` after blending the animated and live hand targets in character space; `GROUND_Y - 6` reserves room for the arm stroke. This constrains the target, so also check the solved endpoint: IK reach and extreme body poses can prevent exact contact. Keep this Rivi-specific rather than imposing its floor on other rigs.
- If the floor limit makes an arm snap or curl unnaturally, reanimate the hand path or reduce the body lean instead of weakening the continuity check. The `windy` action raises its hands and moderates the lean for this reason. Sample both hands across the entire clip, including transitions and live targets, and verify the rendered result.
- Coordinate held props and hands in the same local timeline, drawing the prop beneath the hands. For `reveal-block`, place the block and the smaller censor together at the lower body border (`DEFAULT_CENSOR_ATTACH`), keep the censor underneath the block, and reveal it as the block rises. Preserve the pause, return motion, and interruption cleanup. If faster pickup causes the arm to snap, adjust the arc and grip timing while retaining the requested pace.

## Program and validate motion

- Sample from elapsed time, not frame count. Use the installed Popmotion interpolation for authored beats and holds; create samplers outside per-frame code. Use a spring only where bounded overshoot serves the action. Do not copy Motion's current option names or time units into Popmotion without checking the installed version.
- Give each performance its own readable preparation, action, and recovery. Stagger body, face, and hand timing; use action-specific keyed beats and synchronize effects with the event rather than applying a uniform pulse to every gesture. Preserve continuous poses on interrupted blends and loop boundaries. Keep IK endpoints reachable and limb lengths stable except for deliberate, smoothly animated cartoon arm extension; preserve normal limits for explicit targets. Verify planted contacts in transformed world coordinates. Use subtle squash and stretch that preserves perceived volume.
- For Rivi one-shots, set a positive `duration` and use `RiviAction.visuals` for typed SVG props or effects. Sample visuals from the clip's local clock, anchor held props to solved hands, and ensure interrupted visuals fade and are removed. For grounded beats, set the `grounding` control; explicit foot targets retain priority. Existing animations without a duration retain their looping behavior.
- Test the actual character path: custom clips on multiple rigs, unsupported elements, overrides, frame-rate independence, interruptions, reachable limbs, and contact as relevant. Run `npm test`, `npm run typecheck`, and `npm run build`.
- Rebuild the library before demo checks. Inspect the rendered motion at normal and slower speeds, including transitions and interactive targets. Report visual inspection separately from automated checks; numerical continuity alone does not establish that an emotion reads correctly.
