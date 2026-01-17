// app/api/game/highscores/route.ts
// Next.js API route for Changelog Invaders high scores with Supabase

import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

// Initialize Supabase client (server-side with service role key)
const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_KEY!
)

// GET - Fetch top 10 high scores
export async function GET() {
  try {
    const { data, error } = await supabase
      .from('game_high_scores')
      .select('id, player_name, score, gates_passed, max_speed, created_at')
      .order('score', { ascending: false })
      .limit(10)

    if (error) {
      console.error('Error fetching high scores:', error)
      return NextResponse.json(
        { error: 'Failed to fetch high scores' },
        { status: 500 }
      )
    }

    // Add rank to each score
    const highScores = data.map((row, index) => ({
      id: row.id,
      player_name: row.player_name,
      score: row.score,
      gates_passed: row.gates_passed,
      max_speed: row.max_speed,
      created_at: row.created_at,
      rank: index + 1,
    }))

    return NextResponse.json({ highScores })
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// POST - Submit a new high score
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate input
    const { playerName, score, gatesPassed, maxSpeed } = body

    if (!playerName || typeof playerName !== 'string') {
      return NextResponse.json(
        { error: 'Player name is required' },
        { status: 400 }
      )
    }

    if (typeof score !== 'number' || score < 0) {
      return NextResponse.json(
        { error: 'Valid score is required' },
        { status: 400 }
      )
    }

    // Sanitize player name (max 10 chars, alphanumeric + space only)
    const sanitizedName = playerName
      .substring(0, 10)
      .replace(/[^A-Za-z0-9 ]/g, '')
      .trim() || 'AAA'

    // Insert the score
    const { data, error } = await supabase
      .from('game_high_scores')
      .insert({
        player_name: sanitizedName,
        score: Math.floor(score),
        gates_passed: Math.floor(gatesPassed || 0),
        max_speed: Math.round((maxSpeed || 1) * 100) / 100,
      })
      .select()
      .single()

    if (error) {
      console.error('Error inserting score:', error)
      return NextResponse.json(
        { error: 'Failed to save score' },
        { status: 500 }
      )
    }

    // Check if this score is in top 10
    const { count, error: countError } = await supabase
      .from('game_high_scores')
      .select('*', { count: 'exact', head: true })
      .gt('score', score)

    if (countError) {
      console.error('Error counting scores:', countError)
      // Still return success, just without rank info
      return NextResponse.json({ success: true })
    }

    const rank = (count || 0) + 1
    const isTop10 = rank <= 10

    return NextResponse.json({
      success: true,
      isTop10,
      rank,
      score: data,
    })
  } catch (error) {
    console.error('Unexpected error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
