"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

export const THEMES = ["sunflower", "ocean", "peach"] as const;
export type Theme = (typeof THEMES)[number];

export const UI_STYLES = ["modern", "classic"] as const;
export type UiStyle = (typeof UI_STYLES)[number];

const THEME_KEY = "chat-o-matic-theme";
const THEME_CHANGE_EVENT = "chat-o-matic-theme-change";
const UI_STYLE_KEY = "chat-o-matic-ui-style";
const UI_STYLE_CHANGE_EVENT = "chat-o-matic-ui-style-change";

export function normalizeUiStyle(value: unknown): UiStyle {
  return typeof value === "string" && UI_STYLES.includes(value as UiStyle)
    ? (value as UiStyle)
    : "modern";
}

function getThemeSnapshot(): Theme {
  const stored = localStorage.getItem(THEME_KEY);
  return stored && THEMES.includes(stored as Theme)
    ? (stored as Theme)
    : "sunflower";
}

function getServerThemeSnapshot(): Theme {
  return "sunflower";
}

function subscribeToTheme(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(THEME_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(THEME_CHANGE_EVENT, onStoreChange);
  };
}

function getUiStyleSnapshot(): UiStyle {
  return normalizeUiStyle(localStorage.getItem(UI_STYLE_KEY));
}

function getServerUiStyleSnapshot(): UiStyle {
  return "modern";
}

function subscribeToUiStyle(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(UI_STYLE_CHANGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(UI_STYLE_CHANGE_EVENT, onStoreChange);
  };
}

export function useTheme() {
  const theme = useSyncExternalStore(
    subscribeToTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );
  const uiStyle = useSyncExternalStore(
    subscribeToUiStyle,
    getUiStyleSnapshot,
    getServerUiStyleSnapshot,
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-ui-style", uiStyle);
  }, [uiStyle]);

  const setTheme = useCallback((t: Theme) => {
    localStorage.setItem(THEME_KEY, t);
    document.documentElement.setAttribute("data-theme", t);
    window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
  }, []);

  const setUiStyle = useCallback((style: UiStyle) => {
    localStorage.setItem(UI_STYLE_KEY, style);
    document.documentElement.setAttribute("data-ui-style", style);
    window.dispatchEvent(new Event(UI_STYLE_CHANGE_EVENT));
  }, []);

  return { theme, setTheme, uiStyle, setUiStyle } as const;
}
