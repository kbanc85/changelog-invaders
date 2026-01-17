/**
 * Changelog Invaders - Type Definitions
 *
 * All TypeScript interfaces for the game component configuration and internal state.
 */

// ============================================================================
// CONFIGURATION TYPES (User-facing)
// ============================================================================

/**
 * Types of enemy invaders in the game
 */
export type InvaderType = "bug" | "feature" | "improvement" | "breaking"

/**
 * Types of power-ups the player can collect
 */
export type PowerUpType = "weapon" | "shield" | "speed"

/**
 * Color configuration for a specific invader type
 */
export interface InvaderColors {
  body: string
  outline: string
  eyes: string
  pupil: string
}

/**
 * Color palette configuration for all invader types
 */
export interface ColorPalette {
  bug: string
  feature: string
  improvement: string
  breaking: string
  accent: string
}

/**
 * Enemy item definition
 */
export interface EnemyItem {
  type: InvaderType
  text: string
}

/**
 * Power-up item definition
 */
export interface PowerUpItem {
  type: PowerUpType
  text: string
}

/**
 * Ship sprite configuration - array of strings representing pixel rows
 * Each character in the string maps to a color:
 * - B = Black outline
 * - W = White
 * - R = Red (accent color)
 * - G = Gun metal gray
 * - D = Dark gray
 * - X = Black (for text/details)
 * - . = Transparent
 */
export type ShipSprite = string[]

/**
 * Color mapping for ship sprite characters
 */
export interface ShipColors {
  B?: string  // Black outline (default: #1a1a1a)
  W?: string  // White (default: #ffffff)
  R?: string  // Red/accent (default: #ef4444)
  G?: string  // Gun metal gray (default: #4b5563)
  D?: string  // Dark gray (default: #374151)
  X?: string  // Black for text (default: #1a1a1a)
  Y?: string  // Yellow flame (default: #fbbf24)
  O?: string  // Orange flame (default: #f97316)
  [key: string]: string | undefined
}

/**
 * High score entry for local storage
 */
export interface HighScore {
  name: string
  score: number
  date: string
}

/**
 * Global high score from backend (optional)
 */
export interface GlobalHighScore {
  id: string
  player_name: string
  score: number
  gates_passed: number
  max_speed: number
  created_at: string
  rank: number
}

/**
 * Main configuration props for the ChangelogInvaders component
 */
export interface ChangelogInvadersConfig {
  // Required - Your branding
  /** Game title displayed on the title screen (e.g., "MY APP ODYSSEY") */
  gameTitle: string

  /** Version numbers that appear as stargate portals to fly through */
  versions: string[]

  // Optional - Subtitle
  /** Subtitle displayed below the game title (e.g., "— TO V2 —") */
  gameSubtitle?: string

  // Optional - Theming
  /** Custom color palette for invader types and accent color */
  colors?: Partial<ColorPalette>

  // Optional - Custom ship design
  /** Custom ship sprite as pixel art array */
  shipSprite?: ShipSprite

  /** Custom color mapping for ship sprite characters */
  shipColors?: ShipColors

  // Optional - Content customization
  /** Custom enemy invaders with type and display text */
  enemyItems?: EnemyItem[]

  /** Custom power-ups with type and display text */
  powerUpItems?: PowerUpItem[]

  // Optional - Backend integration
  /** API endpoint for high scores (GET returns scores, POST submits new score) */
  highscoresEndpoint?: string

  /** Local storage key for storing high scores locally */
  localStorageKey?: string

  // Optional - Behavior
  /** Enable or disable game audio (default: true) */
  enableSound?: boolean

  /** Show or hide the leaderboard panel (default: true) */
  enableLeaderboard?: boolean

  // Optional - Sizing
  /** Height of the game canvas in pixels (default: 280) */
  height?: number
}

// ============================================================================
// INTERNAL GAME STATE TYPES
// ============================================================================

/**
 * Current state of the game
 */
export type GameState = "demo" | "playing" | "gameover" | "highscore" | "lightspeed" | "victory"

/**
 * Internal invader object
 */
export interface Invader {
  id: number
  x: number
  y: number
  type: InvaderType
  text: string
  width: number
  frame: number
  blinkTimer: number
  isBlinking: boolean
}

/**
 * Internal power-up object
 */
export interface PowerUp {
  id: number
  x: number
  y: number
  type: PowerUpType
  text: string
}

/**
 * Internal bullet object
 */
export interface Bullet {
  id: number
  x: number
  y: number
  angle: number
  size: number
}

/**
 * Explosion/effect particle
 */
export interface Particle {
  id: number
  x: number
  y: number
  vx: number
  vy: number
  life: number
  color: string
  size?: number
}

/**
 * Background star
 */
export interface Star {
  x: number
  y: number
  speed: number
  brightness: number
}

/**
 * Stargate portal (version gate)
 */
export interface Spaceport {
  id: number
  y: number
  version: string
  gateX: number
  gateWidth: number
  passed: boolean
  missed: boolean
  passedFrame: number
}

/**
 * Floating text effect (bonuses, penalties)
 */
export interface FloatingText {
  id: number
  x: number
  y: number
  text: string
  life: number
  color: string
}

/**
 * Lightspeed animation star
 */
export interface LightspeedStar {
  x: number
  y: number
  speed: number
  length: number
}

/**
 * Keyboard input state
 */
export interface KeyState {
  left: boolean
  right: boolean
  space: boolean
  up: boolean
  down: boolean
}

/**
 * Complete game state reference
 */
export interface GameStateRef {
  gameState: GameState
  shipX: number
  shipSpeed: number
  weaponLevel: number
  score: number
  lives: number
  isInvincible: boolean
  invincibleUntil: number
  invaders: Invader[]
  powerUps: PowerUp[]
  bullets: Bullet[]
  particles: Particle[]
  stars: Star[]
  keys: KeyState
  lastShot: number
  nextInvaderId: number
  nextPowerUpId: number
  nextBulletId: number
  nextParticleId: number
  frameCount: number
  width: number
  height: number
  gameOverFrame: number
  screenShake: number
  highScoreName: string
  highScoreCharIndex: number
  highScores: HighScore[]
  isNewHighScore: boolean
  isGlobalHighScore: boolean
  gameSpeed: number
  gameStartFrame: number
  scoreMultiplier: number
  movementFrames: number
  escapedBugs: number
  escapePenalty: number
  screenFlash: string | null
  screenFlashAlpha: number
  lastTimeScore: number
  floatingTexts: FloatingText[]
  nextFloatingTextId: number
  spaceports: Spaceport[]
  nextSpaceportId: number
  lastSpaceportSpawn: number
  gateSpeedBonus: number
  lightspeedFrame: number
  lightspeedStars: LightspeedStar[]
  victoryFrame: number
}
