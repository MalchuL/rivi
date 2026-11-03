declare module "bezier-js" {
  export class Bezier {
    constructor(...coords: Array<number | { x: number; y: number }>);
    static cubicFromPoints(
      start: { x: number; y: number },
      through: { x: number; y: number },
      end: { x: number; y: number },
      t?: number,
      d1?: number,
    ): Bezier;
    toSVG(): string | false;
  }
}
