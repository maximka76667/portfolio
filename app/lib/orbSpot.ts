import type { OrbSpot } from "../components/ui/Orb";
import { getIris } from "./screenIris";

const SAND = "#d9c2a0";

/**
 * Where the dot rests on the poster: size 0 at the center of the poster's own
 * circle. The dot is born from there when leaving the poster and sinks back
 * into it on the way in.
 */
export function posterSpot(width: number, height: number): OrbSpot {
  const origin = getIris("statement")?.origin();
  return {
    x: origin?.x ?? width * 0.74,
    y: origin?.y ?? height * 0.47,
    size: 0,
    color: SAND,
  };
}
