// TypeScript types for the high scores API

export interface HighScoreRow {
  id: string
  player_name: string
  score: number
  gates_passed: number
  max_speed: number
  created_at: string
}

export interface HighScoreWithRank extends HighScoreRow {
  rank: number
}

export interface GetHighScoresResponse {
  highScores: HighScoreWithRank[]
}

export interface PostHighScoreRequest {
  playerName: string
  score: number
  gatesPassed?: number
  maxSpeed?: number
}

export interface PostHighScoreResponse {
  success: boolean
  isTop10?: boolean
  rank?: number
  score?: HighScoreRow
  error?: string
}
