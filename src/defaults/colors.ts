import type { ColorPalette, InvaderColors, ShipColors } from '../types'

/**
 * Default color palette for invader types
 */
export const DEFAULT_COLORS: ColorPalette = {
  bug: "#3b82f6",         // Blue
  feature: "#22c55e",     // Green
  improvement: "#a855f7", // Purple
  breaking: "#f59e0b",    // Amber
  accent: "#ef4444",      // Red (used for bullets, UI)
}

/**
 * Bug/invader body colors with outline and eye details
 */
export const BUG_COLORS: Record<string, InvaderColors> = {
  bug: { body: "#3b82f6", outline: "#1d4ed8", eyes: "#ffffff", pupil: "#1a1a1a" },
  feature: { body: "#22c55e", outline: "#16a34a", eyes: "#ffffff", pupil: "#1a1a1a" },
  improvement: { body: "#a855f7", outline: "#7c3aed", eyes: "#ffffff", pupil: "#1a1a1a" },
  breaking: { body: "#f59e0b", outline: "#d97706", eyes: "#ffffff", pupil: "#1a1a1a" },
}

/**
 * Type configuration for scoring and colors
 */
export const TYPE_CONFIG = {
  bug: { color: "#3b82f6", pixelColor: "#60a5fa", points: 10 },
  feature: { color: "#22c55e", pixelColor: "#4ade80", points: 15 },
  improvement: { color: "#a855f7", pixelColor: "#c084fc", points: 12 },
  breaking: { color: "#f59e0b", pixelColor: "#fbbf24", points: 20 },
}

/**
 * Default ship sprite colors
 */
export const DEFAULT_SHIP_COLORS: ShipColors = {
  "X": "#1a1a1a", // Black (for details)
  "R": "#ef4444", // Red (accent)
  "W": "#ffffff", // White
  "B": "#1a1a1a", // Black outline
  "G": "#4b5563", // Gun metal gray
  "D": "#374151", // Darker gray
  "Y": "#fbbf24", // Yellow flame
  "O": "#f97316", // Orange flame
}

/**
 * Create bug colors from a custom palette
 */
export function createBugColors(palette: Partial<ColorPalette>): Record<string, InvaderColors> {
  const colors = { ...DEFAULT_COLORS, ...palette }
  return {
    bug: {
      body: colors.bug,
      outline: adjustBrightness(colors.bug, -30),
      eyes: "#ffffff",
      pupil: "#1a1a1a"
    },
    feature: {
      body: colors.feature,
      outline: adjustBrightness(colors.feature, -30),
      eyes: "#ffffff",
      pupil: "#1a1a1a"
    },
    improvement: {
      body: colors.improvement,
      outline: adjustBrightness(colors.improvement, -30),
      eyes: "#ffffff",
      pupil: "#1a1a1a"
    },
    breaking: {
      body: colors.breaking,
      outline: adjustBrightness(colors.breaking, -30),
      eyes: "#ffffff",
      pupil: "#1a1a1a"
    },
  }
}

/**
 * Adjust hex color brightness
 */
function adjustBrightness(hex: string, amount: number): string {
  const num = parseInt(hex.replace("#", ""), 16)
  const r = Math.max(0, Math.min(255, (num >> 16) + amount))
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + amount))
  const b = Math.max(0, Math.min(255, (num & 0x0000ff) + amount))
  return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)
}
