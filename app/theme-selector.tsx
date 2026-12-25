"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { ChangeEvent } from "react";

const PALETTE_STORAGE_KEY = "naveen-portfolio-palette";
const DEFAULT_PALETTE = "graphite-sapphire";

const palettes = [
  { value: "classic-dark", label: "Classic Dark & Teal" },
  { value: "classic-light", label: "Classic Light & Teal" },
  { value: "graphite-sapphire", label: "Graphite & Sapphire" },
  { value: "midnight-champagne", label: "Midnight & Champagne" },
  { value: "charcoal-emerald", label: "Charcoal & Emerald" },
  { value: "deep-navy-ice-blue", label: "Deep Navy & Ice Blue" },
  { value: "obsidian-copper", label: "Obsidian & Copper" },
] as const;

type Palette = (typeof palettes)[number]["value"];

function isPalette(value: string | null): value is Palette {
  return palettes.some((palette) => palette.value === value);
}

function getPaletteSnapshot(): Palette {
  const storedPalette = window.localStorage.getItem(PALETTE_STORAGE_KEY);
  return isPalette(storedPalette) ? storedPalette : DEFAULT_PALETTE;
}

function getServerPaletteSnapshot(): Palette {
  return DEFAULT_PALETTE;
}

function applyPalette(palette: Palette) {
  document.documentElement.dataset.theme = palette === "classic-light" ? "light" : "dark";
  document.documentElement.dataset.palette = palette;
}

function subscribeToPalette(onChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === PALETTE_STORAGE_KEY) {
      applyPalette(isPalette(event.newValue) ? event.newValue : DEFAULT_PALETTE);
    }
    onChange();
  }

  window.addEventListener("storage", onStorage);
  window.addEventListener("portfolio-palette-change", onChange);

  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("portfolio-palette-change", onChange);
  };
}

export default function ThemeSelector() {
  const palette = useSyncExternalStore(
    subscribeToPalette,
    getPaletteSnapshot,
    getServerPaletteSnapshot,
  );

  useEffect(() => applyPalette(getPaletteSnapshot()), []);

  function selectPalette(event: ChangeEvent<HTMLSelectElement>) {
    const selectedPalette = palettes.find(
      (option) => option.value === event.currentTarget.value,
    );

    if (!selectedPalette) {
      throw new Error(`Unsupported color palette: ${event.currentTarget.value}`);
    }

    applyPalette(selectedPalette.value);
    window.localStorage.setItem(PALETTE_STORAGE_KEY, selectedPalette.value);
    window.dispatchEvent(new Event("portfolio-palette-change"));
  }

  return (
    <label className="theme-picker">
      <span className="theme-picker-swatch" aria-hidden="true" />
      <select
        aria-label="Color theme"
        value={palette}
        onChange={selectPalette}
      >
        {palettes.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
