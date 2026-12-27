import { createContext, useContext } from "react";

/** True for the screen being shown, or being revealed by a transition. */
const ScreenActiveContext = createContext(false);

/**
 * True only for the screen being shown once no transition is running: the
 * moment for GPU-heavy work (decoding video, repainting masks) that must not
 * compete with the wipe for the first frames.
 */
const ScreenSettledContext = createContext(false);

export const ScreenActiveProvider = ScreenActiveContext.Provider;
export const ScreenSettledProvider = ScreenSettledContext.Provider;

export function useScreenActive() {
  return useContext(ScreenActiveContext);
}

export function useScreenSettled() {
  return useContext(ScreenSettledContext);
}
