/**
 * Lets a screen choose where the iris wipe opens/closes, in viewport pixels.
 * Used by the poster so the wipe starts inside its circle.
 */
type Point = { x: number; y: number };
type OriginGetter = () => Point;

const origins = new Map<string, OriginGetter>();

/** Registers the wipe origin for a screen key. Returns an unregister function. */
export function registerIrisOrigin(key: string, getOrigin: OriginGetter) {
  origins.set(key, getOrigin);
  return () => {
    if (origins.get(key) === getOrigin) origins.delete(key);
  };
}

export function getIrisOrigin(key: string): OriginGetter | undefined {
  return origins.get(key);
}
