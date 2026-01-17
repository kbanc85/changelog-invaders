import type { EnemyItem } from '../types'

/**
 * Default enemy items - generic software development themed bugs and issues
 */
export const DEFAULT_ENEMY_ITEMS: EnemyItem[] = [
  // Bugs
  { type: "bug", text: "NULL PTR" },
  { type: "bug", text: "404 ERROR" },
  { type: "bug", text: "STACK OVFL" },
  { type: "bug", text: "MEMORY LEAK" },
  { type: "bug", text: "RACE COND" },
  { type: "bug", text: "DEADLOCK" },

  // Feature requests (disguised as threats)
  { type: "feature", text: "SCOPE CREEP" },
  { type: "feature", text: "TECH DEBT" },

  // Improvements needed
  { type: "improvement", text: "SLOW QUERY" },
  { type: "improvement", text: "DEPRECATED" },

  // Breaking changes
  { type: "breaking", text: "BREAKING!" },
  { type: "breaking", text: "MIGRATION" },
]
