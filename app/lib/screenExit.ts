/**
 * Lets a screen run its own exit animation before the default cross-fade
 * starts when navigating forward away from it.
 */
type ScreenExit = () => Promise<void>;

const exits = new Map<string, ScreenExit>();

/** Registers an exit animation for a screen key. Returns an unregister function. */
export function registerScreenExit(key: string, exit: ScreenExit) {
  exits.set(key, exit);
  return () => {
    if (exits.get(key) === exit) exits.delete(key);
  };
}

export function getScreenExit(key: string): ScreenExit | undefined {
  return exits.get(key);
}
