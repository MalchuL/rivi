# Rivi

<p align="center">
  <img src="docs/rivi.png" alt="Rivi, a rounded purple character smiling with both arms slightly out" width="260">
</p>

Rivi is a TypeScript library for animated SVG characters, with a React view and an interactive demo. Characters are drawn and animated in code: poses blend between states, emotions change facial expressions, speech drives mouth animation, and inverse kinematics positions limbs.

The shared animation system stays independent of any one character, so the library can be used outside this demo. Rivi and Pip are two characters on that API, each with its own rig and React view. The demo is where those motions can be tried and checked.

## In this repository

- [`packages/character`](packages/character) is the published `rivi` library. Its [API guide](packages/character/README.md) covers playback, emotions, speech, rig controls, and adding another character.
- [`demo`](demo) is the React demo for exploring states, emotions, speech, and inverse kinematics.

## Develop

From the repository root:

```sh
npm ci
npm test
npm run typecheck
npm run build
npm run dev
```

`npm run dev` starts the demo at <http://localhost:5173>. Rebuild the library after library edits so the demo uses the current exports.
