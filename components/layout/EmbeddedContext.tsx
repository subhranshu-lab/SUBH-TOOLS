"use client";

import { createContext, useContext } from "react";

/**
 * When true, tool components render only their controls and result panels,
 * without the page header, ads, guide or exam links. The home page workspace
 * uses this to show the real tools in place.
 */
const EmbeddedContext = createContext(false);

export const EmbeddedProvider = EmbeddedContext.Provider;

export function useEmbedded() {
  return useContext(EmbeddedContext);
}
