/**
 * Lets a screen choose where its iris wipe opens or closes (viewport pixels).
 */
type Point = { x: number; y: number };

export type IrisConfig = {
  origin: () => Point;
};

const configs = new Map<string, IrisConfig>();

/** Registers the wipe settings for a screen key. Returns an unregister function. */
export function registerIris(key: string, config: IrisConfig) {
  configs.set(key, config);
  return () => {
    if (configs.get(key) === config) configs.delete(key);
  };
}

export function getIris(key: string): IrisConfig | undefined {
  return configs.get(key);
}
