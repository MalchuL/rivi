/** Character space shown by the view. Origin is the body center, y-down. */
export const RIVI_VIEWBOX = {
  minX: -210,
  minY: -240,
  width: 450,
  height: 490,
} as const;

export function riviViewBoxAttr(): string {
  const box = RIVI_VIEWBOX;
  return `${box.minX} ${box.minY} ${box.width} ${box.height}`;
}
