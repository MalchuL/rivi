# Rig controls and runtime animation

Research checked 2026-11-02 against the official documentation and the dependencies installed in this repository. These are implementation choices for Rivi, not claims that a 2D SVG rig reproduces an entire 3D animation tool.

## Animator controls

- [Maya HumanIK](https://help.autodesk.com/cloudhelp/2026/ENU/Maya-CharacterAnimation/files/GUID-735DF85A-331C-4049-8C70-E53EFCDB4B73.htm) exposes effectors and pinning separately from the skeleton. [Maya's IK/FK documentation](https://help.autodesk.com/cloudhelp/2022/ENU/Maya-Animation/files/GUID-C5ACDDBC-9E30-443C-8419-F07FC41E9A86.htm) describes synchronizing controls before a mode switch to prevent jumps.
- [Blender Rigify](https://docs.blender.org/manual/en/5.4/addons/rigify/rig_features.html) uses named controls, IK targets, optional poles, parent switching and IK/FK snapping. Its flexible appendage controls show why a rig should not assume every character has the same anatomy.
- [Unreal Control Rig](https://dev.epicgames.com/documentation/unreal-engine/control-rig-in-animation-blueprints-in-unreal-engine?lang=en-US) applies procedural controls to animation for tasks such as ground alignment. [Three.js](https://threejs.org/manual/pages/animation-system.html) distinguishes keyframe tracks, clips and per-object playback mixers.

Rivi follows these principles with named controls, per-character playback, partial poses, explicit live target precedence and per-foot contact. Animation poses are sampled and blended first; live controls are applied next; character-specific geometry, IK and attachments are then solved. Clip changes preserve the sampled pose. Rivi's shared hand and foot offsets are expressed relative to limb length, and body and face offsets relative to body dimensions; live targets remain character-space points. These conventions are specific to this library.

## Runtime choices

- [IK.ts](https://github.com/goldst/IK.ts) supplies the installed 2D FABRIK solver. Rivi retains its own bend seeding, reach limits, attachment coordinates and ground-contact handling around it.
- The installed Popmotion interpolator supports sampled keyframes and easing; Rivi keeps one clock per character and builds reusable track samplers once. [Motion](https://motion.dev/docs/animate) offers richer timelines and SVG animation, but does not replace rig or IK semantics; adding it is unnecessary for this API.
- [Spine's TypeScript runtime](https://us.esotericsoftware.com/spine-pixi) provides skeletal playback and procedural controls for Spine assets. Its [runtime license](https://en.esotericsoftware.com/spine-runtimes-license) imposes conditions relevant to a reusable library, and its authored asset workflow differs from Rivi's code-driven SVG. It is not a default dependency.
- [Rive](https://rive.app/) offers an authoring and runtime workflow around its own assets and state machines. Importing those assets or replacing Rivi's SVG renderer is outside this implementation.

IK/FK switching, retargeting from external assets, and a visual animation editor are not implemented. If needed later, design and verify their transitions against this control and clock model rather than treating them as simple aliases for IK targets.
