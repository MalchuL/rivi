# Repository Guidelines

## Project Overview

Rivi is a TypeScript library for animated SVG characters, with a React view and an interactive demo. Characters are drawn and animated in code: poses blend between states, emotions change facial expressions, speech drives mouth animation, and inverse kinematics positions limbs.

We develop the reusable character API and animation system, implement Rivi's appearance and behavior, and use the demo to explore and verify interactions. Keep the library usable outside the demo, and keep shared animation code independent of any specific character.

## Project Structure & Module Organization

This repository is an npm workspace with two packages:

- `packages/character/src/`: the published `rivi` library. Shared animation, pose blending, channels, and geometry live at this level; character-specific rigging, states, emotions, and SVG rendering live in `src/rivi/`.
- `packages/character/test/`: Vitest tests for character behavior, pose transitions, and inverse kinematics.
- `demo/src/`: the React demo and its CSS. Character graphics are code-driven SVG components rather than separate image assets.

Expose public APIs through `packages/character/src/index.ts`. Read `packages/character/README.md` before changing coordinate conventions or character behavior. For character animation, emotion, rig, or playback changes, use [the animations guide skill](skills/animations-guide/SKILL.md).

## Build, Test, and Development Commands

Run commands from the repository root:

- `npm ci`: install workspace dependencies from `package-lock.json`.
- `npm run build`: emit library JavaScript and declarations into `packages/character/dist/`.
- `npm run dev`: start the Vite demo on port 5173. Rebuild the library after library edits so the demo uses current exports.
- `npm test`: run all library tests once.
- `npm run typecheck`: check both workspaces.
- `npm pack -w rivi --dry-run`: build and inspect the publishable package contents.

## Coding Style & Naming Conventions

Use strict TypeScript, two-space indentation, double quotes, and semicolons. Use PascalCase for classes, interfaces, and React components; camelCase for functions and variables. Follow neighboring filenames, such as `pose-blend.ts` and `RiviView.tsx`.

Use `.js` extensions in relative library imports for Node-compatible emitted ESM. Keep reusable animation logic independent of Rivi-specific rendering. No formatter or lint script is configured; follow existing style and run the typecheck.

## Testing Guidelines

Name tests `*.test.ts` under `packages/character/test/`, using Vitest's `describe`, `it`, and `expect`. Add focused regression cases for behavioral fixes, especially transition interruptions and geometry boundaries. No coverage threshold is configured. Run tests, typechecks, and the library build before submitting; visually inspect the demo for rendering changes.

## Commit & Pull Request Guidelines

Existing history uses short free-form messages; no formal commit convention is established. Prefer concise imperative messages describing the changed behavior.

Pull requests should explain the problem, resulting behavior, and validation performed. Link relevant issues and include screenshots for visual changes. Keep generated `dist/` output untracked.
