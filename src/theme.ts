
import { t } from "./i18n";export interface Palette {
  id: string;
  name: string;
  hint: string;
  swatch: string;
}

/**
 * Accent palettes. Each id maps to a block in styles.css that redefines
 * `--accent` and `--tint-rgb`, so every highlighted element follows along.
 */
export const PALETTES: Palette[] = [
  { id: "warm", name: t("Тёплая"), hint: t("янтарь"), swatch: "#f4a261" },
  { id: "ice", name: t("Ледяная"), hint: t("голубой"), swatch: "#6cb6ff" },
  { id: "mint", name: t("Мятная"), hint: t("зелёный"), swatch: "#63dfb4" },
  { id: "violet", name: t("Сиреневая"), hint: t("фиолетовый"), swatch: "#b49cff" },
  { id: "rose", name: t("Розовая"), hint: t("алый"), swatch: "#ff8fa3" },
  { id: "mono", name: t("Графит"), hint: t("нейтральный"), swatch: "#cfc8c2" },
];

export const DEFAULT_PALETTE = PALETTES[0].id;

export function paletteOf(id: string | null | undefined): Palette {
  return PALETTES.find((palette) => palette.id === id) ?? PALETTES[0];
}

export function applyPalette(id: string | null | undefined) {
  document.documentElement.dataset.palette = paletteOf(id).id;
}