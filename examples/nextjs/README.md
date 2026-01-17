# Changelog Invaders - Next.js Example

This example shows how to integrate Changelog Invaders into a Next.js application.

## Setup

1. Create a new Next.js project:

```bash
npx create-next-app@latest my-changelog-game
cd my-changelog-game
```

2. Install Changelog Invaders:

```bash
npm install changelog-invaders
```

3. Create a changelog page (`app/changelog/page.tsx`):

```tsx
import { ChangelogInvaders } from 'changelog-invaders'

export default function ChangelogPage() {
  return (
    <main className="min-h-screen bg-black p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-8">Changelog</h1>

        <ChangelogInvaders
          gameTitle="MY APP ODYSSEY"
          gameSubtitle="— JOURNEY TO V2 —"
          versions={[
            "v1.0.0", "v1.1.0", "v1.2.0", "v1.3.0",
            "v1.4.0", "v1.5.0", "v1.6.0", "v1.7.0",
            "v1.8.0", "v1.9.0", "v2.0.0"
          ]}
          colors={{
            bug: "#3b82f6",
            feature: "#22c55e",
            improvement: "#a855f7",
            breaking: "#f59e0b",
            accent: "#ef4444"
          }}
        />

        {/* Your actual changelog content below */}
        <div className="mt-12 text-gray-300">
          <h2 className="text-xl font-bold mb-4">Version History</h2>
          {/* ... */}
        </div>
      </div>
    </main>
  )
}
```

4. Run the development server:

```bash
npm run dev
```

5. Visit `http://localhost:3000/changelog`

## With Backend Leaderboard

To add a global leaderboard, see the `with-supabase` example.
