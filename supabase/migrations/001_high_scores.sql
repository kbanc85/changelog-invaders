-- Changelog Invaders - High Scores Table
-- This migration creates the table structure for storing global high scores.
-- Deploy this to your own Supabase project to enable the leaderboard feature.

-- Create the high scores table
CREATE TABLE IF NOT EXISTS game_high_scores (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  player_name VARCHAR(10) NOT NULL,
  score INTEGER NOT NULL CHECK (score >= 0),
  gates_passed INTEGER DEFAULT 0 CHECK (gates_passed >= 0),
  max_speed DECIMAL(4,2) DEFAULT 1.0 CHECK (max_speed >= 1.0),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create index for faster leaderboard queries
CREATE INDEX IF NOT EXISTS idx_high_scores_score ON game_high_scores(score DESC);
CREATE INDEX IF NOT EXISTS idx_high_scores_created ON game_high_scores(created_at DESC);

-- Enable Row Level Security
ALTER TABLE game_high_scores ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read high scores (for leaderboard display)
CREATE POLICY "Anyone can read high scores"
  ON game_high_scores
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Policy: Anyone can insert high scores (for submitting scores)
CREATE POLICY "Anyone can insert high scores"
  ON game_high_scores
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Optional: Function to get top 10 scores
CREATE OR REPLACE FUNCTION get_top_scores(limit_count INTEGER DEFAULT 10)
RETURNS TABLE (
  id UUID,
  player_name VARCHAR,
  score INTEGER,
  gates_passed INTEGER,
  max_speed DECIMAL,
  created_at TIMESTAMPTZ,
  rank BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    hs.id,
    hs.player_name,
    hs.score,
    hs.gates_passed,
    hs.max_speed,
    hs.created_at,
    ROW_NUMBER() OVER (ORDER BY hs.score DESC) as rank
  FROM game_high_scores hs
  ORDER BY hs.score DESC
  LIMIT limit_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permission on the function
GRANT EXECUTE ON FUNCTION get_top_scores TO anon, authenticated;

-- Optional: Cleanup function to keep only top 100 scores
-- (Run this periodically to prevent table bloat)
CREATE OR REPLACE FUNCTION cleanup_old_scores()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  WITH scores_to_keep AS (
    SELECT id FROM game_high_scores
    ORDER BY score DESC
    LIMIT 100
  )
  DELETE FROM game_high_scores
  WHERE id NOT IN (SELECT id FROM scores_to_keep);

  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
