/**
 * Default ship sprite - A generic pixel-art spaceship
 * 18x16 pixels, designed to look good at 2x scale
 *
 * Character legend:
 * B = Black outline
 * W = White body
 * G = Gray (weapon mounts)
 * R = Red (accent/cockpit)
 * . = Transparent
 */
export const DEFAULT_SHIP_SPRITE = [
  "........BB........",  // Row 0: Top antenna
  ".......BWWB.......",  // Row 1: Cockpit top
  "......BWWWWB......",  // Row 2: Cockpit
  ".....BWWRRWWB.....",  // Row 3: Cockpit with red window
  "....BWWWWWWWWB....",  // Row 4: Upper body
  "...BWWWWWWWWWWB...",  // Row 5: Body
  "..BWWWWWWWWWWWWB..",  // Row 6: Body
  ".BWWWWWWWWWWWWWWB.",  // Row 7: Wide body
  "BWWWWWWWWWWWWWWWWB",  // Row 8: Widest body
  "BWWWGWWWWWWWWGWWWB",  // Row 9: Body with weapon mounts
  "BWWWGWWWWWWWWGWWWB",  // Row 10: Body with weapon mounts
  ".BWWGWWWWWWWWGWWB.",  // Row 11: Narrowing
  "..BWGGWWWWWWGGWB..",  // Row 12: Engine section
  "...BGGGWWWWGGGB...",  // Row 13: Engine
  "....BGGGGGGGB.....",  // Row 14: Engine exhaust
  ".....BBBBBBB......",  // Row 15: Bottom
]

/**
 * Flame sprites for exhaust animation
 */
export const FLAME_SPRITES = {
  flame1: [
    "..YY..",
    ".YOOY.",
    "YOOOOY",
    ".YRRY.",
    "..RR..",
  ],
  flame2: [
    ".YYYY.",
    "YOOOOY",
    ".YOOY.",
    "..RR..",
    "..R...",
  ],
  // Big flames for high weapon levels
  flameBig1: [
    "..YYYY..",
    ".YOOOOY.",
    "YOOOOOOY",
    "YOOOOOOY",
    ".YRRRY..",
    "..RRR...",
    "...R....",
  ],
  flameBig2: [
    ".YYYYYY.",
    "YOOOOOOY",
    "YOOOOOOY",
    ".YOOOY..",
    "..RRR...",
    "..RR....",
    "...R....",
  ],
}

/**
 * Power-up sprites
 */
export const POWERUP_SPRITES = {
  // Lightning bolt for weapon upgrades
  bolt: [
    "....XXX.",
    "...XXX..",
    "..XXX...",
    ".XXXXX..",
    "...XXX..",
    "..XXX...",
    ".XXX....",
    "XX......",
  ],
  // Star for lives display
  star: [
    "....X.....",
    "...XXX....",
    "XXXXXXXXXX",
    ".XXXXXXXX.",
    "..XXXXXX..",
    ".XXXX.XXX.",
    ".XXX...XX.",
    "XX......X.",
  ],
  starEmpty: [
    "....X.....",
    "...X.X....",
    "XX.X.X.XX.",
    ".X.....X..",
    "..X...X...",
    ".X.X.X.X..",
    ".X.....X..",
    "X.......X.",
  ],
}

/**
 * Weapon attachment positions for different weapon levels
 * These are drawn as simple rectangles next to the ship
 */
export const WEAPON_ATTACHMENTS = {
  level1: null, // No attachments - clean ship only
  level2: {
    // Simple gray rectangles on sides
    left: { x: -6, y: 6, w: 4, h: 8, color: "#4b5563" },
    right: { x: 34, y: 6, w: 4, h: 8, color: "#4b5563" },
  },
  level3: {
    // Longer side pods
    left: { x: -8, y: 4, w: 6, h: 12, color: "#4b5563" },
    right: { x: 34, y: 4, w: 6, h: 12, color: "#4b5563" },
  },
  level4: {
    // Side pods + small top turret
    left: { x: -8, y: 4, w: 6, h: 12, color: "#4b5563" },
    right: { x: 34, y: 4, w: 6, h: 12, color: "#4b5563" },
    top: { x: 12, y: -6, w: 8, h: 8, color: "#6b7280" },
  },
  level5: {
    // Full arsenal - bigger pods, barrels
    left: { x: -10, y: 2, w: 8, h: 16, color: "#374151" },
    right: { x: 34, y: 2, w: 8, h: 16, color: "#374151" },
    top: { x: 10, y: -8, w: 12, h: 10, color: "#4b5563" },
    barrelLeft: { x: -12, y: 0, w: 3, h: 6, color: "#1f2937" },
    barrelRight: { x: 41, y: 0, w: 3, h: 6, color: "#1f2937" },
  },
}
