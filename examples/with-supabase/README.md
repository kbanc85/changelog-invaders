# Changelog Invaders - Supabase Backend Example

This example shows how to add a global leaderboard using Supabase.

## Setup

### 1. Create a Supabase Project

Go to [supabase.com](https://supabase.com) and create a new project.

### 2. Run the Migration

In your Supabase SQL Editor, run the contents of `supabase/migrations/001_high_scores.sql` from the changelog-invaders package.

### 3. Get Your Credentials

From your Supabase project settings, copy:
- Project URL
- Service Role Key (for server-side API routes)
- Anon Key (for client-side if needed)

### 4. Add Environment Variables

Create a `.env.local` file:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
```

### 5. Create API Routes

See the `route.ts` file in this example for the complete implementation.

### 6. Use in Your Component

```tsx
<ChangelogInvaders
  gameTitle="MY APP"
  versions={["v1.0", "v2.0"]}
  highscoresEndpoint="/api/game/highscores"
  enableLeaderboard={true}
/>
```

## Files

- `route.ts` - Next.js API route for high scores
- `types.ts` - TypeScript types for the API

## Security Notes

- The service role key should ONLY be used server-side
- Row Level Security (RLS) is enabled by the migration
- Input validation is performed on the server
