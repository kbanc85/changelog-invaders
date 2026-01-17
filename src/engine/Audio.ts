/**
 * Changelog Invaders - Chiptune Audio Engine
 *
 * A procedural audio engine that generates 8-bit style music and sound effects
 * using the Web Audio API. Inspired by heavy metal and retro game soundtracks.
 */

export type SfxType = "shoot" | "explosion" | "powerup" | "hit" | "gameover" | "letter" | "bigshot" | "escape"

export class ChiptuneEngine {
  private audioContext: AudioContext | null = null
  private masterGain: GainNode | null = null
  private isPlaying = false
  private currentBeat = 0
  private baseTempo = 160 // Base tempo in BPM
  private tempo = 160
  private loopInterval: ReturnType<typeof setInterval> | null = null

  // Aggressive metal-style riff in E minor
  private riff = [
    40, 40, 0, 40, 43, 0, 45, 0,  // E power chord hits
    40, 0, 40, 43, 47, 45, 43, 40,
    43, 43, 0, 43, 47, 0, 48, 0,  // G power chord
    43, 0, 47, 48, 50, 48, 47, 43,
    45, 45, 0, 45, 48, 0, 50, 0,  // A power chord
    45, 0, 45, 48, 52, 50, 48, 45,
    40, 0, 43, 0, 45, 0, 43, 40,  // Descending
    40, 43, 40, 0, 38, 0, 40, 0,
  ]

  // Heavy chugging bass line
  private bass = [
    28, 28, 28, 28, 28, 28, 35, 28,  // E pedal tone chugging
    28, 28, 35, 28, 28, 35, 28, 35,
    31, 31, 31, 31, 31, 31, 38, 31,  // G
    31, 31, 38, 31, 31, 38, 31, 38,
    33, 33, 33, 33, 33, 33, 40, 33,  // A
    33, 33, 40, 33, 33, 40, 33, 40,
    28, 28, 31, 31, 33, 33, 31, 28,
    28, 31, 28, 28, 26, 26, 28, 28,
  ]

  /**
   * Initialize the audio context (must be called after user interaction)
   */
  init(): void {
    if (this.audioContext) return
    this.audioContext = new AudioContext()
    this.masterGain = this.audioContext.createGain()
    this.masterGain.gain.value = 0.18
    this.masterGain.connect(this.audioContext.destination)
  }

  private noteToFreq(note: number): number {
    return 440 * Math.pow(2, (note - 69) / 12)
  }

  /**
   * Play a heavy distorted power chord
   */
  private playHeavyChord(freq: number, duration: number, volume = 0.25): void {
    if (!this.audioContext || !this.masterGain) return

    // Create heavy distortion
    const distortion = this.audioContext.createWaveShaper()
    const curve = new Float32Array(512)
    for (let i = 0; i < 512; i++) {
      const x = (i * 2) / 512 - 1
      curve[i] = Math.tanh(x * 5) * 0.9 // Heavy clipping
    }
    distortion.curve = curve

    // Root note with detune for thickness
    const osc1 = this.audioContext.createOscillator()
    const osc1b = this.audioContext.createOscillator()
    const gain1 = this.audioContext.createGain()

    osc1.type = "sawtooth"
    osc1.frequency.value = freq
    osc1b.type = "sawtooth"
    osc1b.frequency.value = freq * 1.005 // Slight detune

    gain1.gain.setValueAtTime(volume, this.audioContext.currentTime)
    gain1.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration)

    osc1.connect(distortion)
    osc1b.connect(distortion)
    distortion.connect(gain1)
    gain1.connect(this.masterGain)

    osc1.start()
    osc1b.start()
    osc1.stop(this.audioContext.currentTime + duration)
    osc1b.stop(this.audioContext.currentTime + duration)

    // Power fifth
    const osc2 = this.audioContext.createOscillator()
    osc2.type = "sawtooth"
    osc2.frequency.value = freq * 1.5
    osc2.connect(distortion)
    osc2.start()
    osc2.stop(this.audioContext.currentTime + duration)

