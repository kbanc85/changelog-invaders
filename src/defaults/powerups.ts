import type { PowerUpItem } from '../types'

/**
 * Default power-up items - positive feedback and achievements
 */
export const DEFAULT_POWERUP_ITEMS: PowerUpItem[] = [
  { type: "weapon", text: "EXCELLENT!" },
  { type: "weapon", text: "FANTASTIC!" },
  { type: "weapon", text: "GREAT JOB!" },
  { type: "shield", text: "DEPLOYED!" },
  { type: "speed", text: "SHIPPED!" },
]
