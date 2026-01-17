"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import type {
  ChangelogInvadersConfig,
  GameState,
  Invader,
  HighScore,
  GlobalHighScore,
  GameStateRef,
  ShipColors,
} from "./types"
import { ChiptuneEngine } from "./engine/Audio"
import { DEFAULT_COLORS, BUG_COLORS, TYPE_CONFIG, DEFAULT_SHIP_COLORS, createBugColors } from "./defaults/colors"
import { DEFAULT_ENEMY_ITEMS } from "./defaults/enemies"
import { DEFAULT_POWERUP_ITEMS } from "./defaults/powerups"
import { DEFAULT_SHIP_SPRITE, FLAME_SPRITES, POWERUP_SPRITES, WEAPON_ATTACHMENTS } from "./defaults/ship"

// ============================================================================
// CONSTANTS
// ============================================================================

const HIGH_SCORE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 "
const DEFAULT_STORAGE_KEY = "changelog-invaders-high-scores"
const DEFAULT_HEIGHT = 280

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function loadHighScores(key: string): HighScore[] {
  if (typeof window === "undefined") return []
  try {
    const data = localStorage.getItem(key)
    if (data) {
      return JSON.parse(data)
    }
  } catch {
    // Ignore
  }
  return []
}

function saveHighScores(key: string, scores: HighScore[]) {
  if (typeof window === "undefined") return
  localStorage.setItem(key, JSON.stringify(scores.slice(0, 5)))
}

function isNewHighScore(score: number, highScores: HighScore[]): boolean {
  if (highScores.length < 5) return true
  return score > highScores[highScores.length - 1].score
}

function isGlobalHighScore(score: number, globalHighScores: GlobalHighScore[]): boolean {
  if (globalHighScores.length < 10) return true
  return score > globalHighScores[globalHighScores.length - 1].score
}

// ============================================================================
// MAIN COMPONENT
// ============================================================================

