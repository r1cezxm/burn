import { useSyncExternalStore } from "react";
import { uk } from "./i18n.uk";

export type Lang = "ru" | "uk";

export const LANGS: Lang[] = ["ru", "uk"];

export const langNames: Record<Lang, string> = {
  ru: "Русский",
  uk: "Українська",
};

const STORAGE_KEY = "burn.interfaceLanguage";

export function isLang(value: string | null | undefined): value is Lang {
  return value === "ru" || value === "uk";
}

function storedLang(): Lang {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return isLang(value) ? value : "ru";
  } catch {
    return "ru";
  }
}

let current: Lang = storedLang();
const listeners = new Set<() => void>();

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang) {
  if (lang === current) return;
  current = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // A webview without storage simply forgets the choice on restart.
  }
  for (const listener of [...listeners]) listener();
}

export function subscribeLang(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/// Subscribes a component to the interface language, so a change redraws it.
export function useLang(): Lang {
  return useSyncExternalStore(subscribeLang, getLang, getLang);
}

/// Strings are written in Russian at the call site and translated by lookup, so
/// a missing entry falls back to the Russian text instead of breaking the UI.
export function t(ru: string): string {
  if (current === "ru") return ru;
  return uk[ru] ?? ru;
}
