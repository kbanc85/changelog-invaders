// app/changelog/page.tsx
// Example Next.js page using Changelog Invaders

import { ChangelogInvaders } from 'changelog-invaders'

export const metadata = {
  title: 'Changelog - My App',
  description: 'Play through our version history!',
}

export default function ChangelogPage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-900 to-black">
      <div className="container mx-auto px-4 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-white mb-4">
            Our Journey to V2
          </h1>
          <p className="text-gray-400 max-w-2xl mx-auto">
            Play through our changelog history! Shoot down bugs, collect power-ups,
            and fly through version stargates to reach the latest release.
          </p>
        </div>

        {/* Game */}
        <div className="max-w-4xl mx-auto">
          <ChangelogInvaders
            gameTitle="MY APP ODYSSEY"
            gameSubtitle="— TO V2 —"
            versions={[
              "v1.0.0", "v1.1.0", "v1.2.0", "v1.3.0",
              "v1.4.0", "v1.5.0", "v1.6.0", "v1.7.0",
              "v1.8.0", "v1.9.0", "v2.0.0"
            ]}
            enemyItems={[
              { type: "bug", text: "LOGIN FAIL" },
              { type: "bug", text: "DATA LOSS" },
              { type: "bug", text: "SYNC ERROR" },
              { type: "feature", text: "SCOPE CREEP" },
              { type: "improvement", text: "TECH DEBT" },
              { type: "breaking", text: "MIGRATION" },
            ]}
            powerUpItems={[
              { type: "weapon", text: "SHIPPED!" },
              { type: "weapon", text: "DEPLOYED!" },
              { type: "shield", text: "TESTED!" },
              { type: "speed", text: "OPTIMIZED!" },
            ]}
          />
        </div>

        {/* Actual Changelog Below */}
        <div className="max-w-4xl mx-auto mt-16">
          <h2 className="text-2xl font-bold text-white mb-8 border-b border-gray-800 pb-4">
            Version History
          </h2>

          {/* v2.0.0 */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-3">
              <span className="px-3 py-1 bg-green-500/20 text-green-400 rounded-full text-sm font-mono">
                v2.0.0
              </span>
              <span className="text-gray-500 text-sm">January 15, 2026</span>
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">
              The Big One 🎉
            </h3>
            <ul className="text-gray-400 space-y-2 list-disc list-inside">
              <li>Complete redesign of the user interface</li>
              <li>New real-time collaboration features</li>
              <li>Performance improvements across the board</li>
              <li>And this fun changelog game!</li>
            </ul>
          </div>

          {/* v1.9.0 */}
          <div className="mb-8">
            <div className="flex items-center gap-3 mb-3">
              <span className="px-3 py-1 bg-blue-500/20 text-blue-400 rounded-full text-sm font-mono">
                v1.9.0
              </span>
              <span className="text-gray-500 text-sm">December 20, 2025</span>
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">
              Release Candidate
            </h3>
            <ul className="text-gray-400 space-y-2 list-disc list-inside">
              <li>Final preparations for v2.0</li>
              <li>Bug fixes and stability improvements</li>
            </ul>
          </div>

          {/* More versions... */}
        </div>

        {/* Footer */}
        <footer className="text-center text-gray-600 text-sm mt-16">
          <p>
            Built with{' '}
            <a
              href="https://github.com/your-username/changelog-invaders"
              className="text-blue-500 hover:underline"
            >
              Changelog Invaders
            </a>
          </p>
        </footer>
      </div>
    </main>
  )
}
