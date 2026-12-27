import { createContext, useContext } from "react";

const ScreenActiveContext = createContext(false);

export const ScreenActiveProvider = ScreenActiveContext.Provider;

export function useScreenActive() {
  return useContext(ScreenActiveContext);
}
