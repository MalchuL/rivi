/// <reference path="./bezier-js.d.ts" />
import { Bezier } from "bezier-js";
import type { Vec2 } from "./vec.js";

/**
 * One cubic Bezier span per joint, built by bezier-js and serialized with toSVG.
 * Control points are the Catmull-Rom conversion so the spans meet smoothly.
 */
export function limbPath(points: readonly Vec2[]): string {
  if (points.length < 2) return "";
  const commands: string[] = [];
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[Math.max(0, index - 1)];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[Math.min(points.length - 1, index + 2)];
    if (!p0 || !p1 || !p2 || !p3) continue;
    const curve = new Bezier(
      p1,
      { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 },
      { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 },
      p2,
    );
    const svg = curve.toSVG();
    if (svg === false) continue;
    if (index === 0) commands.push(svg);
    else commands.push(svg.replace(/^M\s+[-\d.eE+]+\s+[-\d.eE+]+\s+/, ""));
  }
  return commands.join(" ");
}
