/**
 * Changelog Invaders
 *
 * Turn your changelog into a game - A retro Space Invaders-style arcade game
 * React component that anyone can drop into their project to gamify their
 * changelog experience.
 *
 * @packageDocumentation
 */

// Main component
export { ChangelogInvaders } from './ChangelogInvaders'

// Types
export type {
  ChangelogInvadersConfig,
  InvaderType,
  PowerUpType,
  ColorPalette,
  EnemyItem,
  PowerUpItem,
  ShipSprite,
  ShipColors,
  HighScore,
  GlobalHighScore,
} from './types'

// Audio engine (for advanced usage)
export { ChiptuneEngine } from './engine/Audio'
export type { SfxType } from './engine/Audio'

// Defaults (for customization reference)
export { DEFAULT_COLORS, BUG_COLORS, TYPE_CONFIG, DEFAULT_SHIP_COLORS } from './defaults/colors'
export { DEFAULT_ENEMY_ITEMS } from './defaults/enemies'
export { DEFAULT_POWERUP_ITEMS } from './defaults/powerups'
export { DEFAULT_SHIP_SPRITE, FLAME_SPRITES, POWERUP_SPRITES, WEAPON_ATTACHMENTS } from './defaults/ship'
