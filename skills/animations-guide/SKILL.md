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
- Animations and emotions are independent layers whose deviations from rest are added. Preserve explicit limb targets and poles as higher-priority user controls. Keep the original body attachment points unless the request changes them.

## Program and validate motion

- Sample from elapsed time, not frame count. Use the installed Popmotion interpolation for authored beats and holds; create samplers outside per-frame code. Use a spring only where bounded overshoot serves the action. Do not copy Motion's current option names or time units into Popmotion without checking the installed version.
- Give each performance its own readable preparation, action, and recovery. Stagger body, face, and hand timing; use action-specific keyed beats and synchronize effects with the event rather than applying a uniform pulse to every gesture. Preserve continuous poses on interrupted blends and loop boundaries. Keep IK endpoints reachable and limb lengths stable except for deliberate, smoothly animated cartoon arm extension; preserve normal limits for explicit targets. Verify planted contacts in transformed world coordinates. Use subtle squash and stretch that preserves perceived volume.
- For Rivi one-shots, set a positive `duration` and use `RiviAction.visuals` for typed SVG props or effects. Sample visuals from the clip's local clock, anchor held props to solved hands, and ensure interrupted visuals fade and are removed. For grounded beats, set the `grounding` control; explicit foot targets retain priority. Existing animations without a duration retain their looping behavior.
- Test the actual character path: custom clips on multiple rigs, unsupported elements, overrides, frame-rate independence, interruptions, reachable limbs, and contact as relevant. Run `npm test`, `npm run typecheck`, and `npm run build`.
- Rebuild the library before demo checks. Inspect the rendered motion at normal and slower speeds, including transitions and interactive targets. Report visual inspection separately from automated checks; numerical continuity alone does not establish that an emotion reads correctly.