    // Octave
    const osc3 = this.audioContext.createOscillator()
    osc3.type = "square"
    osc3.frequency.value = freq * 2
    const gain3 = this.audioContext.createGain()
    gain3.gain.setValueAtTime(volume * 0.3, this.audioContext.currentTime)
    gain3.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration * 0.5)
    osc3.connect(gain3)
    gain3.connect(this.masterGain)
    osc3.start()
    osc3.stop(this.audioContext.currentTime + duration * 0.5)
  }

  private playNote(freq: number, duration: number, type: OscillatorType = "square", volume = 0.3, detune = 0): void {
    if (!this.audioContext || !this.masterGain) return

    const osc = this.audioContext.createOscillator()
    const gain = this.audioContext.createGain()

    osc.type = type
    osc.frequency.value = freq
    osc.detune.value = detune

    gain.gain.setValueAtTime(volume, this.audioContext.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration)

    osc.connect(gain)
    gain.connect(this.masterGain)

    osc.start()
    osc.stop(this.audioContext.currentTime + duration)
  }

  /**
   * Punchy kick drum
   */
  private playKick(): void {
    if (!this.audioContext || !this.masterGain) return

    const osc = this.audioContext.createOscillator()
    const gain = this.audioContext.createGain()

    osc.type = "sine"
    osc.frequency.setValueAtTime(200, this.audioContext.currentTime)
    osc.frequency.exponentialRampToValueAtTime(30, this.audioContext.currentTime + 0.1)

    gain.gain.setValueAtTime(0.6, this.audioContext.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.15)

    osc.connect(gain)
    gain.connect(this.masterGain)

    osc.start()
    osc.stop(this.audioContext.currentTime + 0.15)

    // Punchy click
    const click = this.audioContext.createOscillator()
    const clickGain = this.audioContext.createGain()
    click.type = "square"
    click.frequency.value = 1500
    clickGain.gain.setValueAtTime(0.15, this.audioContext.currentTime)
    clickGain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.015)
    click.connect(clickGain)
    clickGain.connect(this.masterGain)
    click.start()
    click.stop(this.audioContext.currentTime + 0.015)
  }

  /**
   * Snappy snare drum
   */
  private playSnare(): void {
    if (!this.audioContext || !this.masterGain) return

    const bufferSize = this.audioContext.sampleRate * 0.12
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1
    }

    const noise = this.audioContext.createBufferSource()
    const noiseGain = this.audioContext.createGain()
    const filter = this.audioContext.createBiquadFilter()

    noise.buffer = buffer
    filter.type = "highpass"
    filter.frequency.value = 2000

    noiseGain.gain.setValueAtTime(0.35, this.audioContext.currentTime)
    noiseGain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.12)

    noise.connect(filter)
    filter.connect(noiseGain)
    noiseGain.connect(this.masterGain)

    noise.start()
    noise.stop(this.audioContext.currentTime + 0.12)

    // Body tone
    const osc = this.audioContext.createOscillator()
    const oscGain = this.audioContext.createGain()
    osc.type = "triangle"
    osc.frequency.setValueAtTime(280, this.audioContext.currentTime)
    osc.frequency.exponentialRampToValueAtTime(100, this.audioContext.currentTime + 0.04)
    oscGain.gain.setValueAtTime(0.25, this.audioContext.currentTime)
    oscGain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.06)
    osc.connect(oscGain)
    oscGain.connect(this.masterGain)
    osc.start()
    osc.stop(this.audioContext.currentTime + 0.06)
  }

  private playHiHat(open = false): void {
    if (!this.audioContext || !this.masterGain) return

    const duration = open ? 0.15 : 0.04
    const bufferSize = this.audioContext.sampleRate * duration
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1
    }

    const noise = this.audioContext.createBufferSource()
    const gain = this.audioContext.createGain()
    const filter = this.audioContext.createBiquadFilter()

    noise.buffer = buffer
    filter.type = "highpass"
    filter.frequency.value = 8000

    gain.gain.setValueAtTime(open ? 0.12 : 0.1, this.audioContext.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration)

    noise.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)

    noise.start()
    noise.stop(this.audioContext.currentTime + duration)
  }

  private playCrash(): void {
    if (!this.audioContext || !this.masterGain) return

    const bufferSize = this.audioContext.sampleRate * 0.6
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1
    }

    const noise = this.audioContext.createBufferSource()
    const gain = this.audioContext.createGain()
    const filter = this.audioContext.createBiquadFilter()

    noise.buffer = buffer
    filter.type = "highpass"
    filter.frequency.value = 3500

    gain.gain.setValueAtTime(0.2, this.audioContext.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.6)

    noise.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)

    noise.start()
    noise.stop(this.audioContext.currentTime + 0.6)
  }

  /**
   * Set music intensity based on weapon level and game speed
   */
  setIntensity(weaponLevel: number, gameSpeed = 1): void {
    // Level 1: 160 BPM, Level 5: 200 BPM
    // Game speed adds more tempo on top (capped at 280 to stay musical)
    const weaponTempo = this.baseTempo + (weaponLevel - 1) * 10
    const speedTempo = (gameSpeed - 1) * 30  // +30 BPM per 1.0 speed increase
    this.tempo = Math.min(280, weaponTempo + speedTempo)
  }

  /**
   * Start playing the background music
   */
  start(): void {
    if (this.isPlaying) return
    this.init()
    this.isPlaying = true
    this.currentBeat = 0

    const scheduleNext = () => {
      if (!this.isPlaying) return

      const eighthNote = 60 / this.tempo / 2
      const beatInBar = this.currentBeat % 8

      // Aggressive lead riff
      const riffIdx = this.currentBeat % this.riff.length
      const riffNote = this.riff[riffIdx]
      if (riffNote > 0) {
        this.playNote(this.noteToFreq(riffNote + 12), eighthNote * 0.7, "square", 0.18, 10)
        this.playNote(this.noteToFreq(riffNote + 24), eighthNote * 0.5, "sawtooth", 0.08, -10)
      }

      // Heavy chugging bass on every 8th note
      const bassIdx = this.currentBeat % this.bass.length
      const bassNote = this.bass[bassIdx]
      if (bassNote > 0) {
        this.playHeavyChord(this.noteToFreq(bassNote), eighthNote * 0.9, 0.2)
      }

      // Double bass drum pattern
      if (beatInBar === 0 || beatInBar === 2 || beatInBar === 4 || beatInBar === 6) {
        this.playKick()
      }
      // Extra kicks for intensity
      if (this.tempo > 170 && (beatInBar === 1 || beatInBar === 5)) {
        this.playKick()
      }

      // Snare on 2 and 4
      if (beatInBar === 2 || beatInBar === 6) {
        this.playSnare()
      }

      // Fast hi-hats
      this.playHiHat(beatInBar % 2 === 1)

      // Crash on bar 1
      if (this.currentBeat % 32 === 0 && this.currentBeat > 0) {
        this.playCrash()
      }

      this.currentBeat++
      this.loopInterval = setTimeout(scheduleNext, eighthNote * 1000)
    }

    scheduleNext()
  }

  /**
   * Stop the background music
   */
  stop(): void {
    this.isPlaying = false
    if (this.loopInterval) {
      clearTimeout(this.loopInterval)
      this.loopInterval = null
    }
  }

  /**
   * Play a sound effect
   */
  playSfx(type: SfxType): void {
    this.init()
    if (!this.audioContext || !this.masterGain) return

    switch (type) {
      case "shoot":
        this.playNote(1600, 0.025, "square", 0.12)
        setTimeout(() => this.playNote(1000, 0.025, "square", 0.08), 12)
        break
      case "bigshot":
        this.playNote(800, 0.05, "sawtooth", 0.15)
        this.playNote(1200, 0.04, "square", 0.1)
        setTimeout(() => this.playNote(600, 0.04, "sawtooth", 0.1), 20)
        break
      case "explosion":
        this.playKick()
        this.playNote(50, 0.25, "sawtooth", 0.35)
        setTimeout(() => this.playSnare(), 30)
        setTimeout(() => this.playCrash(), 15)
        break
      case "powerup":
        this.playNote(523, 0.06, "square", 0.15)
        setTimeout(() => this.playNote(659, 0.06, "square", 0.15), 40)
        setTimeout(() => this.playNote(784, 0.06, "square", 0.15), 80)
        setTimeout(() => this.playNote(1047, 0.12, "sawtooth", 0.18), 120)
        break
      case "hit":
        this.playNote(100, 0.12, "sawtooth", 0.2)
        this.playNote(70, 0.15, "square", 0.12)
        break
      case "gameover":
        this.playNote(392, 0.25, "sawtooth", 0.2)
        setTimeout(() => this.playNote(349, 0.25, "sawtooth", 0.2), 180)
        setTimeout(() => this.playNote(311, 0.25, "sawtooth", 0.2), 360)
        setTimeout(() => this.playNote(261, 0.4, "sawtooth", 0.25), 540)
        break
      case "letter":
        this.playNote(1000, 0.04, "square", 0.08)
        break
      case "escape":
        // Warning buzz when bug escapes - descending tone
        this.playNote(200, 0.15, "sawtooth", 0.25)
        setTimeout(() => this.playNote(150, 0.15, "sawtooth", 0.2), 80)
        setTimeout(() => this.playNote(100, 0.2, "sawtooth", 0.15), 160)
        break
    }
  }

  /**
   * Set the master volume (0-1)
   */
  setVolume(vol: number): void {
    if (this.masterGain) {
      this.masterGain.gain.value = vol * 0.18
    }
  }

  /**
   * Check if music is currently playing
   */
  get playing(): boolean {
    return this.isPlaying
  }
}