export function ChangelogInvaders(props: ChangelogInvadersConfig) {
  const {
    gameTitle,
    gameSubtitle = "",
    versions,
    colors: customColors,
    shipSprite = DEFAULT_SHIP_SPRITE,
    shipColors: customShipColors,
    enemyItems = DEFAULT_ENEMY_ITEMS,
    powerUpItems = DEFAULT_POWERUP_ITEMS,
    highscoresEndpoint,
    localStorageKey = DEFAULT_STORAGE_KEY,
    enableSound = true,
    enableLeaderboard = true,
    height = DEFAULT_HEIGHT,
  } = props

  // Merge colors with defaults
  const colors = { ...DEFAULT_COLORS, ...customColors }
  const bugColors = customColors ? createBugColors(customColors) : BUG_COLORS
  const shipColorMap: ShipColors = { ...DEFAULT_SHIP_COLORS, ...customShipColors }

  // Refs
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const audioRef = useRef<ChiptuneEngine | null>(null)
  const gameStateRef = useRef<GameStateRef>({
    gameState: "demo",
    shipX: 400,
    shipSpeed: 5,
    weaponLevel: 1,
    score: 0,
    lives: 3,
    isInvincible: false,
    invincibleUntil: 0,
    invaders: [],
    powerUps: [],
    bullets: [],
    particles: [],
    stars: [],
    keys: { left: false, right: false, space: false, up: false, down: false },
    lastShot: 0,
    nextInvaderId: 0,
    nextPowerUpId: 0,
    nextBulletId: 0,
    nextParticleId: 0,
    frameCount: 0,
    width: 800,
    height: height,
    gameOverFrame: 0,
    screenShake: 0,
    highScoreName: "",
    highScoreCharIndex: 0,
    highScores: [],
    isNewHighScore: false,
    isGlobalHighScore: false,
    gameSpeed: 1,
    gameStartFrame: 0,
    scoreMultiplier: 1,
    movementFrames: 0,
    escapedBugs: 0,
    escapePenalty: 25,
    screenFlash: null,
    screenFlashAlpha: 0,
    lastTimeScore: 0,
    floatingTexts: [],
    nextFloatingTextId: 0,
    spaceports: [],
    nextSpaceportId: 0,
    lastSpaceportSpawn: 0,
    gateSpeedBonus: 0,
    lightspeedFrame: 0,
    lightspeedStars: [],
    victoryFrame: 0,
  })

  // State
  const [isClient, setIsClient] = useState(false)
  const [gameState, setGameState] = useState<GameState>("demo")
  const [_score, setScore] = useState(0)
  const [_weaponLevel, setWeaponLevel] = useState(1)
  const [_lives, setLives] = useState(3)
  const [isMuted, setIsMuted] = useState(!enableSound)
  const [showControls, setShowControls] = useState(true)
  const [globalHighScores, setGlobalHighScores] = useState<GlobalHighScore[]>([])
  const [_isSubmittingScore, setIsSubmittingScore] = useState(false)
  const [_playerRank, setPlayerRank] = useState<number | null>(null)
  const globalHighScoresRef = useRef<GlobalHighScore[]>([])

  // Keep ref in sync with state
  useEffect(() => {
    globalHighScoresRef.current = globalHighScores
  }, [globalHighScores])

  // Fetch global high scores
  const fetchGlobalHighScores = useCallback(async () => {
    if (!highscoresEndpoint) return
    try {
      const response = await fetch(highscoresEndpoint)
      if (response.ok) {
        const data = await response.json()
        setGlobalHighScores(data.highScores || [])
      }
    } catch {
      // Silently fail
    }
  }, [highscoresEndpoint])

  // Submit score to backend
  const submitScoreToDatabase = useCallback(async (playerName: string, finalScore: number) => {
    if (!highscoresEndpoint) return
    setIsSubmittingScore(true)
    try {
      const state = gameStateRef.current
      const response = await fetch(highscoresEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          playerName,
          score: finalScore,
          gatesPassed: state.spaceports.filter(sp => sp.passed).length,
          maxSpeed: state.gameSpeed,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        if (data.isTop10) {
          setPlayerRank(data.rank)
        }
        await fetchGlobalHighScores()
      }
    } catch {
      // Silently fail
    } finally {
      setIsSubmittingScore(false)
    }
  }, [highscoresEndpoint, fetchGlobalHighScores])

  // Initialize
  useEffect(() => {
    setIsClient(true)
    if (enableSound) {
      audioRef.current = new ChiptuneEngine()
    }
    gameStateRef.current.highScores = loadHighScores(localStorageKey)

    if (highscoresEndpoint) {
      fetchGlobalHighScores()
    }

    const state = gameStateRef.current
    state.stars = Array.from({ length: 50 }, () => ({
      x: Math.random() * state.width,
      y: Math.random() * state.height,
      speed: Math.random() * 2 + 0.5,
      brightness: Math.random() * 0.5 + 0.3,
    }))

    return () => {
      audioRef.current?.stop()
    }
  }, [enableSound, localStorageKey, highscoresEndpoint, fetchGlobalHighScores])

  // Resize handling
  useEffect(() => {
    const container = containerRef.current
    const canvas = canvasRef.current
    if (!container || !canvas) return

    const updateSize = () => {
      let width = container.offsetWidth
      if (width === 0) width = 800
      width = Math.min(width, 900)

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        gameStateRef.current.width = width
        gameStateRef.current.height = height
        gameStateRef.current.shipX = width / 2

        gameStateRef.current.stars = Array.from({ length: 50 }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          speed: Math.random() * 2 + 0.5,
          brightness: Math.random() * 0.5 + 0.3,
        }))
      }
    }

    updateSize()

    const resizeObserver = new ResizeObserver(() => updateSize())
    resizeObserver.observe(container)
    window.addEventListener("resize", updateSize)

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener("resize", updateSize)
    }
  }, [height])

  // Keyboard handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const state = gameStateRef.current

      if (state.gameState === "highscore") {
        if (e.code === "ArrowLeft") {
          e.preventDefault()
          state.highScoreCharIndex = Math.max(0, state.highScoreCharIndex - 1)
          if (!isMuted) audioRef.current?.playSfx("letter")
        }
        if (e.code === "ArrowRight") {
          e.preventDefault()
          state.highScoreCharIndex = Math.min(HIGH_SCORE_CHARS.length - 1, state.highScoreCharIndex + 1)
          if (!isMuted) audioRef.current?.playSfx("letter")
        }
        if (e.code === "ArrowUp") {
          e.preventDefault()
          state.highScoreCharIndex = (state.highScoreCharIndex - 10 + HIGH_SCORE_CHARS.length) % HIGH_SCORE_CHARS.length
          if (!isMuted) audioRef.current?.playSfx("letter")
        }
        if (e.code === "ArrowDown") {
          e.preventDefault()
          state.highScoreCharIndex = (state.highScoreCharIndex + 10) % HIGH_SCORE_CHARS.length
          if (!isMuted) audioRef.current?.playSfx("letter")
        }
        if (e.code === "Space") {
          e.preventDefault()
          const char = HIGH_SCORE_CHARS[state.highScoreCharIndex]
          if (state.highScoreName.length < 10) {
            state.highScoreName += char
            if (!isMuted) audioRef.current?.playSfx("powerup")
          }
        }
        if (e.code === "Backspace") {
          e.preventDefault()
          state.highScoreName = state.highScoreName.slice(0, -1)
          if (!isMuted) audioRef.current?.playSfx("letter")
        }
        if (e.code === "Enter") {
          e.preventDefault()
          const name = state.highScoreName.trim() || "AAA"
          const finalScore = state.score
          const newScore: HighScore = {
            name,
            score: finalScore,
            date: new Date().toISOString().split("T")[0],
          }
          state.highScores.push(newScore)
          state.highScores.sort((a, b) => b.score - a.score)
          state.highScores = state.highScores.slice(0, 5)
          saveHighScores(localStorageKey, state.highScores)
          if (state.isGlobalHighScore && highscoresEndpoint) {
            submitScoreToDatabase(name, finalScore)
          }
          resetGame()
          if (!isMuted) audioRef.current?.playSfx("powerup")
        }
        return
      }

      if (state.gameState === "gameover") {
        if (state.frameCount - state.gameOverFrame > 60) {
          if (e.code === "Space") {
            e.preventDefault()
            if (state.isNewHighScore || state.isGlobalHighScore) {
              state.gameState = "highscore"
              state.highScoreName = ""
              state.highScoreCharIndex = 0
              setGameState("highscore")
            } else {
              resetGame()
              startPlaying()
            }
          }
        }
        return
      }

      if (state.gameState === "victory") {
        if (state.frameCount - state.victoryFrame > 60) {
          if (e.code === "Space") {
            e.preventDefault()
            state.gameState = "highscore"
            state.highScoreName = ""
            state.highScoreCharIndex = 0
            setGameState("highscore")
          }
        }
        return
      }

      if (state.gameState === "lightspeed") {
        return
      }

      if (e.code === "ArrowLeft" || e.code === "KeyA") {
        state.keys.left = true
        if (state.gameState === "demo") startPlaying()
      }
      if (e.code === "ArrowRight" || e.code === "KeyD") {
        state.keys.right = true
        if (state.gameState === "demo") startPlaying()
      }
      if (e.code === "Space") {
        e.preventDefault()
        state.keys.space = true
        if (state.gameState === "demo") startPlaying()
      }
      if (e.code === "Escape") {
        resetGame()
      }
      if (e.code === "KeyM") {
        toggleMute()
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      const state = gameStateRef.current
      if (e.code === "ArrowLeft" || e.code === "KeyA") state.keys.left = false
      if (e.code === "ArrowRight" || e.code === "KeyD") state.keys.right = false
      if (e.code === "Space") state.keys.space = false
    }

    window.addEventListener("keydown", handleKeyDown)
    window.addEventListener("keyup", handleKeyUp)
    return () => {
      window.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("keyup", handleKeyUp)
    }
  }, [isMuted, localStorageKey, highscoresEndpoint, submitScoreToDatabase])

  const resetGame = useCallback(() => {
    const state = gameStateRef.current
    state.gameState = "demo"
    state.score = 0
    state.lives = 3
    state.weaponLevel = 1
    state.gameSpeed = 1
    state.isInvincible = false
    state.invincibleUntil = 0
    state.invaders = []
    state.powerUps = []
    state.bullets = []
    state.particles = []
    state.isNewHighScore = false
    state.highScoreName = ""
    state.highScoreCharIndex = 0
    state.gameStartFrame = 0
    state.scoreMultiplier = 1
    state.movementFrames = 0
    state.escapedBugs = 0
    state.escapePenalty = 25
    state.screenFlash = null
    state.screenFlashAlpha = 0
    state.lastTimeScore = 0
    state.floatingTexts = []
    state.spaceports = []
    state.nextSpaceportId = 0
    state.lastSpaceportSpawn = 0
    state.gateSpeedBonus = 0
    state.lightspeedFrame = 0
    state.lightspeedStars = []
    state.victoryFrame = 0
    setGameState("demo")
    setScore(0)
    setLives(3)
    setWeaponLevel(1)
    audioRef.current?.stop()
  }, [])

  const startPlaying = useCallback(() => {
    const state = gameStateRef.current
    state.gameState = "playing"
    state.score = 0
    state.lives = 3
    state.weaponLevel = 1
    state.gameSpeed = 1
    state.gameStartFrame = state.frameCount
    state.escapePenalty = 25
    state.escapedBugs = 0
    state.isInvincible = false
    state.invincibleUntil = 0
    state.invaders = []
    state.powerUps = []
    state.bullets = []
    setGameState("playing")
    setScore(0)
    setLives(3)
    setWeaponLevel(1)
    setShowControls(false)

    if (!isMuted && audioRef.current) {
      audioRef.current.setIntensity(1)
      audioRef.current.start()
    }
  }, [isMuted])

  const toggleMute = useCallback(() => {
    setIsMuted(m => {
      const newMuted = !m
      if (newMuted) {
        audioRef.current?.stop()
      } else if (gameStateRef.current.gameState === "playing") {
        audioRef.current?.setIntensity(gameStateRef.current.weaponLevel)
        audioRef.current?.start()
      }
      return newMuted
    })
  }, [])

  // Spawn invaders and power-ups
  useEffect(() => {
    const spawnInvader = () => {
      const state = gameStateRef.current
      if (state.gameState !== "playing" && state.gameState !== "demo") return

      const item = enemyItems[Math.floor(Math.random() * enemyItems.length)]
      const width = Math.max(item.text.length * 6 + 30, 60)

      state.invaders.push({
        id: state.nextInvaderId++,
        x: Math.random() * (state.width - width - 40) + 20,
        y: -50,
        type: item.type,
        text: item.text,
        width,
        frame: 0,
        blinkTimer: Math.floor(Math.random() * 120) + 60,
        isBlinking: false,
      })
    }

    const spawnPowerUp = () => {
      const state = gameStateRef.current
      if (state.gameState !== "playing" && state.gameState !== "demo") return

      const item = powerUpItems[Math.floor(Math.random() * powerUpItems.length)]

      state.powerUps.push({
        id: state.nextPowerUpId++,
        x: Math.random() * (state.width - 100) + 50,
        y: -40,
        type: item.type,
        text: item.text,
      })
    }

    for (let i = 0; i < 3; i++) {
      setTimeout(spawnInvader, i * 600)
    }

    const invaderInterval = setInterval(spawnInvader, 2000)
    const powerUpInterval = setInterval(spawnPowerUp, 7000)

    setTimeout(spawnPowerUp, 2500)

    return () => {
      clearInterval(invaderInterval)
      clearInterval(powerUpInterval)
    }
  }, [enemyItems, powerUpItems])

  // Drawing functions
  const drawSprite = useCallback((
    ctx: CanvasRenderingContext2D,
    sprite: string[],
    x: number,
    y: number,
    pixelSize: number,
    color: string
  ) => {
    ctx.fillStyle = color
    sprite.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] === "X") {
          ctx.fillRect(x + rx * pixelSize, y + ry * pixelSize, pixelSize, pixelSize)
        }
      }
    })
  }, [])

  const drawColorSprite = useCallback((
    ctx: CanvasRenderingContext2D,
    sprite: string[],
    x: number,
    y: number,
    pixelSize: number
  ) => {
    sprite.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        const char = row[rx]
        const color = shipColorMap[char]
        if (color) {
          ctx.fillStyle = color
          ctx.fillRect(x + rx * pixelSize, y + ry * pixelSize, pixelSize, pixelSize)
        }
      }
    })
  }, [shipColorMap])

  const drawPixelBug = useCallback((
    ctx: CanvasRenderingContext2D,
    inv: Invader,
    _frameCount: number
  ) => {
    const invColors = bugColors[inv.type] || BUG_COLORS[inv.type]
    const { x, y, width, text, frame, isBlinking } = inv
    const pixelSize = 3

    const legWiggle = Math.sin(frame * 0.2) * 3
    const sway = Math.sin(frame * 0.08) * 2

    const bodyHeight = Math.ceil(24 / pixelSize) * pixelSize
    const bodyWidth = width
    const bodyX = x + sway
    const bodyY = y + 8

    // Antennas
    ctx.fillStyle = invColors.outline
    const antL = bodyX + bodyWidth / 2 - 8
    const antR = bodyX + bodyWidth / 2 + 6
    for (let i = 0; i < 4; i++) {
      ctx.fillRect(antL - i, bodyY - 3 - i * 3, pixelSize, pixelSize)
      ctx.fillRect(antR + i, bodyY - 3 - i * 3, pixelSize, pixelSize)
    }
    ctx.fillStyle = invColors.body
    ctx.fillRect(antL - 3, bodyY - 15, pixelSize + 1, pixelSize + 1)
    ctx.fillRect(antR + 3, bodyY - 15, pixelSize + 1, pixelSize + 1)

    // Body
    ctx.fillStyle = invColors.body
    for (let py = 0; py < bodyHeight; py += pixelSize) {
      for (let px = 0; px < bodyWidth; px += pixelSize) {
        const isCorner = (py < pixelSize && (px < pixelSize || px >= bodyWidth - pixelSize)) ||
                         (py >= bodyHeight - pixelSize && (px < pixelSize || px >= bodyWidth - pixelSize))
        if (!isCorner) {
          ctx.fillRect(bodyX + px, bodyY + py, pixelSize, pixelSize)
        }
      }
    }

    // Outline
    ctx.fillStyle = invColors.outline
    for (let px = pixelSize; px < bodyWidth - pixelSize; px += pixelSize) {
      ctx.fillRect(bodyX + px, bodyY, pixelSize, pixelSize)
      ctx.fillRect(bodyX + px, bodyY + bodyHeight - pixelSize, pixelSize, pixelSize)
    }
    for (let py = pixelSize; py < bodyHeight - pixelSize; py += pixelSize) {
      ctx.fillRect(bodyX, bodyY + py, pixelSize, pixelSize)
      ctx.fillRect(bodyX + bodyWidth - pixelSize, bodyY + py, pixelSize, pixelSize)
    }

    // Eyes
    const eyeY = bodyY + 6
    const eyeL = bodyX + bodyWidth / 2 - 10
    const eyeR = bodyX + bodyWidth / 2 + 6

    ctx.fillStyle = invColors.eyes
    ctx.fillRect(eyeL, eyeY, pixelSize * 2, pixelSize * 2)
    ctx.fillRect(eyeR, eyeY, pixelSize * 2, pixelSize * 2)

    if (!isBlinking) {
      ctx.fillStyle = invColors.pupil
      ctx.fillRect(eyeL + pixelSize, eyeY + pixelSize, pixelSize, pixelSize)
      ctx.fillRect(eyeR + pixelSize, eyeY + pixelSize, pixelSize, pixelSize)
    }

    // Text
    ctx.fillStyle = "#ffffff"
    ctx.font = "bold 8px 'Courier New', monospace"
    ctx.textAlign = "center"
    ctx.fillText(text, bodyX + bodyWidth / 2, bodyY + bodyHeight - 5)
    ctx.textAlign = "left"

    // Arms
    ctx.fillStyle = invColors.outline
    const armY = bodyY + 8
    ctx.fillRect(bodyX - pixelSize * 2 + legWiggle, armY, pixelSize, pixelSize)
    ctx.fillRect(bodyX - pixelSize * 3 + legWiggle, armY + pixelSize, pixelSize, pixelSize)
    ctx.fillRect(bodyX + bodyWidth + pixelSize - legWiggle, armY, pixelSize, pixelSize)
    ctx.fillRect(bodyX + bodyWidth + pixelSize * 2 - legWiggle, armY + pixelSize, pixelSize, pixelSize)

    // Legs
    const legY = bodyY + bodyHeight
    const legSpacing = bodyWidth / 5
    for (let i = 1; i <= 4; i++) {
      const legX = bodyX + legSpacing * i - pixelSize
      const wiggle = (i % 2 === 0 ? legWiggle : -legWiggle)
      ctx.fillRect(legX, legY, pixelSize, pixelSize)
      ctx.fillRect(legX + wiggle, legY + pixelSize, pixelSize, pixelSize)
      ctx.fillRect(legX + wiggle * 1.5, legY + pixelSize * 2, pixelSize, pixelSize)
    }
  }, [bugColors])

  // Main game loop
  useEffect(() => {
    if (!isClient) return

    let animationId: number
    const state = gameStateRef.current
    const finalVersion = versions[versions.length - 1]

    const gameLoop = () => {
      const canvas = canvasRef.current
      const ctx = canvas?.getContext("2d")
      if (!canvas || !ctx) {
        animationId = requestAnimationFrame(gameLoop)
        return
      }

      state.frameCount++
      const { width, height } = state

      // Calculate game speed
      const elapsedFrames = state.gameState === "playing" ? state.frameCount - state.gameStartFrame : 0
      const timeSpeedBonus = elapsedFrames / 300 * 0.2
      const weaponSpeedBonus = (state.weaponLevel - 1) * 0.15
      const gateBonus = state.gateSpeedBonus
      const speedMultiplier = 1 + timeSpeedBonus + weaponSpeedBonus + gateBonus
      state.gameSpeed = speedMultiplier

      // Screen shake
      let shakeX = 0
      let shakeY = 0
      if (state.screenShake > 0) {
        shakeX = (Math.random() - 0.5) * state.screenShake * 2
        shakeY = (Math.random() - 0.5) * state.screenShake * 2
        state.screenShake *= 0.9
        if (state.screenShake < 0.5) state.screenShake = 0
      }

      ctx.save()
      ctx.translate(shakeX, shakeY)

      ctx.fillStyle = "#0a0a0b"
      ctx.fillRect(-10, -10, width + 20, height + 20)

      // Stars
      state.stars.forEach(star => {
        star.y += star.speed * speedMultiplier
        if (star.y > height) {
          star.y = 0
          star.x = Math.random() * width
        }
        ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`
        ctx.fillRect(Math.floor(star.x), Math.floor(star.y), 2, 2)
      })

      // Draw spaceports (stargate portals)
      state.spaceports.forEach(sp => {
        const alpha = Math.min(1, Math.min(sp.y / 50, (height - sp.y) / 50))
        const gateRadius = sp.gateWidth / 2 + 15

        const baseColor = sp.passed ? [34, 197, 94] : sp.missed ? [239, 68, 68] : [59, 130, 246]
        const glowColor = sp.passed ? [134, 239, 172] : sp.missed ? [252, 165, 165] : [147, 197, 253]

        // Barrier lines
        ctx.strokeStyle = `rgba(${baseColor.join(",")}, ${alpha * 0.3})`
        ctx.lineWidth = 2
        ctx.setLineDash([8, 8])
        ctx.beginPath()
        ctx.moveTo(0, sp.y)
        ctx.lineTo(sp.gateX - sp.gateWidth / 2 - 20, sp.y)
        ctx.moveTo(sp.gateX + sp.gateWidth / 2 + 20, sp.y)
        ctx.lineTo(width, sp.y)
        ctx.stroke()
        ctx.setLineDash([])

        // Outer ring
        ctx.beginPath()
        ctx.arc(sp.gateX, sp.y, gateRadius, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(${baseColor.join(",")}, ${alpha * 0.9})`
        ctx.lineWidth = 8
        ctx.stroke()

        // Outer glow
        ctx.beginPath()
        ctx.arc(sp.gateX, sp.y, gateRadius + 4, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(${glowColor.join(",")}, ${alpha * 0.4})`
        ctx.lineWidth = 4
        ctx.stroke()

        // Chevrons
        const chevronCount = 7
        for (let i = 0; i < chevronCount; i++) {
          const angle = (Math.PI * 2 * i) / chevronCount - Math.PI / 2
          const chevronX = sp.gateX + Math.cos(angle) * gateRadius
          const chevronY = sp.y + Math.sin(angle) * gateRadius

          const pulse = sp.passed || sp.missed ? 1 : (Math.sin(state.frameCount * 0.1 + i) * 0.3 + 0.7)
          ctx.beginPath()
          ctx.arc(chevronX, chevronY, 6, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(${glowColor.join(",")}, ${alpha * pulse})`
          ctx.fill()

          ctx.beginPath()
          ctx.arc(chevronX, chevronY, 3, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`
          ctx.fill()
        }

        // Event horizon
        if (!sp.passed && !sp.missed) {
          const time = state.frameCount * 0.05
          for (let ring = 3; ring >= 0; ring--) {
            const rippleRadius = (gateRadius - 15) * (0.3 + ring * 0.2 + Math.sin(time + ring) * 0.1)
            const rippleAlpha = (0.15 - ring * 0.03) * alpha
            ctx.beginPath()
            ctx.arc(sp.gateX, sp.y, rippleRadius, 0, Math.PI * 2)
            ctx.fillStyle = `rgba(${glowColor.join(",")}, ${rippleAlpha})`
            ctx.fill()
          }

          const shimmer = Math.sin(state.frameCount * 0.2) * 0.2 + 0.3
          ctx.beginPath()
          ctx.arc(sp.gateX, sp.y, gateRadius - 20, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(${baseColor.join(",")}, ${shimmer * alpha})`
          ctx.fill()
        } else if (sp.passed) {
          ctx.beginPath()
          ctx.arc(sp.gateX, sp.y, gateRadius - 15, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(34, 197, 94, ${0.3 * alpha})`
          ctx.fill()
        }

        // Inner ring
        ctx.beginPath()
        ctx.arc(sp.gateX, sp.y, gateRadius - 12, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(${baseColor.join(",")}, ${alpha * 0.6})`
        ctx.lineWidth = 2
        ctx.stroke()

        // Version label
        if (sp.passed && sp.passedFrame > 0) {
          const passedTime = state.frameCount - sp.passedFrame
          const glowIntensity = Math.max(0, 1 - passedTime / 60)
          const scale = 1 + glowIntensity * 0.5

          ctx.save()
          ctx.translate(sp.gateX, sp.y - gateRadius - 12)
          ctx.scale(scale, scale)
          ctx.shadowColor = "#22c55e"
          ctx.shadowBlur = 20 * glowIntensity
          ctx.fillStyle = `rgba(34, 197, 94, ${alpha})`
          ctx.font = "bold 14px 'Courier New', monospace"
          ctx.textAlign = "center"
          ctx.fillText(`⟨ ${sp.version} ⟩`, 0, 0)
          ctx.shadowBlur = 0
          ctx.restore()
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`
          ctx.font = "bold 11px 'Courier New', monospace"
          ctx.textAlign = "center"
          ctx.fillText(`⟨ ${sp.version} ⟩`, sp.gateX, sp.y - gateRadius - 12)
        }
        ctx.textAlign = "left"

        ctx.fillStyle = sp.passed ? `rgba(34, 197, 94, ${alpha * 0.8})` : `rgba(${baseColor.join(",")}, ${alpha * 0.8})`
        ctx.font = "bold 8px 'Courier New', monospace"
        ctx.textAlign = "center"
        ctx.fillText(sp.passed ? "CLEARED!" : "STARGATE", sp.gateX, sp.y + gateRadius + 16)
        ctx.textAlign = "left"
      })

      // Demo mode AI
      if (state.gameState === "demo") {
        const activeInvaders = state.invaders.filter(inv => inv.y > 0 && inv.y < height - 80)
        if (activeInvaders.length > 0) {
          const closest = activeInvaders.reduce((a, b) =>
            Math.abs(a.x + a.width / 2 - state.shipX) < Math.abs(b.x + b.width / 2 - state.shipX) ? a : b
          )
          const targetX = closest.x + closest.width / 2
          const diff = targetX - state.shipX
          if (Math.abs(diff) > 10) {
            state.shipX += diff > 0 ? 4 : -4
          }
          if (Math.abs(diff) < 50 && state.frameCount - state.lastShot > 20) {
            shootBullet()
          }
        }
      } else if (state.gameState === "playing") {
        // Time-based scoring
        if (state.frameCount % 30 === 0) {
          state.score += Math.floor(1 * state.scoreMultiplier)
          setScore(state.score)
          if (!isMuted && audioRef.current?.playing) {
            audioRef.current.setIntensity(state.weaponLevel, speedMultiplier)
          }
        }

        // Movement multiplier
        const isMoving = state.keys.left || state.keys.right
        if (isMoving) {
          state.movementFrames++
          if (state.movementFrames > 30) {
            state.scoreMultiplier = Math.min(5, 1 + Math.floor(state.movementFrames / 60))
          }
        } else {
          state.movementFrames = Math.max(0, state.movementFrames - 2)
          if (state.movementFrames === 0) {
            state.scoreMultiplier = 1
          }
        }

        // Ship movement
        const moveSpeed = state.shipSpeed * speedMultiplier * 1.2
        if (state.keys.left) state.shipX -= moveSpeed
        if (state.keys.right) state.shipX += moveSpeed
        state.shipX = Math.max(30, Math.min(width - 30, state.shipX))

        // Fire rate
        const baseFireRate = Math.max(6, 14 - state.weaponLevel * 2)
        const fireRate = Math.max(3, baseFireRate / speedMultiplier)
        if (state.keys.space && state.frameCount - state.lastShot > fireRate) {
          shootBullet()
        }

        if (state.isInvincible && state.frameCount > state.invincibleUntil) {
          state.isInvincible = false
        }
      }

      // Update invaders
      const invaderSpeed = 1.2 * speedMultiplier
      state.invaders.forEach(inv => {
        inv.y += invaderSpeed
        inv.frame++

        inv.blinkTimer--
        if (inv.blinkTimer <= 0) {
          if (inv.isBlinking) {
            inv.isBlinking = false
            inv.blinkTimer = Math.floor(Math.random() * 100) + 50
          } else {
            inv.isBlinking = true
            inv.blinkTimer = 5
          }
        }
      })

      // Collision detection
      const bulletsToRemove = new Set<number>()
      const invadersToRemove = new Set<number>()

      state.bullets.forEach(bullet => {
        state.invaders.forEach(inv => {
          if (invadersToRemove.has(inv.id)) return

          const hitboxX = inv.x
          const hitboxY = inv.y + 5
          const hitboxW = inv.width
          const hitboxH = 30

          if (
            bullet.x > hitboxX - bullet.size &&
            bullet.x < hitboxX + hitboxW + bullet.size &&
            bullet.y > hitboxY &&
            bullet.y < hitboxY + hitboxH
          ) {
            bulletsToRemove.add(bullet.id)
            invadersToRemove.add(inv.id)

            if (!isMuted) audioRef.current?.playSfx("explosion")
            state.score += TYPE_CONFIG[inv.type].points * state.weaponLevel
            setScore(state.score)

            for (let i = 0; i < 15; i++) {
              const angle = (Math.PI * 2 * i) / 15
              state.particles.push({
                id: state.nextParticleId++,
                x: inv.x + inv.width / 2,
                y: inv.y + 15,
                vx: Math.cos(angle) * (Math.random() * 5 + 2),
                vy: Math.sin(angle) * (Math.random() * 5 + 2),
                life: 35,
                color: TYPE_CONFIG[inv.type].pixelColor,
              })
            }
          }
        })
      })

      // Ship collision
      if (state.gameState === "playing" && !state.isInvincible) {
        const shipY = height - 55
        const shipHitbox = { x: state.shipX - 14, y: shipY, w: 28, h: 36 }

        state.invaders.forEach(inv => {
          if (invadersToRemove.has(inv.id)) return

          const bugHitbox = { x: inv.x, y: inv.y + 5, w: inv.width, h: 30 }

          if (
            shipHitbox.x < bugHitbox.x + bugHitbox.w &&
            shipHitbox.x + shipHitbox.w > bugHitbox.x &&
            shipHitbox.y < bugHitbox.y + bugHitbox.h &&
            shipHitbox.y + shipHitbox.h > bugHitbox.y
          ) {
            state.lives--
            setLives(state.lives)
            invadersToRemove.add(inv.id)

            if (!isMuted) audioRef.current?.playSfx("hit")
            state.screenShake = 10

            for (let i = 0; i < 10; i++) {
              state.particles.push({
                id: state.nextParticleId++,
                x: state.shipX,
                y: shipY + 20,
                vx: (Math.random() - 0.5) * 8,
                vy: (Math.random() - 0.5) * 8,
                life: 25,
                color: colors.accent,
              })
            }

            if (state.lives <= 0) {
              state.gameState = "gameover"
              state.gameOverFrame = state.frameCount
              state.isNewHighScore = isNewHighScore(state.score, state.highScores)
              state.isGlobalHighScore = highscoresEndpoint ? isGlobalHighScore(state.score, globalHighScoresRef.current) : false
              setGameState("gameover")
              audioRef.current?.stop()
              if (!isMuted) audioRef.current?.playSfx("gameover")

              state.screenShake = 18
              for (let i = 0; i < 40; i++) {
                const angle = (Math.PI * 2 * i) / 40
                state.particles.push({
                  id: state.nextParticleId++,
                  x: state.shipX,
                  y: shipY + 20,
                  vx: Math.cos(angle) * (Math.random() * 8 + 4),
                  vy: Math.sin(angle) * (Math.random() * 8 + 4),
                  life: 60,
                  color: [colors.accent, "#fbbf24", "#f97316", "#ffffff"][Math.floor(Math.random() * 4)],
                })
              }
            } else {
              state.isInvincible = true
              state.invincibleUntil = state.frameCount + 90
            }
          }
        })
      }

      state.bullets = state.bullets.filter(b => !bulletsToRemove.has(b.id))

      // Bug escape penalty
      state.invaders.forEach(inv => {
        if (!invadersToRemove.has(inv.id) && inv.y > height + 30 && state.gameState === "playing") {
          state.escapedBugs++

          const penalty = state.escapePenalty
          state.score = Math.max(0, state.score - penalty)
          setScore(state.score)

          state.escapePenalty += 5
          state.scoreMultiplier = 1
          state.movementFrames = 0

          state.screenFlash = "#ff0000"
          state.screenFlashAlpha = 0.3

          state.floatingTexts.push({
            id: state.nextFloatingTextId++,
            x: inv.x + inv.width / 2,
            y: height - 20,
            text: `-${penalty}`,
            life: 45,
            color: colors.accent,
          })

          if (!isMuted) audioRef.current?.playSfx("escape")

          invadersToRemove.add(inv.id)
        }
      })

      state.invaders = state.invaders.filter(inv => !invadersToRemove.has(inv.id) && inv.y < height + 60)

      // Power-ups
      state.powerUps = state.powerUps.filter(pu => {
        pu.y += 1 * speedMultiplier

        if (state.gameState === "playing") {
          const dist = Math.abs(pu.x + 40 - state.shipX)
          if (pu.y > height - 70 && pu.y < height - 15 && dist < 50) {
            if (!isMuted) audioRef.current?.playSfx("powerup")

            if (pu.type === "weapon" && state.weaponLevel < 5) {
              state.weaponLevel++
              setWeaponLevel(state.weaponLevel)
              audioRef.current?.setIntensity(state.weaponLevel)
            }

            state.score += 100 * state.weaponLevel
            setScore(state.score)

            for (let i = 0; i < 12; i++) {
              state.particles.push({
                id: state.nextParticleId++,
                x: pu.x + 30,
                y: pu.y + 15,
                vx: (Math.random() - 0.5) * 8,
                vy: -Math.random() * 5 - 3,
                life: 30,
                color: "#fbbf24",
              })
            }
            return false
          }
        }

        return pu.y < height + 40
      })

      // Bullets
      const baseBulletSpeed = 12 + state.weaponLevel * 2
      const bulletSpeed = Math.min(28, baseBulletSpeed * Math.min(speedMultiplier, 2.0))
      state.bullets = state.bullets.filter(bullet => {
        bullet.y -= bulletSpeed
        bullet.x += Math.sin(bullet.angle) * Math.min(6, 4 * speedMultiplier)
        return bullet.y > -10
      })

      // Particles
      state.particles = state.particles.filter(p => {
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.12
        p.life--
        return p.life > 0
      })

      // Floating texts
      state.floatingTexts = state.floatingTexts.filter(ft => {
        ft.y -= 1.5
        ft.life--
        return ft.life > 0
      })

      // Spaceports spawning
      if (state.gameState === "playing" && state.frameCount - state.lastSpaceportSpawn > 480) {
        const versionIndex = state.nextSpaceportId % versions.length
        const baseWidth = 160
        const minWidth = 80
        const gateWidth = Math.max(minWidth, baseWidth - (state.gateSpeedBonus * 8))
        const margin = 100
        const gateX = margin + Math.random() * (width - margin * 2)

        state.spaceports.push({
          id: state.nextSpaceportId++,
          y: -30,
          version: versions[versionIndex],
          gateX,
          gateWidth,
          passed: false,
          missed: false,
          passedFrame: 0,
        })
        state.lastSpaceportSpawn = state.frameCount
      }

      // Update spaceports
      const shipY = height - 55
      state.spaceports = state.spaceports.filter(sp => {
        sp.y += 1.0 * speedMultiplier

        const gateRadius = sp.gateWidth / 2 + 15
        if (!sp.passed && !sp.missed && sp.y > shipY - gateRadius && sp.y < shipY + gateRadius) {
          const dx = state.shipX - sp.gateX
          const dy = shipY - sp.y
          const distanceFromCenter = Math.sqrt(dx * dx + dy * dy)

          if (distanceFromCenter < gateRadius - 15) {
            sp.passed = true
            sp.passedFrame = state.frameCount
            state.gateSpeedBonus += 0.1
            state.score += 150 * Math.ceil(speedMultiplier)
            setScore(state.score)

            // Check for final version - VICTORY!
            if (sp.version === finalVersion) {
              state.gameState = "lightspeed"
              state.lightspeedFrame = state.frameCount
              state.lightspeedStars = Array.from({ length: 100 }, () => ({
                x: Math.random() * width,
                y: Math.random() * height,
                speed: Math.random() * 20 + 10,
                length: Math.random() * 50 + 20,
              }))
              setGameState("lightspeed")
              audioRef.current?.stop()
              state.score += 5000
              setScore(state.score)
              state.isNewHighScore = isNewHighScore(state.score, state.highScores)
              state.isGlobalHighScore = highscoresEndpoint ? isGlobalHighScore(state.score, globalHighScoresRef.current) : false
            } else {
              if (!isMuted) audioRef.current?.playSfx("powerup")
              state.floatingTexts.push({
                id: state.nextFloatingTextId++,
                x: sp.gateX,
                y: sp.y - 20,
                text: `+10% SPEED`,
                life: 60,
                color: "#22c55e",
              })
            }

            for (let i = 0; i < 8; i++) {
              state.particles.push({
                id: state.nextParticleId++,
                x: state.shipX,
                y: shipY,
                vx: (Math.random() - 0.5) * 6,
                vy: -Math.random() * 4 - 2,
                life: 25,
                color: "#22c55e",
              })
            }
          }
        }

        if (!sp.passed && !sp.missed && sp.y > shipY + gateRadius + 10) {
          sp.missed = true
          state.lives--
          setLives(state.lives)

          if (!isMuted) audioRef.current?.playSfx("hit")
          state.screenFlash = "#ff0000"
          state.screenFlashAlpha = 0.4
          state.screenShake = 8
          state.floatingTexts.push({
            id: state.nextFloatingTextId++,
            x: sp.gateX,
            y: sp.y - 20,
            text: `GATE MISSED!`,
            life: 60,
            color: colors.accent,
          })

          if (state.lives <= 0) {
            state.gameState = "gameover"
            state.gameOverFrame = state.frameCount
            state.isNewHighScore = isNewHighScore(state.score, state.highScores)
            state.isGlobalHighScore = highscoresEndpoint ? isGlobalHighScore(state.score, globalHighScoresRef.current) : false
            setGameState("gameover")
            audioRef.current?.stop()
            if (!isMuted) audioRef.current?.playSfx("gameover")

            state.screenShake = 18
            for (let i = 0; i < 40; i++) {
              const angle = (Math.PI * 2 * i) / 40
              state.particles.push({
                id: state.nextParticleId++,
                x: state.shipX,
                y: shipY + 20,
                vx: Math.cos(angle) * (Math.random() * 8 + 4),
                vy: Math.sin(angle) * (Math.random() * 8 + 4),
                life: 60,
                color: [colors.accent, "#fbbf24", "#f97316", "#ffffff"][Math.floor(Math.random() * 4)],
              })
            }
          } else {
            state.isInvincible = true
            state.invincibleUntil = state.frameCount + 90
          }
        }

        return sp.y < height + 50
      })

      // Screen flash decay
      if (state.screenFlashAlpha > 0) {
        state.screenFlashAlpha -= 0.02
        if (state.screenFlashAlpha < 0) {
          state.screenFlashAlpha = 0
          state.screenFlash = null
        }
      }

      // Draw invaders
      state.invaders.forEach(inv => {
        drawPixelBug(ctx, inv, state.frameCount)
      })

      // Draw power-ups
      state.powerUps.forEach(pu => {
        const pulse = Math.sin(state.frameCount * 0.2) * 0.3 + 1

        ctx.shadowColor = "#fbbf24"
        ctx.shadowBlur = 20 * pulse

        drawSprite(ctx, POWERUP_SPRITES.bolt, pu.x, pu.y, 3, "#fbbf24")

        ctx.shadowBlur = 0

        ctx.fillStyle = "#fef3c7"
        ctx.font = "bold 9px 'Courier New', monospace"
        ctx.fillText(pu.text, pu.x + 28, pu.y + 18)
      })

      // Draw bullets
      ctx.shadowColor = colors.accent
      ctx.shadowBlur = 10
      state.bullets.forEach(bullet => {
        const size = bullet.size
        ctx.fillStyle = colors.accent
        ctx.fillRect(bullet.x - size / 2, bullet.y, size, size * 3)
        ctx.fillStyle = "#fca5a5"
        ctx.fillRect(bullet.x - size / 4, bullet.y + size / 2, size / 2, size * 2)
      })
      ctx.shadowBlur = 0

      // Draw particles
      state.particles.forEach(p => {
        const alpha = p.life / 35
        ctx.fillStyle = p.color + Math.floor(alpha * 255).toString(16).padStart(2, "0")
        const size = p.size || 4
        ctx.fillRect(Math.floor(p.x - size / 2), Math.floor(p.y - size / 2), size, size)
      })

      // Draw ship
      if (state.gameState !== "gameover" || state.frameCount - state.gameOverFrame < 30) {
        const shipDrawY = height - 55
        const pixelSize = 2

        const showShip = !state.isInvincible || Math.floor(state.frameCount / 4) % 2 === 0

        if (showShip && state.gameState !== "gameover") {
          const flameSprite = state.weaponLevel >= 4
            ? (state.frameCount % 5 < 3 ? FLAME_SPRITES.flameBig1 : FLAME_SPRITES.flameBig2)
            : (state.frameCount % 8 < 4 ? FLAME_SPRITES.flame1 : FLAME_SPRITES.flame2)

          const shipWidth = shipSprite[0].length * pixelSize
          const shipDrawX = state.shipX - shipWidth / 2

          // Draw weapon attachments
          const attachmentKey = `level${state.weaponLevel}` as keyof typeof WEAPON_ATTACHMENTS
          const attachments = WEAPON_ATTACHMENTS[attachmentKey]
          if (attachments) {
            Object.values(attachments).forEach(att => {
              if (att) {
                ctx.fillStyle = "#1a1a1a"
                ctx.fillRect(shipDrawX + att.x - 1, shipDrawY + att.y - 1, att.w + 2, att.h + 2)
                ctx.fillStyle = att.color
                ctx.fillRect(shipDrawX + att.x, shipDrawY + att.y, att.w, att.h)
              }
            })
          }

          // Flames
          const flameY = shipDrawY + shipSprite.length * pixelSize - 2
          const flameWobble = Math.sin(state.frameCount * 0.4) * 2
          drawColorSprite(ctx, flameSprite, shipDrawX + 5 * pixelSize + flameWobble, flameY, pixelSize)

          // Booster particles
          const particleRate = Math.max(1, Math.floor((4 - state.weaponLevel) / speedMultiplier))
          if (state.frameCount % particleRate === 0) {
            const boosterParticleSize = Math.min(10, 3 + (speedMultiplier - 1) * 2)
            state.particles.push({
              id: state.nextParticleId++,
              x: state.shipX + (Math.random() - 0.5) * 12 * speedMultiplier,
              y: flameY + 10,
              vx: (Math.random() - 0.5) * 3 * speedMultiplier,
              vy: Math.random() * 4 + 3 + speedMultiplier,
              life: 15 + Math.floor(speedMultiplier * 5),
              color: Math.random() > 0.5 ? "#fbbf24" : "#f97316",
              size: boosterParticleSize,
            })
          }

          // Ship with glow
          ctx.shadowColor = state.weaponLevel >= 4 ? "#fbbf24" : colors.accent
          ctx.shadowBlur = 8 + state.weaponLevel * 2
          drawColorSprite(ctx, shipSprite, shipDrawX, shipDrawY, pixelSize)
          ctx.shadowBlur = 0
        }
      }

      // Draw floating texts
      state.floatingTexts.forEach(ft => {
        const alpha = ft.life / 45
        ctx.font = "bold 14px 'Courier New', monospace"
        ctx.fillStyle = ft.color + Math.floor(alpha * 255).toString(16).padStart(2, "0")
        ctx.textAlign = "center"
        ctx.fillText(ft.text, ft.x, ft.y)
        ctx.textAlign = "left"
      })

      // Screen flash
      if (state.screenFlash && state.screenFlashAlpha > 0) {
        ctx.fillStyle = state.screenFlash + Math.floor(state.screenFlashAlpha * 255).toString(16).padStart(2, "0")
        ctx.fillRect(0, 0, width, height)
      }

      // Scanlines
      ctx.fillStyle = "rgba(0, 0, 0, 0.03)"
      for (let y = 0; y < height; y += 3) {
        ctx.fillRect(0, y, width, 1)
      }

      // UI
      ctx.font = "bold 14px 'Courier New', monospace"

      // Score
      ctx.fillStyle = colors.accent
      ctx.fillText("SCORE", 15, 25)
      ctx.fillStyle = "#ffffff"
      ctx.fillText(state.score.toString().padStart(6, "0"), 15, 42)

      // Multiplier
      if (state.scoreMultiplier > 1 && state.gameState === "playing") {
        const pulse = state.scoreMultiplier >= 5 ? (Math.sin(state.frameCount * 0.2) * 0.3 + 0.7) : 1
        ctx.fillStyle = state.scoreMultiplier >= 5 ? "#fbbf24" : "#22c55e"
        ctx.globalAlpha = pulse
        ctx.font = "bold 14px 'Courier New', monospace"
        ctx.fillText(`×${state.scoreMultiplier}`, 80, 42)
        ctx.globalAlpha = 1
      }

      // Lives
      for (let i = 0; i < 3; i++) {
        const starX = 15 + i * 25
        const starY = 50
        const sprite = i < state.lives ? POWERUP_SPRITES.star : POWERUP_SPRITES.starEmpty
        const color = i < state.lives ? "#fbbf24" : "#4b5563"
        drawSprite(ctx, sprite, starX, starY, 2, color)
      }

      // Weapon level
      ctx.fillStyle = state.weaponLevel >= 4 ? "#fbbf24" : colors.accent
      ctx.font = "bold 14px 'Courier New', monospace"
      ctx.fillText("WEAPON", width - 90, 25)
      ctx.fillText("LVL " + state.weaponLevel + "/5", width - 90, 42)

      // Speed display
      if (state.gameState === "playing") {
        const speedPercent = Math.floor(speedMultiplier * 100)
        ctx.fillStyle = speedPercent > 150 ? "#fbbf24" : "#6b7280"
        ctx.font = "bold 10px 'Courier New', monospace"
        ctx.fillText(`SPEED: ${speedPercent}%`, width - 90, 55)
      }

      // Escaped bugs
      if (state.escapedBugs > 0 && state.gameState === "playing") {
        ctx.fillStyle = colors.accent
        ctx.font = "bold 10px 'Courier New', monospace"
        ctx.fillText(`ESCAPED: ${state.escapedBugs} (-${state.escapePenalty})`, width - 90, 68)
      }

      // Demo overlay
      if (state.gameState === "demo") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.5)"
        ctx.fillRect(0, 0, width, height)

        const globalScores = globalHighScoresRef.current
        const leaderboardWidth = enableLeaderboard && (highscoresEndpoint || globalScores.length > 0) ? 160 : 0
        const rightPanelCenter = leaderboardWidth + (width - leaderboardWidth) / 2

        // Leaderboard panel
        if (enableLeaderboard && highscoresEndpoint) {
          ctx.fillStyle = "rgba(0, 0, 0, 0.5)"
          ctx.fillRect(0, 0, leaderboardWidth, height)

          ctx.fillStyle = colors.accent
          ctx.font = "bold 11px 'Courier New', monospace"
          ctx.textAlign = "center"
          ctx.fillText("GLOBAL TOP 10", leaderboardWidth / 2, 30)

          ctx.font = "10px 'Courier New', monospace"
          const leaderboardStartY = 50
          const lineHeight = 18

          if (globalScores.length === 0) {
            ctx.fillStyle = "#6b7280"
            ctx.fillText("No scores yet!", leaderboardWidth / 2, leaderboardStartY + 20)
            ctx.fillText("Be the first!", leaderboardWidth / 2, leaderboardStartY + 40)
          } else {
            globalScores.forEach((hs, idx) => {
              const y = leaderboardStartY + idx * lineHeight
              ctx.fillStyle = idx < 3 ? "#fbbf24" : "#9ca3af"
              ctx.textAlign = "left"
              ctx.fillText(`${idx + 1}.`, 10, y)
              ctx.fillStyle = "#ffffff"
              ctx.fillText(hs.player_name.padEnd(6), 28, y)
              ctx.textAlign = "right"
              ctx.fillStyle = "#9ca3af"
              ctx.fillText(hs.score.toString().padStart(6, "0"), leaderboardWidth - 10, y)
            })
          }
        }

        // Game title
        ctx.textAlign = "center"

        ctx.save()
        ctx.shadowColor = colors.accent
        ctx.shadowBlur = 20
        ctx.fillStyle = colors.accent
        ctx.font = "bold 28px 'Courier New', monospace"
        ctx.fillText(gameTitle, rightPanelCenter, height / 2 - 50)
        ctx.shadowBlur = 0
        ctx.restore()

        if (gameSubtitle) {
          ctx.fillStyle = "#fbbf24"
          ctx.font = "bold 16px 'Courier New', monospace"
          ctx.fillText(gameSubtitle, rightPanelCenter, height / 2 - 25)
        }

        const pulse = Math.sin(state.frameCount * 0.1) * 0.3 + 0.7
        ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`
        ctx.font = "bold 18px 'Courier New', monospace"
        ctx.fillText("PRESS ANY KEY TO PLAY", rightPanelCenter, height / 2 + 15)

        ctx.fillStyle = "rgba(255, 255, 255, 0.5)"
        ctx.font = "12px 'Courier New', monospace"
        ctx.fillText("← → MOVE   SPACE SHOOT   M MUTE", rightPanelCenter, height / 2 + 45)
        ctx.textAlign = "left"
      }

      // Game over overlay
      if (state.gameState === "gameover") {
        const fadeIn = Math.min(1, (state.frameCount - state.gameOverFrame) / 30)
        ctx.fillStyle = `rgba(0, 0, 0, ${fadeIn * 0.7})`
        ctx.fillRect(0, 0, width, height)

        if (fadeIn >= 0.5) {
          const globalScores = globalHighScoresRef.current
          const leaderboardWidth = enableLeaderboard && highscoresEndpoint ? 160 : 0
          const rightPanelCenter = leaderboardWidth + (width - leaderboardWidth) / 2

          if (enableLeaderboard && highscoresEndpoint) {
            ctx.fillStyle = "rgba(0, 0, 0, 0.5)"
            ctx.fillRect(0, 0, leaderboardWidth, height)

            ctx.fillStyle = colors.accent
            ctx.font = "bold 11px 'Courier New', monospace"
            ctx.textAlign = "center"
            ctx.fillText("GLOBAL TOP 10", leaderboardWidth / 2, 30)

            ctx.font = "10px 'Courier New', monospace"
            const leaderboardStartY = 50
            const lineHeight = 18

            if (globalScores.length === 0) {
              ctx.fillStyle = "#6b7280"
              ctx.fillText("Loading...", leaderboardWidth / 2, leaderboardStartY + 20)
            } else {
              globalScores.forEach((hs, idx) => {
                const y = leaderboardStartY + idx * lineHeight
                const isPlayerScore = state.isGlobalHighScore && hs.score === state.score

                if (isPlayerScore) {
                  ctx.fillStyle = "rgba(251, 191, 36, 0.3)"
                  ctx.fillRect(4, y - 10, leaderboardWidth - 8, lineHeight - 2)
                }

                ctx.fillStyle = idx < 3 ? "#fbbf24" : "#9ca3af"
                ctx.textAlign = "left"
                ctx.fillText(`${idx + 1}.`, 10, y)

                ctx.fillStyle = isPlayerScore ? "#fbbf24" : "#ffffff"
                ctx.fillText(hs.player_name.padEnd(6), 28, y)

                ctx.textAlign = "right"
                ctx.fillStyle = isPlayerScore ? "#fbbf24" : "#9ca3af"
                ctx.fillText(hs.score.toString().padStart(6, "0"), leaderboardWidth - 10, y)
              })
            }
          }

          ctx.textAlign = "center"

          ctx.fillStyle = "rgba(251, 191, 36, 0.7)"
          ctx.font = "bold 12px 'Courier New', monospace"
          ctx.fillText(gameTitle, rightPanelCenter, height / 2 - 60)

          ctx.fillStyle = colors.accent
          ctx.font = "bold 32px 'Courier New', monospace"
          ctx.fillText("GAME OVER", rightPanelCenter, height / 2 - 30)

          ctx.fillStyle = "#ffffff"
          ctx.font = "18px 'Courier New', monospace"
          ctx.fillText(`FINAL SCORE: ${state.score}`, rightPanelCenter, height / 2 + 10)

          if (state.isNewHighScore || state.isGlobalHighScore) {
            const blink = Math.sin(state.frameCount * 0.15) > 0
            if (blink) {
              ctx.fillStyle = "#fbbf24"
              const msg = state.isGlobalHighScore ? "★ GLOBAL TOP 10! ★" : "★ NEW HIGH SCORE! ★"
              ctx.fillText(msg, rightPanelCenter, height / 2 + 40)
            }
          }

          if (state.frameCount - state.gameOverFrame > 60) {
            ctx.fillStyle = "rgba(255, 255, 255, 0.6)"
            ctx.font = "14px 'Courier New', monospace"
            const actionText = (state.isNewHighScore || state.isGlobalHighScore)
              ? "PRESS SPACE TO ENTER NAME"
              : "PRESS SPACE TO PLAY AGAIN"
            ctx.fillText(actionText, rightPanelCenter, height / 2 + 80)
          }
          ctx.textAlign = "left"
        }
      }

      // Lightspeed animation
      if (state.gameState === "lightspeed") {
        const lightspeedTime = state.frameCount - state.lightspeedFrame

        ctx.fillStyle = `rgba(0, 0, 20, ${Math.min(0.9, lightspeedTime / 30)})`
        ctx.fillRect(0, 0, width, height)

        state.lightspeedStars.forEach(star => {
          star.speed += 0.5
          star.length += 2
          star.y += star.speed

          if (star.y > height + star.length) {
            star.y = -star.length
            star.x = Math.random() * width
            star.speed = Math.random() * 20 + 10
            star.length = Math.random() * 50 + 20
          }

          const gradient = ctx.createLinearGradient(star.x, star.y - star.length, star.x, star.y)
          gradient.addColorStop(0, "rgba(255, 255, 255, 0)")
          gradient.addColorStop(0.5, "rgba(100, 200, 255, 0.8)")
          gradient.addColorStop(1, "rgba(255, 255, 255, 1)")
          ctx.strokeStyle = gradient
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(star.x, star.y - star.length)
          ctx.lineTo(star.x, star.y)
          ctx.stroke()
        })

        const shipGlow = Math.sin(lightspeedTime * 0.2) * 0.3 + 0.7
        ctx.save()
        ctx.translate(width / 2, height / 2)
        ctx.shadowColor = "#22c55e"
        ctx.shadowBlur = 30 * shipGlow
        ctx.fillStyle = "#ffffff"
        ctx.beginPath()
        ctx.moveTo(0, -15)
        ctx.lineTo(-10, 15)
        ctx.lineTo(10, 15)
        ctx.closePath()
        ctx.fill()
        ctx.restore()

        if (lightspeedTime < 60) {
          const textAlpha = Math.min(1, lightspeedTime / 20)
          ctx.fillStyle = `rgba(100, 200, 255, ${textAlpha})`
          ctx.font = "bold 24px 'Courier New', monospace"
          ctx.textAlign = "center"
          ctx.fillText("ENGAGING WARP DRIVE", width / 2, height / 2 - 60)
        }

        if (lightspeedTime > 120) {
          state.gameState = "victory"
          state.victoryFrame = state.frameCount
          setGameState("victory")
          if (!isMuted) audioRef.current?.playSfx("powerup")
        }
      }

      // Victory screen
      if (state.gameState === "victory") {
        const victoryTime = state.frameCount - state.victoryFrame
        const fadeIn = Math.min(1, victoryTime / 30)

        ctx.fillStyle = `rgba(0, 0, 0, ${fadeIn * 0.85})`
        ctx.fillRect(0, 0, width, height)

        if (fadeIn >= 0.5) {
          const globalScores = globalHighScoresRef.current
          const leaderboardWidth = enableLeaderboard && highscoresEndpoint ? 160 : 0
          const rightPanelCenter = leaderboardWidth + (width - leaderboardWidth) / 2

          if (enableLeaderboard && highscoresEndpoint) {
            ctx.fillStyle = "rgba(0, 0, 0, 0.5)"
            ctx.fillRect(0, 0, leaderboardWidth, height)

            ctx.fillStyle = "#22c55e"
            ctx.font = "bold 11px 'Courier New', monospace"
            ctx.textAlign = "center"
            ctx.fillText("GLOBAL TOP 10", leaderboardWidth / 2, 30)

            ctx.font = "10px 'Courier New', monospace"
            const leaderboardStartY = 50
            const lineHeight = 18

            if (globalScores.length === 0) {
              ctx.fillStyle = "#6b7280"
              ctx.fillText("Loading...", leaderboardWidth / 2, leaderboardStartY + 20)
            } else {
              globalScores.forEach((hs, idx) => {
                const y = leaderboardStartY + idx * lineHeight
                ctx.fillStyle = idx < 3 ? "#fbbf24" : "#9ca3af"
                ctx.textAlign = "left"
                ctx.fillText(`${idx + 1}.`, 10, y)
                ctx.fillStyle = "#ffffff"
                ctx.fillText(hs.player_name.padEnd(6), 28, y)
                ctx.textAlign = "right"
                ctx.fillStyle = "#9ca3af"
                ctx.fillText(hs.score.toString().padStart(6, "0"), leaderboardWidth - 10, y)
              })
            }
          }

          ctx.textAlign = "center"

          // Confetti
          for (let i = 0; i < 20; i++) {
            const confettiX = rightPanelCenter + Math.sin(victoryTime * 0.1 + i * 0.5) * 100
            const confettiY = 50 + (victoryTime * 2 + i * 20) % (height - 100)
            const confettiColors = [colors.accent, "#22c55e", "#fbbf24", "#3b82f6", "#a855f7"]
            ctx.fillStyle = confettiColors[i % confettiColors.length]
            ctx.fillRect(confettiX - 3, confettiY - 3, 6, 6)
          }

          ctx.save()
          ctx.shadowColor = "#22c55e"
          ctx.shadowBlur = 20
          ctx.fillStyle = "#22c55e"
          ctx.font = "bold 28px 'Courier New', monospace"
          ctx.fillText("MISSION COMPLETE!", rightPanelCenter, height / 2 - 60)
          ctx.restore()

          ctx.fillStyle = "#fbbf24"
          ctx.font = "bold 18px 'Courier New', monospace"
          ctx.fillText(`YOU REACHED ${finalVersion}!`, rightPanelCenter, height / 2 - 30)

          ctx.fillStyle = "#ffffff"
          ctx.font = "18px 'Courier New', monospace"
          ctx.fillText(`FINAL SCORE: ${state.score}`, rightPanelCenter, height / 2 + 10)

          const blink = Math.sin(state.frameCount * 0.15) > 0
          if (blink) {
            ctx.fillStyle = "#fbbf24"
            ctx.fillText("★ LEGENDARY PILOT! ★", rightPanelCenter, height / 2 + 40)
          }

          if (victoryTime > 60) {
            ctx.fillStyle = "rgba(255, 255, 255, 0.6)"
            ctx.font = "14px 'Courier New', monospace"
            ctx.fillText("PRESS SPACE TO ENTER NAME", rightPanelCenter, height / 2 + 80)
          }
          ctx.textAlign = "left"
        }
      }

      // High score entry
      if (state.gameState === "highscore") {
        ctx.fillStyle = "rgba(0, 0, 0, 0.85)"
        ctx.fillRect(0, 0, width, height)

        ctx.fillStyle = "#fbbf24"
        ctx.font = "bold 20px 'Courier New', monospace"
        ctx.textAlign = "center"
        ctx.fillText("ENTER YOUR NAME", width / 2, 40)

        ctx.fillStyle = "#ffffff"
        ctx.font = "bold 24px 'Courier New', monospace"
        const displayName = state.highScoreName + (state.frameCount % 30 < 15 ? "_" : " ")
        ctx.fillText(displayName.padEnd(10, " "), width / 2, 75)

        ctx.font = "16px 'Courier New', monospace"
        const charsPerRow = 13
        const startY = 110
        const charWidth = 20
        const charHeight = 20
        const gridWidth = charsPerRow * charWidth
        const startX = (width - gridWidth) / 2

        for (let i = 0; i < HIGH_SCORE_CHARS.length; i++) {
          const row = Math.floor(i / charsPerRow)
          const col = i % charsPerRow
          const cx = startX + col * charWidth + charWidth / 2
          const cy = startY + row * charHeight

          const isSelected = i === state.highScoreCharIndex
          if (isSelected) {
            ctx.fillStyle = colors.accent
            ctx.fillRect(cx - charWidth / 2 + 2, cy - charHeight / 2 - 4, charWidth - 4, charHeight)
            ctx.fillStyle = "#ffffff"
          } else {
            ctx.fillStyle = "#9ca3af"
          }
          const char = HIGH_SCORE_CHARS[i] === " " ? "␣" : HIGH_SCORE_CHARS[i]
          ctx.fillText(char, cx, cy + 5)
        }

        ctx.fillStyle = "#6b7280"
        ctx.font = "12px 'Courier New', monospace"
        ctx.fillText("↑↓←→ SELECT   SPACE ADD   BACKSPACE DELETE   ENTER DONE", width / 2, 200)

        ctx.fillStyle = colors.accent
        ctx.font = "bold 14px 'Courier New', monospace"
        ctx.fillText("HIGH SCORES", width / 2, 230)

        ctx.font = "12px 'Courier New', monospace"
        state.highScores.forEach((hs, idx) => {
          ctx.fillStyle = "#9ca3af"
          const scoreText = `${idx + 1}. ${hs.name.padEnd(10)} ${hs.score.toString().padStart(6, "0")}`
          ctx.fillText(scoreText, width / 2, 250 + idx * 15)
        })

        ctx.textAlign = "left"
      }

      // CRT effects
      ctx.fillStyle = "rgba(0, 0, 0, 0.08)"
      for (let y = 0; y < height; y += 3) {
        ctx.fillRect(0, y, width, 1)
      }

      ctx.globalCompositeOperation = "screen"
      ctx.fillStyle = "rgba(255, 0, 0, 0.015)"
      ctx.fillRect(2, 0, width, height)
      ctx.fillStyle = "rgba(0, 255, 255, 0.015)"
      ctx.fillRect(-2, 0, width, height)
      ctx.globalCompositeOperation = "source-over"

      const vignetteGradient = ctx.createRadialGradient(
        width / 2, height / 2, height * 0.3,
        width / 2, height / 2, height * 0.9
      )
      vignetteGradient.addColorStop(0, "rgba(0, 0, 0, 0)")
      vignetteGradient.addColorStop(0.7, "rgba(0, 0, 0, 0.1)")
      vignetteGradient.addColorStop(1, "rgba(0, 0, 0, 0.4)")
      ctx.fillStyle = vignetteGradient
      ctx.fillRect(0, 0, width, height)

      if (state.frameCount % 47 === 0) {
        ctx.fillStyle = "rgba(255, 255, 255, 0.02)"
        ctx.fillRect(0, 0, width, height)
      }

      ctx.globalCompositeOperation = "soft-light"
      ctx.fillStyle = "rgba(100, 150, 255, 0.03)"
      ctx.fillRect(0, 0, width, height)
      ctx.globalCompositeOperation = "source-over"

      ctx.strokeStyle = "rgba(0, 0, 0, 0.5)"
      ctx.lineWidth = 8
      ctx.strokeRect(-4, -4, width + 8, height + 8)

      ctx.restore()

      animationId = requestAnimationFrame(gameLoop)
    }

    const shootBullet = () => {
      if (state.gameState === "gameover" || state.gameState === "highscore") return

      state.lastShot = state.frameCount

      const baseY = state.height - 70
      const isBigShot = state.weaponLevel >= 3

      if (!isMuted) {
        audioRef.current?.playSfx(isBigShot ? "bigshot" : "shoot")
      }

      if (state.weaponLevel === 1) {
        state.bullets.push({ id: state.nextBulletId++, x: state.shipX, y: baseY, angle: 0, size: 4 })
      } else if (state.weaponLevel === 2) {
        state.bullets.push(
          { id: state.nextBulletId++, x: state.shipX - 10, y: baseY, angle: 0, size: 4 },
          { id: state.nextBulletId++, x: state.shipX + 10, y: baseY, angle: 0, size: 4 }
        )
      } else if (state.weaponLevel === 3) {
        state.bullets.push(
          { id: state.nextBulletId++, x: state.shipX, y: baseY, angle: 0, size: 5 },
          { id: state.nextBulletId++, x: state.shipX - 12, y: baseY + 5, angle: -0.08, size: 4 },
          { id: state.nextBulletId++, x: state.shipX + 12, y: baseY + 5, angle: 0.08, size: 4 }
        )
      } else if (state.weaponLevel === 4) {
        state.bullets.push(
          { id: state.nextBulletId++, x: state.shipX - 5, y: baseY, angle: -0.02, size: 5 },
          { id: state.nextBulletId++, x: state.shipX + 5, y: baseY, angle: 0.02, size: 5 },
          { id: state.nextBulletId++, x: state.shipX - 15, y: baseY + 5, angle: -0.1, size: 4 },
          { id: state.nextBulletId++, x: state.shipX + 15, y: baseY + 5, angle: 0.1, size: 4 }
        )
      } else {
        state.bullets.push(
          { id: state.nextBulletId++, x: state.shipX, y: baseY - 5, angle: 0, size: 6 },
          { id: state.nextBulletId++, x: state.shipX - 8, y: baseY, angle: -0.03, size: 5 },
          { id: state.nextBulletId++, x: state.shipX + 8, y: baseY, angle: 0.03, size: 5 },
          { id: state.nextBulletId++, x: state.shipX - 18, y: baseY + 5, angle: -0.08, size: 4 },
          { id: state.nextBulletId++, x: state.shipX + 18, y: baseY + 5, angle: 0.08, size: 4 },
          { id: state.nextBulletId++, x: state.shipX - 25, y: baseY + 8, angle: -0.12, size: 3 },
          { id: state.nextBulletId++, x: state.shipX + 25, y: baseY + 8, angle: 0.12, size: 3 }
        )
      }
    }

    animationId = requestAnimationFrame(gameLoop)
    return () => cancelAnimationFrame(animationId)
  }, [isClient, isMuted, drawSprite, drawColorSprite, drawPixelBug, colors, gameTitle, gameSubtitle, versions, shipSprite, enableLeaderboard, highscoresEndpoint])

  if (!isClient) {
    return (
      <div
        className="changelog-invaders-loading"
        style={{
          width: "100%",
          height: `${height}px`,
          backgroundColor: "#0a0a0b",
          borderRadius: "12px",
          border: "2px solid #333",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ color: "#666", fontFamily: "monospace", fontSize: "14px" }}>LOADING...</div>
      </div>
    )
  }

  return (
    <div
      ref={containerRef}
      className="changelog-invaders"
      style={{
        position: "relative",
        width: "100%",
        height: `${height}px`,
        overflow: "hidden",
        borderRadius: "12px",
        border: "2px solid #333",
        backgroundColor: "#0a0a0b",
      }}
      onClick={() => gameState === "demo" && startPlaying()}
    >
      <canvas
        ref={canvasRef}
        width={800}
        height={height}
        style={{
          display: "block",
          cursor: "pointer",
          imageRendering: "pixelated",
          width: "100%",
          height: `${height}px`,
        }}
      />

      <button
        onClick={(e) => {
          e.stopPropagation()
          toggleMute()
        }}
        style={{
          position: "absolute",
          top: "12px",
          right: "12px",
          padding: "8px",
          borderRadius: "4px",
          backgroundColor: "rgba(0, 0, 0, 0.5)",
          border: "none",
          cursor: "pointer",
          fontSize: "12px",
          fontFamily: "monospace",
          color: "#fff",
        }}
        title={isMuted ? "Unmute (M)" : "Mute (M)"}
      >
        {isMuted ? "🔇" : "🔊"}
      </button>

      {showControls && gameState === "playing" && (
        <div
          style={{
            position: "absolute",
            bottom: "12px",
            left: "50%",
            transform: "translateX(-50%)",
            padding: "4px 12px",
            borderRadius: "4px",
            backgroundColor: "rgba(0, 0, 0, 0.7)",
            fontSize: "12px",
            fontFamily: "monospace",
            color: "#999",
            animation: "pulse 2s ease-in-out infinite",
          }}
        >
          ← → MOVE • SPACE SHOOT • ESC DEMO • M MUTE
        </div>
      )}

      <div
        style={{
          position: "absolute",
          inset: 0,
          pointerEvents: "none",
          borderRadius: "12px",
          boxShadow: `inset 0 0 60px rgba(0, 0, 0, 0.5), inset 0 0 10px ${colors.accent}1a`,
        }}
      />
    </div>
  )
}
