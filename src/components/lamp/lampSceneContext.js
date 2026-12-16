import { createContext, useContext } from 'react';

// The lamp login scene shares its controls (for example showRegister) with the pages inside it.
export const LampSceneContext = createContext(null);

export function useLampScene() {
  const context = useContext(LampSceneContext);

  if (!context) {
    throw new Error('useLampScene must be used inside LampScene');
  }

  return context;
}
